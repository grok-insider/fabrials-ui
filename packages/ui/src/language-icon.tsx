import { lazy, Suspense, type ComponentProps, type CSSProperties } from "react";
import { Braces, Database, FileCode2, FileText } from "lucide-react";
import { languageAliases, languageMarks, type LanguageId, type LanguageMark } from "./language-marks";
import { classes, entry } from "./shared";

// Languages without a logo of their own (or whose logo cannot be shared here) get a plain glyph in the bar's ink.
const GLYPHS: Record<string, typeof FileCode2> = {
  sql: Database,
  postgres: Database,
  postgresql: Database,
  psql: Database,
  mysql: Database,
  sqlite: Database,
  plsql: Database,
  tsql: Database,
  json: Braces,
  jsonc: Braces,
  json5: Braces,
  text: FileText,
  txt: FileText,
  plain: FileText,
  plaintext: FileText,
};

const nameOf = (language = "") => language.trim().toLowerCase().replace(/^\./, "");

/** The logo a language name or file extension answers to ("py", "python", "tsx"), or null when it has none. */
export function languageMark(language?: string): (LanguageMark & { id: LanguageId }) | null {
  const id = entry(languageAliases, nameOf(language));
  return id ? { id, ...languageMarks[id] } : null;
}

type MarkProps = ComponentProps<"svg"> & { mark: LanguageMark & { id: LanguageId } };

const Mark = ({ mark, style, ...props }: MarkProps) => (
  <svg
    data-ink={mark.ink ? "" : undefined}
    data-language={mark.id}
    fill="currentColor"
    style={{ "--fui-language-color": mark.color, ...style } as CSSProperties}
    viewBox="0 0 24 24"
    {...props}
  >
    <path d={mark.path} />
  </svg>
);

// A logo that cannot be fetched stays the glyph of a file: it is never worth an error.
const FetchedMark = /* @__PURE__ */ lazy(() =>
  import("./language-marks-more").then(
    ({ morePaths }) => ({ default: ({ mark, ...props }: MarkProps) => <Mark mark={{ ...mark, path: morePaths[mark.id] }} {...props} /> }),
    () => ({ default: ({ mark: _, ...props }: MarkProps) => <FileCode2 {...props} /> }),
  ),
);

export type LanguageIconProps = Omit<ComponentProps<"svg">, "children"> & {
  /** A language name or file extension: ts, tsx, py, rust, go, bash, yaml… */
  language?: string;
};

/**
 * The logo of a code sample's language, in its own colour, as an editor's tab shows it. A language that has none here gets a plain glyph
 * in the ink around it: a database for SQL, braces for JSON, a page of code otherwise. So does, for a moment, one that `CodePanel` does
 * not highlight (Swift, Kotlin, Java and a dozen more): its logo is fetched the first time one is drawn. Decorative: always put the
 * language or the file's name beside it. A logo too dark for the dark theme takes the text's ink there.
 */
export function LanguageIcon({ language, className, ...rest }: LanguageIconProps) {
  const props = { "aria-hidden": true, "data-slot": "language-icon", focusable: false, className: classes("fui-language-icon", className), ...rest };
  const mark = languageMark(language);
  if (mark?.path) return <Mark mark={mark} {...props} />;
  const name = nameOf(language);
  const Glyph = entry(GLYPHS, name) ?? (name ? FileCode2 : FileText);
  const glyph = <Glyph {...props} />;
  if (!mark) return glyph;
  return (
    <Suspense fallback={glyph}>
      <FetchedMark mark={mark} {...props} />
    </Suspense>
  );
}
