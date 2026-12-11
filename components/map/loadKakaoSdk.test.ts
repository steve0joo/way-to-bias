import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { KakaoNamespace } from "@/types/kakao-maps";

type Loader = typeof import("./loadKakaoSdk").loadKakaoSdk;

function sdkScripts() {
  return Array.from(document.querySelectorAll<HTMLScriptElement>('script[src*="dapi.kakao.com"]'));
}

function fakeKakao() {
  return { maps: { load: vi.fn((callback: () => void) => callback()) } } as unknown as KakaoNamespace;
}

let loadKakaoSdk: Loader;

beforeEach(async () => {
  vi.resetModules();
  ({ loadKakaoSdk } = await import("./loadKakaoSdk"));
});

afterEach(() => {
  sdkScripts().forEach((script) => script.remove());
  delete window.kakao;
  vi.useRealTimers();
});

describe("loadKakaoSdk", () => {
  it("adds one script with the app key and autoload off", () => {
    void loadKakaoSdk("K");
    void loadKakaoSdk("K");
    const scripts = sdkScripts();
    expect(scripts).toHaveLength(1);
    expect(scripts[0].src).toBe("https://dapi.kakao.com/v2/maps/sdk.js?appkey=K&autoload=false");
  });

  it("returns the same promise when called twice", () => {
    expect(loadKakaoSdk("K")).toBe(loadKakaoSdk("K"));
  });

  it("resolves after kakao.maps.load runs its callback", async () => {
    const promise = loadKakaoSdk("K");
    const kakao = fakeKakao();
    window.kakao = kakao;
    sdkScripts()[0].dispatchEvent(new Event("load"));
    await expect(promise).resolves.toBe(kakao);
    expect(kakao.maps.load).toHaveBeenCalledOnce();
  });

  it("rejects on script error and retries with a new script on the next call", async () => {
    const first = loadKakaoSdk("K");
    const failedScript = sdkScripts()[0];
    failedScript.dispatchEvent(new Event("error"));
    await expect(first).rejects.toThrow();

    const second = loadKakaoSdk("K");
    expect(second).not.toBe(first);
    const scripts = sdkScripts();
    expect(scripts).toHaveLength(1);
    expect(scripts[0]).not.toBe(failedScript);
  });

  it("rejects when the key is undefined", async () => {
    await expect(loadKakaoSdk(undefined)).rejects.toThrow();
    expect(sdkScripts()).toHaveLength(0);
  });

  it("rejects when the SDK does not load in time", async () => {
    vi.useFakeTimers();
    const promise = loadKakaoSdk("K", 100);
    const settled = expect(promise).rejects.toThrow();
    vi.advanceTimersByTime(100);
    await settled;
    expect(sdkScripts()).toHaveLength(0);
  });
});
