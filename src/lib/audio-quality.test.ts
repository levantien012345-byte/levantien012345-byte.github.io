import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const loader = import("../../scripts/lib/mp3-bitrate.mjs");

test("no recorded clip is stored at the old dull 24 kbps", async () => {
  const { mp3Kbps } = (await loader) as { mp3Kbps: (file: string) => number };
  const bad: string[] = [];
  for (const dir of ["public/audio", "public/audio/slow"]) {
    for (const name of readdirSync(dir)) {
      if (!name.endsWith(".mp3")) continue;
      const rate = mp3Kbps(join(dir, name));
      if (rate < 40) bad.push(`${dir}/${name} ${rate}k`);
    }
  }
  assert.deepEqual(bad.slice(0, 5), [], `${bad.length} clips still below 40 kbps`);
});
