/* Claws the page into ribbons. */
import { $ } from "../page";
import type { MoveScene } from "./context";

const STRIPS = 7;
const SLASHES = 6;

export const shred: MoveScene = async ({ stage, layer, signal }) => {
  const view = $("window");
  const box = view.getBoundingClientRect();
  const { scale } = stage;
  const added: HTMLElement[] = [];
  const tidy = () => {
    added.forEach((element) => element.remove());
    view.style.visibility = "";
  };
  signal.addEventListener("abort", tidy);

  await stage.go({ x: box.left + box.width / 2 - 30 * scale, y: stage.world().floor });
  stage.bubble.say("skrrt", 1.2);
  stage.face(1);
  const scratching = stage.act("scratch", 2.1);
  for (let i = 0; i < SLASHES; i++) {
    const slash = document.createElement("div");
    slash.className = "slash";
    slash.style.left = `${box.left + (box.width * (i + 0.6)) / SLASHES}px`;
    slash.style.top = `${box.top}px`;
    slash.style.height = `${box.height}px`;
    slash.style.animationDelay = `${i * 0.28}s`;
    layer.prepend(slash);
    added.push(slash);
  }
  await scratching;

  for (let i = 0; i < STRIPS; i++) {
    const strip = view.cloneNode(true) as HTMLElement;
    strip.removeAttribute("id");
    strip.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
    strip.setAttribute("aria-hidden", "true");
    strip.classList.add("strip");
    Object.assign(strip.style, {
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
      clipPath: `inset(0 ${100 - ((i + 1) * 100) / STRIPS}% 0 ${(i * 100) / STRIPS}%)`,
      transitionDelay: `${Math.random() * 0.35}s`,
    });
    layer.prepend(strip);
    added.push(strip);
  }
  view.style.visibility = "hidden";
  layer.querySelectorAll(".slash").forEach((slash) => slash.remove());
  await stage.wait(0.1);
  for (const strip of layer.querySelectorAll<HTMLElement>(".strip"))
    strip.style.transform = `translateY(${innerHeight}px) rotate(${Math.random() * 24 - 12}deg)`;
  await stage.wait(1.5);
  stage.bubble.say("it was like that when I got here.", 2.6);
  await stage.act("idle", 2);
  tidy();
};
