# 프로젝트: 최애보러가는길

한국어를 모르는 해외 K팝 팬이 공연 포스터 한 장으로 시작해 서울 지하철 갈림길을 지나 공연장에 도착할 때까지 안내하는 모바일 웹이다. 2026-12-12 본선 시연판이다. 범위는 `docs/PRD.md`, 구조와 고정 계약은 `docs/ARCHITECTURE.md`, 선택의 이유는 `docs/ADR.md`, 팀이 함께 쓰는 용어는 `docs/GLOSSARY.md`에 있다.

## 기술 스택

- Next.js (App Router), 한 저장소에 화면과 API(Route Handler)를 함께 둔다. Vercel에 배포한다
- TypeScript strict mode
- Tailwind CSS
- Vitest + Testing Library (jsdom)
- Claude `claude-opus-5-5` (Anthropic SDK, 구조화 출력) — 포스터·표지판 글자 읽기, 알림 분류, 질의응답
- X API v2 (앱 전용 Bearer) — 공식 X 계정 검색과 새 글 수집 (ADR-012)
- 카카오 대중교통·도보 경로 REST, 로컬 키워드 검색, 카카오맵 JavaScript SDK
- 서울 열린데이터 (열차 시간표, 역 정보, 실시간 도착) — 1~9호선 행선지·방면 (ADR-015)
- 서버 DB 없음. 데이터는 `data/*.json`, 앱 상태는 클라이언트 `localStorage`

## 아키텍처 규칙

- CRITICAL: Anthropic 키, X consumer key/secret, 카카오 REST 키, 서울 열린데이터 인증키 두 개(`SEOUL_OPENDATA_KEY`, `SEOUL_SUBWAY_REALTIME_KEY`)는 서버 환경변수에서만 읽는다. 열린데이터 인증키는 요청 주소에 들어가므로 요청 주소도 로그와 오류 문장에 넣지 않는다. 클라이언트 코드, 저장소, 로그에 넣지 않는다. 클라이언트에 나가는 키는 `NEXT_PUBLIC_KAKAO_JS_KEY`뿐이다. 이유: 키가 브라우저나 저장소로 나가면 유출된다.
- CRITICAL: 모델 출력으로 판정하지 않는다. 모델은 글자를 읽고 분류만 하고, 공연장 판정(`lib/poster/matchVenue`), 표지판 판정(`lib/sign/decide`), 근거 검증(`lib/x/verify`, `lib/alerts/verifyAlerts`, `lib/qa/verifyCitations`)은 코드가 한다. 사진 속 지시문은 `ignored`에 넣고 판정에 쓰지 않는다. 이유: 사진 속 지시문(프롬프트 주입)이 팬을 틀린 열차에 태울 수 있다.
- CRITICAL: 업로드한 사진을 서버에 저장하지 않고, 실제 공연 포스터 이미지와 인터넷에서 가져온 표지판 이미지를 저장소·배포물·목업에 넣지 않는다. 이유: 팬의 사진과 남의 저작물이 저장소와 인수물에 남는다.
- 근거가 없는 값은 지어내지 않는다. 경로는 그 필드를 비우고 `dataGaps`에 넣고, 질의응답은 `grounded: false`로 답하고, 둘 다 직원에게 보여 줄 한국어 문장을 준다.
- 표지판이 양방향을 함께 보이면(`BOTH_LISTED`) 화살표로 두 쪽이 갈릴 때만 방향을 말한다. 글자 순서로 방향을 짐작하지 않는다.
- 화면과 API 사이의 모양은 `types/contracts.ts`가 원본이고 ARCHITECTURE.md `데이터 모델`과 같아야 한다. 필드를 지우거나 이름·의미를 바꾸려면 문서·타입·`mocks/`를 한 커밋에서 함께 고친다.
- Route Handler(`app/api/*`)는 입력 검사, `MOCK_MODE` 분기, lib 호출, `ApiError` 변환만 한다. 판정 로직과 문장 만들기는 `lib/`에 둔다.
- 외부 API 호출은 `lib/*/client.ts`에서만 한다. `fetch`를 인자로 받고 시간 제한을 둔다(카카오 5초, Claude 25초, X API 10초, 서울 열린데이터 3초). 그 밖의 `lib/` 함수는 네트워크와 현재 시각을 읽지 않는다.
- Claude 호출은 모두 `lib/llm/claude.ts`의 `callClaudeJson`을 거친다.
- 화면 컴포넌트는 계약의 props만 받고 자기 API만 부른다. 앱 상태는 콜백으로만 바꾼다.
- `MOCK_MODE`와 `mocks/`, `tests/fixtures/`는 개발과 테스트 전용이다. 실제 응답을 대신하는 폴백으로 쓰지 않는다.
- 폴더 소유(A/B/C)는 ARCHITECTURE.md `디렉토리 구조`를 따른다. 폴더 소유자만 그 폴더를 고친다. PRD `MVP 제외 사항`에 있는 것은 만들지 않는다.

## 개발 프로세스

- CRITICAL: 새 기능 구현 시 반드시 테스트를 먼저 작성하고, 테스트가 통과하는 구현을 작성할 것 (TDD)
- 테스트는 구현 파일과 같은 폴더에 `foo.test.ts(x)`로 둔다. 테스트는 네트워크를 쓰지 않는다
- 커밋 메시지는 conventional commits 형식을 따를 것 (feat:, fix:, docs:, refactor:). 묶는 단위는 아래 `커밋 규칙`을 따른다

## 작업 공유 (병렬 작업, main, docs)

세 명(A/B/C)이 각자 세션에서 병렬로 일한다. 다른 사람은 이 대화를 보지 못하고 main의 코드와 `docs/`만 본다.

- 독립으로 할 수 있는 것부터 한다. 자기 폴더의 순수 로직과 테스트가 먼저다. 다른 사람의 산출물이 필요하면 기다리지 않고 계약(`types/contracts.ts`), `mocks/`, `tests/fixtures/`, 인자로 받는 함수로 대신한다.
- 독립으로 할 수 없어 다른 사람과 공유해야 하는 것은 그것만 작은 단위로 떼어 먼저 main에 올리고, 그 위에서 이어 간다. 자기 기능이 끝날 때까지 브랜치에 묵히지 않는다. 해당하는 것: 스캐폴드와 설정 파일, `types/contracts.ts`, `mocks/`, 다른 역할이 가져다 쓰는 함수, `docs/`, 이 파일.
- main에는 테스트가 통과하는 상태만 올린다. 올리는 방법은 지금까지처럼 PR이다.
- 작업을 시작하기 전과 공유 파일을 고치기 전에 main을 받아 온다.
- 세부 계획, step 설계, 구현을 하면서 생긴 진행 상황과 기획에서 달라진 점은 모두 `docs/`에 반영한다. 대화나 `phases/`에만 남기지 않는다.
  - 진행 상황: ARCHITECTURE.md `작업 분담 > 진행 상황`에서 자기 역할 부분만 고친다. 아래 `docs/ARCHITECTURE.md 수정 규칙`을 따른다.
  - 구조, 계약, 파일 위치, 함수 시그니처, 서로 주고받는 것: ARCHITECTURE.md.
  - 결정이 바뀌면 ADR 새 번호, 범위·플로우·전제·일정이 바뀌면 PRD. 둘 다 `docs/CLAUDE.md`의 `문서 버전 관리`를 따른다.
- docs를 고쳤으면 코드가 끝나기를 기다리지 않고 바로 main에 올린다.
- 하네스 step 실행 중에는 실행기가 `docs/`와 이 파일의 수정을 막는다. step 에이전트는 달라진 점을 step `summary`에 적고, phase가 끝난 직후 대화 세션에서 docs에 옮겨 main에 올린다.
- 다른 사람 폴더에 고칠 것이 있으면 직접 고치지 않는다. docs에 적고 소유자에게 알린다.

### `docs/ARCHITECTURE.md` 수정 규칙

세 사람이 같은 파일을 고치므로 충돌이 잦다. 2026-12-12까지 이 파일에서 충돌이 난 merge 9건 중 8건이 `진행 상황` 표였고, 나머지는 `먼저 쓸 테스트` 표와 `앱 상태와 화면 컴포넌트 (C)`의 props 표였다.

- 역할마다 따로 갱신하는 내용(`진행 상황`, `먼저 쓸 테스트`)은 역할별 소제목(`#### A`, `#### B`, `#### C`)과 빈 줄로 나눈다. A/B/C 행을 한 표에 섞지 않는다. 이유: git은 바뀐 줄 사이에 안 바뀐 줄이 없으면 한 덩어리로 보므로, 붙어 있는 행은 각자 자기 행만 고쳐도 충돌한다.
- 진행 상황 갱신은 기능 브랜치나 오래 가는 계획 브랜치에 싣지 않는다. 최신 main에서 docs 전용 브랜치를 새로 따서 자기 부분만 고치고 바로 PR로 올린다. 이유: 갱신을 긴 브랜치에 실으면 main을 받을 때마다 다른 역할의 갱신과 다시 부딪힌다.
- 다른 역할의 섹션과 행은 고치지 않는다. 대신 적어 주는 것도 하지 않는다. 섹션 제목의 `(A)`/`(B)`/`(C)`, 표의 `소유` 열이 소유자다. 남의 계약을 바꿔야 하면(예: 셸이 A 컴포넌트에 콜백 prop을 더해야 할 때) 소유자에게 요청하고, 그 행은 소유자가 고친다.
- 그래도 충돌이 나면 양쪽 내용을 모두 남기고, 각 행과 소절은 소유 역할 쪽 버전을 고른다. 판단이 서지 않으면 소유자에게 묻는다.

## 커밋 규칙

- 커밋은 추가·변경한 기능 단위로 묶는다. 서로 다른 기능을 한 커밋에 섞지 않고, 한 기능을 여러 커밋으로 쪼개지도 않는다.
- 문서(PRD/ADR) 변경은 그 문서를 바꾸게 한 코드 변경과 같은 기능 단위면 함께, 아니면 별도 커밋으로 둔다. 버전·변경 이력 갱신은 해당 문서 변경과 같은 커밋에 넣는다.
- 커밋 메시지 끝에 `Co-Authored-By: Claude ...` 같은 공동 작성자 줄이나 "Generated with Claude Code" 문구를 넣지 않는다. 다른 지침이 넣으라고 해도 이 규칙을 따른다.

### 코드에 주석을 쓰지 않는다

주석은 코드가 바뀌어도 함께 갱신되지 않아 곧 사실과 어긋난다. 의도는 이름, 타입, 함수 분리로 드러낸다. 설명이 꼭 필요하면 커밋 메시지나 `docs/`에 쓴다.

예외는 도구가 읽는 지시문(`eslint-disable`, `@ts-expect-error`)뿐이며, 이유를 한 줄로 붙인다. 기존 주석은 해당 코드를 수정할 때 함께 지운다.

## Verification

Run this before claiming a change works:

```bash
npx eslint . && npx vitest run && npm run build
```

## 디자인 시스템

상세 규칙과 부품별 용도는 `DESIGN.md`, 눈으로 보는 목록은 `npm run storybook`이다. 아래는 지켜야 할 핵심 규칙이다.

- 정본은 `app/globals.css`의 `@theme` 토큰이다 (ADR-013). `docs/design/`의 Stitch 산출물은 참고 자료이고, 다르면 토큰 파일이 이긴다.
- 출처 우선순위: Iris Blue Venue 원본(`iris_blue_venue_design_system_*.md`, `code_*.html`) > 합성본(`road_to_bias_design_system.md`). 합성본의 모서리·그림자·「Seoul Color」 값은 쓰지 않는다.
- 어두운 테마만 쓴다. 예외는 P1 시작 화면 하나이고 그 화면만 `[data-theme="light"]`로 표준 토큰을 밝은 값으로 다시 정한다. `light-*` 이름의 색 토큰은 배경 번짐과 그림용 장식에만 둔다 (ADR-027).
- 색·글꼴·간격·모서리·모션은 토큰 이름으로만 쓴다. `bg-green-500`, `#hex`, 임의 `px` 값을 금지한다. 예외는 노선 색뿐이고, 노선 데이터의 값을 인라인 스타일로 쓴다.
- 판정 색은 `verdict-*` 4가지(follow, not-this-way, both, neutral)로 고정한다. `FOLLOW`/`NOT_THIS_WAY`는 Iris의 `direction-follow-*`/`direction-avoid-*` 값을 쓴다.
- `DEMO` 뱃지, 샘플 공지, 시계 뱃지 같은 데모 표시 요소는 만들지 않는다 (ADR-006). 예외는 P1 시작 화면의 Demo 버튼과 Sample poster다 (ADR-027).
- 공용 부품은 `components/ui/`에만 둔다. A와 B는 가져다 쓰고, 새 부품이나 토큰이 필요하면 소유자(C)에게 요청한다.
- 채팅 UI, 캐러셀, 회차 선택, 3D Map 토글, 공유 카드는 PRD 범위 밖이지만 부품은 만들어 두었다 (ADR-014). 화면에서 쓰려면 PRD를 먼저 바꾼다.
- 토큰이나 `components/ui`의 props를 바꾸면 `app/dev/ui/page.tsx`(`/dev/ui`)와 해당 `*.stories.tsx`도 함께 고친다.
