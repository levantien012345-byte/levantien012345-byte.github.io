/** Place the level 1 word card under the tapped word, clear of the sentence and the browser toolbar. */

export type Level1PopoverBox = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

export function placeLevel1Popover(input: {
  wordTop: number;
  wordBottom: number;
  wordLeft: number;
  sentenceTop: number;
  sentenceBottom: number;
  viewportWidth: number;
  viewportHeight: number;
  layoutHeight: number;
  offsetTop: number;
  safeTop: number;
  safeBottom: number;
}): Level1PopoverBox {
  const gap = 8;
  const width = Math.min(248, Math.max(160, input.viewportWidth - 16));
  const chrome = Math.max(0, input.layoutHeight - input.offsetTop - input.viewportHeight);
  const bottom = input.viewportHeight - input.safeBottom - chrome;
  const topLimit = input.safeTop;
  const anchorTop = Math.min(input.wordTop, input.sentenceTop);
  const anchorBottom = Math.max(input.wordBottom, input.sentenceBottom);
  const roomBelow = bottom - (anchorBottom + gap);
  const roomAbove = anchorTop - gap - topLimit;
  const left = Math.min(Math.max(8, input.wordLeft), Math.max(8, input.viewportWidth - width - 8));
  if (roomBelow >= 168 || roomBelow >= roomAbove) {
    return { top: anchorBottom + gap, left, width, maxHeight: Math.max(120, Math.min(280, roomBelow)) };
  }
  const maxHeight = Math.max(120, Math.min(280, roomAbove));
  return { top: Math.max(topLimit, anchorTop - gap - maxHeight), left, width, maxHeight };
}
