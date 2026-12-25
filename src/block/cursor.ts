/* The stand-in pointer she can steal. */
const ART = [
  "kk..........",
  "kwk.........",
  "kwwk........",
  "kwwwk.......",
  "kwwwwk......",
  "kwwwwwk.....",
  "kwwwwwwk....",
  "kwwwwwwwk...",
  "kwwwwwwwwk..",
  "kwwwwwkkkkk.",
  "kwwkwwk.....",
  "kwk.kwwk....",
  "kk..kwwk....",
  ".....kk.....",
];
const PIXEL = 1.6;

export function createFakeCursor(layer: HTMLElement) {
  const canvas = document.createElement("canvas");
  canvas.width = ART[0].length;
  canvas.height = ART.length;
  const context = canvas.getContext("2d")!;
  ART.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === ".") return;
      context.fillStyle = c === "k" ? "#111" : "#fff";
      context.fillRect(x, y, 1, 1);
    }),
  );
  Object.assign(canvas.style, {
    position: "fixed",
    width: `${canvas.width * PIXEL}px`,
    imageRendering: "pixelated",
    transformOrigin: "0 0",
    display: "none",
  });
  layer.append(canvas);

  return {
    show(x: number, y: number, angle = 0) {
      canvas.style.display = "block";
      canvas.style.left = `${x}px`;
      canvas.style.top = `${y}px`;
      canvas.style.transform = `rotate(${angle}rad)`;
    },
    hide() {
      canvas.style.display = "none";
    },
  };
}
