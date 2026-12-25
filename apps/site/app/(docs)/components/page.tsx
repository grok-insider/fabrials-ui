import { ComponentIndex } from "@/components/component-index";
import { DocsPage } from "@/components/docs/docs-page";
import { componentSections } from "@/lib/docs-nav";

const description = "Every piece of @fabrials/ui and @fabrials/ai-ui, and the agent blocks you can copy from the registry.";

export const metadata = { title: "Components", description };

export default function Components() {
  return (
    <DocsPage
      href="/components"
      title="Components"
      description={description}
      toc={componentSections.map((section) => ({ title: section.name, url: `#${section.id}`, depth: 2 }))}
    >
      <ComponentIndex sections={componentSections} />
    </DocsPage>
  );
}
