import type { ApiError } from "@/types/contracts";

type ApiErrorBody = ApiError["error"];

const UNREACHABLE: ApiErrorBody = {
  code: "INTERNAL",
  messageEn: "Can't reach the server. Check your connection.",
  retryable: true,
};

const UNEXPECTED: ApiErrorBody = {
  code: "INTERNAL",
  messageEn: "Something went wrong. Please try again.",
  retryable: true,
};

export class ApiRequestError extends Error {
  readonly error: ApiErrorBody;
  readonly status: number;

  constructor(error: ApiErrorBody, status: number) {
    super(error.messageEn);
    this.name = "ApiRequestError";
    this.error = error;
    this.status = status;
  }
}

function withMockQuery(path: string): string {
  if (typeof window === "undefined") return path;
  const mock = new URLSearchParams(window.location.search).get("mock");
  if (mock === null) return path;
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${new URLSearchParams({ mock })}`;
}

function isApiErrorBody(value: unknown): value is ApiError {
  if (typeof value !== "object" || value === null || !("error" in value)) return false;
  const error = (value as { error: unknown }).error;
  return (
    typeof error === "object" &&
    error !== null &&
    typeof (error as ApiErrorBody).code === "string" &&
    typeof (error as ApiErrorBody).messageEn === "string" &&
    typeof (error as ApiErrorBody).retryable === "boolean"
  );
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

export async function fetchApi<T>(
  path: string,
  init?: { method?: "GET" | "POST"; body?: unknown },
): Promise<T> {
  const method = init?.method ?? "GET";
  const request: RequestInit =
    method === "POST"
      ? { method, headers: { "content-type": "application/json" }, body: JSON.stringify(init?.body) }
      : { method };

  let response: Response;
  try {
    response = await fetch(withMockQuery(path), request);
  } catch {
    throw new ApiRequestError(UNREACHABLE, 0);
  }

  const body = await readJson(response);
  if (!response.ok) {
    throw new ApiRequestError(isApiErrorBody(body) ? body.error : UNEXPECTED, response.status);
  }
  if (body === undefined) throw new ApiRequestError(UNEXPECTED, response.status);
  return body as T;
}
