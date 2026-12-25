/* Rory in the corner of a page: her element, her idle life, dragging and resizing. */
import { createActor } from "../pet/actor";
import { createBrain } from "../pet/brain";
import { createBubble } from "../pet/bubble";
import { createSprite, opaqueBounds } from "../pet/sprite";
import { ANIMS, draw, HEIGHT, poseAt, WIDTH } from "../rory";
import {
  clampScale,
  fromScreen,
  parsePlacement,
  type Placement,
  viewportOf,
  snapScale,
  toScreen,
} from "../shared/position";
import { choose, PICKED_UP, SEARCH_SLAP } from "../shared/dialogue";
import { siteName } from "../shared/blocklist";
import { savePlacement, watch } from "../shared/storage";
import { parseHistory } from "../shared/history";
import { quietMemory } from "../shared/remember";
import { parseState } from "../shared/state";
import { HIT_AT, planPounce } from "./pounce";
import { scatter } from "./scatter";
import { watchSearches } from "./watchSearches";

const GRIP = 12;
/** Frames a second: full rate only while something is moving fast. */
const RATE = { fast: 30, idle: 12, asleep: 6 };

type Drag =
  | { kind: "move"; dx: number; dy: number }
  | { kind: "resize"; x: number; y: number; scale: number };

const now = () => performance.now() / 1000;
const viewport = () => viewportOf(document);

export function createCompanion(initial: Placement) {
  let placement = initial;
  let position = { x: 0, y: 0 };
  let scale = 1;
  let drag: Drag | undefined;
  let landingUntil = 0;
  let pointer: { x: number; y: number } | undefined;
  let hovered = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = now();
  let pounce: { plan: ReturnType<typeof planPounce>; since: number; slap?: () => void } | undefined;

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const brain = createBrain(last);
  const actor = createActor("idle");
  const sprite = createSprite();
  const bubble = createBubble();
  const sitting = opaqueBounds(draw(poseAt("idle", 0)));
  const listeners = new AbortController();

  // A custom tag with every style forced, so page CSS cannot reach or hide her.
  const host = document.createElement("cat-control-pet");
  host.style.cssText = [
    "all:initial",
    "display:block",
    "position:fixed",
    "left:0",
    "top:0",
    "width:0",
    "height:0",
    "z-index:2147483647",
  ]
    .map((rule) => `${rule}!important`)
    .join(";");
  const root = host.attachShadow({ mode: "closed" });

  Object.assign(sprite.canvas.style, {
    position: "fixed",
    pointerEvents: "none",
    touchAction: "none",
    cursor: "grab",
  });
  const grip = document.createElement("div");
  Object.assign(grip.style, {
    position: "fixed",
    display: "none",
    boxSizing: "border-box",
    width: `${GRIP}px`,
    height: `${GRIP}px`,
    background: "#fff",
    border: "2px solid #2a1c22",
    borderRadius: "3px",
  });
  root.append(sprite.canvas, grip, bubble.element);

  const corner = () => ({
    left: placement.corner.endsWith("l"),
    top: placement.corner.startsWith("t"),
  });

  function layout() {
    scale = snapScale(placement.scale, devicePixelRatio);
    sprite.resize(scale);
    if (drag?.kind !== "move" && !pounce) position = toScreen(placement, viewport(), scale);
    sprite.canvas.style.left = `${position.x}px`;
    sprite.canvas.style.top = `${position.y}px`;

    // The grip sits on her far side from the anchored corner, where growing happens.
    const { left, top } = corner();
    const box = actor.face === 1 ? sitting : mirrored(sitting);
    grip.style.left = `${position.x + (left ? box.right * scale : box.left * scale - GRIP)}px`;
    grip.style.top = `${position.y + (top ? box.bottom * scale - GRIP : box.top * scale)}px`;
    grip.style.cursor = left === top ? "nwse-resize" : "nesw-resize";
    bubble.place(position.x + (WIDTH * scale) / 2, position.y + sitting.top * scale);
  }

  const mirrored = (box: typeof sitting) => ({
    ...box,
    left: WIDTH - box.right,
    right: WIDTH - box.left,
  });

  /** Only her own pixels may take the mouse; everything else stays the page's. */
  function hitTest() {
    const inBox =
      pointer !== undefined &&
      pointer.x >= position.x &&
      pointer.x <= position.x + WIDTH * scale &&
      pointer.y >= position.y &&
      pointer.y <= position.y + HEIGHT * scale;
    // The mouse is usually somewhere else entirely: cost the page nothing then.
    const idle = !hovered && !drag && grip.style.display === "none";
    if (!inBox && idle && sprite.canvas.style.pointerEvents === "none") return;
    const touching = Boolean(pointer && sprite.opaqueAt(pointer.x, pointer.y));
    hovered = touching || (hovered && inBox);
    sprite.canvas.style.pointerEvents = touching || drag?.kind === "move" ? "auto" : "none";
    grip.style.display = hovered || drag?.kind === "resize" ? "block" : "none";
  }

  /** Her usual remark, or a true one about today if there is one and she did not just say it. */
  async function chatter(usual: string) {
    const stored = await chrome.storage.local.get(["history", "state", "remembered"]);
    const { session } = parseState(stored.state);
    const memory = quietMemory(parseHistory(stored.history), session, Date.now());
    const fresh = memory !== stored.remembered ? memory : undefined;
    // Only memories are noted, or her small talk would let one be repeated.
    if (fresh) void chrome.storage.local.set({ remembered: fresh });
    bubble.say(fresh ?? usual);
    layout();
  }

  function tick() {
    if (!chrome.runtime?.id) return destroy(); // the extension was reloaded or removed
    const time = now();
    const dt = Math.min(0.2, time - last);
    last = time;

    const { mood, line } = brain.tick(time);
    if (line && !drag && !pounce) void chatter(line);
    if (pounce) pounceStep(time - pounce.since);
    else {
      if (drag?.kind === "move") actor.play("fall");
      else if (time < landingUntil) actor.play("land");
      else actor.play(mood);
      actor.look(position.x + (WIDTH * scale) / 2 < viewport().width / 2 ? 1 : -1);
    }

    // With reduced motion she changes pose but does not animate.
    actor.advance(still.matches ? 1 : dt);
    const frame = draw(still.matches ? poseAt(actor.anim, 0) : actor.pose());
    if (sprite.draw(frame, actor.face) || drag || pounce || line) {
      layout();
      hitTest();
    }

    const quick =
      drag || pounce || actor.turning || actor.anim === "land" || actor.anim === "stretch";
    const rate = quick ? RATE.fast : actor.anim === "sleep" ? RATE.asleep : RATE.idle;
    schedule(still.matches ? 2 : rate);
  }

  function pounceStep(secs: number) {
    const { plan, slap } = pounce!;
    const step = plan.at(secs);
    position = step.position;
    actor.play(step.anim);
    actor.look(plan.face);
    if (slap && secs >= HIT_AT) {
      slap();
      pounce!.slap = undefined;
    }
    if (step.done) {
      pounce = undefined;
      landingUntil = now() + ANIMS.land.secs;
    }
  }

  const unwatchSearches = watchSearches((field, site, slap) => {
    if (drag || pounce) return;
    const box = field.getBoundingClientRect();
    const say = () => {
      bubble.say(choose(SEARCH_SLAP), 2.4);
      layout(); // a still cat would not otherwise move the bubble to her
    };
    wake();
    if (still.matches) {
      slap();
      return say();
    }
    pounce = {
      plan: planPounce(position, box, scale),
      since: now(),
      slap: () => {
        slap();
        scatter(root, box, siteName(site));
        say();
      },
    };
    schedule(RATE.fast);
  });

  function schedule(rate: number) {
    clearTimeout(timer);
    if (!document.hidden) timer = setTimeout(tick, 1000 / rate);
  }

  function wake() {
    brain.activity(now());
  }

  function moveDrag(event: PointerEvent) {
    if (!drag) return;
    if (drag.kind === "move") {
      const view = viewport();
      position = {
        x: Math.max(0, Math.min(event.clientX - drag.dx, view.width - WIDTH * scale)),
        y: Math.max(0, Math.min(event.clientY - drag.dy, view.height - HEIGHT * scale)),
      };
      placement = fromScreen(position.x, position.y, placement.scale, view);
    } else {
      const { left, top } = corner();
      const outward =
        (event.clientX - drag.x) * (left ? 1 : -1) + (event.clientY - drag.y) * (top ? 1 : -1);
      placement = { ...placement, scale: clampScale(drag.scale + outward / (WIDTH + HEIGHT)) };
    }
    layout();
  }

  function endDrag() {
    if (!drag) return;
    if (drag.kind === "move") {
      landingUntil = now() + ANIMS.land.secs;
      bubble.hide();
    }
    drag = undefined;
    sprite.canvas.style.cursor = "grab";
    void savePlacement(placement);
    schedule(RATE.fast);
  }

  function startDrag(element: HTMLElement, begin: (event: PointerEvent) => Drag) {
    element.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || pounce) return;
      event.preventDefault();
      event.stopPropagation();
      element.setPointerCapture(event.pointerId);
      drag = begin(event);
      wake();
      schedule(RATE.fast);
    });
    element.addEventListener("pointermove", moveDrag);
    element.addEventListener("pointerup", endDrag);
    element.addEventListener("lostpointercapture", endDrag);
    element.addEventListener("click", (event) => event.stopPropagation());
  }

  startDrag(sprite.canvas, (event) => {
    bubble.say(PICKED_UP, 1.2);
    sprite.canvas.style.cursor = "grabbing";
    return { kind: "move", dx: event.clientX - position.x, dy: event.clientY - position.y };
  });
  startDrag(grip, (event) => ({
    kind: "resize",
    x: event.clientX,
    y: event.clientY,
    scale: placement.scale,
  }));

  const options = { capture: true, passive: true, signal: listeners.signal };
  addEventListener(
    "pointermove",
    (event) => {
      pointer = { x: event.clientX, y: event.clientY };
      wake();
      hitTest();
    },
    options,
  );
  document.documentElement.addEventListener(
    "pointerleave",
    () => {
      pointer = undefined;
      hitTest();
    },
    { signal: listeners.signal },
  );
  for (const type of ["pointerdown", "keydown", "scroll"]) addEventListener(type, wake, options);
  addEventListener("resize", layout, { signal: listeners.signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) return clearTimeout(timer);
      last = now();
      wake();
      schedule(RATE.fast);
    },
    { signal: listeners.signal },
  );
  const unwatch = watch("placement", (value) => {
    if (drag) return;
    placement = parsePlacement(value);
    layout();
  });

  function destroy() {
    clearTimeout(timer);
    listeners.abort();
    host.remove();
    bubble.hide();
    unwatchSearches();
    if (chrome.runtime?.id) unwatch();
  }

  document.documentElement.append(host);
  tick();
  return { destroy };
}
