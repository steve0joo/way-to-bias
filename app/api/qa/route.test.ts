import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";

beforeEach(() => {
  vi.stubEnv("MOCK_MODE", "1");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it("serves the grounded answer mock", async () => {
  const body = await (await POST(new Request("http://localhost/api/qa", { method: "POST" }))).json();
  expect(body.grounded).toBe(true);
});
