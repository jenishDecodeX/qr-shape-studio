import { readFileSync } from "node:fs";
import { defineConfig } from "tsup";

const { version } = JSON.parse(readFileSync("./package.json", "utf8"));
const define = { __VERSION__: JSON.stringify(version) };

export default defineConfig([
  // npm build: no runtime dependencies; the engine (qr-code-styling + qrcode-generator) is bundled from src/engine
  {
    entry: { index: "src/index.ts" },
    format: ["esm", "cjs"],
    dts: true,
    sourcemap: true,
    clean: true,
    target: "es2019",
    define
  },
  // <script> build for CDNs, the demo and the browser tests: everything bundled, global `QRShapeStudioLib`
  {
    entry: { "qr-shape-studio.iife": "src/index.ts" },
    format: ["iife"],
    globalName: "QRShapeStudioLib",
    minify: true,
    sourcemap: true,
    target: "es2019",
    outExtension: () => ({ js: ".js" }),
    define
  }
]);
