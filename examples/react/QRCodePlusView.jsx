import { useEffect, useRef } from "react";
import { QRCodePlus } from "qr-code-plus";

/**
 * Creates the QR once, then calls update() when options change. Pass a memoised `options` object
 * (useMemo), otherwise every render re-draws.
 */
export default function QRCodePlusView({ options, className }) {
  const ref = useRef(null);
  const qr = useRef(null);

  useEffect(() => {
    qr.current = new QRCodePlus(options);
    qr.current.append(ref.current);
    return () => {
      qr.current?.destroy();
      qr.current = null;
    };
    // Created once; later changes go through update() below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    qr.current?.update(options);
  }, [options]);

  return <div ref={ref} className={className} />;
}

// Usage:
// const options = useMemo(() => ({ data: url, width: 300, height: 300, dotsOptions: { type: "hexagon" } }), [url]);
// <QRCodePlusView options={options} />
