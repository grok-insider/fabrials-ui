import { isValidElement, type ComponentProps, type ReactNode } from "react";
import { IntentLink as Link } from "@/components/intent-link";
import { readFile } from "node:fs/promises";
import { notFound } from "next/navigation";
import { Info } from "lucide-react";
import {
  Alert,
  AlertDescription,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@fabrials/ui";
import { WebMCPSetup } from "@/components/webmcp-setup";
import { HomeDemo } from "@/components/demo/home-demo";
import { catalog } from "@/lib/catalog";
import { guides } from "@/lib/guides";
import { guideText } from "@/lib/guide-text";
import { uiCatalog, uiCatalogItem, uiLibraries } from "@/lib/ui-catalog";
import { DocsPage } from "@/components/docs/docs-page";
import { File, Files, Folder } from "@/components/docs/file-tree";
import { ComponentPreview } from "@/components/component-preview";
import { ComponentExamples } from "@/components/component-examples";
import { Prose } from "@/components/examples/prose";
import { hasExamples } from "@/lib/example-slugs";
import { demoCode } from "@/lib/demo-code.generated";
import { CodeBlock } from "@/components/code-block";
import { shimIndex } from "@/lib/shims-index.generated";

const REGISTRY = "https://ui.fabrials.com/r";
const shimNames = new Set(shimIndex.map((shim) => shim.name));
const pages = [...catalog, ...guides, ...uiCatalog];

export const dynamicParams = false;
export function generateStaticParams() {
  return pages.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = pages.find((entry) => entry.slug === slug);
  return { title: page?.title ?? "Documentation", description: page?.description };
}

function Heading({ level, id, children }: { level: 2 | 3; id?: string; children: ReactNode }) {
  const Tag = level === 2 ? "h2" : "h3";
  return (
    <Tag id={id} className="docs-heading">
      {id ? <a href={`#${id}`}>{children}</a> : children}
    </Tag>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="docs-section" aria-labelledby={id}>
      <Heading level={2} id={id}>
        {title}
      </Heading>
      {children}
    </section>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <Alert>
      <Info aria-hidden />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}

function ShimTable() {
  return (
    <div className="fui-table-scroll" role="region" aria-label="Shims" tabIndex={0}>
      <table className="fui-table">
        <thead>
          <tr>
            <th>Primitive</th>
            <th>Install</th>
            <th>Exports</th>
          </tr>
        </thead>
        <tbody>
          {shimIndex.map((shim) => (
            <tr key={shim.name}>
              <td>
                <code>{shim.name}</code>
              </td>
              <td>
                <code>@fabrials/{shim.name}</code>
              </td>
              <td>{shim.exports.join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const mdxComponents = {
  WebMCPSetup,
  Files,
  Folder,
  File,
  ShimTable,
  h2: ({ id, children }: ComponentProps<"h2">) => (
    <Heading level={2} id={id}>
      {children}
    </Heading>
  ),
  h3: ({ id, children }: ComponentProps<"h3">) => (
    <Heading level={3} id={id}>
      {children}
    </Heading>
  ),
  a: ({ href = "", children }: ComponentProps<"a">) =>
    href.startsWith("/") || href.startsWith("#") ? (
      <Link href={href}>{children}</Link>
    ) : (
      <a href={href} rel="noreferrer" target="_blank">
        {children}
      </a>
    ),
  table: ({ children }: ComponentProps<"table">) => (
    <div className="fui-table-scroll" role="region" aria-label="Reference table" tabIndex={0}>
      <table className="fui-table">{children}</table>
    </div>
  ),
  pre: ({ children }: ComponentProps<"pre">) => {
    if (
      isValidElement<{ children: string; className?: string; "data-title"?: string }>(children) &&
      typeof children.props.children === "string"
    ) {
      const language = children.props.className?.replace("language-", "");
      const code = children.props.children.trimEnd();
      return (
        <CodeBlock
          code={code}
          language={language}
          variant={language && /^(bash|sh|shell)$/.test(language) ? "command" : "code"}
          label={children.props["data-title"] ?? language?.toUpperCase() ?? "Code"}
          title={children.props["data-title"]}
        />
      );
    }
    return <pre tabIndex={0}>{children}</pre>;
  },
};

/** How to have the component in an app: from the packages, under shadcn's name, or copied from the registry. */
function Installation({ slug }: { slug: string }) {
  const item = uiCatalogItem(slug);
  const add = <CodeBlock variant="command" code={`npx shadcn@latest add @fabrials/${slug}`} label="Terminal" />;
  if (!item)
    return (
      <>
        <p>
          Add the registry entry to your app. Without the <Link href="/docs/installation#add-the-registry">named registry</Link>,
          use its address: <code>{`${REGISTRY}/${slug}.json`}</code>
        </p>
        {add}
      </>
    );
  const library = uiLibraries[item.package];
  return (
    <>
      {library && (
        <>
          <p>It is built on a library that the app installs itself, so that an app without it does not carry one.</p>
          <CodeBlock variant="command" code={`npm install "${library}"`} label="Terminal" />
        </>
      )}
      {item.package.startsWith("@fabrials/ai-ui") && (
        <>
          <p>Chat, agents and accounts are a package of their own, which needs the other one.</p>
          <CodeBlock variant="command" code="npm install @fabrials/ui @fabrials/ai-ui" label="Terminal" />
        </>
      )}
      <p>
        {item.exports.length > 0 ? (
          <>
            Import it from <code>{item.package}</code> once <Link href="/docs/installation">the app is set up</Link>.
          </>
        ) : (
          <>
            Nothing to import: these are custom properties, declared for both themes in <code>{item.package}</code> once{" "}
            <Link href="/docs/installation">the app is set up</Link>.
          </>
        )}
      </p>
      <CodeBlock code={item.usage} label={item.exports.length > 0 ? "TypeScript" : "CSS"} />
      {shimNames.has(slug) && (
        <>
          <p>
            Or install it under shadcn&apos;s name, so code that imports <code>@/components/ui/{slug}</code> gets it too. See{" "}
            <Link href="/docs/shims">shims</Link>.
          </p>
          {add}
        </>
      )}
    </>
  );
}

function ApiTable({ title, props }: { title: string; props: [string, string, string][] }) {
  return (
    <Table aria-label={`${title} API`} className="docs-props">
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>What it does</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.map(([name, type, description], index) => (
          <TableRow key={`${name}-${index}`}>
            <TableCell>
              <code>{name}</code>
            </TableCell>
            <TableCell>{type && <code>{type}</code>}</TableCell>
            <TableCell>
              <Prose text={description} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const SERVER_CONNECTOR = "server-connector";

export default async function Docs({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const registryItem = catalog.find((entry) => entry.slug === slug);
  const uiItem = uiCatalogItem(slug);
  const item = registryItem ?? uiItem;
  const guide = guides.find((entry) => entry.slug === slug);
  const page = item ?? guide;
  if (!page) notFound();

  const text = await guideText(slug, mdxComponents);
  const code = registryItem ? await readFile(registryItem.files[0], "utf8") : (demoCode[slug] ?? uiItem?.usage ?? "");
  const entry = (title: string, id: string) => ({ title, url: `#${id}`, depth: 2 });
  const toc = [
    ...(item
      ? [
          ...(slug === SERVER_CONNECTOR ? [] : [entry("Preview", "preview")]),
          ...(hasExamples(slug) ? [entry("Examples", "examples")] : []),
          entry("Installation", "installation"),
          entry("API reference", "api"),
          entry("Behavior", "behavior"),
        ]
      : []),
    ...(text?.sections ?? []).filter(({ id }) => id).map(({ id, title, depth }) => ({ title, url: `#${id}`, depth })),
  ];

  return (
    <DocsPage href={`/docs/${slug}`} title={page.title} description={page.description} toc={toc}>
      {item && (
        <>
          {slug === SERVER_CONNECTOR ? (
            <Note>
              Install it on your backend and provide authentication, destination configuration and credential storage. See the{" "}
              <Link href="/docs/server">connector guide</Link>.
            </Note>
          ) : (
            <section id="preview" aria-labelledby="preview-title">
              <h2 id="preview-title" className="fui-sr-only">
                Preview
              </h2>
              <ComponentPreview slug={slug} code={code} codeTitle={registryItem ? "Source" : `${slug}-example.tsx`} />
            </section>
          )}
          {slug === "comparison" && (
            <Note>
              Columns, rows and highlights come from your app. Product recommendations, cart state and tool registration belong to
              the example. <Link href="/playground/comparison">Try the shopping assistant</Link>
            </Note>
          )}
          {hasExamples(slug) && (
            <Section id="examples" title="Examples">
              <ComponentExamples slug={slug} />
            </Section>
          )}
          <Section id="installation" title="Installation">
            <Installation slug={slug} />
          </Section>
          <Section id="api" title="API reference">
            <ApiTable title={item.title} props={item.props} />
          </Section>
          <Section id="behavior" title="Behavior">
            <p>{item.note}</p>
          </Section>
        </>
      )}
      {slug === "interactive-demo" && <HomeDemo />}
      {text && <div className="docs-prose">{text.content}</div>}
    </DocsPage>
  );
}
