import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "./route";

beforeEach(() => {
  vi.stubEnv("MOCK_MODE", "1");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it("serves the account candidates mock", async () => {
  const body = await (await GET(new Request("http://localhost/api/x/accounts?q=NOVA9"))).json();
  expect(body.candidates.length).toBe(2);
});
