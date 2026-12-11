# Step 0: sign-normalize

## 읽어야 할 파일

docs와 CLAUDE.md는 위 프롬프트에 이미 들어 있다. 먼저 아래 파일들을 읽어라:

- `types/contracts.ts` (고정 계약. 읽기만 한다)
- `vitest.config.mts`, `package.json` (테스트 실행 방법)
- `mocks/sign-check.both_listed.json` (표지 글자가 어떤 모양으로 읽히는지)

이 step은 B 파트(경로·표지판)의 첫 step이다. `lib/sign/` 폴더는 아직 없다.

## 작업

표지판 글자와 역 이름을 비교용 키로 바꾸는 순수 함수를 만든다. 표지판 판정(`lib/sign/decide`)과 노선 데이터 조회(`lib/lines/direction`)가 이 함수를 쓴다.

파일: `lib/sign/normalize.test.ts`(먼저), `lib/sign/normalize.ts`

```ts
/** 이름 하나를 비교용 키로 바꾼다. 화면에 보여 주는 값이 아니다. */
export function normalizeName(text: string): string;

/** 표지 글자 한 줄을 이름 키 목록으로 나눈다. 빈 키는 버린다. */
export function splitNames(text: string): string[];

/** 화면에 보여 줄 역 이름: 괄호 부기만 뗀다. "광화문(세종문화회관)" → "광화문" */
export function stripParens(text: string): string;
```

`normalizeName` 규칙 (ARCHITECTURE `표지판 판정`의 이름 비교 규칙):

1. 괄호와 괄호 안 글자를 지운다. 반각 `()`과 전각 `（）` 모두.
2. 공백과 가운뎃점(`·`, `ㆍ`, `・`, `•`)을 지운다.
3. 끝의 `행`, `방면`, `역`을 지운다. 여러 개가 겹치면 모두 지운다 (예: "마천역 방면" → "마천"). 지운 결과가 빈 문자열이 되면 지우기 전 값으로 둔다 (예: "역" 한 글자).
4. 영어는 소문자로 바꾼다.

`splitNames` 규칙: 가운뎃점(`·`, `ㆍ`, `・`, `•`), 쉼표, 슬래시, 줄바꿈에서 나눈 뒤 조각마다 `normalizeName`을 적용한다. 끝의 "방면"·"행"은 마지막 조각에만 붙어 있어도 모든 조각이 깨끗한 이름이 되어야 한다.

먼저 실패시킬 테스트 케이스:

- `normalizeName("광화문(세종문화회관)")` → `"광화문"`
- `normalizeName("마천행")` → `"마천"`
- `normalizeName("Macheon")` → `"macheon"`
- `normalizeName("올림픽공원역")` → `"올림픽공원"`
- `normalizeName("Hanam Geomdansan")` → `"hanamgeomdansan"`
- `normalizeName("종로3가 방면")` → `"종로3가"`
- `splitNames("하남검단산·마천 방면")` → `["하남검단산", "마천"]`
- `splitNames("마천")` → `["마천"]`
- `splitNames("")` → `[]`
- `stripParens("동대문역사문화공원(DDP)")` → `"동대문역사문화공원"`

테스트를 먼저 쓰고, 실패하는 것을 확인한 뒤 구현한다.

## Acceptance Criteria

```bash
npx vitest run lib/sign/normalize.test.ts
npx vitest run
npx eslint lib/sign
npm run build
```

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - ARCHITECTURE.md 디렉토리 구조를 따르는가?
   - ADR 기술 스택을 벗어나지 않았는가?
   - CLAUDE.md CRITICAL 규칙을 위반하지 않았는가?
3. 결과에 따라 `phases/b-core/index.json`의 해당 step을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "산출물 한 줄 요약"`. completed를 기록하면 실행기가 AC로 다시 검증한다. 위 지시와 다르게 만든 것이 있으면 summary에 "달라진 점: ..."으로 적는다 (docs에는 사람이 나중에 옮긴다).
   - AC를 통과시키지 못함 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 사용자 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- `lib/sign/`, 이 step의 `phases/b-core/index.json` 항목 밖의 파일을 만들거나 고치지 마라. 이유: 다른 폴더는 A와 C의 소유이고, 세 명이 같은 저장소에서 병렬로 일한다.
- `types/contracts.ts`, `mocks/`, `package.json`, 설정 파일을 고치지 마라. 이유: 공용 파일이라 바꾸면 다른 사람의 작업이 깨진다. 바꿔야 한다고 판단하면 summary에 적어라.
- 로마자 변환이나 번역을 넣지 마라. 이유: 이 함수는 글자를 비교하기 쉽게 다듬기만 한다. 값을 만들어 내면 근거 없는 매칭이 생긴다.
- `npx eslint .`를 AC처럼 돌려 실패를 고치려 하지 마라. 이유: `lib/llm/`(A 소유)의 기존 린트 오류가 있어 전체 린트는 지금 실패한다.
- 기존 테스트를 깨뜨리지 마라
