import type { KakaoNamespace } from "@/types/kakao-maps";

const SDK_URL = "https://dapi.kakao.com/v2/maps/sdk.js";

let pending: Promise<KakaoNamespace> | null = null;

export function loadKakaoSdk(appKey: string | undefined, timeoutMs = 8000): Promise<KakaoNamespace> {
  if (!appKey) return Promise.reject(new Error("Kakao map key is not set."));
  if (pending) return pending;

  const loading = new Promise<KakaoNamespace>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${SDK_URL}?appkey=${encodeURIComponent(appKey)}&autoload=false`;
    script.async = true;

    let settled = false;
    const timer = setTimeout(() => fail(new Error("Kakao map SDK timed out.")), timeoutMs);

    function fail(error: Error) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      script.remove();
      if (pending === loading) pending = null;
      reject(error);
    }

    script.addEventListener("load", () => {
      const kakao = window.kakao;
      if (!kakao) {
        fail(new Error("Kakao map SDK did not define kakao."));
        return;
      }
      kakao.maps.load(() => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(kakao);
      });
    });
    script.addEventListener("error", () => fail(new Error("Kakao map SDK failed to load.")));
    document.head.append(script);
  });

  pending = loading;
  return loading;
}
