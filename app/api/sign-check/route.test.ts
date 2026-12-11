import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";

beforeEach(() => {
  vi.stubEnv("MOCK_MODE", "1");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it("serves the FOLLOW verdict by default", async () => {
  const body = await (await POST(new Request("http://localhost/api/sign-check", { method: "POST" }))).json();
  expect(body.verdict).toBe("FOLLOW");
});

it("serves the NOT_THIS_WAY verdict for ?mock=not_this_way", async () => {
  const body = await (await POST(new Request("http://localhost/api/sign-check?mock=not_this_way", { method: "POST" }))).json();
  expect(body.verdict).toBe("NOT_THIS_WAY");
});
