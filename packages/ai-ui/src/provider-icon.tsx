import type { ComponentProps } from "react";
import { classes } from "@fabrials/ui/internal";
import { providerIcons } from "./provider-icon-data";

type Brand = keyof typeof providerIcons;

/** What a provider is called by the clients and the relay, and whose mark it has. */
const brands: Record<string, Brand> = {
  openai: "openai",
  codex: "openai",
  anthropic: "anthropic",
  claude: "anthropic",
  cursor: "cursor",
  grok: "grok",
  xai: "grok",
  nousresearch: "nousresearch",
  nous: "nousresearch",
  opencode: "opencode",
  "opencode-go": "opencode",
  amp: "amp",
  zai: "zai",
  minimax: "minimax",
  kimi: "kimi",
  moonshot: "kimi",
  copilot: "copilot",
  github: "copilot",
  devin: "devin",
  kiro: "kiro",
  antigravity: "antigravity",
  perplexity: "perplexity",
  factory: "factory",
  synthetic: "synthetic",
  jetbrains: "jetbrains",
  "jetbrains-ai-assistant": "jetbrains",
};

/** In the place of a mark, for a provider that has none here. */
const UNKNOWN =
  '<svg data-icon="fallback" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 9h8M8 12h8M8 15h5"/></svg>';

/** Whose mark goes with a provider, or with an account of it ("grok/ada-work"). */
export function providerBrand(provider: string): Brand | null {
  const id = provider.split("/", 1)[0]!.toLowerCase();
  return Object.hasOwn(brands, id) ? brands[id]! : null;
}

/** The mark of a provider, in the ink of the text or in its owner's own colours. It is hidden from a screen reader: the name stands beside it. */
export function ProviderIcon({
  provider,
  size,
  className,
  style,
  ...props
}: Omit<ComponentProps<"span">, "children"> & {
  provider: string;
  /** In pixels. Without it, it is 24 px, or as large as the host's styles make it. */
  size?: number;
}) {
  const brand = providerBrand(provider);
  return (
    <span
      aria-hidden="true"
      {...props}
      className={classes("fb-provider-icon", className)}
      dangerouslySetInnerHTML={{ __html: brand ? providerIcons[brand] : UNKNOWN }}
      style={size === undefined ? style : { inlineSize: size, blockSize: size, ...style }}
    />
  );
}
