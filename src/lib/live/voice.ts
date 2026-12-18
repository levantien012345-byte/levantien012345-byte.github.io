"use client";

/**
 * Voice: a WebRTC mesh (each pair of people has one audio connection), signaled through the room's
 * Firebase signal inbox. Free public STUN only, no TURN relay, so two phones behind strict/symmetric NAT
 * (some mobile carriers) may not hear each other. Text chat does not depend on this.
 * Audio upgraded for clear speech: 48 kHz mono, echoCancellation + noiseSuppression, autoGainControl off
 * (avoids iPhone background hiss pumping), Opus FEC + 56–64 kbps voice bitrate.
 */
import { ICE_SERVERS } from "./config";
import { getCleanMicStream } from "../mic-constraints";
import { isOfferer } from "./logic";
import type { RoomService } from "./service";

type Peer = {
  pc: RTCPeerConnection;
  audio: HTMLAudioElement;
  sender: RTCRtpSender | null;
  pendingIce: RTCIceCandidateInit[];
  state: string;
  /** Bumped for every new offer we send, so a stale answer (restart vs. normal offer) is ignored. */
  offerSeq: number;
  restarts: number;
  restartTimer: ReturnType<typeof setTimeout> | null;
  blocked: boolean;
};
export type VoiceStatus = Record<string, string>;
/** Room-wide voice health shown as a small note in the live room. */
export type VoiceHealth = { playbackBlocked: boolean; networkBlocked: boolean };

/** Hidden container in <body> that holds every remote <audio> element (iOS Safari needs them in the document). */
const AUDIO_HOST_ID = "live-voice-audio";
function audioHost(): HTMLElement | null {
  if (typeof document === "undefined" || !document.body) return null;
  let host = document.getElementById(AUDIO_HOST_ID);
  if (!host) {
    host = document.createElement("div");
    host.id = AUDIO_HOST_ID;
    host.setAttribute("aria-hidden", "true");
    host.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none";
    document.body.appendChild(host);
  }
  return host;
}

/** localStorage "tieulong.voice-debug" = "1" logs the handshake to the console (for testing). */
function debug(...args: unknown[]) {
  try {
    if (localStorage.getItem("tieulong.voice-debug") === "1") console.log("[voice]", ...args);
  } catch {
    // no storage
  }
}

/** Tune Opus fmtp line in SDP for crisp speech (48–64 kbps, in-band FEC, mono). */
export function tuneOpusSdp(sdp: string | undefined): string | undefined {
  if (!sdp) return sdp;
  const rtpmap = /a=rtpmap:(\d+)\s+opus\/48000(?:\/\d)?/i.exec(sdp);
  if (!rtpmap) return sdp;
  const pt = rtpmap[1];
  const fmtpRe = new RegExp(`(a=fmtp:${pt}\\s+[^\\r\\n]*)`);
  const extras = ["useinbandfec=1", "maxaveragebitrate=56000", "stereo=0"];
  if (fmtpRe.test(sdp)) {
    return sdp.replace(fmtpRe, (line) => {
      let out = line;
      for (const kv of extras) {
        const key = kv.split("=")[0];
        const keyRe = new RegExp(`${key}=[^;\\s]+`);
        out = keyRe.test(out) ? out.replace(keyRe, kv) : `${out};${kv}`;
      }
      return out;
    });
  }
  return sdp.replace(rtpmap[0], `${rtpmap[0]}\r\na=fmtp:${pt} ${extras.join(";")}`);
}

async function applySenderBitrate(sender: RTCRtpSender | null) {
  if (!sender || typeof sender.getParameters !== "function") return;
  try {
    const params = sender.getParameters();
    if (!params.encodings || params.encodings.length === 0) params.encodings = [{}];
    params.encodings[0].maxBitrate = 64_000;
    await sender.setParameters(params);
  } catch {
    // Some mobile browsers ignore maxBitrate on audio senders
  }
}

export class VoiceMesh {
  private peers = new Map<string, Peer>();
  private track: MediaStreamTrack | null = null;
  private stream: MediaStream | null = null;
  private stopSignals: (() => void) | null = null;
  private muted = new Set<string>();
  micOn = false;

  private health: VoiceHealth = { playbackBlocked: false, networkBlocked: false };

  constructor(
    private svc: RoomService,
    private rid: string,
    private onStatus: (status: VoiceStatus) => void,
    private onHealth?: (health: VoiceHealth) => void,
  ) {}

  static supported() {
    return typeof window !== "undefined" && typeof window.RTCPeerConnection === "function";
  }

  start() {
    if (!VoiceMesh.supported() || this.stopSignals) return;
    this.stopSignals = this.svc.watchSignals(this.rid, (signal) => void this.onSignal(signal.from, signal.t, signal.d));
  }

  /** Keep one connection per other member; close connections to people who left. */
  sync(memberIds: string[]) {
    if (!VoiceMesh.supported()) return;
    const others = memberIds.filter((id) => id !== this.svc.uid);
    for (const id of [...this.peers.keys()]) if (!others.includes(id)) this.close(id);
    for (const id of others) if (!this.peers.has(id) && isOfferer(this.svc.uid, id)) void this.call(id);
  }

  /** Mute someone on this phone only (also used for blocked people). */
  setPeerMuted(id: string, muted: boolean) {
    if (muted) this.muted.add(id);
    else this.muted.delete(id);
    const peer = this.peers.get(id);
    if (peer) peer.audio.muted = muted;
  }

  async setMic(on: boolean) {
    void this.unlockPlayback();
    if (on && !this.track) {
      try {
        this.stream = await getCleanMicStream();
        this.track = this.stream.getAudioTracks()[0] ?? null;
        if (this.track && "contentHint" in this.track) {
          try { this.track.contentHint = "speech"; } catch { /* ignore */ }
        }
      } catch {
        this.micOn = false;
        return false;
      }
    }
    if (this.track) this.track.enabled = on;
    for (const [id, peer] of this.peers) {
      await this.attachSender(id, peer, on ? this.track : null);
    }
    this.micOn = on && Boolean(this.track);
    return this.micOn;
  }

  /**
   * Put our mic track on this connection. Uses the negotiated sender when there is one; otherwise adds a
   * transceiver (or track) and renegotiates so the other phone actually receives it.
   */
  private async attachSender(id: string, peer: Peer, track: MediaStreamTrack | null) {
    const pc = peer.pc;
    if (pc.connectionState === "closed" || pc.signalingState === "closed") return;
    if (!peer.sender) {
      const transceiver = pc.getTransceivers().find((t) => t.receiver.track?.kind === "audio" || !t.receiver.track);
      if (transceiver) {
        transceiver.direction = "sendrecv";
        peer.sender = transceiver.sender;
      }
    }
    if (peer.sender) {
      const current = peer.sender.track;
      if (current === track) {
        if (track) await applySenderBitrate(peer.sender);
        return;
      }
      try {
        await peer.sender.replaceTrack(track);
        if (track) await applySenderBitrate(peer.sender);
        return;
      } catch {
        // fall through: add the track and renegotiate
      }
    }
    if (!track || !this.stream) return;
    try {
      peer.sender = pc.addTrack(track, this.stream);
      await applySenderBitrate(peer.sender);
      await this.renegotiate(id, peer);
    } catch {
      // voice stays one-way with this person
    }
  }

  /** Offerer re-offers on the same connection (answerer asks the offerer to do it). */
  private async renegotiate(id: string, peer: Peer) {
    if (!isOfferer(this.svc.uid, id)) {
      await this.svc.sendSignal(this.rid, id, "renegotiate", "").catch(() => undefined);
      return;
    }
    if (peer.pc.signalingState !== "stable") return;
    await this.sendOffer(id, peer);
  }

  private async sendOffer(id: string, peer: Peer, iceRestart = false) {
    const rawOffer = await peer.pc.createOffer(iceRestart ? { iceRestart: true } : undefined);
    const offer: RTCSessionDescriptionInit = { type: rawOffer.type, sdp: tuneOpusSdp(rawOffer.sdp) };
    await peer.pc.setLocalDescription(offer);
    peer.offerSeq += 1;
    await this.svc.sendSignal(this.rid, id, "offer", JSON.stringify(offer));
  }

  /** Retry remote playback after a user tap (iOS Safari blocks autoplay that did not start from a tap). */
  async unlockPlayback() {
    let blocked = false;
    for (const peer of this.peers.values()) {
      const audio = peer.audio;
      if (!audio.srcObject) continue;
      try {
        await audio.play();
        peer.blocked = false;
      } catch {
        peer.blocked = true;
        blocked = true;
      }
    }
    this.setHealth({ playbackBlocked: blocked });
    return !blocked;
  }

  /** Free the mic for speech recognition (pronunciation check), then give it back. */
  async pauseMic() {
    const was = this.micOn;
    if (was) await this.setMic(false);
    this.track?.stop();
    this.track = null;
    this.stream = null;
    return was;
  }

  stop() {
    this.stopSignals?.();
    this.stopSignals = null;
    for (const id of [...this.peers.keys()]) this.close(id);
    this.track?.stop();
    this.track = null;
    this.stream = null;
    this.micOn = false;
    this.setHealth({ playbackBlocked: false, networkBlocked: false });
    if (typeof document !== "undefined") {
      const host = document.getElementById(AUDIO_HOST_ID);
      if (host && host.childElementCount === 0) host.remove();
    }
  }

  private setHealth(patch: Partial<VoiceHealth>) {
    const next = { ...this.health, ...patch };
    if (next.playbackBlocked === this.health.playbackBlocked && next.networkBlocked === this.health.networkBlocked) return;
    this.health = next;
    this.onHealth?.(next);
  }

  private refreshHealth() {
    const peers = [...this.peers.values()];
    this.setHealth({
      playbackBlocked: peers.some((p) => p.blocked),
      networkBlocked: peers.some((p) => p.state === "failed"),
    });
  }

  private playRemote(peer: Peer) {
    void peer.audio.play().then(
      () => {
        peer.blocked = false;
        this.refreshHealth();
      },
      () => {
        peer.blocked = true;
        this.refreshHealth();
      },
    );
  }

  private status() {
    const out: VoiceStatus = {};
    for (const [id, peer] of this.peers) out[id] = peer.state;
    this.onStatus(out);
    this.refreshHealth();
  }

  private peer(id: string) {
    let peer = this.peers.get(id);
    if (peer) return peer;
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const audio = new Audio();
    audio.autoplay = true;
    (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    audio.setAttribute("playsinline", "true");
    audio.setAttribute("webkit-playsinline", "true");
    audio.volume = 1;
    audio.muted = this.muted.has(id);
    audioHost()?.appendChild(audio);
    peer = { pc, audio, sender: null, pendingIce: [], state: "connecting", offerSeq: 0, restarts: 0, restartTimer: null, blocked: false };
    const current = peer;
    pc.onicecandidate = (event) => {
      if (event.candidate) void this.svc.sendSignal(this.rid, id, "ice", JSON.stringify(event.candidate.toJSON())).catch(() => undefined);
    };
    pc.ontrack = (event) => {
      current.audio.srcObject = event.streams[0] ?? new MediaStream([event.track]);
      this.playRemote(current);
    };
    pc.oniceconnectionstatechange = () => {
      const ice = pc.iceConnectionState;
      debug("ice", id.slice(0, 6), ice);
      if (ice === "connected" || ice === "completed") {
        if (current.restartTimer) clearTimeout(current.restartTimer);
        current.restartTimer = null;
        current.restarts = 0;
        current.state = "connected";
        this.status();
        if (current.audio.srcObject && current.audio.paused) this.playRemote(current);
      } else if (ice === "failed" || ice === "disconnected") {
        if (ice === "failed") {
          current.state = "failed";
          this.status();
        }
        this.scheduleRestart(id, current, ice === "failed" ? 0 : 4000);
      }
    };
    pc.onconnectionstatechange = () => {
      current.state = pc.connectionState;
      this.status();
    };
    this.peers.set(id, peer);
    this.status();
    return peer;
  }

  /** Connection dropped: the offerer restarts ICE (up to 3 times); if it still fails the room shows a network note. */
  private scheduleRestart(id: string, peer: Peer, delay: number) {
    if (peer.restartTimer) return;
    peer.restartTimer = setTimeout(() => {
      peer.restartTimer = null;
      if (this.peers.get(id) !== peer) return;
      const ice = peer.pc.iceConnectionState;
      if (ice !== "failed" && ice !== "disconnected") return;
      if (peer.restarts >= 3) {
        peer.state = "failed";
        this.status();
        return;
      }
      peer.restarts += 1;
      if (!isOfferer(this.svc.uid, id)) return;
      try {
        peer.pc.restartIce?.();
      } catch {
        // older browsers: the new offer below still gathers fresh candidates
      }
      if (peer.pc.signalingState === "stable") void this.sendOffer(id, peer, true).catch(() => undefined);
    }, delay);
  }

  private async call(id: string) {
    debug("call", id.slice(0, 6));
    const peer = this.peer(id);
    const transceiver = peer.pc.addTransceiver("audio", { direction: "sendrecv" });
    peer.sender = transceiver.sender;
    if (this.micOn && this.track) {
      await peer.sender.replaceTrack(this.track);
      await applySenderBitrate(peer.sender);
    }
    await this.sendOffer(id, peer);
  }

  private async onSignal(from: string, t: string, d: string) {
    debug("signal", t, "from", from.slice(0, 6));
    try {
      if (t === "offer") {
        const existing = this.peers.get(from);
        // A new offer on a connected peer is a renegotiation / ICE restart: answer on the same connection.
        const renegotiation = Boolean(existing?.pc.remoteDescription) && existing?.pc.signalingState === "stable";
        if (existing?.pc.remoteDescription && !renegotiation) this.close(from);
        const peer = this.peer(from);
        const remoteOffer = JSON.parse(d) as RTCSessionDescriptionInit;
        await peer.pc.setRemoteDescription({ type: remoteOffer.type, sdp: tuneOpusSdp(remoteOffer.sdp) });
        const transceiver = peer.pc.getTransceivers().find((tr) => tr.receiver.track?.kind === "audio") ?? peer.pc.getTransceivers()[0];
        if (transceiver) {
          transceiver.direction = "sendrecv";
          peer.sender = transceiver.sender;
          if (this.micOn && this.track && transceiver.sender.track !== this.track) {
            await peer.sender.replaceTrack(this.track);
            await applySenderBitrate(peer.sender);
          }
        }
        const rawAnswer = await peer.pc.createAnswer();
        const answer: RTCSessionDescriptionInit = { type: rawAnswer.type, sdp: tuneOpusSdp(rawAnswer.sdp) };
        await peer.pc.setLocalDescription(answer);
        await this.svc.sendSignal(this.rid, from, "answer", JSON.stringify(answer));
        await this.flushIce(peer);
      } else if (t === "answer") {
        const peer = this.peers.get(from);
        if (!peer || peer.pc.signalingState !== "have-local-offer") return;
        const remoteAnswer = JSON.parse(d) as RTCSessionDescriptionInit;
        await peer.pc.setRemoteDescription({ type: remoteAnswer.type, sdp: tuneOpusSdp(remoteAnswer.sdp) });
        await this.flushIce(peer);
      } else if (t === "renegotiate") {
        const peer = this.peers.get(from);
        if (peer && isOfferer(this.svc.uid, from)) await this.renegotiate(from, peer);
      } else if (t === "ice") {
        const peer = this.peers.get(from) ?? this.peer(from);
        const candidate = JSON.parse(d) as RTCIceCandidateInit;
        if (peer.pc.remoteDescription) await peer.pc.addIceCandidate(candidate).catch(() => undefined);
        else peer.pendingIce.push(candidate);
      }
    } catch (error) {
      debug("signal error", t, String(error));
      // a broken handshake only loses voice with this person
    }
  }

  private async flushIce(peer: Peer) {
    for (const candidate of peer.pendingIce.splice(0)) await peer.pc.addIceCandidate(candidate).catch(() => undefined);
  }

  private close(id: string) {
    debug("close", id.slice(0, 6), new Error().stack?.split("\n").slice(1, 4).join(" < "));
    const peer = this.peers.get(id);
    if (!peer) return;
    if (peer.restartTimer) clearTimeout(peer.restartTimer);
    peer.pc.close();
    peer.audio.pause();
    peer.audio.srcObject = null;
    peer.audio.remove();
    this.peers.delete(id);
    this.status();
  }
}
