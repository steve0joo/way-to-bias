import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "./route";

beforeEach(() => {
  vi.stubEnv("MOCK_MODE", "1");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it("serves the places mock", async () => {
  const body = await (await GET(new Request("http://localhost/api/places?q=Gwanghwamun"))).json();
  expect(body.places[0].labelKo).toBe("광화문광장");
});
