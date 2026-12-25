/* Finds everything on a page that can be knocked off: each visible letter and picture.
   Chrome copies this one function into the page, so it must not use anything outside itself.
   It never reads what has been typed. */
import type { Bit, Bits, Letter } from "../shared/messages";

export async function scanPage(max: number): Promise<Bits> {
  const width = innerWidth;
  const height = innerHeight;
  const letters: Letter[] = [];
  const blocks: Bit[] = [];
  // Rory is not part of the page, and must not be in its picture.
  document
    .querySelectorAll<HTMLElement>("cat-control-pet")
    .forEach((pet) => pet.style.setProperty("visibility", "hidden", "important"));

  const onScreen = (r: DOMRect) =>
    r.width > 1 && r.height > 1 && r.bottom > 0 && r.right > 0 && r.top < height && r.left < width;
  const shown = (e: Element) =>
    e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const centre = (r: DOMRect): Bit => ({
    x: r.x + r.width / 2,
    y: r.y + r.height / 2,
    w: r.width,
    h: r.height,
  });

  const roots: (Document | ShadowRoot)[] = [document];
  for (let i = 0; i < roots.length; i++)
    for (const e of roots[i].querySelectorAll("*")) {
      if (e.shadowRoot) roots.push(e.shadowRoot);
      const picture =
        /^(IMG|VIDEO|CANVAS|IFRAME|SVG|PICTURE|INPUT|TEXTAREA)$/.test(e.tagName.toUpperCase()) ||
        getComputedStyle(e).backgroundImage.startsWith("url");
      if (!picture) continue;
      const r = e.getBoundingClientRect();
      const small = r.width * r.height < width * height * 0.5;
      if (!onScreen(r) || r.width < 14 || r.height < 14 || !small || !shown(e)) continue;
      const bit = centre(r);
      if (!blocks.some((b) => Math.abs(b.x - bit.x) < 3 && Math.abs(b.y - bit.y) < 3))
        blocks.push(bit);
    }

  const inBlock = (l: Bit) =>
    blocks.some((b) => Math.abs(l.x - b.x) < b.w / 2 && Math.abs(l.y - b.y) < b.h / 2);
  const range = document.createRange();

  const readText = (node: Text) => {
    const parent = node.parentElement;
    const text = node.data;
    if (!text.trim() || !parent || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(parent.tagName))
      return;
    if (parent.isContentEditable) return;
    range.selectNodeContents(node);
    if (!onScreen(range.getBoundingClientRect()) || !shown(parent)) return;
    const s = getComputedStyle(parent);
    const font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    for (let i = 0; i < text.length && letters.length < max; i++) {
      if (!text[i].trim()) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      if (!onScreen(r)) continue;
      const letter = { ch: text[i], font, ...centre(r) };
      if (!inBlock(letter)) letters.push(letter);
    }
  };

  for (const root of roots) {
    const from = "body" in root && root.body ? root.body : root;
    const walker = document.createTreeWalker(from, NodeFilter.SHOW_TEXT);
    while (letters.length < max && walker.nextNode()) readText(walker.currentNode as Text);
  }
  // Two frames, so the screen has caught up with her leaving before the picture is taken.
  // A tab that has been hidden draws no frames, so do not wait for them for ever.
  await new Promise((done) => {
    requestAnimationFrame(() => requestAnimationFrame(done));
    setTimeout(done, 100);
  });
  return { letters, blocks, width, height };
}

/** Brings her back, in case the page is not blocked after all. Also copied into the page. */
export function showPet() {
  document
    .querySelectorAll<HTMLElement>("cat-control-pet")
    .forEach((pet) => pet.style.removeProperty("visibility"));
}
