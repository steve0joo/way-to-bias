# 화면 시안 반영: C가 할 일

작성: 2026-12-12 08:10 (B가 사용자 요청으로 씀). 코드 동결은 14:00, 촬영은 15:00이다.

## 한 줄

앱 화면을 `docs/plans/2026-12-12-b-presentation-screens.html`과 같게 만든다. 사용자가 2026-12-12에 이 시안을 앱의 결정으로 확정했다 (ADR-029~033, PRD v19.0).

## 먼저 볼 것

1. `docs/plans/2026-12-12-b-presentation-screens.html`을 브라우저로 연다. 프레임 30개다.
2. 색·글꼴 값: `docs/plans/2026-12-12-b-presentation-screen-mockups.md`의 `시안의 색과 글꼴`.
3. 화면이 쓰는 값과 계약의 짝: ARCHITECTURE.md `데이터 모델 > 경로 단계 목록`의 `화면 시안 반영`.
4. 결정의 이유: ADR-029(테마), ADR-030(글자 크기, 그림), ADR-031(경로 추천, 전체 경로), ADR-032(결제 안내).

## PR #94에 대하여

PR #94는 시안 확정 전에 만든 것이라 아래가 시안과 다르다. 사용자는 시안 쪽(ADR-029~031)으로 맞추기로 했다.

| PR #94 | 시안 (확정) |
|---|---|
| 어두운 테마를 두고 바탕·브랜드 색만 바꾼다 | 밝은 테마 하나 |
| P1 시작 화면만 밝게 | 모든 화면이 밝다 |
| 이동 화면 안의 경로 요약 보기 | 안내 전의 경로 추천 화면과 전체 경로 화면 |
| 요금, 표지 그림을 넣지 않는다 | 요금을 보이고 단계마다 그림을 둔다 |

- PR #94의 ADR-026~028과 PRD 변경은 main에 넣지 않는다. main의 PRD는 v19.0, ADR은 v10.0이다.
- PR #94에서 시안과 부딪치지 않는 것(포스터 스캔 흐름, 버그 수정 등)은 따로 떼어 올리면 된다. 무엇을 살릴지는 C가 정한다.

## 할 일 (위에서부터. 하나씩 main에 올린다)

14:00까지 된 것만 영상에 담는다. 안 된 화면은 지금 화면으로 찍는다 (PRD `12/12 시연일`).

| 순서 | 무엇 | 시안의 프레임 | 어디 | 쓰는 값 |
|---|---|---|---|---|
| 1 | 밝은 테마 토큰 | 전부 | `app/globals.css`의 `@theme`, `DESIGN.md`, `/dev/ui`, Storybook | `시안의 색과 글꼴`. 토큰 이름은 되도록 그대로 두고 값만 바꾼다. 그러면 A의 화면도 함께 밝아진다 |
| 2 | 경로 추천, 전체 경로 | 경로 추천, 전체 경로 | `components/nav/` (지금의 `OtherRoutesSheet`를 대신한다), `app/page.tsx` | `[route, ...route.alternatives]`, `criteria`, `summary.totalMinutes`·`transfers`·`walkMeters`·`fareWon`. 전체 경로의 줄은 `steps`에서 만든다 |
| 3 | 단계 화면 틀 | 단계 1~9 | `components/nav/StepCard.tsx`, `NavigateScreen.tsx`, `components/ui/KoSignChip.tsx` | 진행 표시 `index + 1 / steps.length`, `titleEn`(영어만, 두 줄), `lookFor`·`avoid`(영어 크게, 한국어 아래), 사실 한 줄(`walkMeters`·`walkMinutes`, `firstStop`, `stopsTotal`) |
| 4 | 결제 안내 | 결제 안내 5개 | `components/nav/`에 새 화면. `transit_card`·`bus_board` 단계의 `How to pay`가 연다 | `getPayGuide()` (`lib/fares/payGuide.ts`). 문장은 데이터 그대로, 아래에 출처 이름과 확인 날짜 |
| 5 | 단계 그림과 `Map / You'll see` | 단계 2~8, 다른 경로 예 | `components/nav/`에 그림 부품 | 단계 종류마다 SVG 틀 하나. `line.id`·`line.color`, `exitNo`, `stopsTotal`, `buses`, `fromLine`만 바꿔 넣는다. 지하 단계는 그림이 기본, 걷는 단계는 지도가 기본 |
| 6 | 판정 시트, 직원용 문장 화면 | S1, 직원 화면 | `SignCheckSheet.tsx`, `components/ui/StaffPhraseCard.tsx` | `FOLLOW`는 라임 바탕. 직원 화면은 짙은 바탕에 한국어를 가장 크게 |

- 시안의 SVG 그림은 시안 파일 안에 있다. 그대로 옮겨 써도 된다(직접 그린 것이다). 발매·충전기와 환급기 자리 3곳은 빈 틀이다. 그 그림은 새로 그린다.
- 5번이 가장 크다. 시간이 모자라면 5번을 빼고 1~4번만으로 찍을 수 있다.

## 지킬 것

- 사진과 인터넷에서 가져온 이미지를 넣지 않는다. 그림은 SVG로 그린다.
- 결제 안내 문장을 화면에서 더하거나 고치지 않는다. 시안 속 결제 안내 문장은 초안이고 `data/fares/pay-guide.json`이 정본이다 (ADR-033). 시안에 있어도 데이터에 없는 문장은 넣지 않는다.
- 시안 속 경로 값(48분, 1,750원, 17정거장)은 예시다. 실제 값은 `Route`에서 온다.
- 값이 없으면(`dataGaps`) 그 칸을 비우고 직원용 문장을 앞세운다. 그림에도 근거 없는 번호를 그리지 않는다.
- 1회권 금액을 계산하지 않는다. 요금은 `summary.fareWon`만 보인다.
- `DEMO` 뱃지 같은 데모 표시를 만들지 않는다.
- 토큰이나 `components/ui`의 props를 바꾸면 `/dev/ui`와 stories도 함께 고친다.

## B에게 요청할 것

- 목업의 `titleEn`은 옛 문구다. `StepCard.test.tsx`의 제목 단언을 고칠 때 알려 주면 B가 목업 5개의 제목을 새 규칙으로 바꾼다.
- 화면에 필요한 값이 계약에 없으면 B에게 말한다. 화면에서 값을 지어내지 않는다.

## 정해지지 않은 것

- 제목 글꼴. 시안은 Helvetica Neue Condensed Black(없으면 Impact)이다. 앱에 넣을 글꼴과 라이선스는 C가 정한다.
- `NOT_THIS_WAY`, `BOTH_LISTED`, 회색 판정의 색 값. 시안의 색 안에서 C가 정한다.
- 경로 추천·전체 경로를 `AppPhase`로 늘릴지 이동 화면 안의 상태로 둘지.
