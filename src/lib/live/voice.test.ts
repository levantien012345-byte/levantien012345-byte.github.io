import assert from "node:assert/strict";
import test from "node:test";
import { tuneOpusSdp } from "./voice";

const count = (sdp: string, re: RegExp) => (sdp.match(re) ?? []).length;

test("voice: tuneOpusSdp edits the existing a=fmtp:111 line in place (no duplicate fmtp line)", () => {
  const sdp = [
    "v=0",
    "o=- 1 2 IN IP4 127.0.0.1",
    "s=-",
    "t=0 0",
    "m=audio 9 UDP/TLS/RTP/SAVPF 111 63 9 0 8",
    "a=rtpmap:111 opus/48000/2",
    "a=rtcp-fb:111 transport-cc",
    "a=fmtp:111 minptime=10;useinbandfec=1",
    "a=rtpmap:63 red/48000/2",
    "",
  ].join("\r\n");
  const out = tuneOpusSdp(sdp)!;
  assert.equal(count(out, /^a=fmtp:111 /gm), 1, "exactly one a=fmtp:111 line");
  assert.equal(count(out, /a=fmtp:/g), 1, "no extra fmtp lines at all");
  const line = out.split("\r\n").find((l) => l.startsWith("a=fmtp:111 "))!;
  assert.match(line, /minptime=10/, "keeps the browser's own parameters");
  assert.match(line, /useinbandfec=1/);
  assert.match(line, /maxaveragebitrate=56000/);
  assert.match(line, /stereo=0/);
  assert.equal(count(line, /useinbandfec=/g), 1, "parameters are replaced, not repeated");
});

test("voice: tuneOpusSdp replaces older Opus values and is idempotent", () => {
  const sdp = "v=0\r\na=rtpmap:111 opus/48000/2\r\na=fmtp:111 minptime=10;stereo=1;maxaveragebitrate=32000\r\n";
  const once = tuneOpusSdp(sdp)!;
  const twice = tuneOpusSdp(once)!;
  assert.equal(once, twice);
  assert.equal(count(twice, /a=fmtp:/g), 1);
  assert.doesNotMatch(twice, /stereo=1/);
  assert.doesNotMatch(twice, /maxaveragebitrate=32000/);
});

test("voice: tuneOpusSdp adds one fmtp line when the browser sent none", () => {
  const sdp = "v=0\r\na=rtpmap:109 opus/48000/2\r\na=rtpmap:0 PCMU/8000\r\n";
  const out = tuneOpusSdp(sdp)!;
  assert.equal(count(out, /a=fmtp:/g), 1);
  assert.match(out, /a=fmtp:109 useinbandfec=1;maxaveragebitrate=56000;stereo=0/);
  assert.equal(tuneOpusSdp(out), out, "second pass changes nothing");
  assert.equal(tuneOpusSdp(undefined), undefined);
  assert.equal(tuneOpusSdp("v=0\r\na=rtpmap:0 PCMU/8000\r\n"), "v=0\r\na=rtpmap:0 PCMU/8000\r\n");
});
