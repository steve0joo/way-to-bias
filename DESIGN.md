# DESIGN.md — 디자인 시스템 사용 규칙

사람과 Claude Code가 같은 기준으로 UI를 만들기 위한 문서다. 결정의 이유는 `docs/ADR.md` ADR-013·014, 범위는 `docs/PRD.md` `디자인`에 있다. 이 문서와 코드가 다르면 **코드(`app/globals.css`)가 이긴다**.

| 보는 곳 | 내용 |
|---|---|
| `app/globals.css` | 토큰 정본 (`@theme`) |
| `components/ui/*.tsx` | 부품. 용도는 아래 `부품: 언제 무엇을 쓰나`가 정본이다 |
| `npm run storybook` (포트 6006) | 부품별 용도·props·예시. 용도 설명은 각 `*.stories.tsx`의 `parameters.docs.description.component`에 둔다. 아직 파일 맨 위 `/** 용도: ... */` 주석으로 남은 부품은 그 파일을 고칠 때 스토리로 옮기고 주석을 지운다 (CLAUDE.md `코드에 주석을 쓰지 않는다`) |
| `/dev/ui` (개발 서버) | PRD 필수 부품을 한 화면에 모아 본 것 |
| `docs/design/` | Stitch 산출물. 참고 자료일 뿐 기준이 아니다 |

## 규칙

1. 색·글꼴·간격·모서리·모션은 **토큰 이름으로만** 쓴다. `bg-green-500`, `#hex`, 임의 `px`(`w-[13px]`)를 쓰지 않는다. `--color-*: initial`로 기본 팔레트를 지웠으므로 기본 색 클래스는 동작하지도 않는다.
2. 예외는 **노선 색**뿐이다. 노선 데이터의 값을 `style={{ backgroundColor }}`로 쓴다.
3. 어두운 테마 하나만 쓴다. 예외는 P1 시작 화면이고 그 화면만 `[data-theme="light"]`로 표준 토큰을 밝은 값으로 다시 정하고 `Button`·`PhotoButton`의 `soft`를 쓴다. `light-*` 이름의 색 토큰은 배경 번짐과 그림용 장식에만 둔다 (ADR-027).
4. 판정 색은 4가지로 고정이다: `verdict-follow`(초록), `verdict-not-this-way`(빨강), `verdict-both`(노랑), `verdict-neutral`(회색). 각각 `-bg`와 `-text`가 짝이다.
5. 한국어 표지 글자는 `text-sign`, 직원용 문장은 `text-staff`(32px 이상)다. 영어는 작게 붙인다.
   - 글자 크기는 폰에서 걸으며 읽는다는 전제로 정했다. 본문, 버튼, 입력칸은 `text-body-md`(16px)다. iOS Safari는 입력칸 글자가 16px보다 작으면 초점이 갈 때 화면을 확대하므로, 입력칸에는 이보다 작은 크기를 쓰지 않는다. 보조 문장은 `text-body-sm`(14px), 라벨은 `text-label-md`(13px)이고, 가장 작은 글자는 `text-label-eyebrow`(12px)다. 크기 토큰은 `rem`이라 사용자가 브라우저 글자 크기를 키우면 함께 커진다.
6. 터치할 수 있는 요소는 `min-h-touch`(44px) 이상이다.
7. 공용 부품은 `components/ui/`에만 둔다. 화면에서 같은 모양을 또 만들지 않는다. 새 부품·토큰이 필요하면 소유자(C)에게 요청한다.
8. `DEMO` 뱃지, 샘플 공지, 시계 뱃지 같은 데모 표시는 만들지 않는다 (ADR-006). 예외는 P1 시작 화면의 Demo 버튼과 Sample poster다 (ADR-027).
9. 부품이나 props를 바꾸면 테스트(`*.test.tsx`)와 스토리(`*.stories.tsx`)와 `/dev/ui`를 같은 커밋에서 고친다. 새 부품은 **테스트를 먼저** 쓴다.

## 토큰

| 묶음 | 이름 | 값·용도 |
|---|---|---|
| 바탕 | `background` `surface` `surface-lowest/low/container/high/highest/bright` | 거의 무채색인 어두운 회색 (`#0c0f12`~`#3c3f43`, ADR-028). 카드는 `surface-low`, 시트는 `surface-container` |
| 글자 | `on-surface` `on-surface-variant` `outline` `outline-variant` | 본문 / 보조 글자 / 경계 |
| 브랜드 | `primary` `on-primary` `primary-container` `on-primary-container` `secondary-container` | 파랑 하나다. 주 버튼은 `primary-container`, 선택 상태는 `primary` |
| 오류 | `error` `error-container` `on-error-container` | `ErrorState` 전용. `NOT_THIS_WAY` 빨강과 헷갈리지 않게 자홍 쪽으로 떨어뜨렸다. 판정 카드처럼 어두운 바탕에 밝은 글자를 쓴다 |
| 판정 | `verdict-{follow,not-this-way,both,neutral}-{bg,text}` | 표지판 판정, ✓/✕ 칩, 배지 |
| 글꼴 | `font-display` `font-sans` `font-ko` | Red Hat Display / Instrument Sans / Noto Sans KR |
| 크기 | `text-label-eyebrow` … `text-display-md-mobile`, `text-sign`(24px), `text-staff`(32px) | 한국어 표지 글자를 가장 크게 |
| 모서리 | `rounded-sm/md/lg/xl` | 6 / 12 / 16 / 24px. 카드 `lg`, 버튼 `md`, 시트 위쪽 `xl` |
| 간격 | `gutter-xs…xl` `section` `page-margin` `touch` | 4~20px, 24px, 16px, 44px |

### 대비 (선언된 토큰 값으로 계산, 2026-12-12)

| 글자 / 바탕 | 대비 | 쓰는 곳 |
|---|---|---|
| `on-surface` / `background` | 15.28:1 | 본문 |
| `on-surface-variant` / `surface-low` | 9.35:1 | 카드 보조 글자 |
| `outline` / `surface-low` | 5.12:1 | 입력 안내 글자 |
| `primary` / `surface-low` | 9.36:1 | ghost 버튼 글자 |
| `on-primary` / `primary` | 8.44:1 | Tabs 선택 |
| `on-primary-container` / `primary-container` | 5.36:1 | 주 버튼 |
| `on-secondary-container` / `secondary-container` | 7.07:1 | 보조 버튼 |
| `on-error-container` / `error-container` | 11.34:1 | `ErrorState` |
| `verdict-*-text` / `verdict-*-bg` | 7.69~9.70:1 | 판정 4가지 |
| `outline-variant` / `background` | 2.02:1 | 카드·입력칸 경계. 장식 경계는 괜찮지만 입력칸 경계는 3:1에 못 미친다 |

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
`Badge`(짧은 상태·"Ignored"·알림 카테고리) · `Alert`(한 줄 안내) · `Input`(장소·계정 검색) · `Tabs`(모드 전환) · `Toggle`(Simulated walk) · `Skeleton`(기다리는 동안) · `StepBanner`("Step 5 of 10"+노선 색) · `BottomSheet`(판정 시트 S1) · `Drawer`(지도 위 이동 화면 서랍. 손잡이 누르기·끌기·Escape로 접고 펼침, 위치는 부모가 정함) · `SignComparisonCard`(읽은 표지 vs 찾는 표지) · `UploadDropzone`(포스터·표지판 사진 찍기 또는 고르기. 시연 표지판은 저장된 이미지를 고르므로 카메라만 여는 `capture`를 두지 않는다) · `PhotoButton`(P1 시작 화면의 Scan your poster·Choose a photo. `camera`는 뒤 카메라를 바로 연다) · `AppHeader`(화면 맨 위 로고. 길게 누르면 숨은 메뉴, PRD `시연 보조`).

**범위 밖 (ADR-014)** — 만들어만 두었고 어느 화면에서도 쓰지 않는다. 쓰려면 PRD를 먼저 바꾼다.
`ChatBubble` · `ChatComposer` · `Carousel` · `RadioCard` · `Select` · `SegmentedProgress` · `MapToggle` · `ShareCard`(네이버 연결 대신 일반 링크).

## 알려진 한계
- 카카오 바탕 지도는 밝고 색을 바꿀 수 없다(SDK에 테마 옵션 없음). 지도 위 선은 어두운 테마 토큰 대신 `--color-map-walk`, `--color-map-transit`, `--color-map-casing`을 쓰고, 모든 구간 아래에 `casing` 색의 굵은 선을 한 겹 더 깐다. 실제 카카오 타일 위 대비는 폰에서 눈으로 확인하지 못했다.

- 카탈로그 원본 HTML의 마크업을 끝까지 대조하지는 못했다. 모양은 토큰 기준으로 만들었고 카탈로그와 픽셀 단위로 같지 않을 수 있다.
- 아이콘 폰트(Material Symbols)는 쓰지 않는다. 아이콘이 필요하면 부품의 `children`으로 넣는다.
- Storybook에서는 `next/font` 글꼴이 로드되지 않을 수 있어 글꼴이 대체 글꼴로 보일 수 있다.
