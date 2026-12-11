import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";

beforeEach(() => {
  vi.stubEnv("MOCK_MODE", "1");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it("serves the route mock", async () => {
  const body = await (await POST(new Request("http://localhost/api/directions", { method: "POST" }))).json();
  expect(body.steps.length).toBe(10);
  expect(body.provider.name).toBe("mock");
});
