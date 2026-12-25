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

export function drawCursor(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle = 0,
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  ART.forEach((row, j) =>
    [...row].forEach((pixel, i) => {
      if (pixel === ".") return;
      c.fillStyle = pixel === "k" ? "#111" : "#fff";
      c.fillRect(i * size, j * size, size + 0.4, size + 0.4);
    }),
  );
  c.restore();
}
