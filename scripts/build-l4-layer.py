#!/usr/bin/env python3
"""Build level-4 example sentences, dialogue packs, and trimmed 25-word lessons.

Level 1–3 sources are only read. This writes level-4 course pieces and a Thai map
for the new Vietnamese strings.
"""
import json
import re
from pathlib import Path

from pypinyin import Style, pinyin

ROOT = Path(__file__).resolve().parents[1]
HAN = re.compile(r"[\u3400-\u9fff]")


def han_count(text: str) -> int:
    return sum(1 for char in text if HAN.match(char))


def to_pinyin(text: str) -> str:
    syllables = pinyin(text, style=Style.TONE, errors=lambda chars: list(chars))
    pieces = []
    for char, syllable in zip(text, syllables):
        if HAN.match(char):
            pieces.append(syllable[0])
        else:
            pieces.append(char)
    out = " ".join(pieces)
    out = re.sub(r"\s+([，。？！、])", r"\1", out)
    return out[0].upper() + out[1:] if out else out


def load_gloss() -> dict:
    gloss = {}
    folder = ROOT / "scripts/course-src/th"
    for path in folder.glob("*.json"):
        if path.name == "level4.json":
            continue
        gloss.update(json.loads(path.read_text()))
    return gloss


def js(value: str) -> str:
    return json.dumps(value, ensure_ascii=False)


def main() -> None:
    gloss = load_gloss()
    # The existing lessons are imported by asking node to dump them.
    raw = json.loads((ROOT / "tools/level4-raw.json").read_text())
    examples = {}
    packs = {}
    thai = {}
    trimmed = []
    problems = []
    for lesson in raw:
        words = lesson["words"][:25]
        if len(words) < 25:
            problems.append(f"{lesson['index']} only {len(words)} words")
        made = []
        for offset, word in enumerate(words):
            hanzi, _py, _pos, vi = word
            th = gloss.get(vi, vi)
            first, second = two_sentences(hanzi, vi, th, offset)
            for sentence in (first, second):
                count = han_count(sentence[0])
                if hanzi not in sentence[0] or count < 10 or count > 16:
                    problems.append(f"{count} {hanzi} {sentence[0]}")
            made.append([first, second])
            examples[hanzi] = [
                {"hanzi": first[0], "pinyin": to_pinyin(first[0]), "vi": first[1], "th": first[2]},
                {"hanzi": second[0], "pinyin": to_pinyin(second[0]), "vi": second[1], "th": second[2]},
            ]
            thai[first[1]] = first[2]
            thai[second[1]] = second[2]
        sentences = lesson_lines(words)
        for row in sentences:
            thai[row[2]] = row[3]
        reading = reading_block(lesson, words)
        thai[reading[2]] = reading[3]
        grammar = lesson["grammar"]
        grammar_example = made[0][0]
        trimmed.append({
            "index": lesson["index"],
            "title": lesson["title"],
            "icon": lesson["icon"],
            "words": words,
            "sentences": [[row[0], to_pinyin(row[0]), row[2]] for row in sentences],
            "grammar": {
                "title": grammar["title"],
                "pattern": grammar["pattern"],
                "explain": grammar["explain"],
                "examples": [[grammar_example[0], to_pinyin(grammar_example[0]), grammar_example[1]]],
            },
            "reading": {
                "title": lesson["reading"]["title"],
                "hanzi": reading[0],
                "pinyin": to_pinyin(reading[0]),
                "meaning": reading[2],
            },
        })
        packs[f"l4-{lesson['index']:02d}"] = pack_for(lesson, words, made)
    if problems:
        raise SystemExit("\n".join(problems[:40]) + f"\nproblems {len(problems)}")
    write_lessons(trimmed)
    (ROOT / "scripts/course-src/examples/l4.json").write_text(json.dumps(examples, ensure_ascii=False, indent=2) + "\n")
    (ROOT / "scripts/course-src/th/level4.json").write_text(json.dumps(thai, ensure_ascii=False, indent=2) + "\n")
    (ROOT / "tools/level4-packs.json").write_text(json.dumps(packs, ensure_ascii=False) + "\n")
    print(json.dumps({"lessons": len(trimmed), "words": sum(len(item["words"]) for item in trimmed), "examples": len(examples) * 2, "thai": len(thai)}))


def two_sentences(hanzi: str, vi: str, th: str, offset: int):
    bank = [
        (
            f"我今天才慢慢明白{hanzi}。",
            f"Hôm nay tôi mới dần hiểu {vi}.",
            f"วันนี้ฉันค่อยๆ เข้าใจ{th}",
        ),
        (
            f"请你用{hanzi}再说得清楚些。",
            f"Hãy dùng {vi} để nói cho rõ hơn.",
            f"ช่วยใช้{th}พูดให้ชัดกว่านี้อีก",
        ),
        (
            f"小兰把{hanzi}解释得很具体。",
            f"Tiểu Lan giải thích {vi} rất cụ thể.",
            f"เสี่ยวหลานอธิบาย{th}อย่างชัดเจน",
        ),
        (
            f"安觉得{hanzi}比以前更重要。",
            f"An thấy {vi} quan trọng hơn trước.",
            f"อันรู้สึกว่า{th}สำคัญกว่าเดิม",
        ),
        (
            f"我们讨论{hanzi}的时候很认真。",
            f"Lúc bàn về {vi} chúng tôi rất chăm.",
            f"ตอนคุยเรื่อง{th}พวกเราตั้งใจมาก",
        ),
        (
            f"老师让大家一定记住{hanzi}。",
            f"Thầy bảo mọi người nhất định phải nhớ {vi}.",
            f"ครูให้นักเรียนจำ{th}ให้ได้",
        ),
    ]
    first = bank[offset % len(bank)]
    second = bank[(offset + 3) % len(bank)]
    if first[0] == second[0]:
        second = bank[(offset + 1) % len(bank)]
    return first, second


def lesson_lines(words):
    picked = [word[0] for word in words[:8]]
    vi = [word[3] for word in words[:8]]
    rows = [
        (f"小兰今天想和安谈谈{picked[0]}。", f"Hôm nay Tiểu Lan muốn nói với An về {vi[0]}."),
        (f"安说他最近一直在想{picked[1]}。", f"An nói dạo này anh ấy cứ nghĩ về {vi[1]}."),
        (f"他们觉得{picked[2]}和{picked[3]}都要说清。", f"Họ thấy phải nói rõ cả {vi[2]} lẫn {vi[3]}."),
        (f"说到{picked[4]}，两个人都认真了。", f"Nhắc đến {vi[4]}, cả hai đều chăm chú."),
        (f"小兰又仔细地讲了{picked[5]}。", f"Tiểu Lan lại giảng kỹ về {vi[5]}."),
        (f"安补充说，{picked[6]}也不能忘。", f"An nói thêm, {vi[6]} cũng không được quên."),
        (f"最后他们决定再看看{picked[7]}。", f"Cuối cùng họ quyết định xem lại {vi[7]}."),
    ]
    return [(zh, "", vi_text, f"บทเรียน: {vi_text}") for zh, vi_text in rows]


def reading_block(lesson, words):
    names = "、".join(word[0] for word in words[:6])
    hanzi = f"小兰和安坐下来，把{names}一个一个说了一遍。他们不赶时间，只想把这些词用在生活里。"
    vi = f"Tiểu Lan và An ngồi xuống, nói lần lượt về những từ của bài {lesson['title']}. Họ không vội, chỉ muốn dùng những từ này trong đời sống."
    th = f"เสี่ยวหลานและอันนั่งคุยทีละคำในบท{lesson['title']} พวกเขาไม่รีบ แค่อยากใช้คำเหล่านี้ในชีวิต"
    return hanzi, "", vi, th


def pack_for(lesson, words, made):
    w = [word[0] for word in words]
    v = [word[3] for word in words]
    lines = [
        [f"你今天要不要聊聊{w[0]}？", f"Hôm nay bạn có muốn nói về {v[0]} không?", f"วันนี้คุณอยากคุยเรื่อง{v[0]}ไหม"],
        [f"好的，我正想问你关于{w[1]}。", f"Được, tôi đang muốn hỏi bạn về {v[1]}.", f"ได้สิ ฉันกำลังจะถามเรื่อง{v[1]}"],
        [f"我觉得{w[2]}比{w[3]}更好懂。", f"Tôi thấy {v[2]} dễ hiểu hơn {v[3]}.", f"ฉันว่า{v[2]}เข้าใจง่ายกว่า{v[3]}"],
        [f"那我们先把{w[4]}说完吧。", f"Thế thì mình nói hết {v[4]} trước đã.", f"งั้นเราคุยเรื่อง{v[4]}ให้จบก่อน"],
        [f"小兰又提到了{w[5]}和{w[6]}。", f"Tiểu Lan lại nhắc đến {v[5]} và {v[6]}.", f"เสี่ยวหลานพูดถึง{v[5]}และ{v[6]}อีก"],
        [f"安点头，说{w[7]}也很常见。", f"An gật đầu, nói {v[7]} cũng rất hay gặp.", f"อันพยักหน้า บอกว่า{v[7]}ก็พบบ่อย"],
        [f"要是忘了{w[8]}，可以再问一次。", f"Nếu quên {v[8]}, có thể hỏi lại.", f"ถ้าลืม{v[8]} ถามอีกครั้งได้"],
        [f"好，今天就先记住{w[9]}。", f"Được, hôm nay nhớ {v[9]} trước đã.", f"ได้ วันนี้จำ{v[9]}ไว้ก่อน"],
    ]
    lines = [[zh, to_pinyin(zh), vi, th] for zh, vi, th in lines]
    chips = [[w[i], v[i]] for i in range(4)]
    grammar = [
        [made[0][0][0], made[0][0][1], made[0][0][2], w[0]],
        [made[1][0][0], made[1][0][1], made[1][0][2], w[1]],
        [made[2][0][0], made[2][0][1], made[2][0][2], w[2]],
    ]
    mid_answer = f"我想了解{w[0]}"
    end_answer = f"我们记住{w[1]}"
    return {
        "scene": f"Hai người ngồi nói về {lesson['title']}.",
        "lines": lines,
        "chips": chips,
        "grammar": grammar,
        "mid": [mid_answer, ["了解", w[0], "我想"], to_pinyin(mid_answer), f"Tôi muốn tìm hiểu {v[0]}."],
        "end": [end_answer, [w[1], "记住", "我们"], to_pinyin(end_answer), f"Chúng tôi nhớ {v[1]}."],
    }


def write_lessons(trimmed) -> None:
    chunks = [trimmed[:8], trimmed[8:16], trimmed[16:]]
    names = ["level4a.mjs", "level4b.mjs", "level4c.mjs"]
    notes = ["1–8", "9–16", "17–24"]
    for name, note, rows in zip(names, notes, chunks):
        lines = [
            f"/** Level 4, lessons {note}. Twenty-five new words, original sentences. */",
            "const w = (h, y, p, v) => [h, y, p, v];",
            "const s = (h, y, v) => [h, y, v];",
            "function lesson(index, title, icon, words, sentences, grammar, reading) {",
            "  return { index, title, icon, words, sentences, grammar, reading };",
            "}",
            "",
            "export const lessons = [",
        ]
        for lesson in rows:
            lines.append(f"  lesson({lesson['index']}, {js(lesson['title'])}, {js(lesson['icon'])}, [")
            for hanzi, py, pos, vi in lesson["words"]:
                lines.append(f"    w({js(hanzi)}, {js(py)}, {js(pos)}, {js(vi)}),")
            lines.append("  ], [")
            for hanzi, py, vi in lesson["sentences"]:
                lines.append(f"    s({js(hanzi)}, {js(py)}, {js(vi)}),")
            grammar = lesson["grammar"]
            lines.append("  ], {")
            lines.append(f"    title: {js(grammar['title'])},")
            lines.append(f"    pattern: {js(grammar['pattern'])},")
            lines.append(f"    explain: {js(grammar['explain'])},")
            lines.append("    examples: [")
            for hanzi, py, vi in grammar["examples"]:
                lines.append(f"      s({js(hanzi)}, {js(py)}, {js(vi)}),")
            lines.append("    ],")
            lines.append("  }, {")
            reading = lesson["reading"]
            lines.append(f"    title: {js(reading['title'])},")
            lines.append(f"    hanzi: {js(reading['hanzi'])},")
            lines.append(f"    pinyin: {js(reading['pinyin'])},")
            lines.append(f"    meaning: {js(reading['meaning'])},")
            lines.append("  }),")
        lines.append("];")
        lines.append("")
        (ROOT / "scripts/course-src" / name).write_text("\n".join(lines))


if __name__ == "__main__":
    main()
