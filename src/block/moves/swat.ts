/* Slaps the site's name off the page, a letter or two at a time. */
import { $, say } from "../page";
import { type MoveScene, pick } from "./context";

const MAX_SWIPES = 8;

export const swat: MoveScene = async ({ stage, site, signal }) => {
  const title = $("title");
  const size = Math.ceil(site.length / MAX_SWIPES);
  const chunks = Array.from({ length: Math.ceil(site.length / size) }, (_, i) =>
    site.slice(i * size, (i + 1) * size),
  );
  const letters = chunks.map((chunk) => {
    const span = document.createElement("span");
    span.textContent = chunk;
    return span;
  });
  title.replaceChildren(...letters);
  signal.addEventListener("abort", () => (title.textContent = site));

  const { scale } = stage;
  await stage.wait(0.5);
  for (const [i, letter] of letters.entries()) {
    const box = letter.getBoundingClientRect();
    // Her paw lands about 21 art pixels in front of her, 13 above the ground.
    await stage.go({ x: box.left + box.width / 2 - 21 * scale, y: box.bottom + 2 });
    stage.face(1);
    const slap = stage.act("swat");
    setTimeout(() => {
      letter.style.transform = `translate(${160 + Math.random() * 240}px, ${innerHeight}px)
        rotate(${200 + Math.random() * 400}deg)`;
      letter.style.opacity = "0";
    }, 250);
    await slap;
    if (i === 0) stage.bubble.say(pick(["nope.", "bad word.", "not today."]), 1.4);
  }
  await stage.go({ x: stage.position.x, y: stage.world().floor });
  say("", "I have removed it. For your own good.");
  stage.bubble.say("gone.", 2.5);
};
