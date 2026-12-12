import Anthropic from "@anthropic-ai/sdk";

export type ClaudeContent =
  | { type: "text"; text: string }
  | { type: "image"; base64: string; mediaType: "image/jpeg" | "image/png" | "image/webp" };

export type CallClaudeJsonArgs = {
  system: string;
  content: ClaudeContent[];
  schema: Record<string, unknown>;
  effort: "low" | "medium" | "high";
  maxTokens?: number;
  timeoutMs?: number;
};

export class LlmError extends Error {
  constructor(
    public code: "UPSTREAM_TIMEOUT" | "UPSTREAM_ERROR" | "RATE_LIMITED",
    message: string,
    public retryable: boolean,
  ) {
    super(message);
    this.name = "LlmError";
  }
}

const DEFAULT_MODEL = "claude-opus-5-5";
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export type ClaudeClient = {
  beta: { messages: { create: (body: unknown, options?: { timeout?: number; maxRetries?: number }) => Promise<unknown> } };
};

type ClaudeResponse = { stop_reason?: string | null; content?: { type: string; text?: string }[] };

let defaultClient: ClaudeClient | null = null;
function getClient(): ClaudeClient {
  defaultClient ??= new Anthropic() as unknown as ClaudeClient;
  return defaultClient;
}

export function toAnthropicContent(content: ClaudeContent[]) {
  return content.map((c) =>
    c.type === "text"
      ? { type: "text" as const, text: c.text }
      : {
          type: "image" as const,
          source: { type: "base64" as const, media_type: c.mediaType, data: c.base64 },
        },
  );
}

export type AgentTool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  run: (input: unknown) => Promise<string>;
};

export type AgentTurn = { role: "user" | "assistant"; content: string };

export type CallClaudeAgentArgs = {
  system: string;
  messages: AgentTurn[];
  tools: AgentTool[];
  schema: Record<string, unknown>;
  effort: "low" | "medium" | "high";
  maxToolCalls?: number;
  maxTokens?: number;
  timeoutMs?: number;
};

export type AgentResult<T> = { value: T; calls: { name: string; input: unknown }[] };

type AgentBlock = { type: string; id?: string; name?: string; input?: unknown; text?: string };
type ToolResult = { type: "tool_result"; tool_use_id: string; content: string; is_error?: true };

const DEFAULT_MAX_TOOL_CALLS = 4;
const TOOL_LIMIT_MESSAGE = "Tool limit reached. Answer now with what you already have.";

export async function callClaudeAgent<T>(args: CallClaudeAgentArgs): Promise<AgentResult<T>> {
  return callClaudeAgentWith<T>(getClient(), args);
}

export async function callClaudeAgentWith<T>(client: ClaudeClient, args: CallClaudeAgentArgs): Promise<AgentResult<T>> {
  const maxCalls = args.maxToolCalls ?? DEFAULT_MAX_TOOL_CALLS;
  const tools = new Map(args.tools.map((t) => [t.name, t]));
  const messages: { role: "user" | "assistant"; content: unknown }[] = args.messages.map((m) => ({ role: m.role, content: m.content }));
  const calls: AgentResult<T>["calls"] = [];

  for (let round = 0; round < maxCalls + 2; round++) {
    const response = (await sendAgent(client, args, messages)) as ClaudeResponse & { content?: AgentBlock[] };
    if (response.stop_reason !== "tool_use") {
      const result = readJson(response, args.schema);
      if (!result.ok) throw new LlmError("UPSTREAM_ERROR", `Model output did not match schema: ${result.problem}`, true);
      return { value: result.value as T, calls };
    }
    const content = response.content ?? [];
    messages.push({ role: "assistant", content });
    const results: ToolResult[] = [];
    for (const block of content.filter((b) => b.type === "tool_use")) {
      results.push(await runTool(block, tools, calls, maxCalls));
    }
    messages.push({ role: "user", content: results });
  }
  throw new LlmError("UPSTREAM_ERROR", "Agent did not finish within the tool limit", true);
}

async function runTool(
  block: AgentBlock,
  tools: Map<string, AgentTool>,
  calls: { name: string; input: unknown }[],
  maxCalls: number,
): Promise<ToolResult> {
  const id = block.id ?? "";
  const tool = tools.get(block.name ?? "");
  if (!tool) return { type: "tool_result", tool_use_id: id, content: `Unknown tool: ${block.name}`, is_error: true };
  if (calls.length >= maxCalls) return { type: "tool_result", tool_use_id: id, content: TOOL_LIMIT_MESSAGE, is_error: true };
  calls.push({ name: tool.name, input: block.input });
  try {
    return { type: "tool_result", tool_use_id: id, content: await tool.run(block.input) };
  } catch {
    return { type: "tool_result", tool_use_id: id, content: `The ${tool.name} tool failed. Try another way or answer without it.`, is_error: true };
  }
}

async function sendAgent(client: ClaudeClient, args: CallClaudeAgentArgs, messages: unknown[]) {
  const body = {
    model: process.env.CLAUDE_MODEL || DEFAULT_MODEL,
    max_tokens: args.maxTokens ?? 8000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    system: args.system,
    tools: args.tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema, strict: true })),
    output_config: { effort: args.effort, format: { type: "json_schema", schema: args.schema } },
    messages,
  };
  return createWithTransientRetry(client, body, args.timeoutMs ?? 25000);
}

export async function callClaudeJson<T>(args: CallClaudeJsonArgs): Promise<T> {
  return callClaudeJsonWith<T>(getClient(), args);
}

export async function callClaudeJsonWith<T>(client: ClaudeClient, args: CallClaudeJsonArgs): Promise<T> {
  let lastProblem = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await send(client, args);
    const result = readJson(response, args.schema);
    if (result.ok) return result.value as T;
    lastProblem = result.problem;
  }
  throw new LlmError("UPSTREAM_ERROR", `Model output did not match schema: ${lastProblem}`, true);
}

async function send(client: ClaudeClient, args: CallClaudeJsonArgs) {
  const body = {
    model: process.env.CLAUDE_MODEL || DEFAULT_MODEL,
    max_tokens: args.maxTokens ?? 4000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    system: args.system,
    output_config: {
      effort: args.effort,
      format: { type: "json_schema", schema: args.schema },
    },
    messages: [{ role: "user", content: toAnthropicContent(args.content) }],
  };
  return createWithTransientRetry(client, body, args.timeoutMs ?? 25000);
}

async function createWithTransientRetry(client: ClaudeClient, body: unknown, timeout: number): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await client.beta.messages.create(body, { timeout, maxRetries: 0 });
    } catch (err) {
      const transient = err instanceof Anthropic.APIError && (err.status ?? 0) >= 500;
      if (attempt > 0 || !transient) throw toLlmError(err);
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }
}

function toLlmError(err: unknown): LlmError {
  if (err instanceof Anthropic.APIConnectionTimeoutError) {
    return new LlmError("UPSTREAM_TIMEOUT", "Claude request timed out", true);
  }
  if (err instanceof Anthropic.RateLimitError) {
    return new LlmError("RATE_LIMITED", "Claude rate limit reached", true);
  }
  if (err instanceof Anthropic.APIError) {
    const status = err.status ?? 0;
    return new LlmError("UPSTREAM_ERROR", `Claude API error ${status}`, status >= 500 || status === 0);
  }
  return new LlmError("UPSTREAM_ERROR", "Claude request failed", true);
}

type ReadResult = { ok: true; value: unknown } | { ok: false; problem: string };

function readJson(raw: unknown, schema: Record<string, unknown>): ReadResult {
  const response = (raw ?? {}) as ClaudeResponse;
  if (response.stop_reason === "refusal") return { ok: false, problem: "refusal" };
  if (response.stop_reason === "max_tokens") return { ok: false, problem: "max_tokens" };
  const text = (response.content ?? [])
    .filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join("");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, problem: "invalid JSON" };
  }
  const problem = validate(value, schema, "$");
  return problem ? { ok: false, problem } : { ok: true, value };
}

type Schema = {
  type?: string | string[];
  enum?: unknown[];
  required?: string[];
  properties?: Record<string, Schema>;
  items?: Schema;
};

export function validate(value: unknown, rawSchema: unknown, path: string): string | null {
  if (!rawSchema || typeof rawSchema !== "object") return null;
  const schema = rawSchema as Schema;
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) return `${path} not in enum`;
  const types: string[] | undefined =
    schema.type === undefined ? undefined : Array.isArray(schema.type) ? schema.type : [schema.type];
  if (types && !types.some((t) => matchesType(value, t))) return `${path} is not ${types.join("|")}`;
  if (isObject(value)) {
    for (const key of schema.required ?? []) {
      if (!(key in value)) return `${path}.${key} missing`;
    }
    for (const [key, sub] of Object.entries(schema.properties ?? {})) {
      if (key in value) {
        const p = validate(value[key], sub, `${path}.${key}`);
        if (p) return p;
      }
    }
  }
  if (Array.isArray(value) && schema.items) {
    for (let i = 0; i < value.length; i++) {
      const p = validate(value[i], schema.items, `${path}[${i}]`);
      if (p) return p;
    }
  }
  return null;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function matchesType(v: unknown, t: string): boolean {
  switch (t) {
    case "object":
      return isObject(v);
    case "array":
      return Array.isArray(v);
    case "string":
      return typeof v === "string";
    case "number":
      return typeof v === "number";
    case "integer":
      return Number.isInteger(v);
    case "boolean":
      return typeof v === "boolean";
    case "null":
      return v === null;
    default:
      return true;
  }
}

export type CallClaudeSearchArgs = {
  system: string;
  prompt: string;
  allowedDomains: string[];
  maxUses: number;
  timeoutMs: number;
  maxTokens?: number;
};

export type SearchResult = {
  text: string;
  results: { url: string; title: string }[];
  citations: { url: string; title: string | null; citedText: string }[];
};

type SearchBlock = {
  type: string;
  text?: string;
  content?: unknown;
  citations?: { type?: string; url?: string; title?: string | null; cited_text?: string }[];
};

export async function callClaudeSearch(args: CallClaudeSearchArgs): Promise<SearchResult> {
  return callClaudeSearchWith(getClient(), args);
}

export async function callClaudeSearchWith(client: ClaudeClient, args: CallClaudeSearchArgs): Promise<SearchResult> {
  const body = {
    model: process.env.CLAUDE_MODEL || DEFAULT_MODEL,
    max_tokens: args.maxTokens ?? 3000,
    system: args.system,
    tools: [{ type: "web_search_20250305", name: "web_search", max_uses: args.maxUses, allowed_domains: args.allowedDomains }],
    messages: [{ role: "user", content: args.prompt }],
  };
  let raw: unknown;
  try {
    raw = await client.beta.messages.create(body, { timeout: args.timeoutMs, maxRetries: 0 });
  } catch (err) {
    throw toLlmError(err);
  }
  return readSearch(raw);
}

function readSearch(raw: unknown): SearchResult {
  const blocks = ((raw ?? {}) as { content?: SearchBlock[] }).content ?? [];
  const out: SearchResult = { text: "", results: [], citations: [] };
  for (const b of blocks) {
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
      for (const r of b.content as { url?: unknown; title?: unknown }[]) {
        if (typeof r.url === "string") out.results.push({ url: r.url, title: typeof r.title === "string" ? r.title : "" });
      }
    }
    if (b.type === "text") {
      out.text += b.text ?? "";
      for (const c of b.citations ?? []) {
        if (c.type === "web_search_result_location" && typeof c.url === "string" && typeof c.cited_text === "string") {
          out.citations.push({ url: c.url, title: c.title ?? null, citedText: c.cited_text });
        }
      }
    }
  }
  return out;
}
