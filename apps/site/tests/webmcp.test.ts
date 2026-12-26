// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { WebMCPStore } from "@/registry/webmcp/store";
import { validateArguments } from "@/registry/mcp/schema";
afterEach(() => {
  Reflect.deleteProperty(document, "modelContext");
});
describe("WebMCP lifecycle and shared logic", () => {
  it("keeps human and simulator state in sync without browser support", async () => {
    const store = new WebMCPStore();
    let value = "";
    store.detect();
    expect(store.getSnapshot().support).toBe("unsupported");
    const remove = store.register({
      name: "search",
      inputSchema: {
        type: "object",
        properties: { query: { type: "string" } },
        required: ["query"],
      },
      execute: (args) => {
        value = String(args.query);
        return value;
      },
    });
    await store.run("search", { query: "human" });
    expect(value).toBe("human");
    await store.run("search", { query: "agent" }, "simulator");
    expect(value).toBe("agent");
    expect(store.getSnapshot().executions[0].source).toBe("simulator");
    await expect(store.run("search", { query: 4 })).rejects.toThrow();
    expect(value).toBe("agent");
    expect(store.getSnapshot().executions[0]).toMatchObject({ status: "error", error: "/query must be string" });
    remove();
    expect(store.getSnapshot().tools).toHaveLength(0);
  });
  it("aborts native registrations and permits a strict-mode remount", () => {
    const signals: AbortSignal[] = [];
    const registerTool = vi.fn(
      (_tool: object, options: { signal: AbortSignal }) => {
        signals.push(options.signal);
      },
    );
    Object.defineProperty(document, "modelContext", {
      configurable: true,
      value: { registerTool },
    });
    const store = new WebMCPStore();
    const tool = {
      name: "test",
      inputSchema: { type: "object" },
      execute: () => ({ ok: true }),
    };
    const first = store.register(tool);
    expect(() => store.register(tool)).toThrow("Duplicate");
    first();
    expect(signals[0].aborted).toBe(true);
    const second = store.register(tool);
    expect(signals[1].aborted).toBe(false);
    second();
  });
  it("uses the agent callback with its source and signal", async () => {
    let callback: (
      args: Record<string, unknown>,
      options: { signal: AbortSignal },
    ) => Promise<unknown> = async () => undefined;
    Object.defineProperty(document, "modelContext", {
      configurable: true,
      value: {
        registerTool: (tool: { execute: typeof callback }) => {
          callback = tool.execute;
        },
      },
    });
    const store = new WebMCPStore();
    store.register({
      name: "agent",
      inputSchema: { type: "object" },
      execute: (_args, ctx) => ({ source: ctx.source }),
    });
    expect(
      await callback({}, { signal: new AbortController().signal }),
    ).toEqual({ source: "agent" });
    expect(store.getSnapshot().executions[0].source).toBe("agent");
  });
  it("does not run a tool that leaves while its arguments are being checked", async () => {
    const store = new WebMCPStore();
    const execute = vi.fn();
    const remove = store.register({ name: "search", inputSchema: { type: "object" }, execute });
    const call = store.run("search", {});
    expect(store.getSnapshot().executions[0].status).toBe("running");
    remove();
    await expect(call).rejects.toThrow();
    expect(execute).not.toHaveBeenCalled();
    expect(store.getSnapshot().executions[0].status).toBe("cancelled");
  });
  it("asks for the validator again when it could not be loaded", async () => {
    vi.resetModules();
    vi.doMock("ajv-formats", () => {
      throw new Error("Offline");
    });
    const { validateArguments } = await import("@/registry/mcp/schema");
    await expect(validateArguments({ type: "object" }, {})).rejects.toThrow("nothing was run. Try again.");
    vi.doUnmock("ajv-formats");
    await expect(validateArguments({ type: "object" }, {})).resolves.toBeNull();
  });
  it("validates compositions instead of silently accepting unsupported schemas", async () => {
    await expect(
      validateArguments(
        {
          type: "object",
          properties: {
            value: {
              oneOf: [{ type: "integer" }, { type: "string", minLength: 3 }],
            },
          },
          required: ["value"],
        },
        { value: "a" },
      ),
    ).resolves.toBeTruthy();
    await expect(
      validateArguments({ $ref: "https://example.com/schema" }, {}),
    ).resolves.toContain("cannot be validated");
  });
});
