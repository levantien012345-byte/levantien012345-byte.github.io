/** One encoder for every recorded clip, so all voices sound the same.
 * Edge TTS (zh-CN-XiaoxiaoNeural) gives 24 kHz mono. We trim the silence the voice adds at both ends,
 * put back 0.1 s at the start and end, and keep the full band at ~80 kbps.
 * (An older batch used -b:a 24k, which cut everything above ~7 kHz and sounded dull. Do not go back.) */
import { spawn } from "node:child_process";

export const CLIP_BITRATE = "80k";
export const CLIP_PAD_SECONDS = 0.1;

const trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0";
export const CLIP_FILTER = [trim, "areverse", trim, "areverse", `adelay=${Math.round(CLIP_PAD_SECONDS * 1000)}:all=1`, `apad=pad_dur=${CLIP_PAD_SECONDS}`].join(",");

export function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "ignore", "pipe"] });
    let error = "";
    child.stderr.on("data", (chunk) => {
      error += chunk.toString();
    });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${code} ${error.slice(0, 240)}`));
    });
  });
}

/** Turn the raw Edge TTS file `source` into the shipped clip `dest`. */
export function encodeClip(source, dest) {
  return run("ffmpeg", ["-y", "-loglevel", "error", "-i", source, "-af", CLIP_FILTER, "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", CLIP_BITRATE, dest]);
}
