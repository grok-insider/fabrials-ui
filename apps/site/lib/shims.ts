/**
 * Shims: shadcn primitives backed by @fabrials/ui. A shim installs as
 * `components/ui/<name>.tsx` and re-exports the Fabrials control under
 * shadcn's names, so third-party components that import
 * `@/components/ui/button` get the Fabrials button. A primitive becomes a shim
 * only when one address of @fabrials/ui exports every name shadcn's file exports.
 */
import shadcn from "@/registry/shims/shadcn-exports.json";
import { subpaths } from "../../../scripts/subpaths.mjs";

export type ShadcnSnapshot = {
  style: string;
  source: string;
  fetchedAt: string;
  items: Record<string, string[]>;
};

export const shadcnSnapshot = shadcn as ShadcnSnapshot;

export type Shim = { name: string; names: string[]; from: string };

/** What a page can import from @fabrials/ui, by address. */
export async function fabrialsModules(): Promise<Record<string, object>> {
  return Object.fromEntries(await Promise.all(subpaths("ui").map(async ({ specifier }) => [specifier, await import(specifier)])));
}

/** The primitives one address covers completely, and which address it is. */
export function coveredPrimitives(modules: Record<string, object>, snapshot: ShadcnSnapshot = shadcnSnapshot): Shim[] {
  return Object.entries(snapshot.items)
    .flatMap(([name, names]) => {
      const from = Object.keys(modules).find((address) => names.length > 0 && names.every((exported) => exported in modules[address]!));
      return from ? [{ name, names, from }] : [];
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The source of one shim file. */
export function shimSource({ name, names, from }: Shim) {
  // The comment follows the export: shadcn drops comments above the first statement.
  return `export { ${names.join(", ")} } from "${from}";

// Fabrials UI shim for shadcn's ${name}: https://ui.fabrials.com/docs/shims
// The names match shadcn; the control is @fabrials/ui's. Import from
// "${from}" directly in new code.
`;
}
