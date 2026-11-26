type HanziJson = {
  strokes: string[];
  medians: number[][][];
  radStrokes?: number[];
};

let pack: Record<string, HanziJson> | null = null;

export async function loadHanziChar(char: string): Promise<HanziJson> {
  if (!pack) {
    try {
      const response = await fetch("/hanzi.json");
      pack = response.ok ? ((await response.json()) as Record<string, HanziJson>) : {};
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
