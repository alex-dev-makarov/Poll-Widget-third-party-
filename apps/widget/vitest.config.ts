import { readFileSync } from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vitest/config";

const cssAsText = (): Plugin => ({
  name: "css-as-text",
  enforce: "pre",
  resolveId(source, importer) {
    if (!source.endsWith(".css") || !importer) return null;
    return "\0css-text:" + path.resolve(path.dirname(importer), source) + ".js";
  },
  load(id) {
    if (!id.startsWith("\0css-text:")) return null;
    const file = id.slice("\0css-text:".length, -".js".length);
    return `export default ${JSON.stringify(readFileSync(file, "utf8"))}`;
  },
});

export default defineConfig({
  plugins: [cssAsText()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
  },
});
