import { localeLookup, type Locale } from "./index";

// Letters only Vietnamese uses; a text node without one has nothing to translate.
const VIETNAMESE = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹàáèéìíòóùúýãõĩũ]/i;
const ATTRIBUTES = ["aria-label", "placeholder", "title", "alt"];
// Target-language content (hanzi, pinyin) and anything a screen marks as not translatable is never
// touched, whatever interface language is chosen: pinyin such as "mang" is also a Vietnamese word.
const SKIP = 'input,textarea,script,style,[contenteditable],[data-no-translate],[translate="no"],.notranslate,[lang|="zh"],.hanzi,.pinyin,[data-pinyin],[data-usage-pinyin]';

let active: Locale = "en";

function swap(value: string) {
  if (!VIETNAMESE.test(value)) return null;
  const core = value.trim();
  // Exact match only: a capitalised name such as "Tiên" must not pick up the lower-case word "tiên".
  const english = localeLookup(active, core, true);
  if (english === undefined || english === core) return null;
  const lead = value.slice(0, value.indexOf(core));
  return lead + english + value.slice(lead.length + core.length);
}

function translateNode(node: Node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const parent = node.parentElement;
    if (!parent || parent.closest(SKIP)) return;
    const next = swap(node.nodeValue ?? "");
    if (next !== null) node.nodeValue = next;
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const element = node as Element;
  if (element.closest(SKIP)) return;
  for (const name of ATTRIBUTES) {
    const value = element.getAttribute(name);
    const next = value ? swap(value) : null;
    if (next !== null) element.setAttribute(name, next);
  }
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  while (walker.nextNode()) {
    const current = walker.currentNode;
    if (current.nodeType === Node.TEXT_NODE) translateNode(current);
    else {
      for (const name of ATTRIBUTES) {
        const value = (current as Element).getAttribute(name);
        const next = value ? swap(value) : null;
        if (next !== null && !(current as Element).closest(SKIP)) (current as Element).setAttribute(name, next);
      }
    }
  }
}

/**
 * Safety net for English: any Vietnamese text a screen renders without text() is swapped for its
 * English line from the same table. Screens should still call text(); this only catches strays.
 */
export function startEnglishDomFallback(root: HTMLElement, locale: Locale = "en") {
  active = locale;
  translateNode(root);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "characterData") translateNode(record.target);
      else if (record.type === "attributes") translateNode(record.target);
      else record.addedNodes.forEach(translateNode);
    }
  });
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTES });
  return () => observer.disconnect();
}
