# qr-shape-studio

**A standalone styled QR code renderer with the [`qr-code-styling`](https://github.com/kozakdenys/qr-code-styling) API and more shapes: 21 new dot shapes, 15 new finder (eye) shapes, your own shapes through a registry, and a scannability check. Every built-in shape is decoded back from exported files in an automated test suite.**

![Examples of QR codes made with qr-shape-studio](assets/readme/hero.png)

- ✅ **Real QR modules**, not decorations: each shape replaces the actual data module or finder pattern.
- ✅ **Same API as qr-code-styling, no peer dependency**: same options, same methods, and your existing configs render pixel for pixel the same. The renderer ships inside the package, so you don't install qr-code-styling.
- ✅ **All export formats**: SVG, PNG, JPEG and WebP; colours, linear/radial gradients, logos, margins, round QR.
- ✅ **Scan-tested**: 324 exported images decoded by two independent decoders ([results](#scan-test-results)).
- ✅ **Extensible**: register your own dot, frame or centre shapes with one function.
- ✅ **Built for real projects**: TypeScript types, ESM + CommonJS + `<script>` builds, SSR-safe import, Node.js support.

---

## Contents

- [Install](#install)
- [Quick start](#quick-start)
- [All shapes](#all-shapes)
- [What qr-shape-studio adds](#what-qr-shape-studio-adds)
- [Options](#options)
- [Methods](#methods)
- [Custom shapes](#custom-shapes)
- [Scannability check](#scannability-check)
- [React, Next.js, Node.js](#react-nextjs-nodejs)
- [Scan test results](#scan-test-results)
- [How it works](#how-it-works)
- [Limitations](#limitations)
- [Development](#development)

## Install

```bash
npm install qr-shape-studio
```

That is all: the package has **no dependencies**. The qr-code-styling 1.9.2 renderer and the qrcode-generator 1.4.4 encoder are built in, so you don't install either of them.

Without a bundler, use the browser build, which includes everything (global `QRShapeStudioLib`):

```html
<script src="https://unpkg.com/qr-shape-studio/dist/qr-shape-studio.iife.js"></script>
<script>
  const qr = new QRShapeStudioLib.QRShapeStudio({ data: "https://example.com", dotsOptions: { type: "heart" } });
  qr.append(document.body);
</script>
```

## Quick start

```js
import { QRShapeStudio } from "qr-shape-studio";

const qr = new QRShapeStudio({
  data: "https://example.com",
  width: 400,
  height: 400,
  margin: 24,
  qrOptions: { errorCorrectionLevel: "Q" },
  dotsOptions: { type: "hexagon", color: "#2563eb" },
  cornersSquareOptions: { type: "rounded-square", color: "#111827" }, // finder frame
  cornersDotOptions: { type: "circle", color: "#111827" },            // finder centre
  backgroundOptions: { color: "#ffffff" }
});

qr.append(document.getElementById("qr-container"));
qr.update({ dotsOptions: { type: "heart" } });                // re-render with new options
await qr.download({ name: "my-qr", extension: "png" });       // png | jpeg | webp | svg
console.log(qr.getScannability());                            // { level: "good", issues: [], ... }
```

Already using qr-code-styling? Replace `new QRCodeStyling(options)` with `new QRShapeStudio(options)`. Nothing else changes, and you can then uninstall qr-code-styling.

## All shapes

Every image below is a real, scannable QR code rendered by this package (regenerate them with `npm run readme:images`).

### Dot shapes: `dotsOptions.type`

**21 new shapes**

![All new dot shapes](assets/readme/dots.png)

| Group | Names |
|---|---|
| Geometric | `circle` `diamond` `triangle` `hexagon` `octagon` `pentagon` `squircle` `star` `cross` `small-square` `tiny-square` |
| Creative | `heart` `leaf` `clover` `flower` `water-drop` `sparkle` |
| Lines (join neighbouring modules into runs) | `vertical-line` `horizontal-line` `thin-rounded-line` `capsule` |

**6 qr-code-styling shapes**, unchanged

![qr-code-styling dot shapes](assets/readme/dots-standard.png)

`square` `dots` `rounded` `classy` `classy-rounded` `extra-rounded`

### Finder frames: `cornersSquareOptions.type`

![All new finder frames](assets/readme/frames.png)

New: `rounded-square` `circle` `diamond` `hexagon` `shield` `flower` `inpoint` `outpoint`.
qr-code-styling: `square` `dot` `extra-rounded` (and its dot types, drawn module by module).

### Finder centres: `cornersDotOptions.type`

![All new finder centres](assets/readme/centres.png)

New: `circle` `diamond` `star` `heart` `rounded-square` `inpoint` `outpoint`.
qr-code-styling: `square` `dot` (and its dot types).

Frame and centre are chosen independently, with one exception: the `diamond` frame's hole can't hold a square-cornered centre. It works with `diamond`, `dot`, `circle` and `star` centres. When you leave the centre unset it uses `diamond`, and the scannability check marks other pairings as `risky`.

`inpoint` / `outpoint` turn with their finder, so the sharp corner always points towards (or away from) the code's centre.

## What qr-shape-studio adds

| | qr-code-styling | qr-shape-studio |
|---|---|---|
| Dot shapes | 6 | **27** (6 + 21) |
| Finder frame shapes | 3 (+ dot types) | **11** (+ dot types) |
| Finder centre shapes | 2 (+ dot types) | **9** (+ dot types) |
| Your own shapes | ✗ | ✅ `registerShape()` |
| List available shapes | ✗ | ✅ `getAvailableShapes()` |
| Shape size inside a module | ✗ | ✅ `dotsOptions.scale` |
| Alignment patterns drawn in the dot shape, or kept square for strict decoders | ✗ | ✅ shape by default, square opt-in |
| Scannability check (contrast, quiet zone, logo, shapes) | ✗ | ✅ `getScannability()` |
| Emoji / CJK text (characters above U+00FF) | corrupted | ✅ encoded as UTF-8 |
| Colours, gradients, logo, round QR, margins | ✅ | ✅ (same code) |
| SVG / PNG / JPEG / WebP export | ✅ | ✅ (same code) |
| `applyExtension` | ✅ | ✅ runs after the new shapes are drawn |
| Package builds | UMD + types | ESM + CommonJS + `<script>` bundle + types |
| SSR-safe import | ✅ | ✅, with a clear error if you construct on the server |

## Options

Everything from qr-code-styling works unchanged:

| Option | Type | Default | Notes |
|---|---|---|---|
| `data` | string | | The content to encode. |
| `width`, `height` | number | `300` | Pixels. |
| `margin` | number | `0` | Pixels around the code. Keep at least 2 modules (4 is the standard). |
| `type` | `"canvas"` \| `"svg"` | `"canvas"` | What `append()` inserts. Downloads can be any format either way. |
| `shape` | `"square"` \| `"circle"` | `"square"` | `"circle"` makes a round QR code with decorative modules around it. |
| `image` | string | | Centre logo URL or data URI. |
| `imageOptions` | `{ imageSize, margin, hideBackgroundDots, crossOrigin, saveAsBlob }` | `0.4, 0, true` | `hideBackgroundDots` removes the modules under the logo. |
| `qrOptions` | `{ errorCorrectionLevel, typeNumber, mode }` | `"Q"`, `0` (auto) | Use `"H"` with a logo. |
| `dotsOptions` | `{ type, color, gradient, roundSize }` | `"square"`, `"#000"` | |
| `cornersSquareOptions` | `{ type, color, gradient }` | | Finder frames. Without a colour they use the dots colour. |
| `cornersDotOptions` | `{ type, color, gradient }` | | Finder centres. Without a colour they use the frame colour. |
| `backgroundOptions` | `{ color, gradient, round }` | `"#fff"` | |
| `jsdom`, `nodeCanvas` | | | Node.js only, see below. |

Gradients: `{ type: "linear" | "radial", rotation?: radians, colorStops: [{ offset: 0, color: "#000" }, { offset: 1, color: "#00f" }] }`.

Added by qr-shape-studio:

| Option | Default | Notes |
|---|---|---|
| `dotsOptions.scale` | `1` | Size of a custom shape inside its module, 0.5–1. Lower adds space between modules and lowers contrast. |
| `dotsOptions.squareAlignmentPatterns` | `false` | `true` draws the 5×5 alignment patterns (QR version 2+) as plain squares when a custom dot shape is used. By default they take the dot shape like every other module: ZXing (phone scanner apps) reads every shape that way, but the strict jsQR decoder fails 14 of the 21 shapes, so turn this on if your users scan with jsQR. |

When the dots use a new shape and the frame/centre `type` is unset, the finders use `square` (qr-code-styling would repeat the dot shape there, which hurts scanning).

## Methods

| Method | Description |
|---|---|
| `new QRShapeStudio(options)` | Creates and renders. Throws a descriptive `Error` for unknown shape names. |
| `update(options?)` | Deep-merges and re-renders (`undefined` clears a value, like qr-code-styling). |
| `append(container)` | Inserts the canvas or SVG into a DOM element. |
| `download({ name, extension })` | Saves `png`, `jpeg`, `webp` or `svg`. |
| `getRawData(extension)` | `Promise<Blob>` in browsers, `Buffer` in Node.js. |
| `applyExtension(fn)` / `deleteExtension()` | `fn(svg, options)` edits the final SVG, before rasterization. |
| `getAvailableShapes(category?)` | `[{ name, label, category, source, reliability }]`, where `category` is `"dot"`, `"cornerSquare"` or `"cornerDot"`. |
| `getScannability()` | Scannability report for the current options (see below). |
| `getOptions()` | Copy of the current options. |
| `destroy()` | Empties the container and releases the renderer. |

Standalone functions: `registerShape`, `unregisterShape`, `getAvailableShapes`, `getShape`, `hasShape`, `isStandardShape`, `analyzeScannability`, `parseColor`, `contrastRatio`, `pen`, `VERSION`.

## Custom shapes

```js
import { registerShape, unregisterShape, pen } from "qr-shape-studio";

registerShape({
  name: "my-plus",            // kebab-case, unique within its category
  category: "dot",            // "dot" | "cornerSquare" | "cornerDot"
  label: "My plus",
  // Return SVG path data inside the box. PNG/JPEG/WebP are rasterized from it.
  draw: ({ x, y, size }) =>
    pen(x, y, size)           // draw in unit coordinates (0–1) inside the box
      .poly([[0.3, 0], [0.7, 0], [0.7, 0.3], [1, 0.3], [1, 0.7], [0.7, 0.7],
             [0.7, 1], [0.3, 1], [0.3, 0.7], [0, 0.7], [0, 0.3], [0.3, 0.3]])
      .toString()
});

new QRShapeStudio({ data: "hi", dotsOptions: { type: "my-plus" } });
unregisterShape("dot", "my-plus");
```

`draw` receives `{ x, y, size, row, col, scale, rotation, getNeighbor(dx, dy) }`.

- **Joined shapes:** use `getNeighbor(dx, dy)` and set `connected: true`, so the shape gets the whole cell instead of a cell shrunk by `scale`.
- **Frames:** use `fillRule: "evenodd"` for the hole, and keep the frame exactly 7 modules wide and tall through its centre, with a ring and gap of about 1 module each. Scanners measure the module size from it.
- **Rotation:** to turn a shape with its finder, rotate its coordinates with `pen(x, y, size, rotation)`. Don't return an SVG `transform`.
- **The pen:** has `M L C Q A Z`, `poly`, `circle` and `roundRect`; there are also `regular`, `star`, `superellipse`, `polar` and `diamond` point helpers.
- **Errors:** invalid definitions, duplicate names and removing a built-in shape throw a descriptive error.

Keep each module's centre dark, because decoders sample there. Test new shapes on real phones.

## Scannability check

```js
import { analyzeScannability } from "qr-shape-studio";

analyzeScannability({ data: "https://example.com", image: "logo.png", qrOptions: { errorCorrectionLevel: "M" } });
// {
//   level: "risky",                       // "good" | "warning" | "risky"
//   recommendedErrorCorrectionLevel: "H",
//   contrast: 21, moduleCount: 25,
//   issues: [{ code: "logo-error-correction", severity: "error", message: 'With a logo use error correction "H" …' }, …]
// }
```

It checks:

- **Contrast:** the worst gradient stop against the background. Below 3:1 is an error; below 4.5:1 is a warning.
- **Colours:** light-on-dark codes and transparent backgrounds.
- **Quiet zone:** a margin under 2 modules.
- **Logo:** the logo size against the error-correction level.
- **Shapes:** each shape's tested reliability, and unsupported frame/centre pairings.

## React, Next.js, Node.js

**React.** Create the instance in an effect, because it needs the browser.

```jsx
import { useEffect, useRef } from "react";
import { QRShapeStudio } from "qr-shape-studio";

export function QR({ options }) {          // pass a memoised options object
  const ref = useRef(null);
  const qr = useRef(null);
  useEffect(() => {
    qr.current = new QRShapeStudio(options);
    qr.current.append(ref.current);
    return () => qr.current.destroy();
  }, []);
  useEffect(() => { qr.current?.update(options); }, [options]);
  return <div ref={ref} />;
}
```

**Next.js.** Same as React, and load the package inside the effect so it stays out of the server bundle: `const { QRShapeStudio } = await import("qr-shape-studio")`. Importing it on the server is safe; constructing it there without `jsdom` throws a clear error. Full components: [`examples/react`](examples/react/QRShapeStudioView.jsx), [`examples/nextjs`](examples/nextjs/QrPreview.jsx), [`examples/vanilla`](examples/vanilla/index.html).

**Node.js** (pass your own `jsdom`, and `canvas` for raster formats):

```js
import { JSDOM } from "jsdom";
import nodeCanvas from "canvas";          // needed for PNG/JPEG only
import { QRShapeStudio } from "qr-shape-studio";

const qr = new QRShapeStudio({ jsdom: JSDOM, nodeCanvas, type: "svg", data: "hi", dotsOptions: { type: "heart" } });
const svg = await qr.getRawData("svg");   // Buffer
```

## Scan test results

Each image is exported by the package in headless Chromium, decoded back from the exported file, and read by two decoders:

- **ZXing:** zxing-cpp, the engine behind many phone scanner apps.
- **jsQR:** a much stricter decoder. It even fails qr-code-styling's own `dots` type.

A case passes only if the decoded text matches exactly.

| Group | Cases | ZXing | jsQR |
|---|---|---|---|
| Dot shapes (short URL, ECL M, 360 px) | 27 | 26 | 26 |
| Dot shapes (long URL, ECL Q, 300 px) | 27 | 26 | 27 |
| Finder frame × centre pairs | 94 | 94 | 94 |
| Finder frames with their own colours | 22 | 22 | 22 |
| Data types (URL, long URL, Unicode text, numeric) × ECL L/M/Q/H | 80 | 80 | 80 |
| Sizes 200 / 600 / 1000 px | 15 | 15 | 15 |
| Gradients, colours, inverted, `scale`, round QR | 9 | 9 | 7 |
| Centre logo (ECL H) | 6 | 6 | 6 |
| Export formats: PNG, JPEG, WebP, SVG | 12 | 12 | 8 |

- **The one dot-shape miss** in each dot row is qr-code-styling's own `dots` type; every new shape passed.
- **The remaining jsQR misses** are combinations of a new dot shape with a new frame. ZXing read all of them.
- **Not counted above:** the 5 unsupported `diamond`-frame pairings, which don't scan and are reported as `risky` by the scannability check.
- **Fidelity:** 13 more tests check that qr-shape-studio output is pixel-identical to plain qr-code-styling wherever it should be.

## How it works

qr-shape-studio contains its own copy of qr-code-styling 1.9.2's renderer and of the qrcode-generator 1.4.4 encoder (`src/engine`, both MIT; the only changes are local types in place of the `jsdom`/`canvas` type imports, and an ES module export for qrcode-generator). The shape layer sits on top of it:

1. The engine builds the matrix, lays out the modules, sizes and hides the logo, draws the background and round shape, and exports every format.
2. For a layer that uses a new shape, it draws plain squares in a unique, fully transparent marker colour.
3. In the engine's `applyExtension` hook, qr-shape-studio finds those layers in the finished SVG and reads module positions and finder geometry from them. It then draws the new shapes and repaints them with your colours and gradients, using the engine's own gradient code.
4. PNG, JPEG and WebP are rasterized from that SVG by the engine, so every format matches.

With only standard shapes, your options pass straight through. Pixel-identity tests guard both paths.

Problems the scan tests found, now fixed:

| Problem | Fix |
|---|---|
| Alignment patterns stopped looking like alignment patterns, and jsQR failed 14 of 21 shapes | `squareAlignmentPatterns: true` keeps them square → 21/21 in jsQR (ZXing reads all 21 either way) |
| Frames narrower or wider than 7 modules broke scanners' module-size estimate | Every frame is exactly 7×7 through its centre |
| Thin diamond centre was hard to detect | Larger centre tips |
| Text with characters above U+00FF was corrupted by qr-code-styling's encoder | Encoded as UTF-8 (Latin-1 text unchanged) |
| Chromium filled the hole of rotated frames in shared clip paths | Custom frames get their own clip path; rotation is applied to coordinates |

## Limitations

- Results come from software decoders on clean images, not phone cameras. Test printed codes on the phones your users have.
- The `diamond` frame works only with the `diamond`, `dot`, `circle` and `star` centres.
- The `diamond`, `star` and `heart` centres are rated `medium`: ZXing always read them, but jsQR missed them with some data and colour combinations.
- qr-code-styling's own `dots` type fails ZXing at default settings. That's upstream behaviour, left unchanged.
- In Node.js, PNG/JPEG export goes through the engine and node-canvas (not covered by these tests), and WebP isn't available.
- The engine is pinned to qr-code-styling 1.9.2's code. Fixes made upstream later don't reach this package on their own; they have to be copied into `src/engine`, and the fidelity tests show whether output still matches.

## Development

```bash
npm install
npm run build          # dist/: ESM, CJS, type declarations, IIFE browser bundle
npm run typecheck
npm test               # build + unit tests + browser scan and fidelity tests
npm run demo           # playground and live-decoded gallery: http://localhost:5173/demo/
npm run readme:images  # regenerate the images in this README
```

Browser tests use `playwright-core` with a locally installed Chromium: set `CHROME_PATH`, or install one with `npx playwright install chromium`.

### Releasing (maintainers)

1. `npm test` must pass.
2. `npm version patch` (or `minor` / `major`), then update `VERSION` in `src/index.ts` to match (a test checks it).
3. Add the notes to `CHANGELOG.md`.
4. Run `npm pack --dry-run` to check what will be published.
5. Run `npm publish`.
6. Push the commit and tag: `git push --follow-tags`.

## Licence

MIT © QRCodeChamp. Includes qr-code-styling 1.9.2 (MIT, Denys Kozak) and qrcode-generator 1.4.4 (MIT, Kazuhiko Arase) in `src/engine`. See [LICENSE](LICENSE).
