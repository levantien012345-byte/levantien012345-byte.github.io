type HanziJson = {
  strokes: string[];
  medians: number[][][];
  radStrokes?: number[];
};

let pack: Record<string, HanziJson> | null = null;

export async function loadHanziChar(char: string): Promise<HanziJson> {
  if (!pack) {
    try {
      const packed = process.env.NEXT_PUBLIC_HANZI_GZ === "1";
      const response = await fetch(packed ? "/hanzi.json.gz" : "/hanzi.json");
      if (!response.ok || !response.body) pack = {};
      else if (packed) {
        const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
        pack = JSON.parse(await new Response(stream).text()) as Record<string, HanziJson>;
      } else pack = (await response.json()) as Record<string, HanziJson>;
    } catch {
      pack = {};
    }
  }
  if (pack[char]) return pack[char];
  const remote = await fetch(`https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodeURIComponent(char)}.json`);
  if (!remote.ok) throw new Error("missing");
  const data = (await remote.json()) as HanziJson;
  pack[char] = data;
  return data;
}
