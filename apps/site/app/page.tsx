import Link from "next/link";
import { buttonVariants } from "@fabrials/ui/button-variants";
import { CodeBlock } from "@/components/code-block";
import { HomeDemo } from "@/components/demo/home-demo";
import { ComponentPreview } from "@/components/landing/component-preview";

const guides = [
  ["Forms and controls", "Validate a field, select a range or adjust a limit.", "/docs/field"],
  ["Tables and lists", "Compare records, sort columns and select rows.", "/docs/table"],
  ["Conversations", "Follow a streaming answer and return to the latest message.", "/docs/conversation"],
  ["Agent activity", "Show which step is running and when it finishes.", "/docs/agent-thinking"],
];

export default function Home() {
  return (
    <main id="main-content" className="landing-main">
      <header className="landing-intro">
        <h1>React component library</h1>
        <nav aria-label="Library">
          <Link href="/components" className={buttonVariants()}>
            Browse components
          </Link>
          <Link href="/playground" className={buttonVariants({ variant: "ghost" })}>
            Open playground
          </Link>
        </nav>
      </header>

      <div className="landing-preview">
        <nav aria-label="Component guides">
          <ul className="landing-guides">
            {guides.map(([title, summary, href]) => (
              <li key={href}>
                <Link href={href}>
                  <strong>{title}</strong>
                  <span>{summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ComponentPreview />
      </div>

      <section className="landing-section landing-setup" aria-labelledby="setup-title">
        <div>
          <h2 className="landing-section-title" id="setup-title">
            Start a project
          </h2>
          <p className="landing-section-lead">
            Initialize a new app with the shadcn registry, or{" "}
            <Link href="/docs/installation">install the packages in an existing app</Link>.
          </p>
        </div>
        <CodeBlock
          variant="command"
          code="npx shadcn@latest init https://ui.fabrials.com/r/init.json"
          label="Initialize project"
        />
      </section>

      <section id="try-it" className="landing-section scroll-mt-20" aria-labelledby="try-title">
        <div className="landing-section-head">
          <div className="landing-section-title-group">
            <h2 id="try-title" className="landing-section-title">
              Try a shared WebMCP workflow
            </h2>
            <p className="landing-section-lead">
              Follow the walkthrough or make a selection yourself. You review the agent’s choice before confirming.
            </p>
          </div>
          <Link href="/docs/comparison" className={buttonVariants({ variant: "outline", size: "sm" })}>
            Build this interaction
          </Link>
        </div>
        <HomeDemo />
      </section>
    </main>
  );
}
