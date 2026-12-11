import { afterEach, describe, expect, it, vi } from "vitest";
import type { ApiError } from "@/types/contracts";
import { ApiRequestError, fetchApi } from "./fetchApi";

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

async function catchError(promise: Promise<unknown>): Promise<ApiRequestError> {
  try {
    await promise;
  } catch (e) {
    expect(e).toBeInstanceOf(ApiRequestError);
    return e as ApiRequestError;
  }
  throw new Error("expected fetchApi to throw");
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

describe("fetchApi", () => {
  it("returns the JSON body on 200", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ venueId: "kspo-dome" }, 200));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchApi<{ venueId: string }>("/api/places?q=a")).resolves.toEqual({ venueId: "kspo-dome" });
    expect(fetchMock).toHaveBeenCalledWith("/api/places?q=a", expect.objectContaining({ method: "GET" }));
  });

  it("sends a JSON content-type and the stringified body on POST", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ ok: true }, 200));
    vi.stubGlobal("fetch", fetchMock);
    const body = { origin: { kind: "gps" }, venueId: "kspo-dome" };

    await fetchApi("/api/directions", { method: "POST", body });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("content-type")).toBe("application/json");
    expect(init.body).toBe(JSON.stringify(body));
  });

  it("throws ApiRequestError with the ApiError body and status on 404", async () => {
    const apiError: ApiError = {
      error: {
        code: "NOT_FOUND",
        messageEn: "We couldn't find that place.",
        staffPhrase: { ko: "이 장소가 어디예요?", en: "Where is this place?" },
        retryable: false,
      },
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(apiError, 404)));

    const error = await catchError(fetchApi("/api/places?q=zz"));

    expect(error.error.code).toBe("NOT_FOUND");
    expect(error.error.staffPhrase).toEqual({ ko: "이 장소가 어디예요?", en: "Where is this place?" });
    expect(error.status).toBe(404);
    expect(error.message).toBe("We couldn't find that place.");
  });

  it("throws a retryable INTERNAL error when fetch rejects", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    const error = await catchError(fetchApi("/api/places?q=a"));

    expect(error.error.code).toBe("INTERNAL");
    expect(error.error.retryable).toBe(true);
    expect(error.error.messageEn).toBe("Can't reach the server. Check your connection.");
  });

  it("throws a retryable INTERNAL error when a 5xx body is not JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>Bad gateway</html>", { status: 502 })));

    const error = await catchError(fetchApi("/api/places?q=a"));

    expect(error.error).toEqual({
      code: "INTERNAL",
      messageEn: "Something went wrong. Please try again.",
      retryable: true,
    });
    expect(error.status).toBe(502);
  });

  it("throws a retryable INTERNAL error when a 4xx JSON body has no error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ message: "nope" }, 400)));

    const error = await catchError(fetchApi("/api/places?q=a"));

    expect(error.error.code).toBe("INTERNAL");
    expect(error.error.retryable).toBe(true);
    expect(error.error.messageEn).toBe("Something went wrong. Please try again.");
    expect(error.status).toBe(400);
  });

  it("forwards the mock query from the page URL", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([], 200));
    vi.stubGlobal("fetch", fetchMock);
    window.history.replaceState(null, "", "/?mock=error");

    await fetchApi("/api/places?q=a");

    expect(fetchMock.mock.calls[0][0]).toBe("/api/places?q=a&mock=error");
  });

  it("adds the mock query with ? when the path has no query", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({}, 200));
    vi.stubGlobal("fetch", fetchMock);
    window.history.replaceState(null, "", "/?mock=error");

    await fetchApi("/api/x/accounts", { method: "POST", body: {} });

    expect(fetchMock.mock.calls[0][0]).toBe("/api/x/accounts?mock=error");
  });
});
