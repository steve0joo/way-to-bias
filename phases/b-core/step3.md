# Step 3: kakao-parse

## 읽어야 할 파일

docs와 CLAUDE.md는 위 프롬프트에 이미 들어 있다. 먼저 아래 파일들을 읽어라:

- `lib/sign/normalize.ts` (step 0. `stripParens`로 역 이름의 괄호 부기를 뗀다)
- `types/contracts.ts`의 `LatLng` (읽기만 한다)
- `tests/fixtures/kakao/` 아래 파일 (2026-12-11에 실제 카카오 응답을 녹화한 것. 대중교통 파일은 500KB쯤이라 전체를 읽지 말고 스크립트로 구조와 필요한 부분만 뽑아 봐라)
  - `transit.gwanghwamun-kspo.json`: 광화문광장 → KSPO DOME. `routes` 15개. `routes[0]`은 `SUBWAY`, 5호선 직통, 역 18개
  - `transit.hongdae-gocheok.json`: 홍대입구 → 고척스카이돔. `routes[0]`은 `SUBWAY`, 2호선 → 신도림 환승 → 1호선
  - `walk.origin.gwanghwamun-kspo.json`: 출발지 → 광화문역. 마지막 안내문 "광화문역 2번 출구로 진입하여 역사 내 이동"
  - `walk.arrival.gwanghwamun-kspo.json`: 올림픽공원역 → KSPO DOME. 첫 안내문 "올림픽공원역 4번 출구까지 역사 내 이동"
  - `walk.exit3.kspo.json`: 올림픽공원역 3번 출구 좌표 → KSPO DOME. 안내문에 출구 번호 없음
  - `walk.origin.hongdae-gocheok.json`, `walk.arrival.hongdae-gocheok.json`

이전 step에서 만들어진 코드를 꼼꼼히 읽고, 설계 의도를 이해한 뒤 작업하라.

## 작업

카카오 대중교통 경로와 도보 경로의 응답 원문을, 단계 만들기(`buildSteps`, 다음 step)가 쓰기 쉬운 모양으로 바꾸는 순수 함수를 만든다. 네트워크 호출은 이 step에 없다 (호출은 `lib/directions/client.ts`가 하고, 다음 phase에서 만든다).

파일: `lib/directions/exitFromGuidance.test.ts`(먼저), `lib/directions/exitFromGuidance.ts`, `lib/directions/parseKakao.test.ts`(먼저), `lib/directions/parseKakao.ts`

```ts
// lib/directions/exitFromGuidance.ts
/** 도보 안내문에서 출구 번호를 뽑는다. 없으면 null. 정규식: (\d+(?:-\d+)?)번 출구 */
export function exitFromGuidance(guidance: string): string | null;
```

```ts
// lib/directions/parseKakao.ts
import type { LatLng } from "@/types/contracts";

export type ParsedRide = {
  kind: "ride";
  lineName: string;        // vehicles[0].name. 예: "5호선"
  stops: string[];         // 승차역부터 하차역까지. 괄호 부기를 뗀 이름
  points: LatLng[];
  distanceM: number;
  durationSec: number;
};

export type ParsedTransfer = {
  kind: "transfer";
  station: string;         // 환승역. 괄호 부기를 뗀 이름
  points: LatLng[];
  distanceM: number;
  durationSec: number;
};

export type ParsedTransit = {
  totalSec: number;      // routes[].properties.totalTime. 출발·도착 도보 시간을 이미 포함한다
  transfers: number;
  segments: (ParsedRide | ParsedTransfer)[];
};

/** 지하철만으로 가는 첫 경로를 고른다. 그런 경로가 없거나 status가 OK가 아니면 null */
export function parseTransit(raw: unknown): ParsedTransit | null;

export type ParsedWalk = {
  distanceM: number;
  durationSec: number;
  points: LatLng[];        // 모든 leg·step의 path.points를 순서대로 이은 것
  guidance: string[];      // 단계별 안내문 원문
  exitNo: string | null;   // 안내문 중 처음 나오는 출구 번호
};

/** status가 OK가 아니거나 경로가 없으면 null */
export function parseWalk(raw: unknown): ParsedWalk | null;
```

규칙 (ARCHITECTURE `외부 연동 규칙 > 카카오 경로`):

- 경로 고르기: `routes[]`를 순서대로 보며 `steps[].properties.type`에 `BUS`가 하나도 없는 첫 경로를 고른다. `properties.type`이 `SUBWAY`인 경로를 `BUS_AND_SUBWAY`보다 먼저 본다. 모든 경로에 버스가 끼어 있으면 `null`이다.
- `type: "SUBWAY"` 단계 → `ParsedRide`. 노선 이름은 `vehicles[0].name`이다. `vehicles`에 일반·급행이 함께 와도 이름은 하나다.
- `type: "WALKING"` 단계 → `ParsedTransfer`. 환승역은 `stops[0].name`이다. 안내문("신도림신도림역 환승")에서 역 이름을 뽑지 않는다.
- 좌표: 카카오의 `path.points`는 `[경도, 위도]`다. `LatLng`는 `{ lat, lng }`다. 순서를 바꿔 넣는다.
- 역 이름은 `stripParens`로 괄호 부기만 뗀다. 그 밖의 글자는 바꾸지 않는다.
- 응답 모양이 예상과 다르면(필드 없음, 타입 다름) 던지지 말고 `null`을 돌려준다. `raw`는 `unknown`으로 받고 필요한 필드만 좁혀 읽는다. `any`를 쓰지 않는다 (린트가 막는다).

먼저 실패시킬 테스트 케이스:

- `exitFromGuidance("올림픽공원역 4번 출구까지 역사 내 이동")` → `"4"`
- `exitFromGuidance("광화문역 2번 출구로 진입하여 역사 내 이동")` → `"2"`
- `exitFromGuidance("2-1번 출구 진출 후 30m 이동")` → `"2-1"`
- `exitFromGuidance("오른쪽길로 253m 이동")` → `null`
- 광화문→KSPO 픽스처: `segments`는 `ride` 하나, `lineName` "5호선", `stops` 18개, 첫 역 "광화문", 둘째 "종로3가", 마지막 "올림픽공원", `transfers` 0, `points` 564개이고 첫 점의 `lat`은 37대, `lng`는 126~127대
- 홍대→고척 픽스처: `segments`의 `kind`가 `["ride", "transfer", "ride"]`, 노선 `["2호선", "1호선"]`, 환승역 "신도림", 둘째 ride의 `stops`가 `["신도림", "구로", "구일"]`, `transfers` 1
- 버스가 낀 경로만 있는 응답(픽스처의 `routes`에서 `BUS`가 낀 경로만 남겨 테스트 안에서 만든다) → `null`
- `{ status: "NO_RESULTS", routes: [] }` → `null`, `{}` → `null`, `null` → `null`
- `parseWalk(walk.origin.gwanghwamun-kspo)` → `exitNo` "2", `distanceM` 236
- `parseWalk(walk.arrival.gwanghwamun-kspo)` → `exitNo` "4"
- `parseWalk(walk.exit3.kspo)` → `exitNo` `null`, `points`가 2개 이상
- `parseWalk({ status: "ROUTE_RESULT_NOT_FOUND" })` → `null`

테스트는 픽스처를 `import`나 `fs`로 읽는다. 픽스처 내용을 테스트 파일에 복사하지 않는다.

## Acceptance Criteria

```bash
npx vitest run lib/directions/exitFromGuidance.test.ts
npx vitest run lib/directions/parseKakao.test.ts
npx vitest run
npx eslint lib/directions lib/sign lib/lines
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

- 카카오 API를 호출하지 마라. `.env`를 읽지 마라. 이유: 테스트는 네트워크를 쓰지 않고, 키가 로그나 실행기 출력에 남으면 안 된다 (CLAUDE.md CRITICAL).
- `tests/fixtures/kakao/`의 파일을 고치거나 새로 만들지 마라. 이유: 실제 응답을 녹화한 것이라 손대면 테스트가 실제 모양을 보장하지 못한다.
- 방면·행선지·출구 좌표를 이 모듈에서 계산하거나 채우지 마라. 이유: 카카오 응답에 없는 값이다. 방면은 `lib/lines`, 권장 출구는 공연장 데이터가 준다.
- `lib/directions/` 밖의 파일을 만들거나 고치지 마라 (자기 step의 `phases/b-core/index.json` 항목 제외). 이유: 다른 폴더는 A와 C의 소유이고 앞 step의 모듈은 끝났다. 고칠 것이 있으면 summary에 적어라.
- `lib/directions/client.ts`, `app/api/directions/route.ts`를 만들지 마라. 이유: 다음 phase의 범위다.
- 기존 테스트를 깨뜨리지 마라
