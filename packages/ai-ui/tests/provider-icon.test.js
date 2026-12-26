import { expect, test } from "bun:test";
import { providerBrand } from "../src/provider-icon";
import { providerIcons } from "../src/provider-icon-data";

test("opencode go uses the opencode mark", () => {
  expect(providerBrand("opencode-go")).toBe("opencode");
  expect(providerBrand("OpenCode-Go")).toBe("opencode");
  expect(providerBrand("opencode")).toBe("opencode");
  expect(providerIcons.opencode).toContain('fill="#F1ECEC"');
  expect(providerIcons.opencode).toContain('fill="#5A5858"');
});

test("known providers keep their marks", () => {
  expect(providerBrand("grok")).toBe("grok");
  expect(providerBrand("xai")).toBe("grok");
  expect(providerBrand("codex")).toBe("openai");
  expect(providerBrand("nous")).toBe("nousresearch");
  for (const id of Object.keys(providerIcons)) expect(providerBrand(id)).toBe(id);
  expect(providerBrand("__proto__")).toBe(null);
  expect(providerBrand("mystery")).toBe(null);
  expect(providerBrand("constructor")).toBe(null);
  expect(providerBrand("grok/ada-work")).toBe("grok");
});

test("a mark keeps the colours of its owner, and the rest are in the ink of the text", () => {
  const own = Object.entries(providerIcons).filter(([, svg]) => /(fill|stroke)="#/.test(svg));
  expect(own.map(([brand]) => brand)).toEqual(["opencode"]);
  for (const svg of Object.values(providerIcons)) expect(svg).toMatch(/fill="(currentColor|#)/);
});

test("only what draws a mark brings the marks with it", async () => {
  const index = new URL("../src/index.tsx", import.meta.url).pathname;
  const entry = {
    name: "entry",
    setup(build) {
      build.onResolve({ filter: /^entry:/ }, ({ path }) => ({ path: path.slice(6), namespace: "entry" }));
      build.onLoad({ filter: /./, namespace: "entry" }, ({ path }) => ({ contents: `export { ${path} } from ${JSON.stringify(index)};`, loader: "js" }));
    },
  };
  const brings = async (name) => {
    const { outputs } = await Bun.build({ entrypoints: [`entry:${name}`], packages: "external", plugins: [entry] });
    return (await outputs[0].text()).includes("<title>Cursor</title>");
  };
  for (const name of ["ProviderIcon", "ProviderCard", "SynchronizedAccounts"]) expect([name, await brings(name)]).toEqual([name, true]);
  for (const name of ["BalanceCard", "ResetInventory", "ConsumptionView", "PrivateHistoryView", "ApiKeyForm", "HostedMigration", "providerBrand"])
    expect([name, await brings(name)]).toEqual([name, false]);
});

test("spanreed providers resolve to a mark", () => {
  for (const id of [
    "amp",
    "zai",
    "minimax",
    "kimi",
    "moonshot",
    "copilot",
    "github",
    "devin",
    "kiro",
    "antigravity",
    "perplexity",
    "factory",
    "synthetic",
    "jetbrains",
    "jetbrains-ai-assistant",
  ]) {
    const brand = providerBrand(id);
    expect(brand).not.toBe(null);
    expect(providerIcons[brand]).toContain("<title>");
  }
});
