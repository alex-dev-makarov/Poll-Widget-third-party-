import { context } from "esbuild";
import { mkdir, rm, copyFile } from "node:fs/promises";

const watch = process.argv.includes("--watch");
await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await copyFile("embed.html", "dist/embed.html");

const ctx = await context({
  entryPoints: {
    loader: "src/loader.ts",
    inline: "src/inline.ts",
    embed: "src/embed.ts",
  },
  outdir: "dist",
  bundle: true,
  minify: !watch,
  format: "iife",
  loader: { ".css": "text" },
  target: "es2020",
  logLevel: "info",
  loader: { ".css": "text" },
});

if (watch) {
  await ctx.watch();
} else {
  await ctx.rebuild();
  await ctx.dispose();
}
