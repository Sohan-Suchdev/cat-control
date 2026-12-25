import { build, context } from "esbuild";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";

const watching = process.argv.includes("--watch");

const copyStatic = () => cp("static", "dist", { recursive: true });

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
    worker: "src/background/worker.ts",
    popup: "src/popup/popup.ts",
    block: "src/block/main.ts",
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
