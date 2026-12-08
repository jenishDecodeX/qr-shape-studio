# Engine: qr-code-styling 1.9.2

This folder is the TypeScript source of [qr-code-styling](https://github.com/kozakdenys/qr-code-styling) 1.9.2 (MIT, © 2019 Denys Kozak). It was taken from the `sourcesContent` of the source map in the npm release, so it matches the published build exactly.

Local changes (keep this list current):

- `types/index.ts`: the type imports from `jsdom` and `canvas` are replaced by small local types (`Window`, `NodeCanvasModule`, `NodeCanvasElement`, `NodeImage`, `JSDOMClass`), so the package builds without those packages.
- `core/QRCodeStyling.ts`, `core/QRSVG.ts`: they import those local types instead of `canvas`.
- `core/QRCodeStyling.ts` imports `vendor/qrcode-generator.js` instead of the `qrcode-generator` package.
- `vendor/qrcode-generator.js` is qrcode-generator 1.4.4 (MIT, © 2009 Kazuhiko Arase), the same bytes qr-code-styling 1.9.2 bundles, with the UMD wrapper at the end replaced by `export default qrcode`. `vendor/qrcode-generator.d.ts` is its type file with `declare module` changed to the same default export.

There are no runtime changes. `tests/browser/fidelity.test.ts` compares the output with npm qr-code-styling 1.9.2 (a dev dependency) pixel by pixel. Run it after any edit here.
