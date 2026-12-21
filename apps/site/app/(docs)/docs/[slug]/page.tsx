import { isValidElement, type ComponentProps, type ReactNode } from "react";
import Link from "next/link";
import { readFile } from "node:fs/promises";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { remarkCodeTitle } from "@/lib/remark-code-title";
import { getTableOfContents } from "fumadocs-core/content/toc";
import { Info, Lightbulb } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  File,
  Files,
  Folder,
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@fabrials/ui";
import { WebMCPSetup } from "@/components/webmcp-setup";
import { HomeDemo } from "@/components/demo/home-demo";
import { catalog, guides } from "@/lib/catalog";
import { uiCatalog, uiCatalogItem } from "@/lib/ui-catalog";
import { docsPages } from "@/lib/docs-nav";
import { DocsShell } from "@/components/docs/docs-shell";
import { ComponentPreview } from "@/components/component-preview";
import { ComponentExamples } from "@/components/component-examples";
import { hasExamples } from "@/lib/example-slugs";
import { demoCode } from "@/lib/demo-code.generated";
import { CodeBlock } from "@/components/code-block";
import { shimIndex } from "@/lib/shims-index.generated";

const REGISTRY = "https://ui.fabrials.com/r";
const shimNames = new Set(shimIndex.map((shim) => shim.name));

export function generateStaticParams() {
  return [...catalog, ...guides, ...uiCatalog].map((x) => ({ slug: x.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return {
    title: [...catalog, ...guides, ...uiCatalog].find((x) => x.slug === slug)?.title ?? "Documentation",
  };
}

function Heading({
  level,
  id,
  children,
}: {
  level: 2 | 3;
  id?: string;
  children: ReactNode;
}) {
  const Tag = level === 2 ? "h2" : "h3";
  return (
    <Tag id={id} className="docs-heading">
      {id ? (
        <a href={`#${id}`} className="docs-heading-anchor">
          {children}
        </a>
      ) : (
        children
      )}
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

function Note({
  title,
  children,
  icon = "info",
}: {
  title: string;
  children: ReactNode;
  icon?: "info" | "tip";
}) {
  const Icon = icon === "tip" ? Lightbulb : Info;
  return (
    <Alert className="docs-callout">
      <Icon aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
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

export default async function Docs({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const registryItem = catalog.find((x) => x.slug === slug);
  const uiItem = uiCatalogItem(slug);
  const item = registryItem ?? uiItem;
  const guide = guides.find((x) => x.slug === slug);
  if (!item && !guide) notFound();
  let source = "";
  if (registryItem) source = await readFile(registryItem.files[0], "utf8");
  const usage = uiItem?.usage ?? "";
  const designDoc = slug === "design";
  const mdx = designDoc
    ? (await readFile("../../DESIGN.md", "utf8")).replace(/^# .*\n+/, "")
    : await readFile(`content/${slug}.mdx`, "utf8").catch(() => "");
  const contentToc = getTableOfContents(mdx).map(({ title, url, depth }) => ({
    title,
    url,
    depth,
  }));
  const page = docsPages.find((entry) => entry.href === `/docs/${slug}`);
  const toc = item
    ? [
        ...(slug === "server-connector" ? [] : [{ title: "Preview", url: "#preview", depth: 2 }]),
        ...(hasExamples(slug) ? [{ title: "Examples", url: "#examples", depth: 2 }] : []),
        { title: "Installation", url: "#installation", depth: 2 },
        { title: "API reference", url: "#api", depth: 2 },
        { title: "Behavior", url: "#behavior", depth: 2 },
        { title: "Accessibility", url: "#accessibility", depth: 2 },
        ...contentToc,
      ]
    : contentToc;

  return (
    <DocsShell
      toc={toc}
      header={
        <PageHeader
          eyebrow={page ? `${page.section} / ${page.group}` : "Documentation"}
          title={item?.title ?? guide?.title}
          description={item?.description ?? page?.description}
          actions={
            item && (
              <Badge>{uiItem ? uiItem.package : "Registry"}</Badge>
            )
          }
        />
      }
    >
      {item && (
        <>
          {slug === "server-connector" ? (
            <Note title="Node server adapter">
              Install it on your backend and provide authentication, destination configuration and
              credential storage. See the <Link href="/docs/server">connector guide</Link>.
            </Note>
          ) : (
            <section id="preview" aria-label="Component preview" className="docs-section docs-section-first">
              <ComponentPreview
                slug={slug}
                code={uiItem ? (demoCode[slug] ?? usage) : source}
                codeLabel={uiItem ? "Code" : "Source code"}
                codeTitle={uiItem ? `${slug}-example.tsx` : "Source code"}
              />
            </section>
          )}
          {slug === "comparison" && (
            <Note title="Any set of options" icon="tip">
              Columns, rows and optional highlights are controlled by your app. Product
              recommendations, cart state and tool registration belong to the example.{" "}
              <Link href="/playground#comparison">Explore the shopping example</Link>
            </Note>
          )}
          {hasExamples(slug) && (
            <Section id="examples" title="Examples">
              <ComponentExamples slug={slug} />
            </Section>
          )}
          <Section id="installation" title="Installation">
            {uiItem ? (
              <ol className="docs-steps">
                <li className="docs-step">
                  <p>
                    {uiItem.exports.length > 0 ? (
                      <>
                        Import the control from <code>{uiItem.package}</code>, after{" "}
                        <Link href="/docs/installation">setting the app up</Link>.
                      </>
                    ) : (
                      <>
                        Nothing to import: these are CSS custom properties, already declared for every theme in{" "}
                        <code>{uiItem.package}</code>, so the page is ready once{" "}
                        <Link href="/docs/installation">the app is set up</Link>.
                      </>
                    )}
                  </p>
                  <CodeBlock code={usage} label={uiItem.exports.length > 0 ? "TypeScript" : "CSS"} />
                </li>
                {shimNames.has(slug) && (
                  <li className="docs-step">
                    <p>
                      Or install it under shadcn&apos;s name, so code that imports{" "}
                      <code>@/components/ui/{slug}</code> gets this control. See{" "}
                      <Link href="/docs/shims">shims</Link>.
                    </p>
                    <CodeBlock variant="command" code={`npx shadcn@latest add @fabrials/${slug}`} label="Terminal" />
                  </li>
                )}
              </ol>
            ) : (
              <ol className="docs-steps">
                <li className="docs-step">
                  <p>Add the registry entry to your app.</p>
                  <CodeBlock variant="command" code={`npx shadcn@latest add @fabrials/${slug}`} label="Terminal" />
                  <p>
                    Without the <Link href="/docs/installation#add-the-registry">named registry</Link>, use the
                    address: <code>{`${REGISTRY}/${slug}.json`}</code>
                  </p>
                </li>
              </ol>
            )}
          </Section>
          <Section id="api" title="API reference">
            <Table aria-label={`${item.title} API`} className="docs-props">
              <colgroup>
                <col className="docs-props-col-name" />
                <col className="docs-props-col-type" />
                <col className="docs-props-col-desc" />
              </colgroup>
              <TableHeader>
                <TableRow>
                  <TableHead>Prop / export</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {item.props.map(([name, type, description], index) => (
                  <TableRow key={`${name}-${index}`}>
                    <TableCell data-label="Prop / export" className="docs-prop-cell-name">
                      <code className="docs-prop-name">{name}</code>
                    </TableCell>
                    <TableCell data-label="Type" className="docs-prop-cell-type">
                      {type ? <code className="docs-type">{type}</code> : <span className="docs-type-empty">—</span>}
                    </TableCell>
                    <TableCell data-label="Description" className="docs-prop-cell-desc">
                      {description}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>
          <Section id="behavior" title="Behavior">
            <p>{item.note}</p>
          </Section>
          <Section id="accessibility" title="Accessibility">
            <Note title="Keyboard and contrast">
              Keep visible labels, keyboard focus and status announcements when customizing. These
              components inherit your theme; maintain sufficient contrast in both color modes. The
              preview is keyboard operable.
            </Note>
          </Section>
        </>
      )}
      {slug === "interactive-demo" && <HomeDemo />}
      {mdx && (
        <div className="docs-prose">
          <MDXRemote
            source={mdx}
            options={{ mdxOptions: { remarkPlugins: [remarkGfm, remarkCodeTitle], rehypePlugins: [rehypeSlug], format: designDoc ? "md" : "mdx" } }}
            components={mdxComponents}
          />
        </div>
      )}
    </DocsShell>
  );
}
