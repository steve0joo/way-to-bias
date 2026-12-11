/** 용도: 경로를 다른 앱으로 공유하는 링크 카드. 카탈로그 route-card-naver-share를 일반 링크로 바꿨다. (PRD 범위 밖, 사용자 요청으로 추가) */
export function ShareCard({ title, href }: { title: string; href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="flex min-h-touch items-center justify-between rounded-lg border border-outline-variant bg-surface-low p-gutter-lg text-body-md font-semibold text-primary">
      {title}
      <span aria-hidden>↗</span>
    </a>
  );
}
