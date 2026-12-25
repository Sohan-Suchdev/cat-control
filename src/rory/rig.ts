/* Turns a pose into a frame by painting her parts back to front. */
import { wearing } from "./cats";
import type { Pattern } from "./coat";
import { drawEffect } from "./effects";
import { drawHead } from "./face";
import { clamp, mix, type Point } from "./math";
import type { Pose } from "./pose";
import { createFrame, outline, paint, type Frame } from "./raster";
import { chain, curve, reach } from "./shapes";

export function draw(p: Pose): Frame {
  const f = createFrame();
  const { coat } = wearing();
  const { hip, chest, fat } = p;
  const mid: Point = [(hip[0] + chest[0]) / 2, (hip[1] + chest[1]) / 2 + p.arch];
  const sit = p.sit > 0.5;
  const legs = p.legs > 0.5;
  const arm = p.arm > 0.5;
  const both = p.both > 0.5;
  const wrap = p.wrap > 0.5;
  const shoulder: Point = [chest[0] + 1, chest[1] + 2];
  const haunch: Point = [hip[0] - 1, hip[1] + 1];

  const front = (paw: Point, pattern: Pattern, dim: boolean, onTop = false): Point => {
    const bone = 6.6 * p.reach;
    const [elbow, end] = reach(shoulder, [paw[0], Math.min(paw[1], 61) - 1.6], bone, bone, 1);
    const leg = chain(
      [
        [...shoulder, 3.7],
        [...elbow, 3],
        [end[0], end[1], 2.6],
        [end[0] + 1.5, end[1] + 0.3, 2.7],
      ],
      pattern,
      onTop ? 0 : 0.4,
    );
    paint(f, leg, dim);
    return end;
  };

  const hind = (paw: Point, pattern: Pattern, dim: boolean) => {
    const y = Math.min(paw[1], 61) - 1.7;
    if (sit) {
      const folded = chain(
        [
          [haunch[0] + 1.5, haunch[1] - 1, 6.8],
          [haunch[0] + 5, haunch[1] + 2.6, 5.6],
          [paw[0], y, 2.7],
          [paw[0] + 2.6, y + 0.2, 2.6],
        ],
        pattern,
        0.1,
      );
      return paint(f, folded, dim);
    }
    // Thigh, shin, then the long foot: the hock sits behind a planted paw
    // and trails toward the hip on a kicked one.
    const back = clamp((haunch[0] - paw[0]) / 11, 0, 1);
    const dx = haunch[0] - paw[0];
    const dy = haunch[1] - y;
    const length = Math.hypot(dx, dy) || 1;
    const foot: Point = [
      mix(-2.3, (dx / length) * 4.4, back),
      mix(-3.8, (dy / length) * 4.4, back),
    ];
    const [knee, hock] = reach(
      haunch,
      [paw[0] + foot[0], y + foot[1]],
      6.4 * Math.max(1, p.reach),
      6.2 * Math.max(1, p.reach),
      -1,
    );
    const end: Point = [hock[0] - foot[0], hock[1] - foot[1]];
    const leg = chain(
      [
        [...haunch, 5.8],
        [...knee, 4],
        [...hock, 2.4],
        [end[0], end[1], 2.4],
        [end[0] + 1.6, end[1] + 0.3, 2.6],
      ],
      pattern,
      0.42,
    );
    paint(f, leg, dim);
  };

  const tail = () => {
    const points = p.tail.map(([a, b]): Point => [hip[0] + a, hip[1] + b]);
    const radius = (t: number) => 2.5 + Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.8) * 0.75;
    const discs = curve([hip[0] - 4, hip[1] - 1], points, 14, radius);
    paint(f, chain(discs, coat.tail, wrap ? 0 : 0.12));
  };

  let paw: Point | undefined;
  if (legs) {
    if (!both) front(p.ff, coat.frontFar, true);
    hind(p.hf, coat.hindFar, true);
  }
  if (!wrap) tail();
  const trunk = chain(
    [
      [...hip, 7.4 * fat],
      [...mid, 7.3 * fat],
      [...chest, 6.8 * fat],
    ],
    coat.body,
  );
  paint(f, trunk);
  const throat = chain(
    [
      [...chest, 6 * fat],
      [mix(chest[0], p.head[0], 0.7), mix(chest[1], p.head[1], 0.7), 5.2],
    ],
    coat.neck,
    2,
  );
  paint(f, throat);
  if (legs) hind(p.hn, coat.hindNear, false);
  if (legs && !arm) paw = front(p.fn, coat.frontNear, false);
  drawHead(f, p);
  if (legs && both) front(p.ff, coat.frontFar, false, true);
  if (legs && arm) paw = front(p.fn, coat.frontNear, false, true);
  if (wrap) tail();
  outline(f);
  for (const effect of p.fx) drawEffect(f, effect);
  f.paw = paw;
  return f;
}
