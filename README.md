# 최애보러가는길

한국어를 모르는 해외 K팝 팬이 공연 포스터 한 장으로 시작해, 서울 지하철을 타고 공연장에 도착할 때까지 안내받는 모바일 웹 앱입니다. 화면은 영어이고, 역에서 찾아야 할 한국어 표지 글자와 직원에게 보여 줄 한국어 문장을 함께 보여 줍니다.

> 이 문서는 설계 문서를 기준으로 먼저 쓴 것입니다. 설치·실행 명령은 코드가 올라온 뒤 실제로 실행해 확인해야 합니다.

## 이 앱이 하는 일

1. **포스터 읽기** — 공연 포스터를 찍으면 어느 공연장인지 알려 줍니다. 지금은 KSPO DOME과 고척스카이돔 두 곳을 지원합니다.
2. **공식 계정 구독** — 아티스트의 공식 X 계정을 찾아 보여 주고, 팬이 직접 확인한 뒤 구독합니다. 구독하면 굿즈·일정 변경 같은 새 글을 앱 안에서 알려 줍니다.
3. **길 안내** — 현재 위치나 고른 장소에서 공연장까지 지하철 경로를 한 화면에 한 단계씩 보여 줍니다. 지도에는 내 위치와 바라보는 방향이 표시됩니다.
4. **표지판 확인** — 갈림길에서 표지판을 찍으면 "Follow this sign" 또는 "Not this way"로 알려 주고, 사진에서 읽은 글자와 노선 데이터를 근거로 보여 줍니다.
5. **도착 후 질문** — 화장실, 팬클럽 부스, 굿즈 판매처를 물으면 공연장 정보에서 찾아 답합니다. 정보가 없으면 직원에게 보여 줄 한국어 문장을 줍니다.

## 준비물

| 준비물 | 어디에 쓰나 | 받는 곳 |
|---|---|---|
| Node.js와 npm | 앱 실행 | https://nodejs.org |
| Anthropic API 키 | 포스터·표지판 글자 읽기, 질문 답변 | https://console.anthropic.com |
| X API consumer key·secret | 공식 X 계정 검색과 새 글 확인 | https://developer.x.com (앱의 Keys and tokens) |
| 카카오 REST API 키 | 지하철·도보 경로, 장소 검색 | https://developers.kakao.com |
| 카카오 JavaScript 키 | 지도 표시 | 위와 같은 카카오 앱 |

카카오 개발자 콘솔에서 두 가지를 설정합니다.
- **카카오맵 사용 설정**을 켭니다.
- **JavaScript SDK 도메인**에 앱을 여는 주소를 등록합니다. 내 컴퓨터에서 볼 때는 `http://localhost:3000`, 배포한 뒤에는 배포 주소입니다. 등록하지 않은 주소에서는 지도가 뜨지 않습니다.

## 내 컴퓨터에서 실행하기

1. 환경변수 파일을 만듭니다.

   ```bash
   cp .env.example .env
   ```

2. `.env`를 열어 키를 넣습니다.

   | 이름 | 값 |
   |---|---|
   | `ANTHROPIC_API_KEY` | Anthropic API 키 |
   | `CLAUDE_MODEL` | 비워 두면 `claude-opus-5-5` |
   | `X_CONSUMER_KEY` | X API consumer key (API Key) |
   | `X_CONSUMER_SECRET` | X API consumer secret (API Key Secret) |
   | `KAKAO_REST_KEY` | 카카오 REST API 키 |
   | `NEXT_PUBLIC_KAKAO_JS_KEY` | 카카오 JavaScript 키 |
   | `SEOUL_OPENDATA_KEY` | 서울 열린데이터광장 일반 인증키 (지하철 시간표·역 정보) |
   | `SEOUL_SUBWAY_REALTIME_KEY` | 서울 열린데이터광장 실시간 지하철 인증키 (실시간 도착) |
   | `MOCK_MODE` | 비워 둡니다 (아래 "키 없이 둘러보기" 참고) |

3. 설치하고 실행합니다.

   ```bash
   npm install
   ```

   ```bash
   npm run dev
   ```

4. 브라우저에서 `http://localhost:3000`을 엽니다. 폰 화면 크기(세로 390×844)에 맞춰 만들었으므로 브라우저 창을 좁히거나 개발자 도구의 모바일 보기를 쓰면 됩니다.

`.env` 파일에는 비밀 키가 들어 있습니다. 저장소에 올리거나 다른 사람에게 그대로 보내지 마세요.

## 폰에서 쓰기

현재 위치와 나침반(바라보는 방향)은 HTTPS 주소에서만 동작합니다. 그래서 폰에서 쓰려면 앱을 배포해야 합니다.

1. 저장소를 Vercel 프로젝트에 연결합니다.
2. Vercel 프로젝트 설정의 환경변수에 위 표의 값을 넣습니다. `MOCK_MODE`는 넣지 않습니다.
3. 배포한 뒤 나온 주소(`https://<프로젝트>.vercel.app`)를 카카오 콘솔의 JavaScript SDK 도메인에 등록합니다.
4. 폰 브라우저로 그 주소를 엽니다. 위치 권한을 허용하고, iPhone에서는 지도 화면의 **Enable compass** 버튼을 눌러 나침반 권한을 허용합니다.

## 키 없이 둘러보기

`.env`에 `MOCK_MODE=1`을 넣고 실행하면 외부 서비스를 부르지 않고 미리 만든 예시 응답(`mocks/` 폴더)으로 화면을 끝까지 볼 수 있습니다. 예시의 아티스트 NOVA9는 가상의 이름입니다. 실제로 쓸 때는 `MOCK_MODE`를 지웁니다.

## 사용 방법

1. **포스터** — 포스터를 찍거나 사진을 고릅니다. 공연장 카드가 나오면 **Confirm**을 누릅니다.
2. **공식 계정** — 후보 카드를 눌러 최근 글을 보고, **Open on X**로 실제 계정을 확인한 뒤 **Yes, subscribe**를 누릅니다. 건너뛰려면 **Skip for now**를 누릅니다.
3. **출발지** — **Use my location**, **Search a place**, 또는 미리 준비된 장소(Myeongdong, Hongdae, Gangnam, Seoul Station, Gwanghwamun) 중 하나를 고릅니다.
4. **이동** — 단계 카드를 읽고 **Next**로 넘깁니다. ✓ 표시는 따라갈 한국어 표지, ✕ 표시는 따라가면 안 되는 표지입니다. 직원에게 물어야 하면 직원용 문장 버튼을 눌러 폰을 보여 줍니다.
5. **표지판 확인** — 승강장 방향과 탑승 단계에서 **Check a sign**을 눌러 표지판을 찍습니다.
6. **걷지 않고 보기** — **Simulated walk**를 켜면 지도 위의 점이 경로를 따라 움직이며 단계가 넘어갑니다. 끄면 실제 위치로 돌아옵니다.
7. **도착 후** — 질문을 입력하거나 추천 질문을 누릅니다.

처음부터 다시 하려면 화면 맨 위 로고를 길게 눌러 **Reset**을 누릅니다.

## 문제가 생기면

| 화면에 보이는 것 | 원인과 해결 |
|---|---|
| "Map unavailable" | 지금 주소가 카카오 JavaScript SDK 도메인에 등록되지 않았거나 인터넷이 끊겼습니다. 단계 카드는 그대로 쓸 수 있습니다 |
| "Location is off" | 브라우저의 위치 권한을 허용하거나, 장소 검색과 Simulated walk를 씁니다 |
| 방향 표시(부채꼴)가 안 보임 | HTTPS 주소가 아니거나 나침반 권한이 없습니다. iPhone은 **Enable compass**를 누릅니다 |
| "Route service is busy" | 카카오 경로 API의 하루 사용량(1,000건)을 넘었습니다 |
| "X search isn't responding right now." | X API 키나 크레딧·접근 등급을 확인합니다. **Skip**으로 계속 진행할 수 있습니다 |
| "This venue isn't supported yet." | 지원하는 두 공연장이 아닌 포스터입니다 |
| 화면에 NOVA9가 보임 | `MOCK_MODE`가 켜져 있습니다 |
| 지도의 경로 선이 출발지와 관계없이 광화문에서 시작하고 노선을 따라가지 않음 | `MOCK_MODE`가 켜져 있어 예시 경로가 나옵니다. `MOCK_MODE`를 지우고 `KAKAO_REST_KEY`를 넣은 뒤 서버를 다시 시작합니다 |

## 알아 둘 점

- 공연장은 KSPO DOME과 고척스카이돔 두 곳만 지원합니다.
- 지하철·버스·도보 길안내를 합니다. 다른 탈것의 경로는 이동 화면의 **Other routes**에서 고릅니다. 실시간 지연 정보는 없습니다.
- 알림은 앱이 화면에 켜져 있는 동안, 구독한 뒤에 올라온 글만 받습니다.
- 답의 근거는 등록된 공연장 정보와 구독한 공식 계정의 글뿐입니다. 근거가 없으면 답을 지어내지 않고 직원에게 물어볼 한국어 문장을 줍니다.
- 찍은 사진은 서버에 저장하지 않습니다.

## 개발자를 위한 정보

```bash
npx vitest run
```

```bash
npx eslint .
```

```bash
npm run build
```

- 범위와 화면 동작: [docs/PRD.md](docs/PRD.md)
- 구조와 화면·API 사이의 계약: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- 선택의 이유: [docs/ADR.md](docs/ADR.md)
