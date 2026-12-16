#!/usr/bin/env python3
"""Word timings for karaoke highlighting (free, edge-tts WordBoundary events).

usage: python3 scripts/build-word-timings.py l1-01 [l1-02 ...]
For every dialogue line, word and example sentence of the given v2 lessons, records the clip again
(normal +0% and slow -40%, same voice/pitch as scripts/build-v2-audio.mjs), encodes it with the same
filter as scripts/lib/clip-encode.mjs, and writes the timings next to the audio:
  public/audio/<id>.json, public/audio/slow/<id>.json
  { "v": 1, "d": <clip ms>, "w": [[charStart, charEnd, startMs, endMs], ...] }
charStart/charEnd index the text's code points; times are in the shipped clip (after the silence trim).
Recording the mp3 and its timings in one run keeps them in sync.
"""
import asyncio, hashlib, json, os, re, subprocess, sys, tempfile
import edge_tts

ROOT = os.getcwd()
PAD = 0.1
TRIM = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0"
FILTER = ",".join([TRIM, "areverse", TRIM, "areverse", "adelay=100:all=1", "apad=pad_dur=0.1"])

def clip_id(text):
    return hashlib.sha256(text.encode("utf8")).hexdigest()[:16]

def lead_seconds(path):
    # Same detector as the encoder's leading trim: first point above -50 dB.
    out = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "silencedetect=noise=-50dB:d=0.01", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.search(r"silence_start: (-?[\d.]+)[\s\S]*?silence_end: ([\d.]+)", out)
    if m and float(m.group(1)) <= 0.001: return float(m.group(2))
    return 0.0

def duration_ms(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path], capture_output=True, text=True).stdout
    return round(float(out.strip()) * 1000)

def align(text, events):
    """Map boundary texts onto code-point ranges of text, in order."""
    chars = list(text)
    pos = 0
    spans = []
    for ev in events:
        word = ev["text"].strip()
        if not word: continue
        joined = "".join(chars)
        at = joined.find(word, pos)
        if at < 0: continue
        start = len(list(joined[:at]))
        end = start + len(list(word))
        spans.append([start, end, ev["start"], ev["end"]])
        pos = at + len(word)
    return spans

async def record(text, voice, pitch, rate, dest_mp3):
    comm = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")
    events = []
    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as raw:
        async for chunk in comm.stream():
            if chunk["type"] == "audio": raw.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                events.append({"text": chunk["text"], "start": chunk["offset"] / 10000, "end": (chunk["offset"] + chunk["duration"]) / 10000})
        raw_path = raw.name
    try:
        lead = lead_seconds(raw_path) * 1000
        subprocess.run(["ffmpeg", "-y", "-loglevel", "quiet", "-i", raw_path, "-af", FILTER, "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "80k", dest_mp3], check=True)
    finally:
        os.unlink(raw_path)
    d = duration_ms(dest_mp3)
    # The encoder cuts the leading silence and puts back 0.1 s, so speech starts at 100 ms in the clip.
    # Anchor the first boundary there (edge-tts offsets carry their own lead-in); fall back to the measured lead.
    shift = PAD * 1000 - (events[0]["start"] if events else lead)
    for ev in events:
        ev["start"] = max(0, round(ev["start"] + shift)); ev["end"] = min(d, round(ev["end"] + shift))
    spans = align(text, events)
    with open(dest_mp3[:-4] + ".json", "w", encoding="utf8") as f:
        json.dump({"v": 1, "d": d, "w": spans}, f, ensure_ascii=False, separators=(",", ":"))
    return len(spans)

async def main(ids):
    jobs = {}
    for lid in ids:
        lesson = json.load(open(os.path.join(ROOT, "scripts/course-src/v2", lid + ".json"), encoding="utf8"))
        cast = {c["name"]: c for c in lesson["characters"]}
        for line in lesson["lines"]:
            who = cast[line["speaker"]]
            jobs.setdefault(line["hanzi"], (who["voice"], who.get("pitch") or "+0Hz"))
        for w in lesson["words"]:
            jobs.setdefault(w["hanzi"], ("zh-CN-XiaoxiaoNeural", "+0Hz"))
            jobs.setdefault(w["example"]["hanzi"], ("zh-CN-XiaoxiaoNeural", "+0Hz"))
    for text, (voice, pitch) in jobs.items():
        for rate, folder in (("+0%", "public/audio"), ("-40%", "public/audio/slow")):
            dest = os.path.join(ROOT, folder, clip_id(text) + ".mp3")
            for attempt in range(4):
                try:
                    n = await record(text, voice, pitch, rate, dest); break
                except Exception as e:
                    if attempt == 3: raise
                    await asyncio.sleep(2 * (attempt + 1))
            print(rate, text, n, flush=True)

asyncio.run(main(sys.argv[1:]))
