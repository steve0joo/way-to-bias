import type { CallClaudeJsonArgs } from "@/lib/llm/claude";
import type { ImageInput, SignCheckResult, SignCheckTarget } from "@/types/contracts";
import { decideSign, type ModelReadText, type ModelSignReading } from "./decide";
import { SIGN_READ_SCHEMA, SIGN_READ_SYSTEM } from "./prompt";

/** callClaudeJson과 같은 모양. 테스트에서 바꿔 끼운다 */
export type CallJson = <T>(args: CallClaudeJsonArgs) => Promise<T>;

const READ_REQUEST = "Read the text on this sign.";

/** 모델은 사진만 보고 글자를 읽는다. target은 판정(decideSign)에만 쓴다 */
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

  // 스키마 밖 필드(match, verdict 등)는 버린다. 맞는지는 decideSign이 정한다
  const reading: ModelSignReading = {
    legible: raw.legible,
    texts: raw.texts.map(
      (t): ModelReadText => ({ text: t.text, role: t.role, ...(t.arrow !== undefined && { arrow: t.arrow }) }),
    ),
  };
  return decideSign(reading, target);
}
