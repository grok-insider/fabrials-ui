import type { ReactNode } from "react";
import { ChevronRight, File as FileIcon, Folder as FolderIcon } from "lucide-react";

type Entry = {
  name: string;
  /** What it is, at the end of the row. */
  note?: string;
};

/** The files a command creates, for the guides. A folder is the browser's own disclosure: it needs no script, and what it hides can be found in the page. */
export function Files({ children }: { children: ReactNode }) {
  return (
    <div className="docs-files">
      <ul role="list">{children}</ul>
    </div>
  );
}

export function Folder({ name, note, defaultOpen, children }: Entry & { defaultOpen?: boolean; children: ReactNode }) {
  return (
    <li>
      <details open={defaultOpen}>
        <summary>
          <ChevronRight aria-hidden />
          <FolderIcon aria-hidden />
          <code>{name}</code>
          {note && <small>{note}</small>}
        </summary>
        <ul role="list">{children}</ul>
      </details>
    </li>
  );
}

export function File({ name, note }: Entry) {
  return (
    <li>
      <span>
        <FileIcon aria-hidden />
        <code>{name}</code>
        {note && <small>{note}</small>}
      </span>
    </li>
  );
}
