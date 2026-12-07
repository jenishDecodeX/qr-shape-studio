# Changelog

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
