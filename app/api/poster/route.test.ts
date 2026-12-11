import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";

beforeEach(() => {
  vi.stubEnv("MOCK_MODE", "1");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it("serves the matched poster mock", async () => {
  const body = await (await POST(new Request("http://localhost/api/poster", { method: "POST" }))).json();
  expect(body.status).toBe("matched");
});
