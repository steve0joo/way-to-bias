import type { Venue, XPost } from "@/types/contracts";

export const venue: Venue = {
  id: "kspo-dome",
  name: { ko: "KSPO DOME", en: "KSPO DOME" },
  aliases: [],
  address: { ko: "서울 송파구 올림픽로 424", en: "424 Olympic-ro" },
  location: { lat: 37.51923, lng: 127.12747 },
  arrivalRadiusM: 80,
  access: [],
  facilities: [
    {
      id: "kspo-restroom-exit3",
      kind: "restroom",
      name: { ko: "화장실", en: "Restroom" },
      where: { ko: "올림픽공원역 3번 출구 왼편", en: "Left side of Exit 3" },
      eventSpecific: false,
      source: { label: "map", url: "https://example.org/map", checkedAt: "2026-12-10" },
    },
  ],
  events: [
    {
      id: "demo-2026-seoul",
      artist: "DEMO",
      title: { ko: "데모 공연", en: "Demo Show" },
      dates: ["2026-12-12"],
      goods: [{ id: "demo-lightstick", name: { ko: "공식 응원봉", en: "Official light stick" }, priceKrw: 45000 }],
      source: { label: "ticket", url: "https://example.org/ticket", checkedAt: "2026-12-10" },
    },
  ],
  sources: [],
};

export const posts: XPost[] = [
  {
    id: "111",
    handle: "demo_official",
    text: "MD 부스는 오전 11시에 엽니다",
    createdAt: "2026-12-12T09:00:00+09:00",
    url: "https://x.com/demo_official/status/111",
    hasMedia: null,
  },
];
