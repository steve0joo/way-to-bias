import type { ReactNode } from "react";

/** 용도: 가로 스크롤 카드 목록. 카탈로그 carousel-default. (PRD 범위 밖, 사용자 요청으로 추가) */
export function Carousel({ items }: { items: ReactNode[] }) {
  return (
    <div className="flex snap-x snap-mandatory gap-gutter-md overflow-x-auto">
      {items.map((item, i) => (
        <div key={i} className="w-4/5 shrink-0 snap-start">{item}</div>
      ))}
    </div>
  );
}
