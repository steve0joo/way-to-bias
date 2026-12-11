import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "./route";

beforeEach(() => {
  vi.stubEnv("MOCK_MODE", "1");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it("serves the alerts mock", async () => {
  const body = await (await GET(new Request("http://localhost/api/alerts"))).json();
  expect(body.scannedPosts).toBe(7);
});
