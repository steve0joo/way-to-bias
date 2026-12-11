import { describe, expect, it, vi } from "vitest";
import { callClaudeJsonWith, LlmError, toAnthropicContent, type ClaudeClient } from "./claude";

const schema = {
  type: "object",
  required: ["venue", "confidence"],
  properties: {
    venue: { type: "string" },
    confidence: { type: "string", enum: ["high", "low"] },
  },
};

const reply = (text: string, stop_reason = "end_turn") => ({ stop_reason, content: [{ type: "text", text }] });

function fakeClient(...responses: unknown[]) {
  const create = vi.fn();
  for (const r of responses) create.mockResolvedValueOnce(r);
  return { client: { beta: { messages: { create } } } as ClaudeClient, create };
}

const args = { system: "s", content: [{ type: "text" as const, text: "hi" }], schema, effort: "low" as const };

describe("callClaudeJson", () => {
  it("스키마에 맞으면 한 번에 돌려준다", async () => {
    const { client, create } = fakeClient(reply('{"venue":"KSPO DOME","confidence":"high"}'));
    await expect(callClaudeJsonWith(client, args)).resolves.toEqual({ venue: "KSPO DOME", confidence: "high" });
    expect(create).toHaveBeenCalledTimes(1);
    const [body, options] = create.mock.calls[0];
    expect(body.output_config).toEqual({ effort: "low", format: { type: "json_schema", schema } });
    expect(body.fallbacks).toBe("default");
    expect(body.betas).toContain("server-side-fallback-2026-07-01");
    expect(body.max_tokens).toBe(4000);
    expect(options).toEqual({ timeout: 25000, maxRetries: 0 });
  });

  it("스키마에 안 맞는 JSON이면 1회 재시도한다", async () => {
    const { client, create } = fakeClient(
      reply('{"venue":"KSPO DOME","confidence":"maybe"}'),
      reply('{"venue":"KSPO DOME","confidence":"low"}'),
    );
    await expect(callClaudeJsonWith(client, args)).resolves.toEqual({ venue: "KSPO DOME", confidence: "low" });
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("두 번째도 실패하면 UPSTREAM_ERROR로 throw한다", async () => {
    const { client, create } = fakeClient(reply("not json"), reply("", "refusal"));
    const err = await callClaudeJsonWith(client, args).catch((e) => e);
    expect(err).toBeInstanceOf(LlmError);
    expect(err.code).toBe("UPSTREAM_ERROR");
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("필수 필드가 빠지면 재시도한다", async () => {
    const { client, create } = fakeClient(reply('{"venue":"x"}'), reply('{"venue":"x","confidence":"low"}'));
    await callClaudeJsonWith(client, args);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("CLAUDE_MODEL 환경변수로 모델을 바꾼다", async () => {
    vi.stubEnv("CLAUDE_MODEL", "claude-sonnet-5-5");
    const { client, create } = fakeClient(reply('{"venue":"x","confidence":"low"}'));
    await callClaudeJsonWith(client, args);
    expect(create.mock.calls[0][0].model).toBe("claude-sonnet-5-5");
    vi.unstubAllEnvs();
  });
});

describe("toAnthropicContent", () => {
  it("이미지 블록을 Anthropic base64 이미지로 바꾼다", () => {
    expect(
      toAnthropicContent([
        { type: "image", base64: "AAAA", mediaType: "image/jpeg" },
        { type: "text", text: "read" },
      ]),
    ).toEqual([
      { type: "image", source: { type: "base64", media_type: "image/jpeg", data: "AAAA" } },
      { type: "text", text: "read" },
    ]);
  });
});
