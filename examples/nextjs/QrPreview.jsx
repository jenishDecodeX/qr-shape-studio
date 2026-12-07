// Next.js (App Router: keep "use client"; Pages Router: the directive is ignored, the effect does the work).
// The class needs `window`, so it's created inside useEffect and imported lazily. That keeps it out of the
// server bundle and out of the first client chunk.
"use client";

import { useEffect, useRef } from "react";

export default function QrPreview({ options }) {
  const ref = useRef(null);
  const qr = useRef(null);

  useEffect(() => {
    let cancelled = false;
    import("qr-shape-studio").then(({ QRShapeStudio }) => {
      if (cancelled || !ref.current) return;
      if (!qr.current) {
        qr.current = new QRShapeStudio(options);
        qr.current.append(ref.current);
      } else {
        qr.current.update(options);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [options]);

  useEffect(() => () => qr.current?.destroy(), []);

  return <div ref={ref} />;
}

// Download from a button handler:
//   await qr.current.download({ name: "my-qr", extension: "png" });
// Swapping an existing qr-code-styling integration:
//   - import QRCodeStyling from "qr-code-styling"  →  import { QRShapeStudio } from "qr-shape-studio"
//   - new QRCodeStyling(opts)                      →  new QRShapeStudio(opts)   (same options, same methods)
//   - saved configs keep working: standard shape names render exactly as before.
