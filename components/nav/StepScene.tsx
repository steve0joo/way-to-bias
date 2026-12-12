import { useState, type CSSProperties, type ReactNode } from "react";
import { Toast } from "@/components/ui/Toast";
import { signCue } from "@/lib/nav/signCue";
import type { LineRef, RouteStep, StepKind } from "@/types/contracts";
import { LineBullet } from "./LineBullet";
import { known } from "./routeSummary";
import { ART, ART_VIEW_BOX, type ArtKind } from "./sceneArtData";

export type SceneKind = ArtKind | "machine";
export type SceneView = "map" | "scene";

const SCENE_BY_KIND: Partial<Record<StepKind, SceneKind>> = {
  station_entrance: "entrance",
  transit_card: "machine",
  fare_gate: "gate",
  platform_direction: "platform",
  board: "board",
  ride: "ride",
  transfer: "transfer",
  exit: "exit",
  bus_stop: "busStop",
  bus_board: "busBoard",
  bus_ride: "busRide",
};

const OUTDOOR_SCENES = new Set<SceneKind>(["entrance", "busStop", "busBoard"]);
const LED_KINDS = new Set<StepKind>(["board", "ride", "bus_ride"]);
const MAX_STRIP_DOTS = 30;
const MACHINE_VIEW_BOX = "0 0 366 300";

export function sceneKindOf(step: RouteStep): SceneKind | null {
  return SCENE_BY_KIND[step.kind] ?? null;
}

export type SceneSign = {
  en: string;
  ko?: string;
  size: "lg" | "sm";
  tone: "ink" | "led" | "exit" | "avoid";
  mark?: "yes" | "no";
  line?: LineRef;
  exitNo?: string;
};

function withoutUndefined<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}

export function sceneSigns(step: RouteStep): SceneSign[] {
  const buses = step.buses ?? [];
  if (step.kind === "bus_board" && buses.length > 0) {
    return buses.slice(0, 3).map((bus) => ({ en: bus.name, size: "lg", tone: "ink", mark: "yes" }));
  }
  const exitNo = known(step, "exitNo") ? step.exitNo : undefined;
  const drawnElsewhere = new Set([exitNo ? `${exitNo}번 출구` : "", step.line?.name.ko ?? "", ...buses.map((bus) => bus.name)]);
  const kept = step.lookFor.filter((sign) => !drawnElsewhere.has(sign.ko));
  const follow = (kept.length > 0 ? kept : step.lookFor.slice(0, 1)).slice(0, 2);
  const choice = step.avoid.length > 0;
  const firstTone = step.kind === "exit" ? "exit" : LED_KINDS.has(step.kind) ? "led" : "ink";
  return [
    ...follow.map((sign, index) =>
      withoutUndefined<SceneSign>({
        en: sign.en,
        ko: sign.ko === sign.en ? undefined : sign.ko,
        size: index === 0 ? "lg" : "sm",
        tone: index === 0 ? firstTone : "ink",
        mark: choice ? "yes" : undefined,
        line: index === 0 ? step.line : undefined,
        exitNo: index === 0 ? exitNo : undefined,
      }),
    ),
    ...step.avoid.slice(0, 1).map((sign) =>
      withoutUndefined<SceneSign>({ en: sign.en, ko: sign.ko === sign.en ? undefined : sign.ko, size: "sm", tone: "avoid", mark: "no" }),
    ),
  ];
}

const SIGN_TONES: Record<SceneSign["tone"], string> = {
  ink: "bg-primary text-on-primary",
  led: "bg-primary text-on-primary",
  exit: "bg-band-accent text-on-band-accent",
  avoid: "bg-surface text-on-surface",
};

function SignMark({ mark }: { mark: "yes" | "no" }) {
  return (
    <span
      className={`flex size-gutter-xl shrink-0 items-center justify-center rounded-full p-gutter-md text-title-md font-semibold leading-none ${
        mark === "yes" ? "bg-surface text-mark-yes" : "bg-mark-no text-surface"
      }`}
    >
      <span aria-hidden="true">{mark === "yes" ? "✓" : "✕"}</span>
      <span className="sr-only">{mark === "yes" ? "Follow" : "Not this way"}</span>
    </span>
  );
}

function SignPlate({ sign, exitKo }: { sign: SceneSign; exitKo?: string }) {
  const large = sign.size === "lg";
  return (
    <li
      data-tone={sign.tone}
      className={`flex items-center gap-gutter-md px-gutter-lg ${large ? "rounded-lg py-gutter-md" : "rounded-md py-gutter-xs"} ${SIGN_TONES[sign.tone]}`}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-gutter-sm">
          {sign.line && <LineBullet line={sign.line} />}
          <span className={`min-w-0 font-bold leading-tight ${large ? "text-sign" : "text-title-md"} ${sign.tone === "led" ? "text-band-accent" : ""}`}>
            {sign.en}
          </span>
        </span>
        {[sign.ko, exitKo].map(
          (ko) =>
            ko && (
              <span key={ko} lang="ko" className={`font-ko font-medium opacity-90 ${large ? "text-title-lg" : "text-body-sm"}`}>
                {ko}
              </span>
            ),
        )}
      </span>
      {sign.exitNo && (
        <span
          data-testid="exit-plate"
          className={`flex size-touch-lg shrink-0 flex-col items-center justify-center gap-gutter-xs rounded-md font-semibold leading-none ${
            sign.tone === "exit" ? "bg-primary text-band-accent" : "bg-band-accent text-on-band-accent"
          }`}
        >
          <span className="text-label-eyebrow uppercase tracking-wide">Exit</span>
          <span className="text-display-md-mobile tabular-nums">{sign.exitNo}</span>
        </span>
      )}
      {sign.mark && <SignMark mark={sign.mark} />}
    </li>
  );
}

function StopStrip({ step }: { step: RouteStep }) {
  const stops = known(step, "stopsTotal") ? step.stopsTotal : undefined;
  const dots = stops === undefined ? 0 : Math.min(Math.max(stops - 1, 0), MAX_STRIP_DOTS);
  const track = step.line ? "stroke-(--line)" : "stroke-primary";
  return (
    <g>
      {stops !== undefined && (
        <text x="183" y="36" textAnchor="middle" fontSize="14" fontWeight="600" className="fill-primary">
          {stops} stops
        </text>
      )}
      <path d="M44 54H322" strokeWidth="7" strokeLinecap="round" className={track} />
      {Array.from({ length: dots }, (_, i) => (
        <circle key={i} cx={44 + (278 * (i + 1)) / (dots + 1)} cy="54" r="2.2" className="fill-surface" />
      ))}
      <circle cx="44" cy="54" r="7" strokeWidth="4" className={`fill-surface ${track}`} />
      <circle cx="322" cy="54" r="10" strokeWidth="5" className="fill-surface stroke-primary" />
      {step.station && (
        <>
          <text x="30" y="80" fontSize="13" fontWeight="700" className="fill-primary">{step.station.en}</text>
          {step.station.ko !== step.station.en && <text x="30" y="93" fontSize="10.5" lang="ko" className="fill-primary">{step.station.ko}</text>}
        </>
      )}
      {step.alightAt && (
        <>
          <text x="336" y="80" textAnchor="end" fontSize="13" fontWeight="700" className="fill-primary">{step.alightAt.en}</text>
          {step.alightAt.ko !== step.alightAt.en && (
            <text x="336" y="93" textAnchor="end" fontSize="10.5" lang="ko" className="fill-primary">{step.alightAt.ko}</text>
          )}
        </>
      )}
    </g>
  );
}

export function MachineArt() {
  return (
    <>
      <rect y="262" width="366" height="38" className="fill-primary" />
      <rect x="78" y="36" width="210" height="232" rx="14" className="fill-band-aubergine" />
      <rect x="78" y="36" width="210" height="34" rx="14" className="fill-art-aubergine-mid" />
      <rect x="96" y="47" width="120" height="12" rx="6" className="fill-band-accent" />
      <rect x="96" y="84" width="174" height="96" rx="10" className="fill-surface" />
      <rect x="108" y="96" width="70" height="30" rx="6" className="fill-band-tint" />
      <rect x="188" y="96" width="70" height="30" rx="6" className="fill-band-lime" />
      <rect x="108" y="136" width="150" height="8" rx="4" className="fill-art-steel-pale" />
      <rect x="108" y="152" width="96" height="8" rx="4" className="fill-art-steel-pale" />
      <rect x="96" y="196" width="78" height="46" rx="8" className="fill-art-aubergine-soft" />
      <rect x="108" y="206" width="54" height="26" rx="5" className="fill-band-accent" />
      <path d="M146 213a7 7 0 0 1 0 12M152 209a13 13 0 0 1 0 20" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-primary" />
      <rect x="192" y="200" width="78" height="10" rx="5" className="fill-art-aubergine-deep" />
      <rect x="192" y="222" width="78" height="20" rx="6" className="fill-art-aubergine-deep" />
      <circle cx="231" cy="232" r="5" className="fill-art-steel" />
    </>
  );
}

export function SceneArt({ step }: { step: RouteStep }) {
  const kind = sceneKindOf(step);
  if (kind === null) return null;
  const line = step.line?.color ?? "var(--color-outline)";
  const style = {
    "--line": line,
    "--line-deep": `color-mix(in srgb, ${line} 82%, var(--color-primary))`,
    "--line-from": step.fromLine?.color ?? line,
  } as CSSProperties;
  return (
    <svg
      data-testid="scene-art"
      data-scene={kind}
      aria-hidden="true"
      viewBox={kind === "machine" ? MACHINE_VIEW_BOX : ART_VIEW_BOX[kind]}
      className="absolute inset-x-0 bottom-0 h-auto w-full"
      style={style}
    >
      {kind === "machine" ? (
        <MachineArt />
      ) : (
        ART[kind]({
          lineId: step.line?.id,
          fromLineId: step.fromLine?.id,
          exitNo: known(step, "exitNo") ? step.exitNo : undefined,
          buses: (step.buses ?? []).map((bus) => bus.name),
          strip: <StopStrip step={step} />,
        })
      )}
    </svg>
  );
}

const VIEW_LABELS: Record<SceneView, string> = { map: "Map", scene: "You'll see" };

export function StepScene({
  step,
  view,
  onView,
  map,
}: {
  step: RouteStep;
  view: SceneView;
  onView(view: SceneView): void;
  map: ReactNode;
}) {
  const kind = sceneKindOf(step);
  const drawing = kind !== null && view === "scene";
  const signs = sceneSigns(step);
  const cue = signCue(step);
  const [replay, setReplay] = useState(0);
  return (
    <figure aria-label={drawing ? "What you'll see" : "Map"} className="relative m-0 min-h-0 flex-1 overflow-hidden rounded-xl bg-band-tint">
      <div className="absolute inset-0 isolate">{map}</div>
      {drawing && (
        <div className={`absolute inset-0 ${OUTDOOR_SCENES.has(kind) ? "bg-band-papaya" : "bg-band-candy"}`}>
          <SceneArt step={step} />
        </div>
      )}
      {signs.length > 0 && (
        <>
          <Toast key={`${step.index}:${replay}`} label="Signs" className="absolute inset-x-gutter-lg top-gutter-lg">
            {cue.actionEn && (
              <p className="mb-gutter-sm w-fit rounded-full bg-surface px-gutter-lg py-gutter-xs text-label-md font-semibold text-on-surface">
                {cue.actionEn}
              </p>
            )}
            <ul aria-label="Signs to look for" className="flex flex-col gap-gutter-sm">
              {signs.map((sign) => (
                <SignPlate key={`${sign.tone}-${sign.en}`} sign={sign} exitKo={sign.exitNo ? cue.exitKo : undefined} />
              ))}
            </ul>
          </Toast>
          <button
            type="button"
            aria-label="Show signs again"
            onClick={() => setReplay((n) => n + 1)}
            className="absolute bottom-gutter-md left-gutter-md min-h-touch rounded-full bg-surface px-gutter-lg text-label-md font-semibold text-on-surface"
          >
            Signs
          </button>
        </>
      )}
      {kind !== null && (
        <div role="group" aria-label="View" className="absolute bottom-gutter-md right-gutter-md flex rounded-full bg-surface p-gutter-xs">
          {(["map", "scene"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => onView(option)}
              className={`min-h-touch rounded-full px-gutter-lg text-label-md font-semibold ${view === option ? "bg-primary text-on-primary" : "text-on-surface"}`}
            >
              {VIEW_LABELS[option]}
            </button>
          ))}
        </div>
      )}
    </figure>
  );
}
