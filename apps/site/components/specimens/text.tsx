"use client";

import type { ReactNode } from "react";
import {
  CodePanel,
  CodeTabs,
  ForeignText,
  Kbd,
  KbdGroup,
  MarkedText,
  PackageInstall,
  Snippet,
  TruncatedText,
} from "@fabrials/ui";
import { Small } from "./parts";

const WRITTEN = "J'ai achete deux pommes.";

export const specimens: Record<string, () => ReactNode> = {
  "code-panel": () => (
    <Small at={0.85}>
      <CodePanel code={"--brand: #2a63c4;\n--radius: 4px;"} language="css" title="theme.css" />
    </Small>
  ),
  "code-tabs": () => (
    <Small at={0.85}>
      <CodeTabs
        items={[
          { value: "ts", label: "Now", code: "export const tide = 2;", language: "ts" },
          { value: "before", label: "Before", code: "export const tide = 1;", language: "ts" },
        ]}
        label="Versions"
      />
    </Small>
  ),
  "foreign-text": () => (
    <p className="text-sm leading-relaxed">
      The word <ForeignText lang="ar">كتاب</ForeignText> means book, and <ForeignText lang="he">שלום</ForeignText> is hello.
    </p>
  ),
  kbd: () => (
    <div className="flex items-center gap-4">
      <KbdGroup>
        <Kbd>Ctrl</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>
      <KbdGroup sequence>
        <Kbd>g</Kbd>
        <Kbd>i</Kbd>
      </KbdGroup>
    </div>
  ),
  "marked-text": () => (
    <MarkedText
      lang="fr"
      ranges={[{ id: "verb", start: WRITTEN.indexOf("achete"), end: WRITTEN.indexOf(" deux"), severity: "error" }]}
      text={WRITTEN}
    />
  ),
  "package-install": () => (
    <Small at={0.8}>
      <PackageInstall command="@fabrials/ui" kind="install" persistKey={null} />
    </Small>
  ),
  snippet: () => (
    <Small at={0.85}>
      <Snippet label="Install">bun add @fabrials/ui</Snippet>
    </Small>
  ),
  "truncated-text": () => (
    <div className="grid w-full max-w-44 gap-2 text-sm">
      <TruncatedText>Draft reply</TruncatedText>
      <TruncatedText>Planning notes of the north quay</TruncatedText>
    </div>
  ),
};
