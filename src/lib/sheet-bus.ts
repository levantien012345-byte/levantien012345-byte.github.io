/** App-wide "a sheet opened / closed" signal (word sheet, Breakdown, Analyze sentence). The story screen listens. */
type Listener = (open: boolean) => void;
const listeners = new Set<Listener>();

export function onSheet(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function sheetOpened() {
  for (const listener of [...listeners]) listener(true);
}

export function sheetClosed() {
  for (const listener of [...listeners]) listener(false);
}
