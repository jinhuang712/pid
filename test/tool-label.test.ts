import type { ToolCall } from "@earendil-works/pi-ai";
import { describe, expect, it } from "vitest";
import { humanize, label, shortMcpName, splitMcpToolName } from "../src/renderer/tool-label";

const call = (name: string, args: Record<string, unknown>): ToolCall => ({ type: "toolCall", id: "t", name, arguments: args });

describe("tool line labels", () => {
  it("names gateway MCP calls by server and short tool name", () => {
    const l = label(call("mcp__Linear", { tool: "Linear_get_issue_brief", args: {} }));
    expect(l.running).toBe("Calling MCP");
    expect(l.done).toBe("Called MCP");
    expect(l.detail).toBe("Linear › get_issue_brief");
  });
  it("names pid-mcp native tools as MCP calls when the session reports the server", () => {
    const servers = ["docs-server", "docs", "serena"];
    const l = label(call("docs-server_search_help_pages", { service: "x" }), servers);
    expect(l.running).toBe("Calling MCP");
    expect(l.done).toBe("Called MCP");
    expect(l.detail).toBe("docs-server · search help pages");
    expect(label(call("serena_find_symbol", {}), servers).detail).toBe("serena · find symbol");
  });
  it("falls back to the raw name without a live server list", () => {
    expect(label(call("docs-server_search_help_pages", {})).done).toBe("Called docs-server_search_help_pages");
  });
  it("labels mcp_search by its query", () => {
    expect(label(call("mcp_search", { query: "mysql catalog" }))).toEqual({
      running: "Searching MCP tools",
      done: "Searched MCP tools",
      detail: "mysql catalog",
    });
  });
  it("splits on the longest matching server prefix", () => {
    expect(splitMcpToolName("docs-server_find_page", ["docs", "docs-server"])).toEqual({
      server: "docs-server",
      tool: "find_page",
    });
    expect(splitMcpToolName("read", ["docs-server"])).toBeUndefined();
    expect(humanize("search_help_pages")).toBe("search help pages");
  });
  it("strips dashed/underscored server prefixes", () => {
    expect(shortMcpName("docs_server", "docs-server_find_page")).toBe("find_page");
    expect(shortMcpName("serena", "find_symbol")).toBe("find_symbol");
  });
  it("uses tense for built-ins and web tools", () => {
    expect(label(call("read", { path: "a.ts" }))).toEqual({ running: "Reading", done: "Read", detail: "a.ts" });
    expect(label(call("websearch", { query: "pi rpc" })).detail).toBe("pi rpc");
    expect(label(call("fetch", { url: "https://x" })).running).toBe("Fetching");
  });
});
