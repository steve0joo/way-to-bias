# Step 4: build-steps

## 읽어야 할 파일

docs와 CLAUDE.md는 위 프롬프트에 이미 들어 있다. 먼저 아래 파일들을 읽어라:

- `lib/directions/parseKakao.ts`, `lib/directions/parseKakao.test.ts` (step 3. 이 step의 입력 타입 `ParsedTransit`, `ParsedWalk`)
- `lib/lines/direction.ts`, `lib/lines/direction.test.ts`, `data/lines/seoul.json` (step 1. `branchTargets`, `platformTargets`, `lineRef`, `stationText`)
- `types/contracts.ts`의 `Route`, `RouteStep`, `StepKind`, `SignCheckTarget`, `Origin`, `Venue`, `StationAccess`, `LineRef`, `KoText`, `LatLng` (읽기만 한다)
- `mocks/route.gwanghwamun-kspo.json` (10단계 전체. 단계별 문구·`lookFor`·`staffPhrase`·`anchor`·`pathIndex`·`advance`의 기대 모양이다)
- `mocks/venue.kspo-dome.json` (`Venue` 모양. 테스트에서 KSPO DOME 공연장으로 쓴다)
- `tests/fixtures/kakao/` (step 3에서 쓴 픽스처. `walk.exit3.kspo.json`이 권장 출구 → 공연장 도보다)

이전 step에서 만들어진 코드를 꼼꼼히 읽고, 설계 의도를 이해한 뒤 작업하라.

## 작업

파싱한 카카오 경로와 노선 데이터, 공연장 데이터로 `Route`(단계 카드 목록과 지도 선)를 만드는 순수 함수를 만든다. 모델을 부르지 않는다. 문구는 템플릿과 데이터로만 만든다.

파일: `lib/directions/buildSteps.test.ts`(먼저), `lib/directions/buildSteps.ts`. 템플릿을 다른 파일로 나누려면 그 파일 옆에 짝 테스트를 먼저 둔다 (TDD 가드가 짝 테스트 없는 새 구현 파일을 막는다).

```ts
import type { Origin, Route, Venue } from "@/types/contracts";
import type { ParsedTransit, ParsedWalk } from "./parseKakao";

export function buildRoute(input: {
  origin: Origin;
  venue: Venue;
  transit: ParsedTransit;
  originWalk: ParsedWalk | null;    // 출발지 → 첫 승차역. 못 구했으면 null
  arrivalWalk: ParsedWalk | null;   // 하차역 출구 → 공연장. 못 구했으면 null
  now: string;                      // ISO 8601(+09:00). createdAt과 provider.fetchedAt에 쓴다
  providerName: string;             // "kakao"
}): Route;
```

### 단계 순서 (ARCHITECTURE `경로 단계 목록`)

```
walk → station_entrance → transit_card → fare_gate → platform_direction → board → ride
  → [transfer → platform_direction → board → ride]*   (ParsedTransfer마다 반복)
  → exit → walk → arrive
```

- `transit_card`, `fare_gate`는 첫 승차역에서만 넣는다.
- `id`는 `"s00"`, `"s01"`처럼 두 자리, `index`는 0부터다.

### 단계별 내용

문구는 목업의 같은 `kind` 단계와 같은 틀로 만들고 값만 바꾼다. 역 이름은 `stationText`로 만든 `KoText`를 쓴다.

| kind | 채울 것 |
|---|---|
| `walk`(첫 단계) | `station`(첫 승차역), `exitNo`(`originWalk.exitNo`), 거리는 `originWalk.distanceM`. `advance: "geofence"`, `radiusM: 30` |
| `station_entrance` | `station`, `exitNo`(위와 같음) |
| `transit_card` | 목업 문구 그대로 |
| `fare_gate` | `lookFor`에 "타는 곳"과 노선 이름 |
| `platform_direction` | `line`, `station`, `toward`. `lookFor`/`avoid`는 `platformTargets`의 결과로 "○○ 방면". `signCheck`를 붙인다 (`kind: "platform_direction"`) |
| `board` | `line`, `station`, `firstStop`(`stops[1]`), `trainDestination`, `lookFor`/`avoid`는 `branchTargets`의 결과로 "○○행". `signCheck`를 붙인다 (`kind: "board"`) |
| `ride` | `line`, `stopsTotal`(`stops.length - 1`), `alightAt`(마지막 역) |
| `transfer` | `line`(갈아탈 노선), `station`·`alightAt`(환승역). ARCHITECTURE의 환승 단계 예시와 같은 틀 |
| `exit` | `station`(하차역), `exitNo`. `advance: "geofence"`, `radiusM: 40` |
| `walk`(마지막) | 공연장 이름. `advance: "geofence"`, `radiusM: venue.arrivalRadiusM` |
| `arrive` | 공연장 이름 |

- 표에 `advance`를 적지 않은 단계는 `"manual"`이다.
- `signCheck`는 `platform_direction`과 `board`에만 있다. `stepId`는 그 단계의 `id`, `follow`/`avoid`/`evidenceEn`은 `platformTargets`/`branchTargets`의 값을 그대로 넣는다.
- `trainDestination`: `branchTargets`의 `follow`가 정확히 하나이고 `dataGaps`가 비었을 때만 넣는다. `follow`가 둘 이상이면 넣지 않는다 (틈이 아니다. `lookFor`에 모두 보인다). `branchTargets`가 `dataGaps`에 `"trainDestination"`을 주면 넣지 않고 단계의 `dataGaps`에 `"trainDestination"`을 넣는다. 이때 안내 문장은 다음 역(`firstStop`) 쪽 열차를 타라고만 말한다.
- 노선이 데이터에 없으면(`lineRef`가 `null`) `line`은 `{ id: <노선 이름>, name: { ko: <노선 이름>, en: <노선 이름> }, color: "#888888" }`로 둔다.
- 출발 쪽 출구 번호가 없으면(`originWalk`가 `null`이거나 `exitNo`가 `null`) `exitNo`를 넣지 않고, `walk`와 `station_entrance`의 `dataGaps`에 `"exitNo"`를 넣고, `staffPhrase`를 입구를 묻는 문장으로 바꾼다 (예: `{ ko: "광화문역 들어가는 입구가 어디예요?", en: "Where is the entrance to Gwanghwamun Station?" }`).
- 도착 쪽 출구: `venue.access`에서 `station.ko`가 하차역과 같은 항목을 찾는다. 있으면 그 `exitNo`와 `exitLocation`을 쓴다 (카카오가 다른 출구를 골랐어도 공연장 데이터가 이긴다). 없으면 `arrivalWalk.exitNo`를 쓴다. 그것도 없으면 `exitNo`를 넣지 않고 `dataGaps`에 `"exitNo"`를 넣고, `staffPhrase`를 공연장으로 가는 출구를 묻는 문장으로 바꾼다.
- 근거가 없는 값은 만들지 않는다. 틈이 없는 단계의 `dataGaps`는 `[]`다.

### 지도 선과 지점

- `path`: `originWalk.points` → 각 segment의 `points` → `arrivalWalk.points` 순서로 잇는다. 바로 이어지는 같은 점은 하나로 합친다. `originWalk`가 `null`이면 `origin.location`에서 첫 승차역 점으로 바로 잇고, `arrivalWalk`가 `null`이면 마지막 하차역 점에서 `venue.location`으로 바로 잇는다.
- `anchor`와 `pathIndex`:
  - 첫 `walk`부터 `board`까지: 첫 ride의 첫 점. `pathIndex`는 `path`에서 그 점의 위치. 지하 단계(`station_entrance`~`board`)는 `anchor`와 `pathIndex`가 같다.
  - `ride`: 그 ride의 마지막 점.
  - `transfer`와 그 뒤의 `platform_direction`·`board`: 다음 ride의 첫 점.
  - `exit`: 공연장 데이터의 `exitLocation`. 없으면 마지막 ride의 마지막 점. `pathIndex`는 도착 도보 구간의 첫 점.
  - 마지막 `walk`와 `arrive`: `venue.location`, `pathIndex`는 `path`의 마지막 위치.
- `pathIndex`는 단계가 뒤로 갈수록 줄어들지 않고, 항상 `path` 길이 안에 있다.

### 요약

- `summary.totalMinutes`: `transit.totalSec / 60`을 반올림. 도보 시간을 더하지 않는다. 카카오의 총 시간은 출발·도착 도보를 이미 포함한다 (픽스처 2건에서 총 거리 = 단계 거리 합 + 두 도보 거리, 오차 16m 이내).
- `summary.transfers`: `transit.transfers`. `summary.walkMeters`: 두 도보와 환승 구간의 `distanceM` 합.
- `summary.lines`: 탄 노선의 `LineRef`를 탄 순서대로, 중복 없이.
- `id`는 `venue.id`와 `now`로 만든다 (같은 입력이면 같은 값). `createdAt`과 `provider.fetchedAt`은 `now`, `provider.name`은 `providerName`.
- 현재 시각을 읽지 않는다 (`Date.now()`, `new Date()` 금지). 시각은 `now`로만 받는다.

먼저 실패시킬 테스트 케이스:

- 광화문→KSPO (픽스처 `transit.gwanghwamun-kspo`, `walk.origin.gwanghwamun-kspo`, `walk.exit3.kspo`, 공연장은 `mocks/venue.kspo-dome.json`):
  - `steps`의 `kind` 순서가 목업과 같다 (10단계)
  - `ride`의 `stopsTotal` 17, `alightAt.ko` "올림픽공원"
  - `board`의 `firstStop.ko` "종로3가", `trainDestination.ko` "마천", `lookFor`에 "마천행", `avoid`에 "하남검단산행"
  - `signCheck`가 `platform_direction`과 `board`에만 있고, 두 `signCheck`의 `follow`/`avoid`(`ko` 기준)가 목업 `s04`/`s05`와 같다
  - 첫 `walk`의 `exitNo` "2", `exit`의 `exitNo` "3" (카카오 도보 안내문은 4번을 말하지만 공연장 데이터가 이긴다. `walk.arrival.gwanghwamun-kspo`를 `arrivalWalk`로 넣어도 "3"이다)
  - `transit_card`와 `fare_gate`가 하나씩
  - `pathIndex`가 줄어들지 않고 모두 `path.length`보다 작다. 지하 단계의 `anchor`가 서로 같다
  - `summary.transfers` 0, `summary.lines`가 5호선 하나, `provider.name` "kakao", `summary.totalMinutes` 52 (카카오 총 시간 3106초)
- 홍대→고척 (픽스처 `transit.hongdae-gocheok`, `walk.origin.hongdae-gocheok`, `walk.arrival.hongdae-gocheok`. 공연장은 테스트 안에서 만든 `Venue`: `id: "gocheok-sky-dome"`, `access[0]`은 구일역 2번 출구):
  - `transfer`가 정확히 1개, `transit_card`·`fare_gate`는 첫 승차역에만 1개씩
  - `platform_direction`과 `board`가 2개씩
  - 2호선 `board`: `trainDestination` 없음, `dataGaps`에 `"trainDestination"`, `firstStop.ko` "합정"
  - 1호선 `board`: `signCheck.follow`에 인천, `signCheck.avoid`에 신창. `trainDestination` 없음(행선지가 둘 이상)이고 `dataGaps`에 `"trainDestination"`이 없다
  - `summary.transfers` 1, `summary.lines`가 2호선·1호선 순서
- 출구 번호가 없는 경우: `originWalk: null` → 첫 `walk`와 `station_entrance`에 `exitNo` 없음, `dataGaps`에 `"exitNo"`, `staffPhrase.ko`에 "입구"
- 공연장 `access`가 하차역과 맞지 않고 `arrivalWalk.exitNo`가 "4" → `exit`의 `exitNo` "4". `arrivalWalk`도 `null` → `exitNo` 없음, `dataGaps`에 `"exitNo"`
- 같은 입력으로 두 번 부르면 결과가 깊은 비교로 같다

## Acceptance Criteria

```bash
npx vitest run lib/directions/buildSteps.test.ts
npx vitest run
npx eslint lib/directions lib/lines lib/sign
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

- 출구 번호, 행선지, 정거장 수 같은 값을 입력에 없는데 만들어 넣지 마라. 이유: 근거 없는 안내는 팬을 틀린 곳으로 보낸다. 없으면 필드를 비우고 `dataGaps`와 직원용 문장으로 드러낸다 (CLAUDE.md 아키텍처 규칙).
- 모델이나 네트워크를 부르지 마라. `Date.now()`·`new Date()`로 현재 시각을 읽지 마라. 이유: 순수 함수여야 하고, 같은 입력에 같은 결과가 나와야 테스트로 고정할 수 있다.
- `data/venues/`를 만들거나 `mocks/`를 고치지 마라. 이유: 공연장 데이터는 A 소유다. 고척 공연장은 테스트 안의 객체로만 둔다.
- `lib/directions/client.ts`, `app/api/directions/route.ts`를 만들지 마라. 이유: 다음 phase의 범위다.
- `lib/directions/` 밖의 파일을 만들거나 고치지 마라 (자기 step의 `phases/b-core/index.json` 항목 제외). `lib/lines`, `lib/sign`, `parseKakao`에 고칠 것이 있으면 고치지 말고 summary에 적어라. 이유: 앞 step의 테스트가 그 동작을 고정하고 있다.
- `types/contracts.ts`를 고치지 마라. 이유: 화면(C)이 이 모양으로 만들고 있다.
- 기존 테스트를 깨뜨리지 마라
