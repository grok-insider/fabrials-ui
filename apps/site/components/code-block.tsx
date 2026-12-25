"use client";

import { CodePanel, PackageInstall } from "@fabrials/ui";

/** Code in the documentation: an `npx` command for each package manager, anything else as it stands. It has a head when it has a name. */
export function CodeBlock({ code, language = "tsx", title }: { code: string; language?: string; title?: string }) {
  const text = code.trim();
  const command = /^npx (\S[^\n]*)$/.exec(text)?.[1];
  if (command) return <PackageInstall command={command} />;
  return <CodePanel bare={!title} code={text} language={language} title={title} />;
}
