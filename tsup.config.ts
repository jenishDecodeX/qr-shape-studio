import { defineConfig } from "tsup";

export default defineConfig([
  // npm build: qr-code-styling stays an external peer dependency
  {
    entry: { index: "src/index.ts" },
    format: ["esm", "cjs"],
    dts: true,
    sourcemap: true,
    clean: true,
    target: "es2019",
    external: ["qr-code-styling", "qrcode-generator"]
  },
  // <script> build for CDNs, the demo and the browser tests: everything bundled, global `QRShapeStudioLib`
  {
    entry: { "qr-shape-studio.iife": "src/index.ts" },
    format: ["iife"],
    globalName: "QRShapeStudioLib",
    minify: true,
    sourcemap: true,
    target: "es2019",
    noExternal: ["qr-code-styling", "qrcode-generator"],
    outExtension: () => ({ js: ".js" })
  }
]);
