/* The site's letters, knocked out of the box. */
export function scatter(root: ParentNode, field: DOMRect, word: string) {
  [...word].forEach((letter, i) => {
    const span = document.createElement("span");
    span.textContent = letter;
    span.style.cssText = `position:fixed;left:${field.left + 8 + i * 11}px;top:${field.top}px;
      font:700 18px ui-monospace,monospace;color:#b9561b;pointer-events:none;z-index:3`;
    root.append(span);
    const x = 40 + Math.random() * 160;
    const turn = 360 * (Math.random() - 0.5);
    span.animate([{}, { transform: `translate(${x}px, 220px) rotate(${turn}deg)`, opacity: 0 }], {
      duration: 900,
      easing: "cubic-bezier(.3,-.6,.8,.8)",
      fill: "forwards",
    }).onfinish = () => span.remove();
  });
}
