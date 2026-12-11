"use client";

/**
 * Voice: a WebRTC mesh (each pair of people has one audio connection), signaled through the room's
 * Firebase signal inbox. Free public STUN only, no TURN relay, so two phones behind strict/symmetric NAT
 * (some mobile carriers) may not hear each other. Text chat does not depend on this.
 */
import { ICE_SERVERS } from "./config";
import { isOfferer } from "./logic";
import type { RoomService } from "./service";

type Peer = { pc: RTCPeerConnection; audio: HTMLAudioElement; sender: RTCRtpSender | null; pendingIce: RTCIceCandidateInit[]; state: string };
export type VoiceStatus = Record<string, string>;

/** localStorage "tieulong.voice-debug" = "1" logs the handshake to the console (for testing). */
function debug(...args: unknown[]) {
  try {
    if (localStorage.getItem("tieulong.voice-debug") === "1") console.log("[voice]", ...args);
  } catch {
    // no storage
  }
}

export class VoiceMesh {
  private peers = new Map<string, Peer>();
  private track: MediaStreamTrack | null = null;
  private stream: MediaStream | null = null;
  private stopSignals: (() => void) | null = null;
  private muted = new Set<string>();
  micOn = false;

  constructor(private svc: RoomService, private rid: string, private onStatus: (status: VoiceStatus) => void) {}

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
    if (on && !this.track) {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        this.track = this.stream.getAudioTracks()[0] ?? null;
      } catch {
        this.micOn = false;
        return false;
      }
    }
    if (this.track) this.track.enabled = on;
    for (const peer of this.peers.values()) await peer.sender?.replaceTrack(on ? this.track : null).catch(() => undefined);
    this.micOn = on && Boolean(this.track);
    return this.micOn;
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
    this.micOn = false;
  }

  private status() {
    const out: VoiceStatus = {};
    for (const [id, peer] of this.peers) out[id] = peer.state;
    this.onStatus(out);
  }

  private peer(id: string) {
    let peer = this.peers.get(id);
    if (peer) return peer;
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const audio = new Audio();
    audio.autoplay = true;
    audio.setAttribute("playsinline", "true");
    audio.muted = this.muted.has(id);
    peer = { pc, audio, sender: null, pendingIce: [], state: "connecting" };
    const current = peer;
    pc.onicecandidate = (event) => {
      if (event.candidate) void this.svc.sendSignal(this.rid, id, "ice", JSON.stringify(event.candidate.toJSON())).catch(() => undefined);
    };
    pc.ontrack = (event) => {
      current.audio.srcObject = event.streams[0] ?? new MediaStream([event.track]);
      void current.audio.play().catch(() => undefined);
    };
    pc.oniceconnectionstatechange = () => debug("ice", id.slice(0, 6), pc.iceConnectionState);
    pc.onconnectionstatechange = () => {
      current.state = pc.connectionState;
      this.status();
    };
    this.peers.set(id, peer);
    this.status();
    return peer;
  }

  private async call(id: string) {
    debug("call", id.slice(0, 6));
    const peer = this.peer(id);
    const transceiver = peer.pc.addTransceiver("audio", { direction: "sendrecv" });
    peer.sender = transceiver.sender;
    if (this.micOn && this.track) await peer.sender.replaceTrack(this.track);
    const offer = await peer.pc.createOffer();
    await peer.pc.setLocalDescription(offer);
    await this.svc.sendSignal(this.rid, id, "offer", JSON.stringify(offer));
  }

  private async onSignal(from: string, t: string, d: string) {
    debug("signal", t, "from", from.slice(0, 6));
    try {
      if (t === "offer") {
        if (this.peers.get(from)?.pc.remoteDescription) this.close(from);
        const peer = this.peer(from);
        await peer.pc.setRemoteDescription(JSON.parse(d));
        const transceiver = peer.pc.getTransceivers()[0];
        if (transceiver) {
          transceiver.direction = "sendrecv";
          peer.sender = transceiver.sender;
          if (this.micOn && this.track) await peer.sender.replaceTrack(this.track);
        }
        const answer = await peer.pc.createAnswer();
        await peer.pc.setLocalDescription(answer);
        await this.svc.sendSignal(this.rid, from, "answer", JSON.stringify(answer));
        await this.flushIce(peer);
      } else if (t === "answer") {
        const peer = this.peers.get(from);
        if (!peer || peer.pc.signalingState !== "have-local-offer") return;
        await peer.pc.setRemoteDescription(JSON.parse(d));
        await this.flushIce(peer);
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
    peer.pc.close();
    peer.audio.srcObject = null;
    this.peers.delete(id);
    this.status();
  }
}
