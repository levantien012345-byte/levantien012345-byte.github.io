/**
 * Android back (and browser back) closes the top sheet instead of leaving the screen.
 * Each open sheet adds one history entry that copies the current state (Next.js keeps its router data in it);
 * the back button pops it and we close the newest sheet. A sheet closed another way (X, tap outside, swipe)
 * removes one entry again with history.back(), which we then ignore.
 */
type Layer = { id: number; close: () => void };
const layers: Layer[] = [];
let skip = 0;
let seq = 0;
let listening = false;

function onPop() {
  if (skip > 0) {
    skip -= 1;
    return;
  }
  const top = layers.pop();
  top?.close();
}

/** Register an open sheet. Returns dismiss(): call it when the sheet closed by any means other than back. */
export function pushBackLayer(close: () => void) {
  if (typeof window === "undefined") return () => undefined;
  if (!listening) {
    window.addEventListener("popstate", onPop);
    listening = true;
  }
  const id = ++seq;
  layers.push({ id, close });
  try {
    window.history.pushState({ ...(window.history.state ?? {}), __sheet: id }, "", window.location.href);
  } catch {
    // History not available (old WebView): the sheet still closes with X or a tap outside.
  }
  return () => {
    const at = layers.findIndex((layer) => layer.id === id);
    if (at < 0) return;
    layers.splice(at, 1);
    skip += 1;
    window.history.back();
  };
}

/** Tests only. */
export function backLayerCount() {
  return layers.length;
}
