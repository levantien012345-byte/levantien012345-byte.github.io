import l101 from "../../scripts/course-src/v2/l1-01.json";
import l102 from "../../scripts/course-src/v2/l1-02.json";
import l103 from "../../scripts/course-src/v2/l1-03.json";
import l104 from "../../scripts/course-src/v2/l1-04.json";
import l105 from "../../scripts/course-src/v2/l1-05.json";
import l106 from "../../scripts/course-src/v2/l1-06.json";
import l107 from "../../scripts/course-src/v2/l1-07.json";
import l108 from "../../scripts/course-src/v2/l1-08.json";
import l109 from "../../scripts/course-src/v2/l1-09.json";
import l110 from "../../scripts/course-src/v2/l1-10.json";
import l111 from "../../scripts/course-src/v2/l1-11.json";
import l112 from "../../scripts/course-src/v2/l1-12.json";
import l113 from "../../scripts/course-src/v2/l1-13.json";
import l114 from "../../scripts/course-src/v2/l1-14.json";
import l115 from "../../scripts/course-src/v2/l1-15.json";
import l116 from "../../scripts/course-src/v2/l1-16.json";
import l117 from "../../scripts/course-src/v2/l1-17.json";
import l118 from "../../scripts/course-src/v2/l1-18.json";
import l119 from "../../scripts/course-src/v2/l1-19.json";
import l120 from "../../scripts/course-src/v2/l1-20.json";
import l121 from "../../scripts/course-src/v2/l1-21.json";
import l122 from "../../scripts/course-src/v2/l1-22.json";
import l123 from "../../scripts/course-src/v2/l1-23.json";
import l124 from "../../scripts/course-src/v2/l1-24.json";
import l201 from "../../scripts/course-src/v2/l2-01.json";
import l202 from "../../scripts/course-src/v2/l2-02.json";
import l203 from "../../scripts/course-src/v2/l2-03.json";
import l204 from "../../scripts/course-src/v2/l2-04.json";
import l205 from "../../scripts/course-src/v2/l2-05.json";
import l206 from "../../scripts/course-src/v2/l2-06.json";
import l207 from "../../scripts/course-src/v2/l2-07.json";
import l208 from "../../scripts/course-src/v2/l2-08.json";
import l209 from "../../scripts/course-src/v2/l2-09.json";
import l210 from "../../scripts/course-src/v2/l2-10.json";
import l211 from "../../scripts/course-src/v2/l2-11.json";
import l212 from "../../scripts/course-src/v2/l2-12.json";
import l213 from "../../scripts/course-src/v2/l2-13.json";
import l214 from "../../scripts/course-src/v2/l2-14.json";
import l215 from "../../scripts/course-src/v2/l2-15.json";
import l216 from "../../scripts/course-src/v2/l2-16.json";
import l217 from "../../scripts/course-src/v2/l2-17.json";
import l218 from "../../scripts/course-src/v2/l2-18.json";
import l219 from "../../scripts/course-src/v2/l2-19.json";
import l220 from "../../scripts/course-src/v2/l2-20.json";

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
  "l1-08": l108 as V2Lesson,
  "l1-09": l109 as V2Lesson,
  "l1-10": l110 as V2Lesson,
  "l1-11": l111 as V2Lesson,
  "l1-12": l112 as V2Lesson,
  "l1-13": l113 as V2Lesson,
  "l1-14": l114 as V2Lesson,
  "l1-15": l115 as V2Lesson,
  "l1-16": l116 as V2Lesson,
  "l1-17": l117 as V2Lesson,
  "l1-18": l118 as V2Lesson,
  "l1-19": l119 as V2Lesson,
  "l1-20": l120 as V2Lesson,
  "l1-21": l121 as V2Lesson,
  "l1-22": l122 as V2Lesson,
  "l1-23": l123 as V2Lesson,
  "l1-24": l124 as V2Lesson,
  "l2-01": l201 as V2Lesson,
  "l2-02": l202 as V2Lesson,
  "l2-03": l203 as V2Lesson,
  "l2-04": l204 as V2Lesson,
  "l2-05": l205 as V2Lesson,
  "l2-06": l206 as V2Lesson,
  "l2-07": l207 as V2Lesson,
  "l2-08": l208 as V2Lesson,
  "l2-09": l209 as V2Lesson,
  "l2-10": l210 as V2Lesson,
  "l2-11": l211 as V2Lesson,
  "l2-12": l212 as V2Lesson,
  "l2-13": l213 as V2Lesson,
  "l2-14": l214 as V2Lesson,
  "l2-15": l215 as V2Lesson,
  "l2-16": l216 as V2Lesson,
  "l2-17": l217 as V2Lesson,
  "l2-18": l218 as V2Lesson,
  "l2-19": l219 as V2Lesson,
  "l2-20": l220 as V2Lesson,
};

export function v2Lesson(lessonId: string | null | undefined): V2Lesson | null {
  return (lessonId && V2_LESSONS[lessonId]) || null;
}

export function isV2Lesson(lessonId: string | null | undefined) {
  return Boolean(v2Lesson(lessonId));
}
