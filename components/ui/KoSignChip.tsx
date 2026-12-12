export function KoSignChip({
  kind,
  ko,
  en,
}: {
  kind: "follow" | "avoid";
  ko: string;
  en?: string;
}) {
  const tone =
    kind === "follow"
      ? "bg-verdict-follow-bg text-verdict-follow-text"
      : "bg-verdict-not-this-way-bg text-verdict-not-this-way-text";
  return (
    <span className={`inline-flex items-center gap-gutter-sm rounded-full px-gutter-lg py-gutter-sm ${tone}`}>
      <span aria-hidden="true" className="text-title-md font-semibold">
        {kind === "follow" ? "✓" : "✕"}
      </span>
      <span className="sr-only">{kind === "follow" ? "Follow" : "Avoid"}</span>
      <span className="flex flex-col leading-tight">
        {en && <span className="text-sign font-semibold">{en}</span>}
        <span lang="ko" className={`font-ko ${en ? "text-title-md font-medium" : "text-sign font-semibold"}`}>{ko}</span>
      </span>
    </span>
  );
}
