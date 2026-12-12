# DESIGN.md — 디자인 시스템 사용 규칙

사람과 Claude Code가 같은 기준으로 UI를 만들기 위한 문서다. 결정의 이유는 `docs/ADR.md` ADR-013·014·029·030, 범위는 `docs/PRD.md` `디자인`에 있다. 이 문서와 코드가 다르면 **코드(`app/globals.css`)가 이긴다**.

| 보는 곳 | 내용 |
|---|---|
| `app/globals.css` | 토큰 정본 (`@theme`) |
| `components/ui/*.tsx` | 부품. 용도는 아래 `부품: 언제 무엇을 쓰나`가 정본이다 |
| `npm run storybook` (포트 6006) | 부품별 용도·props·예시. 용도 설명은 각 `*.stories.tsx`의 `parameters.docs.description.component`에 둔다. 아직 파일 맨 위 `/** 용도: ... */` 주석으로 남은 부품은 그 파일을 고칠 때 스토리로 옮기고 주석을 지운다 (CLAUDE.md `코드에 주석을 쓰지 않는다`) |
| `/dev/ui` (개발 서버) | PRD 필수 부품을 한 화면에 모아 본 것 |
| `docs/plans/2026-12-12-b-presentation-screens.html` | 화면 시안. 토큰 값과 화면 구성의 출처다 (ADR-029) |
| `docs/design/` | 옛 Stitch 산출물. 더 이상 출처가 아니다 |

## 규칙

1. 색·글꼴·간격·모서리·모션은 **토큰 이름으로만** 쓴다. `bg-green-500`, `#hex`, 임의 `px`(`w-[13px]`)를 쓰지 않는다. `--color-*: initial`로 기본 팔레트를 지웠으므로 기본 색 클래스는 동작하지도 않는다.
2. 예외는 **노선 색**뿐이다. 노선 데이터의 값을 `style={{ backgroundColor }}`로 쓴다.
3. 밝은 테마 하나만 쓴다. 어두운 테마와 테마 전환을 두지 않는다. 예외는 직원용 문장 전체 화면(`staff-bg`, `staff-text`)이다. 그라데이션, 그림자, 글로우를 쓰지 않는다.
4. 판정 색은 4가지로 고정이다: `verdict-follow`(라임 바탕), `verdict-not-this-way`(분홍 바탕에 빨간 글자), `verdict-both`(노랑 바탕), `verdict-neutral`(옅은 면). 각각 `-bg`와 `-text`가 짝이다.
5. 영어 제목이 가장 크다. 화면 제목은 `DisplayTitle`(`font-billboard`, `text-billboard` 32px, 대문자)로 쓴다. 한국어 표지 글자는 `text-sign`으로 그 아래 크기다. 직원용 문장 전체 화면만 한국어(`text-staff`)가 가장 크다 (ADR-030).
   - 글자 크기는 폰에서 걸으며 읽는다는 전제로 정했다. 본문, 버튼, 입력칸은 `text-body-md`(16px)다. iOS Safari는 입력칸 글자가 16px보다 작으면 초점이 갈 때 화면을 확대하므로, 입력칸에는 이보다 작은 크기를 쓰지 않는다. 보조 문장은 `text-body-sm`(14px), 라벨은 `text-label-md`(13px)이고, 가장 작은 글자는 `text-label-eyebrow`(12px)다. 크기 토큰은 `rem`이라 사용자가 브라우저 글자 크기를 키우면 함께 커진다.
6. 터치할 수 있는 요소는 `min-h-touch`(44px) 이상이다.
7. 공용 부품은 `components/ui/`에만 둔다. 화면에서 같은 모양을 또 만들지 않는다. 새 부품·토큰이 필요하면 소유자(C)에게 요청한다.
8. `DEMO` 뱃지, 샘플 공지, 시계 뱃지 같은 데모 표시는 만들지 않는다 (ADR-006).
9. 부품이나 props를 바꾸면 테스트(`*.test.tsx`)와 스토리(`*.stories.tsx`)와 `/dev/ui`를 같은 커밋에서 고친다. 새 부품은 **테스트를 먼저** 쓴다.

## 토큰

| 묶음 | 이름 | 값·용도 |
|---|---|---|
| 바탕 | `background` `surface` `surface-lowest/container/high` | 흰색 (`#ffffff`). 화면 바탕과 시트 |
| 옅은 면 | `surface-low` `surface-highest` `surface-bright` | `#edf2ea`. 카드와 입력칸 |
| 글자 | `on-surface` `on-surface-variant` `outline` `outline-variant` | 잉크 `#083400` / 보조 글자 `#58717a` / 경계(잉크 22%) |
| 브랜드 | `primary` `on-primary` `primary-container` `on-primary-container` `secondary-container` | 주 버튼은 `primary-container`(라임), 띠 위의 버튼과 선택 상태는 `primary`(잉크), 보조 버튼은 `secondary-container`(옅은 면) |
| 오류 | `error` `error-container` `on-error-container` | `ErrorState` 전용 |
| 판정 | `verdict-{follow,not-this-way,both,neutral}-{bg,text}` `mark-yes` `mark-no` | 표지판 판정, ✓/✕ 칩, 배지. `not-this-way`·`both`·`neutral` 값은 시안에 없어 시안의 색 안에서 정했다 |
| 띠 | `band-{lime,tint,candy,papaya,crimson,aubergine,accent}` + `on-band-*` | `ScreenBand`의 바탕과 글자. `band-accent`(노랑)는 짙은 띠 위의 강조 글자 |
| 그림 | `art-{accent,aubergine,papaya,candy,steel,ink}-*` | 단계 그림(`components/nav/StepScene`)과 결제 안내 그림의 음영 색. 시안 SVG에서 옮긴 값이다. 그림 밖에서는 쓰지 않는다 |
| 그 밖 | `scrim` `staff-bg` `staff-text` `location` `device-frame` | 시트 뒤 가림막 / 직원용 문장 전체 화면 / 지도의 현재 위치 점 / 넓은 화면에서 앱을 감싸는 휴대폰 프레임 테두리(`#000000`, 시안에 없는 값으로 휴대폰처럼 검은색이다. 사용자 결정 2026-12-12) |
| 글꼴 | `font-billboard` `font-display` `font-sans` `font-ko` | Anton(OFL, 화면 제목 전용) / Inter / Inter / Noto Sans KR |
| 크기 | `text-label-eyebrow` … `text-display-md-mobile`, `text-billboard`(32px), `text-billboard-lg`(44px, 전체 경로의 총 시간), `text-billboard-xl`(56px, 고른 경로의 분 수), `text-sign`(20px), `text-staff`(28px) | 화면 제목이 가장 크다 |
| 모서리 | `rounded-sm/md/lg/xl/screen` | 6 / 12 / 24 / 36 / 44px. 카드 `lg`, 그림 영역 `xl`, 화면을 덮는 띠 `screen`, 버튼과 입력칸은 `rounded-full` |
| 간격 | `gutter-xs…xl` `section` `page-margin` `touch` `touch-lg` | 4~20px, 24px, 16px, 44px, 56px |

## 부품: 언제 무엇을 쓰나

**공용 (PRD가 이름을 정함)** — 모든 화면이 같은 것을 쓴다.

| 부품 | 용도 | 쓰지 말아야 할 때 |
|---|---|---|
| `Button` | 모든 버튼. `primary` 한 화면에 하나가 기본. 라임 띠 위에서는 `inverse`, 보조는 `secondary`(옅은 면+테두리), 건너뛰기·다시 하기·뒤로 같은 낮은 동작은 `outline`(테두리만). 한 줄에 다른 버튼과 나란히 놓이는 보조 동작(Ask staff, More)은 `tonal`(옅은 면만, 테두리 없음)로 둔다. `tonal` 말고는 테두리 없는 버튼을 두지 않는다. 화면의 주 버튼은 `size="lg"`, 한 줄에 여러 개를 나눠 놓는 버튼은 `size="sm"`, 라벨 옆의 작은 보조 버튼은 `size="xs"`(12px 글자), 아이콘만 있는 버튼은 `size="icon"`(44×44 원). 기다리는 동안은 `pending`(돌아가는 표시, `aria-busy`, 누를 수 없음)과 필요하면 `pendingText`("Searching…"). 모든 변형에 호버·누름(살짝 줄어듦)·키보드 초점 테두리가 있다 (ADR-040) | 링크 이동은 `<a>` |
| `ButtonGroup` | 한 질문에 대한 답 버튼 여러 개를 한 덩어리로 붙인다(`role="group"`, 질문 제목으로 이름). 세로가 기본이고 바깥 모서리만 둥글다. 가장 중요한 답을 맨 위에 `primary` `lg`로, 나머지는 `outline`으로 둔다 (ADR-040) | 서로 다른 일을 하는 버튼 모음, 탭 전환 (→ `Tabs`) |
| `Card` | 내용 묶음. shadcn 슬롯 `CardHeader`·`CardTitle`(`as`로 `p`도 가능)·`CardDescription`·`CardContent`·`CardFooter`. 흰 바탕 화면에서 영역을 나눌 때는 `tone="outline"` (ADR-040) | 클릭 대상 전체 카드는 아직 없다 (필요하면 요청) |
| `Field` | 질문 묶음 `FieldSet`+`FieldLegend`(라디오 묶음은 `role="radiogroup"`), 입력칸 아래 도움말 `FieldDescription`, 오류 `FieldError`(비면 그리지 않음) (ADR-040) | 입력칸 자체 (→ `Input`) |
| `Separator` | 카드 안 영역 사이 가는 선, `label`을 주면 "or" 같은 짧은 말을 가운데 둔다. 기본은 장식(`aria-hidden`) (ADR-040) | 큰 영역 구분 (→ `Card`, `ScreenBand`) |
| `Tooltip` | 작은 상태 표시나 아이콘에 붙는 짧은 설명. `TooltipTrigger`를 누르거나 마우스를 올리거나 키보드로 오면 `TooltipContent`가 열린다. 상태 점은 `StatusDot`(`live` 초록, `off` 회색) (ADR-041) | 누를 것이 들어가는 내용 (→ `BottomSheet`), 꼭 읽어야 하는 안내 (→ `Alert`) |
| `Item` | 줄로 나뉜 목록. `ItemGroup`(이름 붙은 `ul`, 테두리와 줄 사이 선) 안에 `Item`(`li`)과 `ItemMedia`·`ItemContent`·`ItemTitle`·`ItemDescription`·`ItemActions`. 줄 전체를 누르게 하려면 `Item interactive`에 주 동작 하나만 `itemTargetClass`(줄 전체로 늘린 버튼·링크)를 주고, 그 줄 안의 다른 링크는 `itemOverTargetClass`로 위에 올린다. 호버·누름·키보드 초점이 줄 전체에 보이고 `itemChevronClass` 화살표가 조금 움직인다 (ADR-040) | 한 덩어리 내용 (→ `Card`) |
| `Avatar` | 프로필 사진. 없거나 못 불러오면 이름 첫 글자 (ADR-040) | 사진 내용이 뜻을 갖는 그림 |
| `KoSignChip` | ✓ 찾을 표지 / ✕ 아닌 표지 (한국어 크게 + 영어 작게). 사진에서 읽은 글자처럼 영어 뜻이 없으면 `en`을 빼고 한국어만 보인다 | 일반 라벨 (→ `Badge`) |
| `StaffPhraseCard` | 직원에게 보여 줄 한국어 문장. 누르면 전체 화면 | 영어 안내문 |
| `ErrorState` | 오류 한 줄 + Retry + (있으면) 직원용 문장 | 근거 없음 안내 (→ `Alert` + `StaffPhraseCard`) |
| `VerdictBanner` | 표지판 판정 5가지 문구와 색 | 다른 상태 표시 |

**화면 틀 (ADR-029·030)** — 시안의 화면 구성을 만드는 부품이다. 모든 화면이 같은 것을 쓴다.

| 부품 | 용도 | 쓰지 말아야 할 때 |
|---|---|---|
| `DisplayTitle` | 화면마다 하나 두는 큰 대문자 영어 제목. 두 줄까지 | 한국어 문장, 카드 안의 소제목 |
| `ScreenBand` | 화면 위나 아래를 채우는 색 띠. 제목과 주 버튼을 담는다. 위에서 덮는 알림은 `crimson` + `round="bottom"`, 아래 확인 영역은 `lime` + `round="top"` | 일반 내용 묶음 (→ `Card`) |
| `StepProgress` | `6 / 10`과 단계 눈금. 오른쪽 `label`에 탈것 칩이나 `Arrived` | 비율 막대 (→ `SegmentedProgress`) |

**범위 안 (카탈로그)** — PRD 화면에 필요하다.
`ChatBubble`·`ChatComposer`·`QuickReplies`·`TypingIndicator`(A1 대화의 말풍선, 하단 입력칸, 빠른 답장, 입력 중 표시, ADR-035) · `MessageScroller`·`Message`·`Bubble`·`Marker`(shadcn 채팅 부품을 토큰으로 옮긴 것. 대화만 스크롤하는 영역과 맨 아래로 버튼, 아바타가 붙는 한 턴, 말풍선 면, 구분선·상태 줄. `ChatBubble`은 `Message`+`Bubble`로 그린다, ADR-037) · `ChoiceItem`(고를 수 있는 목록 항목. `selected`는 굵은 primary 테두리·연한 초록 바탕·채운 번호로 고른 상태를 드러낸다. A1 지도 시트의 장소 목록이 쓴다) · `Badge`(짧은 상태·"Ignored"·알림 카테고리) · `Alert`(한 줄 안내) · `Toast`(Radix Toast. 오른쪽에서 들어와 약 6초 뒤 왼쪽으로 나가고, 눌러 두면 멈추며 왼쪽으로 밀어 닫는다. 지도 위 표지판 안내가 쓴다, ADR-043) · `Input`(장소·계정 검색) · `Tabs`(모드 전환) · `Toggle`(Simulated walk) · `Skeleton`(기다리는 동안. 줄 모양은 `lines`, 목록·사진 자리는 `SkeletonShape`로 그린다. 색은 `bg-surface-low`) · `StepBanner`("Step 5 of 10"+노선 색) · `BottomSheet`(판정 시트 S1) · `SignComparisonCard`(읽은 표지 vs 찾는 표지) · `UploadDropzone`(포스터·표지판 사진 찍기 또는 고르기. 시연 표지판은 저장된 이미지를 고르므로 카메라만 여는 `capture`를 두지 않는다) · `AppHeader`(화면 맨 위 로고. 길게 누르면 숨은 메뉴, PRD `시연 보조`).

**범위 밖 (ADR-014)** — 만들어만 두었고 어느 화면에서도 쓰지 않는다. 쓰려면 PRD를 먼저 바꾼다.
`Carousel` · `RadioCard` · `Select` · `SegmentedProgress` · `MapToggle` · `ShareCard`(네이버 연결 대신 일반 링크).

## 알려진 한계

- 카탈로그 원본 HTML의 마크업을 끝까지 대조하지는 못했다. 모양은 토큰 기준으로 만들었고 카탈로그와 픽셀 단위로 같지 않을 수 있다.
- 아이콘 폰트(Material Symbols)는 쓰지 않는다. 아이콘이 필요하면 부품의 `children`으로 넣는다.
- Storybook에서는 `next/font` 글꼴이 로드되지 않을 수 있어 글꼴이 대체 글꼴로 보일 수 있다.
