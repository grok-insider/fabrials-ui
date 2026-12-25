"use client";

import dynamic from "next/dynamic";

/** The coffee shop, loaded by the one guide that shows it. */
export const HomeDemo = dynamic(() => import("@/components/demo/home-demo").then((file) => file.HomeDemo));
