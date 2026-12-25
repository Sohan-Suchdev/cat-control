import { build, context } from "esbuild";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";

const watching = process.argv.includes("--watch");

/** The pixel font is bundled, so the extension never asks the network for anything. */
const FONT = "node_modules/@fontsource/pixelify-sans/files/pixelify-sans-latin";

async function copyStatic() {
  await cp("static", "dist", { recursive: true });
  await mkdir("dist/fonts", { recursive: true });
  for (const weight of [500, 700])
    await cp(`${FONT}-${weight}-normal.woff2`, `dist/fonts/pixelify-${weight}.woff2`);
  // The font's licence has to travel with it.
  await cp("node_modules/@fontsource/pixelify-sans/LICENSE", "dist/fonts/LICENSE.txt");
}

/** The icon renderer is TypeScript and shares the rig, so bundle it in memory and run it. */
async function writeIcons() {
  const { outputFiles } = await build({
    entryPoints: ["scripts/icons.ts"],
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
  });
  const source = Buffer.from(outputFiles[0].text).toString("base64");
  const { ICON_SIZES, iconPixels, png } = await import(`data:text/javascript;base64,${source}`);
  await mkdir("dist/icons");
  for (const size of ICON_SIZES)
    await writeFile(`dist/icons/${size}.png`, png(size, iconPixels(size)));
}

const bundle = await context({
  entryPoints: {
    content: "src/content/index.ts",
    hide: "src/hide/content.ts",
    worker: "src/background/worker.ts",
    popup: "src/popup/popup.ts",
    block: "src/block/main.ts",
    newtab: "src/newtab/main.ts",
    stats: "src/stats/main.ts",
  },
  outdir: "dist",
  bundle: true,
  format: "iife",
  target: "chrome120",
  minify: !watching,
  logLevel: "info",
  plugins: [{ name: "static", setup: (build) => build.onEnd(copyStatic) }],
});

await rm("dist", { recursive: true, force: true });
await mkdir("dist");
await writeIcons();

if (watching) await bundle.watch();
else {
  await bundle.rebuild();
  await bundle.dispose();
}
