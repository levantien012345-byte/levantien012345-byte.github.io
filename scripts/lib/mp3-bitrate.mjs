import { readFileSync } from "node:fs";

/** Bit rate (kbps) of an mp3's audio frames, read from the file header (fast; no ffprobe per file).
 * Lame/ffmpeg put an "Info" frame first; it is skipped because its own bit rate is not the stream's. */
const BITRATES_V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
const BITRATES_V1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const RATES = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
function frameAt(buffer, i) {
  if (buffer[i] !== 0xff || (buffer[i + 1] & 0xe0) !== 0xe0) return null;
  const version = (buffer[i + 1] >> 3) & 3;
  if (((buffer[i + 1] >> 1) & 3) !== 1 || version === 1) return null;
  const kbps = (version === 3 ? BITRATES_V1_L3 : BITRATES_V2_L3)[(buffer[i + 2] >> 4) & 15];
  const rate = RATES[version][(buffer[i + 2] >> 2) & 3];
  if (!kbps || !rate) return null;
  const length = Math.floor(((version === 3 ? 144 : 72) * kbps * 1000) / rate) + ((buffer[i + 2] >> 1) & 1);
  return { kbps, length };
}
export function mp3Kbps(file) {
  const data = readFileSync(file);
  let at = 0;
  if (data.subarray(0, 3).toString("latin1") === "ID3") at = 10 + ((data[6] << 21) | (data[7] << 14) | (data[8] << 7) | data[9]);
  while (at < data.length - 4 && !frameAt(data, at)) at += 1;
  const first = frameAt(data, at);
  if (!first) return 0;
  const isInfo = ["Info", "Xing"].some((tag) => data.subarray(at, at + 64).toString("latin1").includes(tag));
  if (!isInfo) return first.kbps;
  return frameAt(data, at + first.length)?.kbps ?? first.kbps;
}

