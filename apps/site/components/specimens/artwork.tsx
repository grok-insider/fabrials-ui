"use client";

import type { ReactNode } from "react";
import { CornerMarks, DitherBand, DitherCanvas, DitherScene, GridGuides, ProductLockup } from "@fabrials/ui";
import { STORM_RAMP } from "@fabrials/ui/dither";

/** The plate a drawing is painted on, to its edges. */
const Plate = ({ children }: { children: ReactNode }) => (
  <div className="relative isolate h-28 w-full overflow-hidden rounded-plate bg-card [--fui-dither-bg:var(--card)]">
    {children}
  </div>
);

export const specimens: Record<string, () => ReactNode> = {
  "corner-marks": () => (
    <CornerMarks className="w-44">
      <p className="bg-card px-4 py-6 text-center text-sm">Mail per day</p>
    </CornerMarks>
  ),
  "dither-band": () => (
    <Plate>
      <DitherBand cell={3} seed={19} />
      <p className="p-4 text-sm">Usage this week</p>
    </Plate>
  ),
  "dither-canvas": () => (
    <Plate>
      <DitherCanvas cell={3} field={() => (x, y) => (x + y) / 2} paintKey={1} ramp={STORM_RAMP} />
    </Plate>
  ),
  "dither-scene": () => (
    <Plate>
      <DitherScene cell={3} reveal={0} seed={7} variant="full" />
    </Plate>
  ),
  "grid-guides": () => (
    <Plate>
      <GridGuides columns={6} />
      <p className="relative z-10 p-4 text-sm">Six columns</p>
    </Plate>
  ),
  "product-lockup": () => <ProductLockup product="Spanreed" />,
};
