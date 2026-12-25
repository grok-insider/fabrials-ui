import { IntentLink as Link } from "@/components/intent-link";
import { notFound } from "next/navigation";
import { Scenario } from "@/components/playground/scenario";
import { catalog } from "@/lib/catalog";
import { scenarios } from "@/lib/scenarios";
import { uiCatalog } from "@/lib/ui-catalog";

type Props = { params: Promise<{ scenario: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => scenarios.map(({ slug }) => ({ scenario: slug }));
const find = async ({ params }: Props) => {
  const { scenario } = await params;
  return scenarios.find(({ slug }) => slug === scenario);
};

export async function generateMetadata(props: Props) {
  const scenario = await find(props);
  return { title: scenario?.title, description: scenario?.description };
}

export default async function ScenarioPage(props: Props) {
  const scenario = await find(props);
  if (!scenario) notFound();
  const { slug, title, description, pieces } = scenario;
  return (
    <main id="main-content" className="docs-main docs-wide" tabIndex={-1}>
      <Scenario slug={slug} title={title} description={description} />
      <nav className="docs-pieces" aria-label="Made with">
        <span>Made with</span>
        {pieces.map((piece) => (
          <Link key={piece} href={`/docs/${piece}`}>
            {[...uiCatalog, ...catalog].find((item) => item.slug === piece)!.title}
          </Link>
        ))}
      </nav>
    </main>
  );
}
