import type { CallClaudeJsonArgs } from "@/lib/llm/claude";
import type { ImageInput, SignCheckResult, SignCheckTarget } from "@/types/contracts";
import { decideSign, type ModelReadText, type ModelSignReading } from "./decide";
import { ARROW_DIRECTIONS, SIGN_READ_SCHEMA, SIGN_READ_SYSTEM } from "./prompt";

export type CallJson = <T>(args: CallClaudeJsonArgs) => Promise<T>;

const READ_REQUEST = "Read the text on this sign.";

function knownArrow(arrow: unknown): ModelReadText["arrow"] {
  return ARROW_DIRECTIONS.find((direction) => direction === arrow) ?? null;
}

export async function readSign(
  image: ImageInput,
  target: SignCheckTarget,
  callJson: CallJson,
): Promise<SignCheckResult> {
  const raw = await callJson<ModelSignReading>({
    system: SIGN_READ_SYSTEM,
    content: [
      { type: "image", base64: image.imageBase64, mediaType: image.mediaType },
      { type: "text", text: READ_REQUEST },
    ],
    schema: SIGN_READ_SCHEMA,
    effort: "low",
  });

  const reading: ModelSignReading = {
    legible: raw.legible,
    texts: raw.texts.map(
      (t): ModelReadText => ({ text: t.text, role: t.role, ...(t.arrow !== undefined && { arrow: knownArrow(t.arrow) }) }),
    ),
  };
  return decideSign(reading, target);
}
