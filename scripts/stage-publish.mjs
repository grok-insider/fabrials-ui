// Copies the files each package ships but keeps at the repository root into packages/*, for npm pack. The vendor script writes the
// same files into a product's copy.
import { copyFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const plan = {
  ui: ["LICENSE", "THIRD_PARTY.md", "DESIGN.md"],
  "ai-ui": ["LICENSE", "THIRD_PARTY.md", "LOBE-ICONS-LICENSE"],
};
for (const [name, files] of Object.entries(plan)) for (const file of files) await copyFile(resolve(root, file), resolve(root, "packages", name, file));
console.log("Staged package files for npm pack.");
