import l101 from "../../scripts/course-src/v2/l1-01.json";
import l102 from "../../scripts/course-src/v2/l1-02.json";
import l103 from "../../scripts/course-src/v2/l1-03.json";
import l104 from "../../scripts/course-src/v2/l1-04.json";
import l105 from "../../scripts/course-src/v2/l1-05.json";
import l106 from "../../scripts/course-src/v2/l1-06.json";
import l107 from "../../scripts/course-src/v2/l1-07.json";

/** Lessons rebuilt with the v2 spec (talking MP4 clips, own cast, 8 lines, 15 words). Source: scripts/course-src/v2/<id>.json */
export type V2Character = { id: string; name: string; full: string; pinyin: string; vi: string; th: string; en: string; voice: string; pitch?: string; look: string };
export type V2Line = { speaker: string; hanzi: string; pinyin: string; vi: string; th: string; en: string };
export type V2Word = {
  hanzi: string;
  pinyin: string;
  pos: string;
  meaning: { vi: string; th: string; en: string };
  image: string;
  example: { hanzi: string; pinyin: string; vi: string; th: string; en: string };
};
export type V2Lesson = { id: string; version: number; title: string; characters: V2Character[]; lines: V2Line[]; words: V2Word[] };

export const V2_LESSONS: Record<string, V2Lesson> = {
  "l1-01": l101 as V2Lesson,
  "l1-02": l102 as V2Lesson,
  "l1-03": l103 as V2Lesson,
  "l1-04": l104 as V2Lesson,
  "l1-05": l105 as V2Lesson,
  "l1-06": l106 as V2Lesson,
  "l1-07": l107 as V2Lesson,
};

export function v2Lesson(lessonId: string | null | undefined): V2Lesson | null {
  return (lessonId && V2_LESSONS[lessonId]) || null;
}

export function isV2Lesson(lessonId: string | null | undefined) {
  return Boolean(v2Lesson(lessonId));
}
