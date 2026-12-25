import { IntentLink as Link } from "@/components/intent-link";
import { buttonVariants } from "@fabrials/ui/button-variants";
import { ComponentPreview } from "@/components/landing/component-preview";
import "@/components/landing/landing.css";

export default function Home() {
  return (
    <main id="main-content" className="landing-main">
      <header className="landing-intro">
        <h1>React components for apps and agents.</h1>
        <div className="landing-start">
          <p>Built on Base UI with keyboard support and two themes. Install with npm or the shadcn registry.</p>
          <nav aria-label="Library">
            <Link href="/docs/installation" className={buttonVariants({ size: "lg" })}>
              Get started
            </Link>
            <Link href="/components" className={buttonVariants({ size: "lg", variant: "outline" })}>
              Browse components
            </Link>
          </nav>
        </div>
      </header>
      <ComponentPreview />
    </main>
  );
}
