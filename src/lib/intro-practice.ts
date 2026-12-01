const KEY = "tieulong.intro-practice.v1";

export type PracticeItem = {
  id: string;
  hanzi: string;
  pinyin: string;
  vi: string;
};

function read(): PracticeItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PracticeItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item.id === "string" && typeof item.hanzi === "string");
  } catch {
    return [];
  }
}

function write(items: PracticeItem[]) {
  sessionStorage.setItem(KEY, JSON.stringify(items));
}

export function loadPractice() {
  return read();
}

/** True when this id was not already stored. */
export function addPractice(item: PracticeItem) {
  const items = read();
  if (items.some((row) => row.id === item.id)) return false;
  write([...items, item]);
  return true;
}

export function removePractice(id: string) {
  write(read().filter((item) => item.id !== id));
}

export function clearPractice() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(KEY);
}
