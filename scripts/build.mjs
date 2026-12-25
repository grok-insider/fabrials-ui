import { build } from "vite";
import { Features, transform } from "lightningcss";
import { cp, readdir, copyFile, readFile, rename, rm, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// Each package builds into dist.next and then replaces dist in one rename, so a
// running dev server (Next, Storybook) never reads a half-written package.
const staging = "dist.next";
// A source file is a client module when the directive is its first statement.
const clientDirective = /^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*["']use client["'];?/;

/** Whether a source text opens with the "use client" directive (comments may come before it). */
export function isClientSource(code) {
  return clientDirective.test(code);
}

/**
 * A package's stylesheet, as the concatenation of its parts in the order of
 * `src/styles/order.json`. `src/styles.css` imports the same parts for a dev server;
 * what ships is this one file, so a product imports one sheet.
 */
export async function stylesheet(directory) {
  const parts = resolve(directory, "src/styles");
  const order = JSON.parse(await readFile(resolve(parts, "order.json"), "utf8"));
  const texts = await Promise.all(
    order.map((file) => readFile(resolve(parts, file), "utf8")),
  );
  return texts.join("");
}

/**
 * The same sheet with the whitespace and the comments gone, ready to ship. No targets
 * are set, so nothing is lowered or prefixed: oklch, colour-mix, nesting, @layer,
 * @property and logical properties stay exactly as written, and no rule moves.
 */
export function minifyStyles(css, filename) {
  // The minifier drops every comment, so the notices a licence requires beside adapted
  // code (written `/*! … *\/` in the parts) are put back at the top of the sheet.
  const notices = css.match(/\/\*![\s\S]*?\*\//g) ?? [];
  const body = transform({ filename, code: Buffer.from(css), minify: true }).code.toString();
  return notices.length ? `${notices.join("")}${body}` : body;
}

/**
 * The token sheet as products get it. The source writes a colour once, `light-dark(light, dark)`. Here that one function
 * becomes a pair of toggle properties beside every `color-scheme`, so a browser without it still paints both themes and a
 * script that reads a token gets a colour. Nothing else is lowered, and the sheet stays readable.
 *
 * The pair takes our own name: a host whose build runs Lightning CSS writes that tool's names beside its own `color-scheme`, and
 * would switch our colours with them.
 */
export function compileTokens(css, filename) {
  const { code } = transform({ filename, code: Buffer.from(css), include: Features.LightDark });
  const sheet = code.toString().replaceAll("--lightningcss-", "--fui-scheme-");
  return `/* Written by the build from src/tokens.css, where each colour is one light-dark(light, dark). */\n${sheet}`;
}

/** A declaration file with the extension on each import of a neighbour, as TypeScript asks for under `node16` and `nodenext`. */
export const withExtensions = (declaration) => declaration.replace(/(from |import\()"(\.\/[\w-]+)"/g, '$1"$2.js"');

/** Bundles one package's modules into `outDir` (relative to the package), one file per source module. */
export async function bundle(name, outDir) {
  const directory = resolve(root, "packages", name);
  const clientModules = new Set();
  await build({
    configFile: false,
    root: directory,
    logLevel: "warn",
    plugins: [
      {
        name: "client-entry-boundary",
        enforce: "pre",
        // The bundler drops module-level directives, so the build remembers which
        // sources carried one and writes it back as the banner of that module.
        transform(code, id) {
          const directive = /\.[jt]sx?$/.test(id) ? clientDirective.exec(code) : null;
          if (!directive) return;
          clientModules.add(id);
          return { code: code.replace(directive[0], directive[0].replace(/["']use client["'];?$/, "")), map: null };
        },
      },
    ],
    build: {
      target: "es2022",
      minify: false,
      outDir,
      emptyOutDir: true,
      lib: {
        // Subpath exports that the index does not re-export are entries of their own,
        // or tree-shaking drops what the index does not use.
        entry:
          name === "ui"
            ? {
                index: resolve(directory, "src/index.ts"),
                dither: resolve(directory, "src/dither.ts"),
                "spreadsheet-read": resolve(directory, "src/spreadsheet-read.ts"),
                export: resolve(directory, "src/export.ts"),
              }
            : {
                index: resolve(directory, "src/index.tsx"),
                markdown: resolve(directory, "src/markdown.ts"),
              },
        formats: ["es"],
      },
      rolldownOptions: {
        external: (id) => !id.startsWith(".") && !id.startsWith("/"),
        onwarn(warning, warn) {
          if (warning.code !== "MODULE_LEVEL_DIRECTIVE") warn(warning);
        },
        output: {
          preserveModules: true,
          preserveModulesRoot: resolve(directory, "src"),
          entryFileNames: "[name].js",
          // A module is a client boundary when its source says so, and only then:
          // pure helpers and hook-free components stay callable from a Server
          // Component. The index barrels carry no directive: a "use client" barrel
          // makes bundlers keep every export (charts included) wherever one
          // component is imported.
          banner: (chunk) => (clientModules.has(chunk.facadeModuleId ?? "") ? '"use client";' : ""),
        },
      },
    },
  });
}

async function distribute(name) {
  const directory = resolve(root, "packages", name);
  await bundle(name, staging);
  execFileSync(
    process.execPath,
    [
      resolve(root, "node_modules/@typescript/native/bin/tsc"),
      "-p",
      resolve(directory, "tsconfig.build.json"),
      "--outDir",
      resolve(directory, staging),
    ],
    { stdio: "inherit", cwd: root },
  );
  for (const file of await readdir(resolve(directory, staging)))
    if (file.endsWith(".d.ts")) {
      const target = resolve(directory, staging, file);
      await writeFile(target, withExtensions(await readFile(target, "utf8")));
    }
  for (const file of await readdir(resolve(directory, "src"))) {
    if (!file.endsWith(".css") || file === "styles.css") continue;
    const target = resolve(directory, staging, file);
    if (file === "tokens.css") await writeFile(target, compileTokens(await readFile(resolve(directory, "src", file), "utf8"), file));
    else await copyFile(resolve(directory, "src", file), target);
  }
  // What ships is one sheet, minified; the same bytes unminified sit beside it for
  // whoever reads a rule in a browser's inspector and wants it readable.
  const styles = await stylesheet(directory);
  await writeFile(resolve(directory, staging, "styles.readable.css"), styles);
  await writeFile(
    resolve(directory, staging, "styles.css"),
    minifyStyles(styles, `${name}/styles.css`),
  );
  if (name === "ui") await cp(resolve(directory, "fonts"), resolve(directory, staging, "fonts"), { recursive: true });
  await rm(resolve(directory, "dist.old"), { recursive: true, force: true });
  await rename(resolve(directory, "dist"), resolve(directory, "dist.old")).catch(() => {});
  await rename(resolve(directory, staging), resolve(directory, "dist"));
  await rm(resolve(directory, "dist.old"), { recursive: true, force: true });
  const manifest = JSON.parse(
    await readFile(resolve(directory, "package.json"), "utf8"),
  );
  console.log(`Built ${manifest.name}@${manifest.version}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  for (const name of ["ui", "ai-ui"]) await distribute(name);
