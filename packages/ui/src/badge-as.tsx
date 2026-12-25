"use client";

import type { ComponentProps } from "react";
import { useRender } from "@base-ui/react/use-render";

/** The badge that is another element, a link or a button. The rest of the badge has no hook in it. */
export function BadgeAs({ render, ...props }: ComponentProps<"span"> & { render: useRender.RenderProp }) {
  return useRender({ defaultTagName: "span", render, props });
}
