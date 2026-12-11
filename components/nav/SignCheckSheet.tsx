"use client";

import { useRef, useState } from "react";
import type { ImageInput, KoText, ReadText, SignCheckResult, SignCheckTarget } from "@/types/contracts";
import { Badge } from "@/components/ui/Badge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { KoSignChip } from "@/components/ui/KoSignChip";
import { StaffPhraseCard } from "@/components/ui/StaffPhraseCard";
import { UploadDropzone } from "@/components/ui/UploadDropzone";
import { VerdictBanner } from "@/components/ui/VerdictBanner";
import { ApiRequestError, fetchApi } from "@/lib/http/fetchApi";
import { resizeImage, UNSUPPORTED_IMAGE_MESSAGE } from "@/lib/image/resize";

type SheetState =
  | { kind: "idle"; photoError?: string }
  | { kind: "reading"; image: ImageInput }
  | { kind: "failed"; image: ImageInput; messageEn: string; staffPhrase: KoText }
  | { kind: "done"; result: SignCheckResult };

function ReadTextRow({ readText, index }: { readText: ReadText; index: number }) {
  const { text, match, role } = readText;
  return (
    <li data-testid={`read-text-${index}`} className="flex flex-wrap items-center gap-gutter-sm">
      {match === "none" ? (
        <span className="text-body-md text-on-surface">{text}</span>
      ) : (
        // @ts-expect-error KoSignChip makes en optional in PR #30; ReadText has no English meaning to pass
        <KoSignChip kind={match} ko={text} />
      )}
      {role === "instruction" && <Badge tone="warning">Ignored</Badge>}
    </li>
  );
}

function SignCheckResultView({
  result,
  staffPhrase,
  onRetake,
}: {
  result: SignCheckResult;
  staffPhrase: KoText;
  onRetake: () => void;
}) {
  const phrase = result.staffPhrase ?? staffPhrase;
  return (
    <div className="flex flex-col gap-section">
      <VerdictBanner verdict={result.verdict} />
      <section className="flex flex-col gap-gutter-sm">
        <h3 className="text-title-md font-bold text-on-surface">From the photo</h3>
        <ul className="flex flex-col gap-gutter-sm">
          {result.readTexts.map((readText, index) => (
            <ReadTextRow key={index} readText={readText} index={index} />
          ))}
        </ul>
        <p className="text-body-md text-on-surface-variant">{result.evidence.fromPhotoEn}</p>
      </section>
      <section className="flex flex-col gap-gutter-sm">
        <h3 className="text-title-md font-bold text-on-surface">From route data</h3>
        <p className="text-body-md text-on-surface-variant">{result.evidence.fromRouteDataEn}</p>
      </section>
      {result.ignored.length > 0 && (
        <ul className="flex flex-col gap-gutter-sm">
          {result.ignored.map((item, index) => (
            <li key={index} className="flex flex-col gap-gutter-xs rounded-md bg-surface-low p-gutter-md">
              <span className="text-body-md text-on-surface">{item.text}</span>
              <span className="text-body-sm text-on-surface-variant">{item.reasonEn}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-body-md font-semibold text-on-surface">{result.nextActionEn}</p>
      <StaffPhraseCard ko={phrase.ko} en={phrase.en} />
      <Button variant="ghost" onClick={onRetake}>Retake photo</Button>
    </div>
  );
}

export function SignCheckSheet({
  target,
  staffPhrase,
  open,
  onClose,
  onResult,
}: {
  target: SignCheckTarget;
  staffPhrase: KoText;
  open: boolean;
  onClose(): void;
  onResult(r: SignCheckResult): void;
}) {
  const [state, setState] = useState<SheetState>({ kind: "idle" });
  const requestId = useRef(0);

  function reset() {
    requestId.current += 1;
    setState({ kind: "idle" });
  }

  async function check(image: ImageInput) {
    const id = ++requestId.current;
    setState({ kind: "reading", image });
    try {
      const result = await fetchApi<SignCheckResult>("/api/sign-check", {
        method: "POST",
        body: { ...image, target },
      });
      if (id !== requestId.current) return;
      setState({ kind: "done", result });
      onResult(result);
    } catch (e) {
      if (id !== requestId.current) return;
      const error = e instanceof ApiRequestError ? e.error : undefined;
      setState({
        kind: "failed",
        image,
        messageEn: error?.messageEn ?? "Something went wrong. Please try again.",
        staffPhrase: error?.staffPhrase ?? staffPhrase,
      });
    }
  }

  async function choosePhoto(file: File) {
    const id = ++requestId.current;
    let image: ImageInput;
    try {
      image = await resizeImage(file);
    } catch {
      if (id === requestId.current) setState({ kind: "idle", photoError: UNSUPPORTED_IMAGE_MESSAGE });
      return;
    }
    if (id === requestId.current) await check(image);
  }

  function close() {
    reset();
    onClose();
  }

  return (
    <BottomSheet open={open} onClose={close} title="Check a sign">
      {state.kind === "idle" && (
        <div className="flex flex-col gap-gutter-md">
          {state.photoError && <ErrorState message={state.photoError} />}
          <UploadDropzone label="Take or choose a photo" onFile={choosePhoto} />
        </div>
      )}
      {state.kind === "reading" && (
        <p role="status" className="text-body-md text-on-surface-variant">Reading the sign…</p>
      )}
      {state.kind === "failed" && (
        <ErrorState message={state.messageEn} onRetry={() => check(state.image)} staffPhrase={state.staffPhrase} />
      )}
      {state.kind === "done" && <SignCheckResultView result={state.result} staffPhrase={staffPhrase} onRetake={reset} />}
    </BottomSheet>
  );
}
