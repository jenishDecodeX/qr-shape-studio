# Changelog

## 0.3.0 (2026-12-14)

- **Changed default:** `dotsOptions.squareAlignmentPatterns` is now `false`. With a custom dot shape, the 5×5 alignment patterns (QR version 2+) are drawn in that shape like every other module instead of as a solid square. ZXing reads every shape this way; the strict jsQR decoder misses some, so pass `squareAlignmentPatterns: true` to get the old square patterns back.

## 0.2.0 (2026-12-08)

- **No dependencies:** `qr-code-styling` (peer) and `qrcode-generator` are no longer installed. Both are now built in under `src/engine`, MIT: qr-code-styling 1.9.2 with local types in place of its `jsdom`/`canvas` type imports, and qrcode-generator 1.4.4 with an ES module export in place of its UMD wrapper. Install with `npm install qr-shape-studio` alone.
- No API or output changes: options, methods, `ShapeInfo.source` values (`"qr-code-styling"` still marks the standard shapes) and rendering are the same. Pixel-identity tests against npm qr-code-styling 1.9.2 still pass, as does the full scan suite (398 tests).
- Apps that also import qr-code-styling directly keep working; both can be installed side by side.

## 0.1.1 (2026-12-07)

- Package metadata only: repository, homepage and issue links now point to github.com/jenishDecodeX/qr-shape-studio. No code changes.

## 0.1.0 (2026-12-07)

First version.

- `QRShapeStudio`: qr-code-styling compatible API (`update`, `append`, `download`, `getRawData`, `applyExtension`, `deleteExtension`) plus `getAvailableShapes`, `getScannability`, `getOptions` and `destroy`.
- 21 new dot shapes, 8 new finder frames and 7 new finder centres; all of qr-code-styling's types keep working unchanged.
- Shape registry: `registerShape`, `unregisterShape`, `getAvailableShapes`, `getShape`, `hasShape`, plus the `pen` path builder.
- `dotsOptions.scale` and `dotsOptions.squareAlignmentPatterns`.
- `analyzeScannability`: contrast, colour inversion, quiet zone, logo and error-correction, shape reliability, and frame/centre pairing checks.
- Text with characters above U+00FF is encoded as UTF-8 (plain qr-code-styling corrupts it).
- ESM, CJS, type declarations and an IIFE browser bundle.
- Test suite: pixel-identity against qr-code-styling, and scan tests (ZXing + jsQR) on exported PNG, JPEG, WebP and SVG.
