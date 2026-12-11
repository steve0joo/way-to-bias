# 이동 화면(N2) 안내 경험 재구성 설계

작성: 2026-12-12, C. 브랜치 `C/guide-ux`(main `9deb170`에서 땀). 상태: 승인(2026-12-12). 15:00 촬영에 넣는다. 12:00까지 판정 PASS, Verification, 390×844 브라우저 확인을 모두 통과하지 못하면 main에 올리지 않고 지금 화면으로 촬영한다(사용자 결정 2026-12-12).

## 의도

지금 이동 화면은 지도를 위 2/5에 고정하고 단계 카드, 칩, 직원용 문장, Simulated walk 스위치, Other routes, Change start를 한 패널에 쌓아 스크롤한다. 폰으로 걸으면서 보기에는 지금 할 일이 어디 있는지 한눈에 들어오지 않는다. 사용자가 보여 준 참고 앱(Showday, `?demo=jamsil&lang=en`)처럼 **경로를 먼저 보고 고른 뒤 출발하고, 안내 중에는 지도를 배경으로 위에는 "지금 단계", 아래에는 "할 일과 넘기기"만 두는** 구조로 바꾼다. 참고 화면 캡처는 저장소에 넣지 않는다(남의 저작물).

## 출발점 (main에 이미 있는 것)

W2(PR #66)와 W3(PR #72)가 main에 있다. 이 작업은 기능을 새로 만드는 것이 아니라 **이미 있는 기능을 새 배치로 옮기는 것**이다.

| 이미 있는 것 | 위치 | 이 작업에서 |
|---|---|---|
| 경로 전환 `routeSwitched`, `onSwitchRoute` prop, 셸 연결 | `lib/state/reducer`, `app/page.tsx` | 그대로 쓴다 |
| 대안 경로 시트 `OtherRoutesSheet` | `components/nav/OtherRoutesSheet.*` | 경로 한 줄 표시를 요약 보기로 옮기고 시트는 지운다 |
| Simulated walk(`lib/sim/simulate`), GPS 단계 넘김 | `NavigateScreen` | 안내 보기로 옮긴다 |
| 표지판 판정 `SignCheckSheet` 연결 | `NavigateScreen`, `StepCard` | 안내 시트의 Check a sign으로 옮긴다 |
| 숨은 메뉴 `DemoMenu`(헤더 길게 누르기) | `app/page.tsx` | 그대로 둔다 |

## 목표

1. 출발지를 고르면 단계 1이 아니라 **경로 요약**이 먼저 뜬다. 걸리는 시간, 갈아타기, 걷는 거리, 노선, 대안 경로를 보고 **Guide me**로 안내를 시작한다.
2. 안내 중 화면은 세 층이다: 지도(남은 높이 전체) 위에 **단계 배너**(위), **안내 시트**(아래, 진행 막대와 Back/Next 포함).
3. GPS 단계 넘김, Simulated walk, 표지판 판정, 경로 전환, 상태 보존은 지금 동작을 그대로 지킨다.

## 하지 않을 것

- 밝은 테마, 새 색 토큰. 어두운 `@theme` 토큰만 쓴다 (ADR-013).
- 3D 지도 전환, `DEMO` 뱃지, "Sample notice" 표시, 회차(날짜) 선택 (ADR-006, ADR-014, PRD `MVP 제외 사항`).
- 요금, 도어 오픈 기준 도착 판단: 계약에 근거가 없다. 지어내지 않는다.
- A 화면(포스터, 계정, 도착, 알림 배너)과 B 소유 파일 수정.
- 계약(`types/contracts.ts`)과 `lib/state` 변경. 보기 상태는 저장하지 않는다.

## 실패로 보는 것 (동작해도 안 되는 것)

- 화면이 페이지째 스크롤되거나 Next가 화면 밖에 있는 상태 (390×844 기준, 구독해서 알림 배너가 붙은 경우 포함).
- 한국어 ✓/✕ 표지 칩이나 직원용 문장이 안내 중에 한 번 더 눌러야 보이는 곳으로 숨는 것.
- 단계 2 이상에서 새로고침하면 경로 요약으로 돌아가는 것.
- 이미 되던 동작(GPS 넘김, Simulated walk, Check a sign 결과로 넘김, 경로 전환, 도착 처리, 숨은 메뉴)이 하나라도 깨지는 것.

## 고른 방법과 버린 방법

| 방법 | 내용 | 판단 |
|---|---|---|
| **A. 이동 화면 뼈대 교체 + 경로 요약 (선택)** | N2 안에 "요약"과 "안내" 두 보기를 둔다. 대안 고르기는 요약이 맡는다 | 사용자 선택(2026-12-12). 참고 앱의 "보고 고른 뒤 출발"을 담는다 |
| B. 이동 화면 배치만 교체 | 출발지에서 바로 안내. 대안은 지금처럼 Other routes 버튼 | 일은 적지만 경로를 보고 고르는 경험이 빠진다 |
| 겉모습(밝은 테마)까지 따라가기 | | 새 ADR과 A 화면 전체 영향. 사용자가 구조만 따르기로 정함 |

## 설계

### 보기 두 개 (N2 안의 지역 상태)

`NavigateScreen`이 `view: "overview" | "guide"`를 자기 상태로 가진다. 앱 단계(`AppPhase`)와 저장소는 바꾸지 않는다.

- 처음 값: `stepIndex === 0`이면 `overview`, 아니면 `guide`. 막 경로를 받은 팬은 요약부터 보고, 단계 2 이상에서 새로고침하면 안내로 돌아온다. 단계 1에서 새로고침하면 요약으로 돌아가는데, 아직 출발 전이라 허용한다(C 판단).
- `overview` → **Guide me** → `guide`.
- `guide` → 배너의 ✕(Close guide) → `overview`. 단계는 그대로 둔다. 다시 Guide me를 누르면 그 단계부터 이어서 안내한다.
- `overview`에서 대안을 고르면 `onSwitchRoute(index)`(이미 있음) → `stepIndex` 0. 보기는 `overview`에 남는다(고른 경로를 지도에서 다시 보게).
- **GPS 단계 넘김과 Simulated walk는 `guide`에서만 돈다**(C 판단). 요약을 보는 동안 단계가 바뀌지 않는다. Simulated walk는 Guide me를 누른 단계부터 움직인다.

### 셸 (`app/page.tsx`)

바꾸지 않는다. `AppHeader`는 이동 단계에서도 남긴다(C 판단). 이유: 숨은 메뉴(Reset, 구간 시간)를 헤더 길게 누르기로 여는데, 리허설과 촬영 전 확인에서 Reset을 가장 자주 쓰는 화면이 이동 화면이다. 헤더 높이(약 51px)만큼 지도가 작아지는 것은 받아들인다.

### 요약 보기 (`overview`)

```
┌ Road to Bias (헤더) ─────────────────┐
│  지도: 경로 전체가 보이게 맞춤        │
│  (출발 ● ── 노선 색 선 ── ◎ 공연장)   │
├─ 시트 ───────────────────────────────┤
│ From  Gwanghwamun Square   [Change]  │
│ 35 min                   [Guide me ▶]│
│ Arrive about 16:15 if you leave now  │
│ ┌ Current ─────────────────────────┐ │
│ │ Subway · 35 min · 1 transfer · … │ │
│ │ ● Line 5                          │ │
│ └──────────────────────────────────┘ │
│ ┌ 대안 ─ Bus · 41 min · 400 m walk ┐ │
│ └──────────────────────────────────┘ │
│ via Kakao                            │
└──────────────────────────────────────┘
```

- 지도: 경로 전체(`route.path`)가 보이게 맞춘다.
- 시트 맨 위: 출발지 이름(`route.origin.label`)과 Change(= `onChangeOrigin`). 지금의 "Change start" 버튼은 여기로 옮긴다.
- 큰 숫자: `summary.totalMinutes`. 그 아래 "Arrive about HH:MM if you leave now"는 기기 시각 + `totalMinutes`로 계산한다. 계산은 `now`를 인자로 받는 순수 함수로 두고 화면이 `Date.now()`를 넘긴다. 공연 시작 시각이 없으므로 도어 기준 판단은 하지 않는다.
- 경로 줄: 지금 `OtherRoutesSheet`의 한 줄 표시(이동 수단, 시간, 갈아타기, 걷는 거리, 노선 점과 이름, 버스 번호, `Current` 뱃지)를 그대로 옮긴다. 현재 경로 1줄 + `alternatives` 각각. 대안 줄을 누르면 `onSwitchRoute(index)`. 대안이 없으면 현재 줄만 보인다.
- 근거: `provider.name`을 작게 적는다.
- 요약 시트가 길면 시트 안에서만 스크롤한다. Guide me는 시트 맨 위 줄에 있어 늘 보인다.

### 안내 보기 (`guide`)

```
┌ Road to Bias (헤더) ─────────────────┐
┌─ 단계 배너 ──────────────────────────┐
│ ▌ 2 / 10 ▾                       [✕] │  ▌= 노선 색 (없으면 기본)
│   Go down at Exit 2                  │
│   [✓ 광화문역 5호선  Gwanghwamun …]  │  lookFor 첫 칩
└──────────────────────────────────────┘
  [GPS | Simulated walk]  [compass]       지도 위 알약 버튼
        지도 (현재 단계 anchor / 내 위치)
┌─ 안내 시트 ──────────────────────────┐
│ (Location is off + Try Simulated walk)│  GPS 오류일 때만
│ Take the stairs or elevator down …   │  instructionEn
│ 3 stops · Next stop 경복궁 …          │  facts
│ ✓ 칩들   ✕ 칩들   (dataGaps 문장)     │
│ [ SHOW TO STAFF  5호선 타는 곳이 … ]  │  StaffPhraseCard 그대로
│ [ Check a sign ]                      │  signCheck 단계만
│ ▬▬▬▬▬▬▬▬▬▬  진행 막대                 │
│ [ ‹ ]  [          Next ›           ] │
└──────────────────────────────────────┘
```

- 배너: 단계 번호와 총수, 제목, `lookFor`의 첫 칩(있을 때). 노선 색은 인라인(DESIGN 규칙 2). ✕(접근성 이름 "Close guide")는 `overview`로. "2 / 10 ▾"(접근성 이름 "All steps")를 누르면 단계 목록(제목, 지금 단계 표시)이 열리고, 고르면 그 단계로 `onStep`.
- 지도 위 알약: GPS/Simulated walk 전환(지금 `Toggle`의 역할을 옮김), 나침반 권한 버튼(필요할 때만).
- 시트: 지금 `StepCard`의 본문(안내 문장, facts, ✓/✕ 칩, dataGaps 문장)과 **`StaffPhraseCard` 그대로**(한국어 문장이 처음부터 보이고 누르면 전체 화면), **Check a sign**(signCheck가 있는 단계만, 지금 연결 그대로). 시트 본문이 길면 시트 안에서만 스크롤하고, 진행 막대와 Back/Next는 시트 맨 아래에 고정한다.
- 진행 막대: 단계 수만큼 칸. 지난 단계는 채움, 지금 단계는 강조, 노선 구간은 그 노선 색. Back은 아이콘 버튼(접근성 이름 "Back"), Next는 넓은 버튼. 마지막 단계에서 Next는 비활성. 도착 처리는 지금처럼 `arrive` 단계에서 `onArrived`.
- 표지판 판정 결과가 FOLLOW이고 Simulated walk 중이면 다음 단계로 넘기는 지금 동작을 유지한다.

### 지도 (`components/map/KakaoMap`)

`fit` prop을 더한다(예: `"route"`일 때 `segments` 전체가 보이게 맞춤, 없으면 지금처럼 내 위치나 현재 anchor를 따라감). 경로선, anchor, 파란 점 그리기는 바꾸지 않는다. 카카오 SDK의 범위 맞춤(`LatLngBounds`, `setBounds`)을 쓰고, 테스트는 지금처럼 가짜 SDK로 한다.

## 바뀌는 파일 (모두 C 소유)

| 파일 | 변경 |
|---|---|
| `components/map/KakaoMap.*` | `fit` prop |
| `components/nav/RouteOverview.*` (새) | 요약 시트: 출발지, 시간, 도착 예상, 경로 줄, Guide me, Change |
| `components/nav/GuideBanner.*` (새) | 단계 배너, Close guide, All steps 목록 |
| `components/nav/StepProgress.*` (새) | 단계 진행 막대 |
| `components/nav/StepCard.*` | 배너를 빼고 안내 시트 본문만 남긴다 |
| `components/nav/NavigateScreen.*` | 두 보기, 새 배치, sim·GPS를 guide에서만, 위 부품 조립 |
| `components/nav/OtherRoutesSheet.*` | 지운다(경로 줄은 `RouteOverview`로) |
| `docs/PRD.md` | `유저 플로우 > 5. N2` 배치, 경로 요약 진입, Other routes 진입점 변경 (MAJOR, 변경 이력) |
| `docs/ARCHITECTURE.md` | 새 파일 위치, `KakaoMap` props, 이동 화면 구성 |
| `docs/plans/2026-12-11-c-shell-map-nav.md` | 이 작업을 가리키는 한 줄 |

`app/page.tsx`, `lib/state`, `types/contracts.ts`, `components/ui`는 바꾸지 않는다. 공용 부품이 맞지 않으면 `components/nav` 안에서 조합한다.

## 확인 방법

- 테스트(jsdom): 처음 보기 규칙, Guide me / Close guide 전환, 대안 줄 → `onSwitchRoute(index)`, 대안 없음 → 현재 줄만, All steps에서 단계 고르기, 진행 막대 칸 수와 현재 칸, signCheck 없는 단계에서 Check a sign 없음, overview에서 GPS fix가 와도 단계가 안 바뀜, guide에서는 바뀜, 도착 예상 계산(`now` 주입), `KakaoMap` fit(가짜 SDK에 `setBounds` 호출). 지금 `NavigateScreen.test.tsx`의 sim·판정·도착 테스트는 새 배치에서도 통과해야 한다(Guide me를 누른 뒤로 옮김).
- 브라우저(390×844, `MOCK_MODE=1` + 카카오 JS 키): 요약과 안내 두 보기에서 페이지 넘침 0, Next가 화면 안, 경로 전체 맞춤, GPS로 s00에서 단계가 넘어감, 버스 대안으로 바꾸면 "1 / 7", 알림 배너가 붙어도 넘침 0.
- `npx eslint . && npx vitest run && npm run build`.

## 만드는 사람에게 맡기는 것

- 시트 높이 비율, 알약 버튼 위치, 아이콘 모양(텍스트 기호나 인라인 SVG, 새 의존성 없이).
- All steps를 `BottomSheet`로 할지 배너 아래 펼침으로 할지.

## 다른 작업과의 관계

- T12·T13·T18·T19(W3)는 main에 있다. 이 작업은 그 동작을 옮기기만 하고 바꾸지 않는다.
- 이 작업 중 main의 `components/nav`가 다른 PR로 바뀌면 합칠 때 그 변경을 새 배치로 옮긴다.

## 2차: 서랍(drawer)으로 바꾸기 (2026-12-12 04:00, 사용자 결정)

1차 화면을 390×844로 본 사용자 판단: 지도 아래 영역은 서랍으로 열고 닫아야 하고, 요약 보기는 서랍이 닫혔을 때 도착 시각과 Guide me만, 열렸을 때 경로마다 최적(최소 시간)인지 최소 도보인지 같은 기준을 보여야 한다. 안내 보기는 위 배너와 접힌 서랍(남은 거리, 안내 문장, Ask someone, 진행 막대, Back/Next)으로 걷는 동안 지도를 넓게 둔다.

- 지도는 두 보기 모두 화면 전체에 깔고, 위에 `components/ui/Drawer`를 얹는다. 손잡이 누르기·끌기·Escape로 접고 편다.
- 경로 기준 이름표는 B가 main에 넣은 `Route.criteria`(ADR-023)를 그대로 쓴다. "Best" 대신 기준 이름(Fastest / Fewest transfers / Least walking)을 보인다. 무엇이 최적인지는 판단이고, 데이터는 어느 기준에 뽑혔는지만 말한다.
- 넣지 않는 것: 입장 시각 비교, 요금, 걷는 시간 추정(속도 가정 필요), 구간 길이 비례 막대(단계별 시간 없음), 3D, 표지 그림, DEMO 배지, 출처 칩.
- 단위: `drawer`(Drawer, StaffPhraseCard 버튼형), `overview-sheet`(요약 peek·본문), `guide-sheet`(배너 보강, StepPeek·StepDetails)를 동시에, 그 뒤 `assemble2`(화면 조립, 지도 맞춤 여백). 합격 기준은 실행 기록의 `criteria-r2.md`와 같고, 요지는 PRD `5. N2`와 ARCHITECTURE `NavigateScreen` 행에 있다.
