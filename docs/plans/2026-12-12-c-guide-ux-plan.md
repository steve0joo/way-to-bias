# 이동 화면(N2) 안내 경험 재구성 구현 계획

> **For agentic workers:** 이 계획은 `CLAUDE.local.md` `여러 에이전트로 구현 작업 나누기`로 실행한다. 단위마다 구현 worker → 검증 worker → supervisor 판정. 화면 단위는 PASS 뒤 다듬기 worker(`better-*`)를 한 번 더 돌린다. 단계는 체크박스(`- [ ]`)로 추적한다.

**Goal:** 출발지를 고르면 경로 요약이 먼저 뜨고, Guide me로 들어간 안내 화면은 단계 배너(위)·지도(가운데)·안내 시트(아래)로 보인다.

**Architecture:** `NavigateScreen`이 `view: "overview" | "guide"`를 지역 상태로 갖고 새 부품 세 개(`RouteOverview`, `GuideBanner`, `StepProgress`)와 `KakaoMap`의 경로 맞춤을 조립한다. 셸, 상태, 계약, `components/ui`는 바꾸지 않는다. 이미 있는 동작(GPS 넘김, Simulated walk, Check a sign, 경로 전환, 도착)은 옮기기만 한다.

**Tech Stack:** Next.js 16 App Router, React, TypeScript strict, Tailwind 4 `@theme` 토큰, Vitest + Testing Library(jsdom), 카카오맵 JS SDK(테스트는 가짜 SDK).

**Spec:** `docs/plans/2026-12-12-c-guide-ux-design.md`

## Global Constraints

- 고치는 파일은 단위의 `Files`뿐이다. `app/page.tsx`, `lib/state/*`, `types/contracts.ts`, `components/ui/*`, A·B 소유 파일은 고치지 않는다.
- 색·글꼴·간격·모서리·모션은 `app/globals.css` 토큰 이름으로만 쓴다. `#hex`, 임의 `px`, 기본 팔레트 클래스 금지. 예외는 노선 색(`line.color`)의 인라인 스타일뿐이다.
- 어두운 테마만 쓴다. 3D 지도, `DEMO` 뱃지, "Sample notice", 회차 선택, 요금, 도어 기준 도착 판단을 만들지 않는다.
- 코드에 주석을 쓰지 않는다(`eslint-disable`, `@ts-expect-error`는 이유 한 줄과 함께만).
- 화면 문구는 영어. 한국어는 표지 칩과 직원용 문장에만.
- 아래 접근성 이름과 문구는 단위 사이의 약속이다. 다듬기 worker도 바꾸지 않는다: `Guide me`, `Change`, `Close guide`, `All steps`, `Back`, `Next`, `Check a sign`, `Simulated walk`, `Enable compass`, `Location is off`, `Try Simulated walk`, `Current`, 내비게이션 영역 이름 `Steps`, 진행 막대 이름 `Step progress`.
- 내보낸 이름과 props(아래 Interfaces)는 다듬기에서도 바꾸지 않는다.
- 테스트는 구현 파일 옆 `*.test.tsx`, 테스트 먼저(RED 확인) 쓴다. 네트워크를 쓰지 않는다.
- 단위 완료 조건: `npx eslint . && npx vitest run && npm run build` 통과, 커밋 1개(conventional commits, 공동 작성자 줄 없음).

## Review Focus

1. **알림 배너가 붙은 상태(구독함)에서 390×844 높이:** 요약·안내 두 보기 모두 페이지 넘침 0, Next가 화면 안. → Task 5 브라우저 확인과 셸 높이 테스트 유지.
2. **대안 경로로 바꾼 직후:** 단계 수가 다른 경로(버스 7단계)로 바뀌면 진행 막대 칸 수와 배너 "n / 총수"가 새 경로를 따른다. → Task 4·Task 5 테스트.
3. **노선 없는 단계(`line` 없음)와 `lookFor`가 빈 단계:** 배너 색 막대는 기본 토큰, 첫 칩 자리는 비운다(빈 칩을 그리지 않는다). → Task 3 테스트.
4. **요약 보기 중 GPS fix 도착:** 단계가 바뀌지 않는다. 안내로 들어가면 그때부터 넘긴다. → Task 5 테스트.
5. **안내 중 Close guide 후 다시 Guide me:** 단계가 유지되고 같은 단계부터 이어진다. → Task 5 테스트.

---

## 실행 순서

| 배치 | 단위 | worktree/브랜치 | 다듬기 |
|---|---|---|---|
| 1 (동시) | T1 `map-fit`, T2 `route-overview`, T3 `guide-banner`, T4 `step-progress` | `$WT/<unit>`, `C/<unit>` (모두 `C/guide-ux`에서) | T2·T3·T4 PASS 뒤. T1은 화면이 없어 건너뜀 |
| 2 | T5 `assemble` | 배치 1을 합친 `C/guide-ux`에서 `$WT/assemble` | PASS 뒤 |
| 메인 | T6 docs | `C/guide-ux` | — |

배치 1 다듬기와 T5 구현은 고치는 파일이 겹치지 않으므로 동시에 돌린다. 다듬기 결과는 T5 합칠 때 함께 들어온다.

---

### Task 1: 지도 경로 맞춤과 크기 변화 대응 (`map-fit`)

**Files:**
- Modify: `components/map/KakaoMap.tsx`, `components/map/KakaoMap.test.tsx`, `types/kakao-maps.d.ts`

**Interfaces:**
- Produces: `KakaoMap` props에 `fit?: "route"` 추가. 나머지 props(`segments`, `anchors`, `currentAnchor`, `me`)는 그대로.
- Produces: `types/kakao-maps.d.ts`에 `KakaoLatLngBounds { extend(p: KakaoLatLng): void }`, `KakaoMaps.LatLngBounds: new () => KakaoLatLngBounds`, `KakaoMapInstance.setBounds(b: KakaoLatLngBounds): void`, `KakaoMapInstance.relayout(): void`.

- [ ] **Step 1: 실패하는 테스트.** 가짜 SDK에 `FakeLatLngBounds`(extend 기록)와 `FakeMap.setBounds`, `FakeMap.relayout`을 더하고:
  - `it("fits every segment point into view when fit is route")`: `fit="route"`로 그리면 `setBounds`가 1번 불리고, 받은 bounds의 extend 호출 수 = 모든 `segments[].path` 점 수. `panTo`는 불리지 않는다.
  - `it("follows the focus as before without fit")`: `fit` 없이 그리면 `setBounds`는 0번, `panTo`는 지금처럼 불린다.
  - `it("relayouts and fits again when the container resizes")`: 테스트에서 `globalThis.ResizeObserver`를 콜백을 붙잡는 가짜로 바꾸고, 콜백을 부르면 `relayout` 1번, `fit="route"`면 `setBounds`가 한 번 더 불린다.
  - `it("works where ResizeObserver is missing")`: `ResizeObserver`가 없으면 오류 없이 그린다.
- [ ] **Step 2:** `npx vitest run components/map/KakaoMap.test.tsx` → 새 테스트 FAIL 확인.
- [ ] **Step 3: 구현.** `fit === "route"`면 지도가 로드된 뒤와 `segments`가 바뀔 때 bounds를 만들어 `setBounds`하고 focus의 `panTo` 효과는 건너뛴다. 컨테이너에 `ResizeObserver`(있을 때만)를 달아 크기가 바뀌면 `relayout()` 뒤 fit 또는 focus를 다시 적용한다.
- [ ] **Step 4:** 같은 명령으로 PASS, 이어서 Verification.
- [ ] **Step 5:** 커밋 `feat: fit the whole route into the map and follow container resizes`.

### Task 2: 경로 요약 (`route-overview`)

**Files:**
- Create: `components/nav/RouteOverview.tsx`, `components/nav/RouteOverview.test.tsx`

**Interfaces:**
- Consumes: `Route`(`origin.label`, `summary`, `steps`, `provider.name`, `alternatives`) from `@/types/contracts`. `Badge` from `@/components/ui/Badge`.
- Produces:
  - `export function arriveAboutLabel(nowMs: number, totalMinutes: number): string` → `"Arrive about HH:MM if you leave now"`, `Asia/Seoul` 시간대 24시간제, 초는 버린다.
  - `export function RouteOverview(props: { route: Route; nowMs: number; onGuide(): void; onChangeOrigin(): void; onSwitchRoute(index: number): void })`.

- [ ] **Step 1: 실패하는 테스트.** 목업 `mocks/route.gwanghwamun-kspo.json`(대안 1개 = 버스)을 쓴다.
  - `arriveAboutLabel(Date.UTC(2026, 11, 12, 6, 40), 35)` === `"Arrive about 16:15 if you leave now"`; `arriveAboutLabel(Date.UTC(2026, 11, 12, 14, 50), 25)` === `"Arrive about 00:15 if you leave now"`.
  - 출발지 이름(`route.origin.label`)과 `Change` 버튼이 보이고, `Change`는 `onChangeOrigin`을 1번 부른다.
  - `${summary.totalMinutes} min`과 도착 예상 문장이 보인다. `Guide me`는 `onGuide`를 1번 부른다.
  - `OtherRoutesSheet.test.tsx`의 경로 줄 검사 7건(Current 줄은 고를 수 없음, 대안마다 버튼 1개, 버스 대안의 이동 수단·시간·갈아타기·걷기·버스 번호, 버스 번호 중복 없이 처음 순서, 노선 점 `line-<id>`의 노선 색, 갈아타기 단수와 Walk 표기, 대안 버튼 → `onSwitchRoute(index)`)을 이 부품 기준으로 옮긴다. 목록 이름은 `Routes`.
  - `alternatives`가 없거나 빈 배열이면 `Current` 줄만 있고 버튼 줄은 없다.
  - `provider.name`이 `via <name>` 형태로 보인다.
- [ ] **Step 2:** `npx vitest run components/nav/RouteOverview.test.tsx` → FAIL(모듈 없음).
- [ ] **Step 3: 구현.** 경로 한 줄 표시(`RouteLine`, `MODE_LABELS`, `transfersLabel`, `busNames`)는 `OtherRoutesSheet.tsx`의 것을 이 파일로 옮겨 쓴다(T5가 원본을 지운다). 레이아웃은 설계 문서 `요약 보기` 그림: 맨 위 From 줄, 큰 시간 + Guide me 한 줄, 도착 예상, 경로 목록, provider. 부품 자체는 시트 안 내용만 그리고 높이와 스크롤은 부모(T5)가 정한다.
- [ ] **Step 4:** PASS, Verification.
- [ ] **Step 5:** 커밋 `feat: add the route overview with arrival estimate and route rows`.

### Task 3: 단계 배너와 단계 목록 (`guide-banner`)

**Files:**
- Create: `components/nav/GuideBanner.tsx`, `components/nav/GuideBanner.test.tsx`

**Interfaces:**
- Consumes: `RouteStep`(`index`, `titleEn`, `line?.color`, `lookFor`). `KoSignChip`, `BottomSheet` from `@/components/ui`.
- Produces: `export function GuideBanner(props: { steps: RouteStep[]; stepIndex: number; onClose(): void; onPickStep(index: number): void })`.

- [ ] **Step 1: 실패하는 테스트.**
  - 제목 `steps[stepIndex].titleEn`이 heading으로, `"${stepIndex + 1} / ${steps.length}"`가 `All steps` 버튼 안에 보인다.
  - `lookFor`가 있으면 첫 항목만 follow 칩으로(한국어 글자가 보임), 없으면 칩이 없다.
  - 노선 색 막대: `line`이 있으면 `style.backgroundColor`가 그 색, 없으면 인라인 색이 없다.
  - `Close guide`가 `onClose`를 1번 부른다.
  - `All steps`를 누르면 `All steps` 시트가 열리고 단계마다 버튼 1개, 지금 단계는 `aria-current="step"`. 다른 단계를 누르면 `onPickStep(i)` 1번 부르고 시트가 닫힌다. 시트의 Close로 닫으면 `onPickStep`은 불리지 않는다.
- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3: 구현.** 설계 문서 `안내 보기` 그림의 배너. 목록은 `BottomSheet`(title `All steps`)로 연다.
- [ ] **Step 4:** PASS, Verification.
- [ ] **Step 5:** 커밋 `feat: add the guide banner with step list`.

### Task 4: 단계 진행 막대 (`step-progress`)

**Files:**
- Create: `components/nav/StepProgress.tsx`, `components/nav/StepProgress.test.tsx`

**Interfaces:**
- Consumes: `RouteStep`(`line?.color`).
- Produces: `export function StepProgress(props: { steps: RouteStep[]; stepIndex: number })`. 뿌리 요소는 `role="progressbar"`, `aria-label="Step progress"`, `aria-valuemin={1}`, `aria-valuemax={steps.length}`, `aria-valuenow={stepIndex + 1}`. 칸마다 `data-state`가 `"done" | "current" | "todo"`.

- [ ] **Step 1: 실패하는 테스트.**
  - 10단계 목업, `stepIndex` 3 → 칸 10개, `done` 3개, `current` 1개(4번째), `todo` 6개, `aria-valuenow` 4.
  - `line`이 있는 단계 칸은 `style.backgroundColor`가 노선 색, 없는 칸은 인라인 색 없음.
  - 버스 목업(`mocks/route.bus.json`)으로 다시 그리면 칸 수가 그 경로 단계 수와 같다.
- [ ] **Step 2:** FAIL 확인.
- [ ] **Step 3: 구현.** 한 줄 flex, 칸 사이 `gap-gutter-xs`. 지난 칸과 지금 칸은 진하게, 남은 칸은 흐리게(토큰 불투명도). 지금 칸은 다른 칸보다 두껍거나 넓게 구분한다.
- [ ] **Step 4:** PASS, Verification.
- [ ] **Step 5:** 커밋 `feat: add the step progress bar`.

### Task 5: 이동 화면 조립 (`assemble`)

**Files:**
- Modify: `components/nav/NavigateScreen.tsx`, `components/nav/NavigateScreen.test.tsx`, `components/nav/StepCard.tsx`, `components/nav/StepCard.test.tsx`
- Delete: `components/nav/OtherRoutesSheet.tsx`, `components/nav/OtherRoutesSheet.test.tsx`

**Interfaces:**
- Consumes: T1 `KakaoMap fit`, T2 `RouteOverview`, T3 `GuideBanner`, T4 `StepProgress`(시그니처는 위 각 Task).
- Produces: `NavigateScreenProps`는 바꾸지 않는다. `StepCard` props는 `{ step: RouteStep; onCheckSign(): void }`(`total` 삭제, 배너를 그리지 않음).

- [ ] **Step 1: 테스트 옮기기와 새 테스트.**
  - `NavigateScreen.test.tsx`의 `setup(stepIndex, mode)`에 세 번째 인자 `{ view?: "overview" | "guide" }`(기본 `"guide"`)를 두고, `stepIndex`가 0이고 `view`가 `"guide"`면 그린 직후 `Guide me`를 눌러 안내 보기로 들어간다. 기존 테스트는 이 도우미로 안내 보기에서 그대로 통과해야 한다. 단 `Other routes` 묶음 5건은 요약 보기 기준으로 바꾼다(대안 줄 → `onSwitchRoute(0)` 1번, 보기는 요약에 남음; 대안 없으면 버튼 줄 없음). `Change start` 테스트는 요약의 `Change`로 바꾼다.
  - 새 테스트:
    - `stepIndex` 0으로 그리면 요약(`Guide me` 보임, `Steps` 내비게이션 없음), 3으로 그리면 바로 안내(`Steps` 보임).
    - 요약에서 GPS fix가 s00 anchor에 와도 `onStep`이 불리지 않는다. `Guide me` 뒤에 같은 fix가 오면 `onStep(1)`.
    - 요약에서는 `useGeolocation`이 꺼져 있다(위치 감시 호출 없음).
    - 안내에서 `Close guide` → 요약, 다시 `Guide me` → 같은 단계의 배너 제목.
    - `All steps`에서 6번째 단계 → `onStep(5)`.
    - 요약의 지도는 `fit="route"`, 안내의 지도는 `fit` 없음(KakaoMap 목에 넘어간 props로 확인).
    - 안내 시트 안에 `Step progress`와 `Steps`(Back, Next)가 있고 `Steps`는 스크롤 영역(`.overflow-y-auto`) 밖이다.
    - 경로가 버스 경로로 바뀌어 다시 그려지면 배너가 `1 / 7`, 진행 막대 `aria-valuemax` 7.
  - `StepCard.test.tsx`: 배너(`Step n of m`) 검사를 지우고, 배너를 그리지 않는다는 검사 1건을 더한다.
- [ ] **Step 2:** `npx vitest run components/nav` → 새 테스트 FAIL 확인.
- [ ] **Step 3: 구현.**
  - 처음 `view`는 `stepIndex === 0 ? "overview" : "guide"`.
  - `useGeolocation(mode === "gps" && view === "guide")`, Simulated walk 효과도 `view === "guide"`일 때만.
  - 요약: 세로 flex, 위 지도(`fit="route"`, `flex-1 min-h-0`), 아래 `RouteOverview` 시트(최대 높이를 두고 안에서 스크롤). `onSwitchRoute`, `onChangeOrigin`을 그대로 넘기고 `nowMs`는 `Date.now()`.
  - 안내: 세로 flex, 위 `GuideBanner`, 가운데 지도(`flex-1 min-h-0`, 위에 GPS/Simulated walk 전환과 `Enable compass`를 떠 있는 버튼으로), 아래 시트: 스크롤 영역(위치 꺼짐 안내, `StepCard`) + 고정 영역(`StepProgress`, `nav aria-label="Steps"`의 Back 아이콘 버튼과 넓은 Next).
  - `SignCheckSheet` 연결, FOLLOW와 sim 넘김, 도착 처리는 지금 코드 그대로.
  - `OtherRoutesSheet` 두 파일을 지운다.
- [ ] **Step 4:** `npx vitest run components/nav app` PASS, Verification.
- [ ] **Step 5:** 커밋 `feat: split the navigate screen into route overview and guide views`.

### Task 6: 문서 (메인 세션)

**Files:**
- Modify: `docs/PRD.md`(`유저 플로우 > 5. N2`, 변경 이력, 버전 MAJOR), `docs/ARCHITECTURE.md`(`디렉토리 구조`의 새 파일 3개와 `OtherRoutesSheet` 삭제, `KakaoMap` props의 `fit`, 이동 화면 구성 설명), `docs/plans/2026-12-11-c-shell-map-nav.md`(이 계획을 가리키는 한 줄)

- [ ] **Step 1:** T5 PASS 뒤 실제 결과에 맞춰 세 문서를 고친다. PRD는 `docs/CLAUDE.md` `문서 버전 관리`를 따른다.
- [ ] **Step 2:** 커밋 `docs: describe the navigate overview and guide views (PRD v5.0)`.

### 마무리 (메인 세션)

- [ ] 모든 단위를 `C/guide-ux`에 합치고 Verification.
- [ ] 390×844 브라우저(`MOCK_MODE=1` + 카카오 JS 키): 요약과 안내에서 넘침 0, Next가 화면 안, 경로 전체 맞춤, GPS로 s00에서 단계 넘김, 버스 대안 → `1 / 7`, 구독해서 알림 배너가 붙어도 넘침 0.
- [ ] 12:00까지 위 항목을 모두 통과하면 PR을 연다. 못 하면 main에 올리지 않는다.
