/** 용도: 읽은 표지와 찾는 표지 비교 (From the photo / From route data). 카탈로그 sign-comparison-card. */
export function SignComparisonCard({ detected, lookFor }: { detected: string; lookFor: string }) {
  const mismatch = detected !== lookFor;
  return (
    <div className={`grid grid-cols-2 gap-gutter-md rounded-lg bg-surface-lowest p-gutter-lg ring-2 ${mismatch ? "ring-verdict-not-this-way-text/25" : "ring-verdict-follow-text/25"}`}>
      <div>
        <p className="text-label-md font-semibold text-on-surface-variant">Detected sign</p>
        <p lang="ko" className={`font-ko text-sign font-semibold ${mismatch ? "text-verdict-not-this-way-text" : "text-verdict-follow-text"}`}>{detected}</p>
      </div>
      <div>
        <p className="text-label-md font-semibold text-on-surface-variant">Look for</p>
        <p lang="ko" className="font-ko text-sign font-semibold text-on-surface">{lookFor}</p>
      </div>
    </div>
  );
}
