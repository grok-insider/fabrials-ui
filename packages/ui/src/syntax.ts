/**
 * The highlighter behind CodePanel, CodeBlock and the parts of a tool call: code in, lines of classified tokens out. It is a list of rules
 * for each language and not a grammar engine, so it is small, runs on a server, and gives way to a host's own lines (Shiki's, say).
 */

export type SyntaxToken = { text: string; type?: SyntaxKind };
export type SyntaxKind =
  | "keyword"
  | "string"
  | "number"
  | "function"
  | "type"
  | "comment"
  | "punctuation"
  | "tag"
  | "attribute"
  | "property"
  | "variable"
  | "inserted"
  | "deleted";

/**
 * What to look for, what it is (nothing is plain text), and where to read on: into a place inside this one, by its name, or `out` to the
 * one around it, more than one step at a time if need be. No rule starts with a blank: the reader steps over those.
 */
type Rule = [pattern: RegExp, kind?: SyntaxKind | ((match: RegExpExecArray) => SyntaxToken[]), places?: string];

/** The rules of each place where a language is read in a way of its own. Reading starts in `code`. */
type Language = Record<string, Rule[]> & { code: Rule[] };

const words = (names: string, flags = "") => new RegExp(`\\b(?:${names})\\b`, `y${flags}`);

// A quote or a comment without an end goes on to the end of the text, so an answer that is being written has its colours from the start.
const COMMENT: Rule = [/\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y, "comment"];
const QUOTED: Rule = [/"(?:[^"\\\n]|\\.)*(?:"|$)|'(?:[^'\\\n]|\\.)*(?:'|$)/y, "string"];
const PUNCTUATION: Rule = [/[{}()[\];,.:=<>+\-*/%!&|^~?@]/y, "punctuation"];

const tag = ([, open, name, close = ""]: RegExpExecArray, component: SyntaxKind = "tag"): SyntaxToken[] => [
  { text: open!, type: "punctuation" },
  { text: name!, type: /^[A-Z]/.test(name!) ? component : "tag" },
  { text: close, type: "punctuation" },
];
const element = (match: RegExpExecArray) => tag(match, "type");

const ATTRIBUTES: Rule[] = [
  [/"[^"]*(?:"|$)|'[^']*(?:'|$)/y, "string"],
  [/[A-Za-z_$@:][\w$:.-]*/y, "attribute"],
  [/=/y, "punctuation"],
];

const JS_KEYWORDS =
  "import|export|default|function|return|const|let|var|if|else|for|while|do|switch|case|break|continue|new|class|extends|implements|interface|enum|await|yield|try|catch|finally|throw|typeof|instanceof|in|delete|this|super|null|undefined|true|false|public|private|protected|keyof";
// Words that are names everywhere else: `type` before a name, never in `{ type }` or `type:`.
const JS_SOFT_KEYWORDS = "type|from|of|as|async|static|declare(?: module| global)?|namespace|readonly|satisfies|abstract|override|infer|is|asserts|get|set|void";
const JS_TYPES = "string|number|boolean|unknown|any|never|void|object|bigint|symbol";

const script: Language = {
  code: [
    // First, because it is the most frequent. Without the signs that may open something here: `<`, `/`, `{` and `}`.
    [/[()[\];,.:=>+\-*%!?&|^~@#]+/y, "punctuation"],
    COMMENT,
    QUOTED,
    [/`/y, "string", "template"],
    // A regular expression stands where a value may start, never after a name, a number or a closing bracket.
    [/(?<=(?:^|[=(,:;!&|?{}[\n+>]|\breturn)[ \t]*)\/(?![*/])(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[dgimsuvy]*/y, "string"],
    // `<` opens a tag where a value may start too: right after a name it holds a type or compares, and `<T,>`, `<T extends U>` and
    // `<T>(value: T)` open the parameters of a function.
    [/(?<![\w$)\]])(<)(?!const\s|[\w$]+\s*(?:,|extends\b)|[A-Z][\w$]*>\((?:[\w$]+\??:|\)))([A-Za-z][\w$.:-]*)/y, element, "text tag"],
    [/(?<![\w$)\]])<>/y, "punctuation", "text"],
    [/(<\/)([\w$.:-]*)(\s*>)/y, element],
    [/\{/y, "punctuation", "code"],
    [/\}/y, "punctuation", "out"],
    // After a dot every word is a name.
    [new RegExp(`(?<!(?<!\\.\\.)\\.)\\b(?:${JS_KEYWORDS})\\b(?!\\??:(?!\\n))`, "y"), "keyword"],
    [new RegExp(`(?<!(?<!\\.\\.)\\.)\\b(?:${JS_SOFT_KEYWORDS})(?=\\s+[\\w$"'{([*<\`])`, "y"), "keyword"],
    [new RegExp(`(?<!\\.)\\b(?:${JS_TYPES})\\b(?!\\s*[:(?])`, "y"), "type"],
    [/\b(?:0x[\da-f_]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)n?\b/iy, "number"],
    [/[A-Za-z_$][\w$]*(?=(?:<[^()<>]*(?:<[^()<>]*>[^()<>]*)*>)?\s*\()/y, "function"],
    [/\b[A-Z][\w$]*/y, "type"],
    [/[A-Za-z_$][\w$]*/y, "variable"],
    [/[</]/y, "punctuation"],
  ],
  tag: [
    COMMENT,
    ...ATTRIBUTES,
    [/(?<=[\w$])<[^<>(){}=]*>/y, "type"],
    [/\{/y, "punctuation", "code"],
    [/\/>/y, "punctuation", "out out"],
    [/>/y, "punctuation", "out"],
    [/(?:)/y, undefined, "out out"],
  ],
  // Words between two tags are prose. What cannot stand there (`>`, `}`) says that the tag was a type after all: read on outside it.
  text: [
    [/[^<{>}]+/y],
    [/\{/y, "punctuation", "code"],
    [/(<)([A-Za-z][\w$.:-]*)/y, element, "text tag"],
    [/<>/y, "punctuation", "text"],
    [/(<\/)([\w$.:-]*)(\s*>)?/y, element, "out"],
    [/(?:)/y, undefined, "out"],
  ],
  template: [
    [/(?:[^`\\$]|\\[\s\S]|\$(?!\{))+/y, "string"],
    [/\$\{/y, "punctuation", "code"],
    [/`/y, "string", "out"],
  ],
};

const markup: Language = {
  code: [[/<!--[\s\S]*?(?:-->|$)/y, "comment"], [/(<[!?]?)([A-Za-z][\w:.-]*)/y, tag, "tag"], [/(<\/)([\w:.-]*)(\s*>)?/y, tag], [/[^<]+/y]],
  tag: [...ATTRIBUTES, [/[/?]?>/y, "punctuation", "out"], [/(?:)/y, undefined, "out"]],
};

const jsonRules: Rule[] = [
  [/"(?:[^"\\\n]|\\.)*"(?=\s*:)/y, "property"],
  [/"(?:[^"\\\n]|\\.)*(?:"|$)/y, "string"],
  [/\b(?:true|false|null)\b/y, "keyword"],
  [/-?\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b/iy, "number"],
  [/[{}[\],:]/y, "punctuation"],
];

const shellRules: Rule[] = [
  // A comment starts a line or follows a space; a # inside a word or URL is not one.
  [/(?<![^\s])#[^\n]*/y, "comment"],
  [/"(?:[^"\\\n]|\\.)*"|'[^'\n]*'/y, "string"],
  [/(^|(?<=[\n|;&]\s*))(?:npx|pnpm|yarn|bunx|bun|npm|node|git|curl|docker|cd|export|sudo|cargo|nix)\b/y, "function"],
  [/(?<=\s)--?[\w-]+/y, "attribute"],
  [/\$[\w{}]+/y, "variable"],
  [/[|;&<>\\]/y, "punctuation"],
];

const cssRules: Rule[] = [
  [/\/\*[\s\S]*?(?:\*\/|$)/y, "comment"],
  QUOTED,
  [/@[\w-]+/y, "keyword"],
  [/--[\w-]+/y, "variable"],
  [/[\w-]+(?=\s*:[^:{}]*;)/y, "property"],
  [/#[\da-f]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|ms|s|deg)?\b/iy, "number"],
  [/[\w-]+(?=\()/y, "function"],
  [/[{}();:,>+~*]/y, "punctuation"],
];

const PYTHON_KEYWORDS =
  "def|class|return|if|elif|else|for|while|in|not|and|or|is|None|True|False|import|from|as|with|try|except|finally|raise|lambda|yield|pass|break|continue|global|nonlocal|async|await|assert|del|match|case|self";

const pythonRules: Rule[] = [
  [/#[^\n]*/y, "comment"],
  [/[rRbBuUfF]{0,2}(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:[^"\\\n]|\\.)*(?:"|$)|'(?:[^'\\\n]|\\.)*(?:'|$))/y, "string"],
  [/@[\w.]+/y, "attribute"],
  [words(PYTHON_KEYWORDS), "keyword"],
  [/\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?j?\b/iy, "number"],
  [/[A-Za-z_]\w*(?=\s*\()/y, "function"],
  [/\b[A-Z]\w*/y, "type"],
  [/[A-Za-z_]\w*/y, "variable"],
  PUNCTUATION,
];

const RUST_KEYWORDS =
  "fn|let|mut|pub|use|mod|struct|enum|impl|trait|for|in|if|else|match|while|loop|return|self|Self|crate|super|as|where|const|static|async|await|move|ref|unsafe|dyn|type|true|false|break|continue|extern";

const RUST_TYPES = "u8|u16|u32|u64|u128|usize|i8|i16|i32|i64|i128|isize|f32|f64|bool|char|str";

const rustRules: Rule[] = [
  COMMENT,
  [/r#*"[\s\S]*?(?:"#*|$)|b?"(?:[^"\\]|\\[\s\S])*(?:"|$)|b?'(?:[^'\\\n]|\\.)'/y, "string"],
  [/#!?\[[^\]\n]*\]/y, "attribute"],
  [/'[A-Za-z_]\w*\b(?!')/y, "type"],
  [words(RUST_KEYWORDS), "keyword"],
  [words(RUST_TYPES), "type"],
  [/\b\d[\d_]*(?:\.\d+)?(?:[iuf](?:8|16|32|64|128|size))?\b/y, "number"],
  [/[A-Za-z_]\w*!(?!=)/y, "function"],
  [/[A-Za-z_]\w*(?=\s*(?:::<[^()]*>)?\()/y, "function"],
  [/\b[A-Z]\w*/y, "type"],
  [/[A-Za-z_]\w*/y, "variable"],
  PUNCTUATION,
];

const GO_KEYWORDS =
  "package|import|func|return|if|else|for|range|switch|case|default|break|continue|go|defer|select|chan|map|struct|interface|type|var|const|nil|true|false|fallthrough|goto";
const GO_TYPES = "string|int|int8|int16|int32|int64|uint|uint8|uint16|uint32|uint64|uintptr|float32|float64|complex64|complex128|bool|byte|rune|error|any";

const goRules: Rule[] = [
  COMMENT,
  [/`[^`]*(?:`|$)/y, "string"],
  QUOTED,
  [words(GO_KEYWORDS), "keyword"],
  [words(GO_TYPES), "type"],
  [/\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?\b/iy, "number"],
  [/[A-Za-z_]\w*(?=\s*\()/y, "function"],
  [/\b[A-Z]\w*/y, "type"],
  [/[A-Za-z_]\w*/y, "variable"],
  PUNCTUATION,
];

const SQL_KEYWORDS =
  "select|from|where|join|left|right|inner|outer|full|cross|on|and|or|not|null|is|in|as|insert|into|values|update|set|delete|create|table|view|alter|add|drop|column|index|primary|key|foreign|references|group|by|order|having|limit|offset|distinct|union|all|case|when|then|else|end|with|returning|default|unique|constraint|begin|commit|rollback|exists|between|like|ilike|asc|desc|true|false|if|cascade|grant|revoke|to|using|lateral|over|partition|window|interval|filter|coalesce|returns|language|function|trigger|for|each|row|execute|procedure";

const sqlRules: Rule[] = [
  [/--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/y, "comment"],
  [/'(?:[^']|'')*(?:'|$)/y, "string"],
  [/"(?:[^"]|"")*"/y, "property"],
  [words(SQL_KEYWORDS, "i"), "keyword"],
  [/\b\d+(?:\.\d+)?\b/y, "number"],
  [/[A-Za-z_]\w*(?=\s*\()/y, "function"],
  [/::/y, "punctuation"],
  [/[$:@]\w+/y, "variable"],
  [/[A-Za-z_]\w*/y, "variable"],
  [/[(),;.*=<>+\-/%!|]/y, "punctuation"],
];

const yamlRules: Rule[] = [
  [/(?<![^\s])#[^\n]*/y, "comment"],
  [/"(?:[^"\\\n]|\\.)*"|'(?:[^'\n]|'')*'/y, "string"],
  [/[\w.$/-]+(?=\s*:(?:\s|$))/my, "property"],
  [/[&*][\w-]+/y, "variable"],
  [/\b(?:true|false|yes|no|on|off|null)\b|~/y, "keyword"],
  [/-?\b\d+(?:\.\d+)?\b/y, "number"],
  [/[-:|>?[\]{},]/y, "punctuation"],
];

const tomlRules: Rule[] = [
  [/(?<![^\s])#[^\n]*/y, "comment"],
  // A table header starts its line; a [ after a key is an array.
  [/(?<=^[ \t]*)\[\[?[^\]\n]+\]\]?/my, "type"],
  [/"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\\n]|\\.)*"|'[^'\n]*'/y, "string"],
  [/[\w.-]+(?=\s*=)/y, "property"],
  [/\b(?:true|false)\b/y, "keyword"],
  [/[+-]?\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?\b/iy, "number"],
  [/[=[\]{},.]/y, "punctuation"],
];

// A diff is read a line at a time: what a line starts with says what it is.
const diffRules: Rule[] = [
  [/^(?:diff |index |--- |\+\+\+ )[^\n]*/my, "comment"],
  [/^@@[^\n]*/my, "keyword"],
  [/^\+[^\n]*/my, "inserted"],
  [/^-[^\n]*/my, "deleted"],
  [/[^\n]+/y, "variable"],
];

const LANGUAGES: Record<string, Rule[] | Language> = {
  ts: script,
  tsx: script,
  js: script,
  jsx: script,
  mjs: script,
  typescript: script,
  javascript: script,
  json: jsonRules,
  jsonc: [COMMENT, ...jsonRules],
  bash: shellRules,
  sh: shellRules,
  shell: shellRules,
  zsh: shellRules,
  css: cssRules,
  html: markup,
  xml: markup,
  py: pythonRules,
  python: pythonRules,
  rs: rustRules,
  rust: rustRules,
  go: goRules,
  golang: goRules,
  sql: sqlRules,
  postgres: sqlRules,
  postgresql: sqlRules,
  yaml: yamlRules,
  yml: yamlRules,
  toml: tomlRules,
  diff: diffRules,
  patch: diffRules,
};

/** Languages with rules; anything else renders as plain text. */
export const highlightedLanguages = Object.keys(LANGUAGES);

function tokenize(code: string, language: Language): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  const inside = ["code"];
  let at = 0;
  // Neighbours of one kind are one token: every token with a kind is an element on the page.
  const add = ({ text, type }: SyntaxToken) => {
    const last = tokens[tokens.length - 1];
    if (last && last.type === type) last.text += text;
    else tokens.push({ text, type });
  };
  outer: while (at < code.length) {
    const start = at;
    while (code.charCodeAt(at) <= 32) at += 1;
    if (at > start) add({ text: code.slice(start, at) });
    for (const [pattern, kind, places] of language[inside[inside.length - 1]!]!) {
      pattern.lastIndex = at;
      const match = pattern.exec(code);
      if (!match) continue;
      if (typeof kind === "function") kind(match).forEach(add);
      else if (match[0]) add({ text: match[0], type: kind });
      at += match[0].length;
      for (const place of places?.split(" ") ?? []) {
        if (place !== "out") inside.push(place);
        else if (inside.length > 1) inside.pop();
      }
      continue outer;
    }
    add({ text: code.charAt(at) });
    at += 1;
  }
  return tokens;
}

/** Code as lines of tokens. Tokens that span lines (comments, template strings) are split per line. */
export function highlightCode(code: string, language?: string): SyntaxToken[][] {
  const rules = LANGUAGES[(language ?? "").toLowerCase()];
  const tokens: SyntaxToken[] = rules ? tokenize(code, Array.isArray(rules) ? { code: rules } : rules) : [{ text: code }];
  const lines: SyntaxToken[][] = [[]];
  for (const token of tokens) {
    const parts = token.text.split("\n");
    parts.forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part) lines[lines.length - 1]!.push({ text: part, type: token.type });
    });
  }
  return lines;
}

/** The commands each package manager uses to run and to install packages. */
export const PACKAGE_MANAGERS = {
  npm: { run: "npx", install: "npm install" },
  pnpm: { run: "pnpm dlx", install: "pnpm add" },
  yarn: { run: "yarn dlx", install: "yarn add" },
  bun: { run: "bunx --bun", install: "bun add" },
} as const;

export type PackageManager = keyof typeof PACKAGE_MANAGERS;

/** "shadcn@latest add @fabrials/button" as each package manager writes it. */
export function packageCommand(manager: PackageManager, command: string, kind: "run" | "install" = "run"): string {
  return `${PACKAGE_MANAGERS[manager][kind]} ${command}`;
}
