import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { coveredPrimitives, fabrialsModules, shadcnSnapshot, shimSource } from "@/lib/shims";
import { uiLibraries } from "@/lib/ui-catalog";

const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));

describe("shims", () => {
  it("ship only for primitives @fabrials/ui covers completely, and stay up to date", async () => {
    const modules = await fabrialsModules();
    const covered = coveredPrimitives(modules);
    expect(covered.length).toBeGreaterThanOrEqual(28);
    for (const shim of covered) {
      expect(readFileSync(`registry/shims/${shim.name}.tsx`, "utf8")).toBe(shimSource(shim));
      for (const exported of shim.names) expect(modules[shim.from], `${shim.name} needs ${exported}`).toHaveProperty(exported);
    }
    expect(Object.keys(shadcnSnapshot.items).length).toBeGreaterThan(50);
  });

  it("of a piece on a library of its own come from its address, and install the library in the range the package asks for", () => {
    const { peerDependencies, peerDependenciesMeta } = read("../../packages/ui/package.json");
    const libraries = Object.keys(peerDependenciesMeta).map((name) => `${name}@${peerDependencies[name]}`);
    expect(Object.values(uiLibraries).sort()).toEqual(libraries.sort());
    for (const [address, library] of Object.entries(uiLibraries)) {
      const item = read(`public/r/${address.split("/").at(-1)}.json`);
      expect(item.files[0].content).toContain(`from "${address}"`);
      expect(item.dependencies).toContain(library);
    }
  });
});

describe("published registry", () => {
  it("is committed exactly as the build produces it", () => {
    execFileSync("bun", ["scripts/build-registry.ts", "--check"], { stdio: "pipe" });
    execFileSync("bun", ["scripts/generate-shims.ts", "--check"], { stdio: "pipe" });
    execFileSync("bun", ["scripts/generate-demo-code.ts", "--check"], { stdio: "pipe" });
  }, 60_000);

  it("publishes only Fabrials entries and shims, never another library's components", () => {
    const index = JSON.parse(readFileSync("public/registry.json", "utf8")) as {
      items: { name: string; registryDependencies: string[]; meta: { source: string; license: string } }[];
    };
    expect(index.items.length).toBeGreaterThan(40);
    for (const item of index.items) {
      expect(["fabrials", "shim"], item.name).toContain(item.meta.source);
      expect(item.meta.license, item.name).toBe("MIT");
      // A bare name is shadcn's own; `utils` (cn) is the one an item may ask it for.
      for (const dependency of item.registryDependencies)
        expect(dependency === "utils" || dependency.startsWith("https://ui.fabrials.com/r/"), `${item.name} installs ${dependency}`).toBe(true);
    }
    expect(existsSync("registry/external")).toBe(false);
    expect(existsSync("upstreams")).toBe(false);
  });

  it("installs every package the code of an entry asks for, at once or later", () => {
    const index = JSON.parse(readFileSync("public/registry.json", "utf8")) as { items: { name: string }[] };
    for (const { name } of index.items) {
      const { dependencies, files } = JSON.parse(readFileSync(`public/r/${name}.json`, "utf8")) as { dependencies: string[]; files: { content: string }[] };
      const installed = ["react", ...dependencies.map((dependency) => dependency.replace(/(.)@.*/, "$1"))];
      for (const { content } of files)
        for (const [, asked] of content.matchAll(/(?:from |import\()"((?!\.|@\/|node:)[^"]+)"/g))
          expect(installed, `${name} asks for ${asked}`).toContain(asked!.match(/^(?:@[^/]+\/)?[^/]+/)![0]);
    }
  });

  it("gives the setup entries the Highstorm palette from the design system tokens", () => {
    const init = JSON.parse(readFileSync("public/r/init.json", "utf8"));
    const styles = JSON.parse(readFileSync("public/r/styles.json", "utf8"));
    expect(init.type).toBe("registry:base");
    expect(init.config).toMatchObject({ style: "base-nova", registries: { "@fabrials": "https://ui.fabrials.com/r/{name}.json" } });
    expect(init.cssVars.theme["font-sans"]).toBe("var(--fui-font-sans)");
    expect(init.cssVars.dark.background).toMatch(/^oklch\(/);
    expect(init.cssVars.light.radius).toBe("0.375rem");
    expect(Object.keys(styles.css)).toContain('@import "@fabrials/ui/tokens.css"');
    expect(styles.dependencies[0]).toBe(`@fabrials/ui@^${JSON.parse(readFileSync("../../packages/ui/package.json", "utf8")).version}`);
  });
});
