# DESIGN.md — 디자인 시스템 사용 규칙

사람과 Claude Code가 같은 기준으로 UI를 만들기 위한 문서다. 결정의 이유는 `docs/ADR.md` ADR-013·014·029, 범위는 `docs/PRD.md` `디자인`에 있다. 이 문서와 코드가 다르면 **코드(`app/globals.css`)가 이긴다**.

| 보는 곳 | 내용 |
|---|---|
| `app/globals.css` | 토큰 정본 (`@theme`) |
| `components/ui/*.tsx` | 부품. 용도는 아래 `부품: 언제 무엇을 쓰나`가 정본이다 |
| `npm run storybook` (포트 6006) | 부품별 용도·props·예시. 용도 설명은 각 `*.stories.tsx`의 `parameters.docs.description.component`에 둔다. 아직 파일 맨 위 `/** 용도: ... */` 주석으로 남은 부품은 그 파일을 고칠 때 스토리로 옮기고 주석을 지운다 (CLAUDE.md `코드에 주석을 쓰지 않는다`) |
| `/dev/ui` (개발 서버) | PRD 필수 부품을 한 화면에 모아 본 것 |
| `docs/plans/2026-12-12-b-presentation-screens.html` | 화면 시안. 화면 구성과 토큰 값의 출처다 (ADR-029). 값 목록은 `docs/plans/2026-12-12-b-presentation-screen-mockups.md`의 `시안의 색과 글꼴` |
| `docs/design/` | Iris·Stitch 산출물. 더 이상 출처가 아니다 |

## 규칙

1. 색·글꼴·간격·모서리·모션은 **토큰 이름으로만** 쓴다. `bg-green-500`, `#hex`, 임의 `px`(`w-[13px]`)를 쓰지 않는다. `--color-*: initial`로 기본 팔레트를 지웠으므로 기본 색 클래스는 동작하지도 않는다.
2. 예외는 **노선 색**뿐이다. 노선 데이터의 값을 `style={{ backgroundColor }}`로 쓴다.
3. 밝은 테마 하나만 쓴다 (ADR-029). 어두운 테마와 테마 전환을 두지 않는다. 그라데이션, 그림자, 글로우를 쓰지 않는다. 라임(`primary-container`)은 면에만 쓴다. 흰 바탕과 1.5:1이라 글자, 테두리, 초점 표시에는 `primary`(잉크)를 쓰고, 라임·노랑·분홍 면 위의 글자도 잉크만 쓴다.
4. 판정 색은 4가지로 고정이다: `verdict-follow`(라임 바탕, 잉크 글자), `verdict-not-this-way`(옅은 바탕, 빨강 글자), `verdict-both`(노랑 바탕, 잉크 글자), `verdict-neutral`(옅은 바탕, 회색 글자). 각각 `-bg`와 `-text`가 짝이다. `-text`는 흰 바탕 위에 혼자 쓰여도 읽히는 값이다(`SignComparisonCard`). ✓·✕ 표시는 `mark-positive`·`mark-negative`다.
5. 한국어 표지 글자는 `text-sign`, 직원용 문장은 `text-staff`(32px 이상)다. 영어는 작게 붙인다.
   - 글자 크기는 폰에서 걸으며 읽는다는 전제로 정했다. 본문, 버튼, 입력칸은 `text-body-md`(16px)다. iOS Safari는 입력칸 글자가 16px보다 작으면 초점이 갈 때 화면을 확대하므로, 입력칸에는 이보다 작은 크기를 쓰지 않는다. 보조 문장은 `text-body-sm`(14px), 라벨은 `text-label-md`(13px)이고, 가장 작은 글자는 `text-label-eyebrow`(12px)다. 크기 토큰은 `rem`이라 사용자가 브라우저 글자 크기를 키우면 함께 커진다.
6. 터치할 수 있는 요소는 `min-h-touch`(44px) 이상이다.
7. 공용 부품은 `components/ui/`에만 둔다. 화면에서 같은 모양을 또 만들지 않는다. 새 부품·토큰이 필요하면 소유자(C)에게 요청한다.
8. `DEMO` 뱃지, 샘플 공지, 시계 뱃지 같은 데모 표시는 만들지 않는다 (ADR-006).
9. 부품이나 props를 바꾸면 테스트(`*.test.tsx`)와 스토리(`*.stories.tsx`)와 `/dev/ui`를 같은 커밋에서 고친다. 새 부품은 **테스트를 먼저** 쓴다.

## 토큰

| 묶음 | 이름 | 값·용도 |
|---|---|---|
| 바탕 | `background` `surface` `surface-lowest/low/container/high/highest/bright` | 흰색과 시안의 옅은 면 `#edf2ea`(`surface-low`). `container`·`high`·`highest`는 같은 색조로 한 단계씩 짙게 정한 값이다(`#e4ebe0`·`#d9e2d3`·`#c9d3c4`). 카드는 `surface-low`, 시트는 `surface-container` |
| 글자 | `on-surface` `on-surface-variant` `outline` `outline-variant` | 본문 잉크 `#083400` / 보조 글자 `#58717a` / 경계 |
| 브랜드 | `primary` `on-primary` `primary-container` `on-primary-container` `secondary-container` | `primary`는 잉크, `primary-container`는 라임 `#87ea5c`. 주 버튼은 `primary-container`, 선택 상태·링크·초점은 `primary`. `secondary-container`(`#dbe6d4`)는 시안에 없어 옅은 면보다 한 단계 짙게 정했다 |
| 강조 면 | `accent-yellow` `accent-papaya` `accent-candy` `band-aubergine` `band-crimson` | 시안의 강조 면 3색과 짙은 띠 2색. 짙은 띠 위 글자는 흰색이나 `accent-yellow` |
| 표시 | `mark-positive` `mark-negative` | ✓ 초록 `#008026`, ✕ 빨강 `#cf2929` |
| 오류 | `error` `error-container` `on-error-container` | `ErrorState` 전용. 시안에 오류 상태가 없어 알림 띠와 같은 진홍 바탕에 흰 글자로 정했다 |
| 판정 | `verdict-{follow,not-this-way,both,neutral}-{bg,text}` | 표지판 판정, ✓/✕ 칩, 배지 |
| 글꼴 | `font-display` `font-sans` `font-ko` `font-billboard` | Red Hat Display / Inter / Noto Sans KR / Anton. 화면 제목은 `font-billboard text-billboard uppercase`(44px, 줄 높이 0.95)다. Anton은 SIL Open Font License 1.1이고 라틴 글자만 있어 한국어는 Noto Sans KR로 보인다 |
| 크기 | `text-label-eyebrow` … `text-display-md-mobile`, `text-sign`(24px), `text-staff`(32px) | 한국어 표지 글자를 가장 크게 |
| 모서리 | `rounded-sm/md/lg/xl` `rounded-control` | 6 / 12 / 24 / 36px. 카드·칩 `lg`, 그림 영역과 시트 위쪽 `xl`. 버튼·입력칸은 `control`(28px, 한 줄이면 알약 모양) |
| 간격 | `gutter-xs…xl` `section` `page-margin` `touch` | 4~20px, 24px, 16px, 44px |

### 대비 (선언된 토큰 값으로 계산, 2026-12-12)

| 글자 / 바탕 | 대비 | 쓰는 곳 |
|---|---|---|
| `on-surface` / `background` | 13.99:1 | 본문 |
| `on-surface-variant` / `background` | 5.17:1 | 보조 글자 |
| `on-surface-variant` / `surface-low` | 4.56:1 | 카드 보조 글자 |
| `on-primary-container` / `primary-container` | 9.29:1 | 주 버튼, `FOLLOW` |
| `on-secondary-container` / `secondary-container` | 10.84:1 | 보조 버튼 |
| `on-error-container` / `error-container` | 17.83:1 | `ErrorState` |
| `verdict-not-this-way-text` / `-bg` | 4.62:1 (흰 바탕 5.25:1) | `NOT_THIS_WAY` |
| `verdict-both-text` / `-bg` | 11.40:1 | `BOTH_LISTED` |
| `verdict-neutral-text` / `-bg` | 4.56:1 | 회색 판정 |
| 잉크 / `accent-candy` · `accent-papaya` | 10.67:1 이상 | 강조 면 |
| `primary-container` / `background` | 1.50:1 | 글자·테두리에 쓰지 않는다 |
| `on-surface-variant` / `accent-candy` | 3.95:1 | 강조 면 위 보조 글자로 쓰지 않는다 |

토큰 값을 바꾸면 이 표를 다시 계산한다.

## 부품: 언제 무엇을 쓰나

**공용 (PRD가 이름을 정함)** — 모든 화면이 같은 것을 쓴다.

| 부품 | 용도 | 쓰지 말아야 할 때 |
|---|---|---|
| `Button` | 모든 버튼. `primary` 한 화면에 하나가 기본 | 링크 이동은 `<a>` |
| `Card` | 내용 묶음 | 클릭 대상 전체 카드는 아직 없다 (필요하면 요청) |
| `KoSignChip` | ✓ 찾을 표지 / ✕ 아닌 표지 (한국어 크게 + 영어 작게). 사진에서 읽은 글자처럼 영어 뜻이 없으면 `en`을 빼고 한국어만 보인다 | 일반 라벨 (→ `Badge`) |
| `StaffPhraseCard` | 직원에게 보여 줄 한국어 문장. 누르면 전체 화면 | 영어 안내문 |
| `ErrorState` | 오류 한 줄 + Retry + (있으면) 직원용 문장 | 근거 없음 안내 (→ `Alert` + `StaffPhraseCard`) |
| `VerdictBanner` | 표지판 판정 5가지 문구와 색 | 다른 상태 표시 |

**범위 안 (카탈로그)** — PRD 화면에 필요하다.
`Badge`(짧은 상태·"Ignored"·알림 카테고리) · `Alert`(한 줄 안내) · `Input`(장소·계정 검색) · `Tabs`(모드 전환) · `Toggle`(Simulated walk) · `Skeleton`(기다리는 동안) · `StepBanner`("Step 5 of 10"+노선 색) · `BottomSheet`(판정 시트 S1) · `SignComparisonCard`(읽은 표지 vs 찾는 표지) · `UploadDropzone`(포스터·표지판 사진 찍기 또는 고르기. 시연 표지판은 저장된 이미지를 고르므로 카메라만 여는 `capture`를 두지 않는다) · `AppHeader`(화면 맨 위 로고. 길게 누르면 숨은 메뉴, PRD `시연 보조`).

**범위 밖 (ADR-014)** — 만들어만 두었고 어느 화면에서도 쓰지 않는다. 쓰려면 PRD를 먼저 바꾼다.
`ChatBubble` · `ChatComposer` · `Carousel` · `RadioCard` · `Select` · `SegmentedProgress` · `MapToggle` · `ShareCard`(네이버 연결 대신 일반 링크).

## 알려진 한계

- 카탈로그 원본 HTML의 마크업을 끝까지 대조하지는 못했다. 모양은 토큰 기준으로 만들었고 카탈로그와 픽셀 단위로 같지 않을 수 있다.
- 아이콘 폰트(Material Symbols)는 쓰지 않는다. 아이콘이 필요하면 부품의 `children`으로 넣는다.
- Storybook에서는 `next/font` 글꼴이 로드되지 않을 수 있어 글꼴이 대체 글꼴로 보일 수 있다.
