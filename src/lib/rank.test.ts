import assert from "node:assert/strict";
import test from "node:test";
import { STUDY_RANKS, VIP_TIERS, clampStudyLevel, formatStudyTime, studyRankFor, vipForSpend } from "./rank";

test("study rank maps all 7 levels directly to Cấp 1..7 without HSK", () => {
  assert.equal(STUDY_RANKS.length, 7);
  assert.equal(studyRankFor(1).name, "Đồng");
  assert.equal(studyRankFor(2).name, "Bạc");
  assert.equal(studyRankFor(3).name, "Vàng");
  assert.equal(studyRankFor(4).name, "Bạch Kim");
  assert.equal(studyRankFor(5).name, "Lục Bảo");
  assert.equal(studyRankFor(6).name, "Kim Cương");
  assert.equal(studyRankFor(7).name, "Cao Thủ");
  assert.equal(clampStudyLevel(0), 1);
  assert.equal(clampStudyLevel(99), 7);
  for (const r of STUDY_RANKS) assert.ok(!/hsk/i.test(r.name));
});

test("VIP level increases by cumulative diamond spend thresholds (20k to 3M)", () => {
  assert.equal(VIP_TIERS.length, 7);
  assert.equal(vipForSpend(0).level, 0);
  assert.equal(vipForSpend(19_999).level, 0);
  assert.equal(vipForSpend(20_000).level, 1);
  assert.equal(vipForSpend(50_000).level, 2);
  assert.equal(vipForSpend(120_000).level, 3);
  assert.equal(vipForSpend(300_000).level, 4);
  assert.equal(vipForSpend(700_000).level, 5);
  assert.equal(vipForSpend(1_500_000).level, 6);
  assert.equal(vipForSpend(3_000_000).level, 7);
  assert.equal(vipForSpend(5_000_000).next, null);
  assert.equal(vipForSpend(20_000).next?.level, 2);
});

test("formatStudyTime formats minutes and hours cleanly", () => {
  assert.equal(formatStudyTime(0), "0 phút");
  assert.equal(formatStudyTime(45), "45 phút");
  assert.equal(formatStudyTime(60), "1 giờ");
  assert.equal(formatStudyTime(135), "2g 15p");
});

import { studyLevelOf } from "./rank";
test("studyLevelOf derives Cấp 1..7 from passed lessons and unlocked levels", () => {
  assert.equal(studyLevelOf(null), 1);
  assert.equal(studyLevelOf({ passed: {} }), 1);
  assert.equal(studyLevelOf({ level2Unlocked: true }), 2);
  assert.equal(studyLevelOf({ passed: { "l1-01": 90, "l4-02": 85 } }), 4);
  assert.equal(studyLevelOf({ levelsUnlocked: { "7": true } }), 7);
});
