import type { JsonSchema } from "@/registry/mcp/types";

async function loadAjv() {
  const [{ default: Ajv2020 }, { default: addFormats }] = await Promise.all([import("ajv/dist/2020.js"), import("ajv-formats")]);
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: true, validateSchema: true });
  addFormats(ajv);
  return ajv;
}
let loading: ReturnType<typeof loadAjv> | undefined;

/** Ajv is 40 KB compressed, so it comes when somebody enters a form or calls a tool, and not with the page. */
export function loadValidator() {
  loading ??= loadAjv().catch((cause) => {
    loading = undefined; // so that the next arguments ask for it again
    throw new Error("The validator of the arguments did not load, so nothing was run. Try again.", { cause });
  });
  return loading;
}

/** What is wrong with the arguments, or `null`. */
export async function validateArguments(schema: JsonSchema, value: unknown): Promise<string | null> {
  const ajv = await loadValidator();
  try {
    const validate = ajv.compile(schema);
    if (validate(value)) return null;
    return (validate.errors ?? [])
      .map((e) => `${e.instancePath || "Input"} ${e.message}`)
      .join("; ");
  } catch {
    return "This schema cannot be validated locally. Provide a self-contained JSON Schema 2020-12 without external references.";
  }
}

/** Whether a flat form can hold the arguments. */
export function simpleFields(
  schema: JsonSchema,
): schema is Exclude<JsonSchema, boolean> {
  if (
    !schema ||
    typeof schema !== "object" ||
    Array.isArray(schema) ||
    schema.type !== "object"
  )
    return false;
  if (
    schema.properties &&
    (typeof schema.properties !== "object" || Array.isArray(schema.properties))
  )
    return false;
  if (
    Object.keys(schema).some((k) =>
      [
        "$ref",
        "allOf",
        "anyOf",
        "oneOf",
        "if",
        "dependentSchemas",
        "patternProperties",
      ].includes(k),
    )
  )
    return false;
  return Object.values(schema.properties ?? {}).every(
    (p) =>
      p !== null &&
      typeof p === "object" &&
      !Array.isArray(p) &&
      ["string", "number", "integer", "boolean"].includes(String(p.type)) &&
      !p.$ref &&
      !p.anyOf &&
      !p.oneOf &&
      !p.allOf,
  );
}
