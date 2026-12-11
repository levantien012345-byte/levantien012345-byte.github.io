import assert from "node:assert/strict";
import test from "node:test";
import { fitPhoto, isAvatarPhoto, PHOTO_MAX_CHARS, PHOTO_PREFIX, photoErrorMessage, squareCrop } from "./avatar-photo";

const jpeg = (chars: number) => PHOTO_PREFIX + "A".repeat(Math.max(0, chars - PHOTO_PREFIX.length));

test("only bounded JPEG data URLs count as a custom avatar", () => {
  assert.equal(isAvatarPhoto(jpeg(500)), true);
  assert.equal(isAvatarPhoto(jpeg(PHOTO_MAX_CHARS)), true);
  assert.equal(isAvatarPhoto(jpeg(PHOTO_MAX_CHARS + 1)), false, "too long");
  assert.equal(isAvatarPhoto("panda"), false, "system face id");
  assert.equal(isAvatarPhoto("data:image/png;base64,AAAA"), false, "not JPEG");
  assert.equal(isAvatarPhoto("data:image/jpeg;base64,<script>"), false, "bad characters");
  assert.equal(isAvatarPhoto("https://example.com/a.jpg"), false);
  assert.equal(isAvatarPhoto(null), false);
  assert.equal(isAvatarPhoto(PHOTO_PREFIX), false, "empty image");
});

test("center square crop", () => {
  assert.deepEqual(squareCrop(400, 300), { sx: 50, sy: 0, side: 300 });
  assert.deepEqual(squareCrop(300, 500), { sx: 0, sy: 100, side: 300 });
  assert.deepEqual(squareCrop(160, 160), { sx: 0, sy: 0, side: 160 });
});

test("fitPhoto lowers quality, then size, until the photo is under the cap", () => {
  const calls: string[] = [];
  const sizes = new Map([["160:0.72", 40_000], ["160:0.6", 33_000], ["160:0.5", 20_000]]);
  const fitted = fitPhoto((size, quality) => {
    calls.push(`${size}:${quality}`);
    return jpeg(sizes.get(`${size}:${quality}`) ?? 10_000);
  });
  assert.equal(fitted?.length, 20_000);
  assert.deepEqual(calls, ["160:0.72", "160:0.6", "160:0.5"]);
  assert.equal(fitPhoto(() => jpeg(50_000)), null, "never fits");
  assert.equal(fitPhoto(() => "data:image/png;base64,AAAA"), null, "canvas without JPEG support");
});

test("photo errors have Vietnamese messages", () => {
  for (const reason of ["not-image", "too-large", "unreadable"] as const) assert.match(photoErrorMessage(reason), /ảnh/);
});
