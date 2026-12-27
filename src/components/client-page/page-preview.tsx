"use client";

import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import { Segmented } from "@/components/ui/segmented";

const WIDTH = { phone: 390, computer: 1180 };

/** The client's real page with the draft on it, shrunk to fit. */
export function PagePreview({ token, ref }: { token: string; ref: RefObject<HTMLIFrameElement | null> }) {
  const [device, setDevice] = useState<keyof typeof WIDTH>("computer");
  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const width = WIDTH[device];
  const scale = Math.min(1, box.w / width || 1);
  return (
    <div className="cpage__view">
      <div className="cpage__devices">
        <Segmented options={[{ value: "computer", label: "Computer" }, { value: "phone", label: "Phone" }]} value={device} onChange={setDevice} label="Preview size" />
      </div>
      <div ref={stage} className="cpage__stage">
        {box.w > 0 && (
          <div className="cpage__screen" data-device={device} style={{ width: width * scale, height: box.h }}>
            <iframe ref={ref} src={`/p/${token}?draft=1`} title="Preview of the client's page" style={{ width, height: box.h / scale, transform: `scale(${scale})` }} />
          </div>
        )}
      </div>
    </div>
  );
}
