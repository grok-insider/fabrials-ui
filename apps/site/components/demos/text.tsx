"use client";

import type { ReactNode } from "react";
import { Ellipsis } from "lucide-react";
import {
  AnnotationList,
  Bdi,
  CodePanel,
  CodeTabs,
  DescriptionDetails,
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  dirOf,
  ForeignText,
  IconButton,
  interpolate,
  Kbd,
  KbdGroup,
  MarkedText,
  PackageInstall,
  scriptDirection,
  Snippet,
  TextDiff,
  TruncatedText,
} from "@fabrials/ui";
import { Frame } from "@/components/demo-frame";

const TITLES = [
  "Short title",
  "Quarterly planning notes for the storage migration and the retention policy review",
  "Draft reply",
];

function TruncatedDemo() {
  return (
    <Frame width="fit">
      <ul className="grid w-72 max-w-full gap-1">
        {TITLES.map((title) => (
          <li key={title} className="flex min-h-10 min-w-0 items-center gap-2 rounded-plate bg-card ps-4 pe-1 text-sm">
            <TruncatedText side="right" sideOffset={40}>
              {title}
            </TruncatedText>
            <IconButton label={`Actions for ${title}`} size="icon-sm" variant="ghost">
              <Ellipsis aria-hidden />
            </IconButton>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

const LAYOUT_BEFORE = `import "./globals.css";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}`;

const LAYOUT_AFTER = `import "./globals.css";
import { ThemeProvider } from "@fabrials/ui";

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}`;

// One sample with the lines of both: those taken away, and those added.
const LAYOUT_DIFF = `import "./globals.css";
import { ThemeProvider } from "@fabrials/ui";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}`;

const WORDS = [
  ['dirOf("ar-EG")', dirOf("ar-EG")],
  ['dirOf("pa-PK")', dirOf("pa-PK")],
  ['scriptDirection("123")', scriptDirection("123") ?? "none"],
] as const;

function ForeignTextDemo() {
  return (
    <Frame width="form">
      <p className="leading-relaxed">
        The Arabic word <ForeignText lang="ar">كتاب</ForeignText> means book, and the Hebrew{" "}
        <ForeignText lang="he">שלום</ForeignText> is hello. A name nobody tagged is isolated too: <Bdi>مريم</Bdi> and{" "}
        <Bdi>Ada Rivera</Bdi>.
      </p>
      <p className="leading-relaxed">
        {interpolate("In a sentence of a translation: {word} means {meaning}.", {
          word: <ForeignText lang="ar">كتاب</ForeignText>,
          meaning: "book",
        })}
      </p>
      <DescriptionList layout="auto">
        {WORDS.map(([call, answer]) => (
          <DescriptionItem key={call}>
            <DescriptionTerm>
              <code className="fui-code">{call}</code>
            </DescriptionTerm>
            <DescriptionDetails>{answer}</DescriptionDetails>
          </DescriptionItem>
        ))}
      </DescriptionList>
    </Frame>
  );
}

const WRITTEN = "Je suis allé au marché et j'ai achete des pommes.";

const MARKED = [
  {
    id: "agreement",
    start: WRITTEN.indexOf("achete"),
    end: WRITTEN.indexOf("achete") + "achete".length,
    severity: "error" as const,
  },
  { id: "style", start: WRITTEN.indexOf("marché"), end: WRITTEN.indexOf("marché") + "marché".length, severity: "note" as const },
];

const ANNOTATIONS = [
  {
    id: "agreement",
    severity: "error" as const,
    title: "Agreement",
    before: "achete",
    after: "acheté",
    children: "The past participle of an -er verb ends in -é.",
  },
  {
    id: "style",
    severity: "note" as const,
    title: "A fact worth keeping",
    children: "au marché is the usual way to say at the market.",
  },
];

function MarkedTextDemo() {
  return (
    <Frame width="form">
      <MarkedText lang="fr" ranges={MARKED} text={WRITTEN} />
      <AnnotationList items={ANNOTATIONS} textDir="ltr" textLang="fr" />
      <TextDiff after="j'ai acheté des pommes" before="j'ai achete des pommes" lang="fr" legend />
    </Frame>
  );
}

export const demos: Record<string, () => ReactNode> = {
  "code-panel": () => (
    <div className="grid w-full gap-4">
      <CodePanel
        title="app/layout.tsx"
        language="tsx"
        code={LAYOUT_DIFF}
        lineNumbers
        addedLines={[2, 7, 9, 10, 11]}
        removedLines={[6, 8]}
        highlightWords={["ThemeProvider"]}
      />
      <CodePanel bare language="bash" code="bunx --bun shadcn@latest add @fabrials/dialog" />
    </div>
  ),
  "code-tabs": () => (
    <CodeTabs
      className="w-full"
      label="Layout versions"
      items={[
        { value: "after", label: "With theme", code: LAYOUT_AFTER, language: "tsx", highlightLines: [2, 7, 8, 9] },
        { value: "before", label: "Before", code: LAYOUT_BEFORE, language: "tsx" },
        {
          value: "json",
          label: "components.json",
          code: `{\n  "style": "base-nova",\n  "registries": {\n    "@fabrials": "https://ui.fabrials.com/r/{name}.json"\n  }\n}`,
          language: "json",
        },
      ]}
    />
  ),
  "foreign-text": () => <ForeignTextDemo />,
  kbd: () => (
    <Frame width="fit">
      <p className="text-sm">
        Open the palette with{" "}
        <KbdGroup>
          <Kbd mod />
          <Kbd>K</Kbd>
        </KbdGroup>
        , or go to the inbox with{" "}
        <KbdGroup sequence>
          <Kbd>g</Kbd>
          <Kbd>i</Kbd>
        </KbdGroup>
      </p>
    </Frame>
  ),
  "marked-text": () => <MarkedTextDemo />,
  "package-install": () => (
    <div className="grid w-full gap-4">
      <PackageInstall command="shadcn@latest add @fabrials/button @fabrials/dialog" persistKey={null} />
      <PackageInstall command="@fabrials/ui" kind="install" persistKey={null} />
    </div>
  ),
  snippet: () => (
    <Frame width="wide">
      <Snippet label="Linux and macOS install">{"curl -fsSL https://fabrials.com/install/spanreed.sh | sh"}</Snippet>
      <Snippet label="Windows install" prompt=">">
        {"irm https://fabrials.com/install/spanreed.ps1 | iex"}
      </Snippet>
    </Frame>
  ),
  "truncated-text": () => <TruncatedDemo />,
};
