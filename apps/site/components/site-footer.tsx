import { IntentLink as Link } from "@/components/intent-link";
import { ProductLockup } from "@fabrials/ui";
import { repository } from "@/lib/site";
import uiPackage from "../../../packages/ui/package.json";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-brand">
        <ProductLockup product="Fabrials UI" size="sm" />
        <p>React components for products and agents, built on Base UI and IBM Plex.</p>
        <p>
          Version {uiPackage.version}. Made at <a href="https://fabrials.com">Fabrials</a>.
        </p>
      </div>
      <nav aria-label="Library">
        <Link href="/docs/introduction">Documentation</Link>
        <Link href="/components">Components</Link>
        <Link href="/docs/design">Design principles</Link>
        <Link href="/docs/shims">shadcn shims</Link>
        <Link href="/playground">Playground</Link>
      </nav>
      <nav aria-label="Source">
        <a href={repository}>GitHub</a>
        <a href="/r/registry.json">registry.json</a>
        <a href="/llms.txt">llms.txt</a>
        <a href={`${repository}/blob/master/LICENSE`}>MIT license</a>
      </nav>
    </footer>
  );
}
