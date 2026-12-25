/* Her speech bubble. Text is only ever set with textContent. */
const STYLE: Partial<CSSStyleDeclaration> = {
  position: "fixed",
  display: "none",
  boxSizing: "border-box",
  maxWidth: "240px",
  width: "max-content",
  padding: "5px 10px",
  background: "#fff",
  color: "#2a1c22",
  border: "2px solid #2a1c22",
  borderRadius: "10px",
  font: "700 14px/1.35 ui-monospace, Consolas, monospace",
  textAlign: "center",
  pointerEvents: "none",
};

export function createBubble() {
  const element = document.createElement("div");
  element.setAttribute("role", "status");
  Object.assign(element.style, STYLE);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const hide = () => {
    clearTimeout(timer);
    element.style.display = "none";
  };

  return {
    element,
    hide,
    say(text: string, secs = 2.6) {
      clearTimeout(timer);
      element.textContent = text;
      element.style.display = "block";
      timer = setTimeout(hide, secs * 1000);
    },
    /** Centres the bubble above a point, kept inside the window. */
    place(x: number, y: number) {
      if (element.style.display === "none") return;
      const { offsetWidth: w, offsetHeight: h } = element;
      const clampTo = (v: number, max: number) => Math.max(4, Math.min(v, max - 4));
      element.style.left = `${clampTo(x - w / 2, window.innerWidth - w)}px`;
      element.style.top = `${clampTo(y - h, window.innerHeight - h)}px`;
    },
  };
}
