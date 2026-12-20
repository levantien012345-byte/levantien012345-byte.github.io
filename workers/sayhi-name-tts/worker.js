// sayhi-name-tts: tiny proxy that returns an MP3 of the learner's name for the Beginner Foundation Intro (Step 3).
// GET /?text=<name>&lang=<bcp47|locale>  ->  audio/mpeg
const LANGS = {
  vi: "vi", en: "en", zh: "zh-CN", "zh-cn": "zh-CN", "zh-hans": "zh-CN", th: "th", ja: "ja", ko: "ko",
  id: "id", ms: "ms", tl: "tl", fil: "tl", km: "km", lo: "lo", es: "es", fr: "fr", de: "de",
  pt: "pt", it: "it", ru: "ru", ar: "ar", tr: "tr", pl: "pl", hi: "hi",
};
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "*",
};
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

function cleanText(raw) {
  return (raw || "").replace(/\s+/g, " ").trim().slice(0, 30).trim();
}
function pickLang(raw, text) {
  if (/[\u3400-\u9fff]/.test(text)) return "zh-CN";
  const l = (raw || "").trim().toLowerCase().replace("_", "-");
  return LANGS[l] || LANGS[l.split("-")[0]] || "en";
}
function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (request.method !== "GET" && request.method !== "HEAD") return json(405, { error: "method not allowed" });
    const url = new URL(request.url);
    const text = cleanText(url.searchParams.get("text") || url.searchParams.get("name"));
    if (!text) return json(400, { error: "missing text" });
    const lang = pickLang(url.searchParams.get("lang"), text);

    const cacheKey = new Request(`https://sayhi-name-tts.cache/v1?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(text)}`, { method: "GET" });
    const cache = caches.default;
    const hit = await cache.match(cacheKey);
    if (hit) {
      const res = new Response(request.method === "HEAD" ? null : hit.body, hit);
      res.headers.set("X-Name-TTS-Cache", "HIT");
      return res;
    }

    const upstream = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text)}`;
    let audio;
    try {
      const r = await fetch(upstream, { headers: { "User-Agent": UA, Referer: "https://translate.google.com/" } });
      if (!r.ok) return json(502, { error: "tts upstream " + r.status });
      audio = await r.arrayBuffer();
    } catch (e) {
      return json(502, { error: "tts upstream failed" });
    }
    if (!audio || audio.byteLength < 500) return json(502, { error: "empty audio" });

    const res = new Response(audio, {
      status: 200,
      headers: {
        ...CORS,
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=2592000",
        "X-Name-TTS-Cache": "MISS",
      },
    });
    ctx.waitUntil(cache.put(cacheKey, res.clone()));
    if (request.method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
    return res;
  },
};
