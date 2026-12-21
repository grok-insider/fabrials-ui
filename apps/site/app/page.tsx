import Link from "next/link";
import { buttonVariants } from "@fabrials/ui/button-variants";
import { ComponentPreview } from "@/components/landing/component-preview";

export default function Home() {
  return (
    <main id="main-content" className="landing-main">
      <header className="landing-intro">
        <h1>
          React components <br />
          for apps and agents.
        </h1>
        <div className="landing-start">
          <p>
            Build accessible interfaces, from a simple slider to a streaming chat. Install with npm or use the shadcn
            registry.
          </p>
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
