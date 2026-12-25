"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/** A link that fetches its page when somebody is about to follow it, not when it scrolls into view: these lists hold a hundred. */
export function IntentLink(props: ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState(false);
  const wake = () => setIntent(true);
  return <Link {...props} prefetch={intent ? null : false} onPointerEnter={wake} onFocus={wake} />;
}
