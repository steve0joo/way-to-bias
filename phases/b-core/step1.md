# Step 1: lines-direction

## 읽어야 할 파일

docs와 CLAUDE.md는 위 프롬프트에 이미 들어 있다. 먼저 아래 파일들을 읽어라:

- `lib/sign/normalize.ts`, `lib/sign/normalize.test.ts` (step 0에서 만든 이름 정규화. 역 이름을 맞출 때 쓴다)
- `types/contracts.ts` (`KoText`, `LineRef`. 읽기만 한다)
- `mocks/route.gwanghwamun-kspo.json` (`platform_direction`, `board` 단계의 `signCheck.follow`/`avoid`/`evidenceEn`가 이 step의 기대 출력이다. 영문 역명 표기도 이 파일을 따른다)
- `tests/fixtures/kakao/transit.gwanghwamun-kspo.json`, `tests/fixtures/kakao/transit.hongdae-gocheok.json` (카카오가 주는 노선 이름과 역 이름의 실제 모양. `routes[0].steps[].properties`의 `vehicles[].name`, `stops[].name`만 보면 된다. 파일이 크니 전체를 읽지 말고 필요한 부분만 뽑아 봐라)

이전 step에서 만들어진 코드를 꼼꼼히 읽고, 설계 의도를 이해한 뒤 작업하라.

## 작업

노선 데이터와, 그 데이터로 "어느 행선지를 따르고 어느 행선지를 피할지"를 계산하는 순수 함수를 만든다 (ADR-002). 탑승 단계의 ✓/✕ 표지와 표지판 판정 기준이 모두 여기서 나온다.

파일: `data/lines/seoul.json`, `lib/lines/direction.test.ts`(먼저), `lib/lines/direction.ts`

### 1. 노선 데이터 `data/lines/seoul.json`

```json
{
  "lines": [
    {
      "id": "5",
      "name": { "ko": "5호선", "en": "Line 5" },
      "color": "#996CAC",
      "runs": [
        {
          "id": "5-macheon",
          "stations": ["방화", "...", "강동", "둔촌동", "올림픽공원", "...", "마천"],
          "startTerminals": ["방화"],
          "endTerminals": ["마천"],
          "source": { "label": "...", "checkedAt": "2026-12-11" }
        }
      ]
    }
  ],
  "stationEn": { "광화문": "Gwanghwamun", "종로3가": "Jongno 3-ga" }
}
```

- `runs[]`는 열차가 실제로 다니는 계통이다. `stations`는 운행 순서대로 쓴 역 이름(괄호 부기 없는 한국어)이다. 확인한 구간만 써도 된다.
- `endTerminals`는 `stations`의 끝 방향으로 가는 열차에 표시되는 행선지, `startTerminals`는 반대 방향 행선지다. `stations` 안의 역이어도 되고(중간에서 끝나는 열차), 쓴 구간 밖의 더 먼 종착역이어도 된다.
- `stationEn`은 역 이름의 영문 표기다. `runs`와 terminals에 나온 모든 역을 넣는다. 목업에 있는 표기(Gwanghwamun, Jongno 3-ga, Gangdong, Olympic Park, Macheon, Hanam Geomdansan, Banghwa, Seodaemun)는 그대로 쓴다.

넣을 내용:

- 노선 정보(`id`, `name`, `color`)는 1~9호선 모두 넣는다. 색: 1호선 `#0052A4`, 2호선 `#00A84D`, 3호선 `#EF7C1C`, 4호선 `#00A5DE`, 5호선 `#996CAC`, 6호선 `#CD7C2F`, 7호선 `#747F00`, 8호선 `#E6186C`, 9호선 `#BDB092`. 2·3·4·6·7·8·9호선의 `runs`는 빈 배열로 둔다.
- 5호선 `runs` 2개. 두 run 모두 방화에서 시작해 강동까지 같고, 강동 다음에 갈라진다.
  - 공통 구간: 방화, 개화산, 김포공항, 송정, 마곡, 발산, 우장산, 화곡, 까치산, 신정, 목동, 오목교, 양평, 영등포구청, 영등포시장, 신길, 여의도, 여의나루, 마포, 공덕, 애오개, 충정로, 서대문, 광화문, 종로3가, 을지로4가, 동대문역사문화공원, 청구, 신금호, 행당, 왕십리, 마장, 답십리, 장한평, 군자, 아차산, 광나루, 천호, 강동
  - `5-macheon`: 공통 구간 + 둔촌동, 올림픽공원, 방이, 오금, 개롱, 거여, 마천. `endTerminals: ["마천"]`
  - `5-hanam`: 공통 구간 + 길동, 굽은다리, 명일, 고덕, 상일동, 강일, 미사, 하남풍산, 하남시청, 하남검단산. `endTerminals: ["하남검단산"]`
  - 둘 다 `startTerminals: ["방화"]`. 광화문~올림픽공원 구간은 카카오 픽스처의 역 순서와 같아야 한다 (테스트로 확인한다).
- 1호선 `runs` 2개. 구로에서 갈라진다. 확인한 구간만 쓴다.
  - 공통 구간: 서울역, 남영, 용산, 노량진, 대방, 신길, 영등포, 신도림, 구로
  - `1-gyeongin`: 공통 구간 + 구일, 개봉, 오류동, 온수, 역곡, 소사, 부천, 중동, 송내, 부개, 부평, 백운, 동암, 간석, 주안, 도화, 제물포, 도원, 동인천, 인천. `endTerminals: ["인천", "동인천"]`
  - `1-gyeongbu`: 공통 구간 + 가산디지털단지, 독산, 금천구청, 석수, 관악, 안양, 명학, 금정. `endTerminals: ["신창", "천안", "병점", "서동탄", "광명"]`
  - 둘 다 `startTerminals: ["소요산", "연천", "동두천", "양주", "의정부", "광운대", "청량리"]`
  - 1호선 run의 `source.label`에는 "종착역 목록 미검증"을 넣는다 (ADR-002의 남은 위험).

### 2. 계산 함수 `lib/lines/direction.ts`

```ts
import type { KoText, LineRef } from "@/types/contracts";

export type DirectionTargets = {
  line: LineRef | null;     // 데이터에 그 노선이 없으면 null
  follow: KoText[];         // 사진에서 이 이름이 보이면 맞는 쪽
  avoid: KoText[];          // 사진에서 이 이름이 보이면 아닌 쪽
  toward: KoText | null;    // 진행 방향의 다음 역. 모르면 null
  evidenceEn: string;       // 노선 데이터 근거 한두 문장
  dataGaps: string[];       // 근거가 없어 못 채운 것. 예: ["trainDestination"]
};

/** 카카오 노선 이름("5호선")으로 노선 정보를 찾는다. 없으면 null */
export function lineRef(lineName: string): LineRef | null;

/** 역 이름을 화면용 KoText로. 괄호 부기를 떼고, 영문 표기가 데이터에 없으면 en에 ko를 그대로 넣는다 */
export function stationText(name: string): KoText;

/** 탑승 단계 기준: 내릴 역(to)까지 가는 행선지가 follow */
export function branchTargets(lineName: string, from: string, to: string, nextStop?: string): DirectionTargets;

/** 승강장 단계 기준: 같은 승강장(진행 방향)을 쓰는 행선지가 모두 follow */
export function platformTargets(lineName: string, from: string, to: string, nextStop?: string): DirectionTargets;
```

역 이름 인자는 카카오 원문("광화문(세종문화회관)")이 들어와도 되어야 한다. `normalizeName`으로 맞춘다.

`branchTargets` 규칙:

1. `from`과 `to`를 둘 다 포함하는 run에서 진행 방향을 정한다 (`stations`에서 `to`가 뒤에 있으면 끝 방향).
2. 그 run들의 진행 방향 행선지 T마다: T가 `stations` 안에 있고 `to`보다 앞에서 끝나면 `avoid`, 아니면 `follow`.
3. `from`은 지나지만 `to`는 지나지 않는 run의 진행 방향 행선지는 `avoid`. 단 이미 `follow`에 있으면 넣지 않는다.
4. 반대 방향 행선지는 모두 `avoid`.
5. 순서: `follow`는 데이터 순서. `avoid`는 같은 방향의 아닌 행선지 먼저, 그다음 반대 방향 행선지. 중복은 없앤다.
6. `toward`는 진행 방향의 다음 역이다.
7. 노선이 데이터에 없거나, `runs`가 비었거나, `from`·`to`를 포함한 run이 없으면: `follow`는 `nextStop`이 있으면 `[nextStop]`, 없으면 `[]`. `avoid`는 `[]`. `dataGaps`에 `"trainDestination"`을 넣는다. 행선지를 짐작해서 채우지 않는다.

`platformTargets` 규칙: `follow`는 진행 방향 행선지 전부(내릴 역에 못 가는 행선지도 포함) + 진행 방향 다음 역. `avoid`는 반대 방향 행선지 전부 + 반대 방향 다음 역. 데이터가 없을 때는 `branchTargets`의 7번과 같다.

`evidenceEn`은 데이터에서 나온 사실만 쓴다. 갈라지는 역이 있으면 그 역을 말한다. 예: `"Line 5 splits after 강동 Gangdong. 올림픽공원 Olympic Park is on the 마천 Macheon branch, so only trains bound for 마천 stop there."` 역 이름은 `한국어 English` 순서로 붙여 쓴다.

먼저 실패시킬 테스트 케이스:

- `branchTargets("5호선", "광화문", "올림픽공원")` → follow `[마천]`, avoid `[하남검단산, 방화]`, toward 종로3가, dataGaps `[]`
- `branchTargets("5호선", "광화문", "길동")` → follow `[하남검단산]`, avoid `[마천, 방화]`
- `branchTargets("5호선", "광화문", "천호")` → follow `[마천, 하남검단산]`, avoid `[방화]`
- `branchTargets("5호선", "올림픽공원", "광화문")` → follow `[방화]`, avoid `[마천]`
- `branchTargets("1호선", "신도림", "구일")` → follow `[인천, 동인천]`, avoid에 신창·광명·소요산이 들어 있고 인천은 없다
- `branchTargets("5호선", "광화문(세종문화회관)", "올림픽공원(한국체대)")` → 첫 케이스와 같은 결과
- `branchTargets("경의중앙선", "홍대입구", "용산", "서강대")` → line `null`, follow `[서강대]`, avoid `[]`, dataGaps에 `"trainDestination"`
- `branchTargets("2호선", "홍대입구", "신도림", "합정")` → line은 2호선 `LineRef`, follow `[합정]`, dataGaps에 `"trainDestination"`
- `platformTargets("5호선", "광화문", "올림픽공원")` → follow `[마천, 하남검단산, 종로3가]`, avoid `[방화, 서대문]` (목업 `s04`의 `signCheck`와 같다)
- `lineRef("5호선")` → `{ id: "5", name: { ko: "5호선", en: "Line 5" }, color: "#996CAC" }`, `lineRef("없는선")` → `null`
- `stationText("광화문(세종문화회관)")` → `{ ko: "광화문", en: "Gwanghwamun" }`, 데이터에 없는 역 `stationText("가나다")` → `{ ko: "가나다", en: "가나다" }`
- 데이터 점검: `5-macheon`의 광화문~올림픽공원 구간이 `tests/fixtures/kakao/transit.gwanghwamun-kspo.json`의 `routes[0]` 첫 지하철 단계 `stops[].name`(괄호 부기 제거)과 순서까지 같다. `runs`와 terminals에 나온 모든 역이 `stationEn`에 있다.

테스트에서 follow/avoid는 `ko` 값의 배열로 비교하면 된다.

## Acceptance Criteria

```bash
test -f data/lines/seoul.json
npx vitest run lib/lines/direction.test.ts
npx vitest run
npx eslint lib/lines lib/sign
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

- 위에 적지 않은 노선의 `runs`, 위에 적지 않은 역이나 종착역을 데이터에 넣지 마라. 이유: 확인하지 않은 값이 확정된 안내처럼 보이면 팬이 틀린 열차를 탄다 (ADR-002). 모르는 것은 `dataGaps`로 드러낸다.
- 로마자 변환기를 만들지 마라. 이유: 영문 표기가 없는 역은 한국어를 그대로 보이기로 했다.
- `data/lines/`, `lib/lines/` 밖의 파일을 만들거나 고치지 마라 (자기 step의 `phases/b-core/index.json` 항목 제외). 이유: 다른 폴더는 A와 C의 소유이고 `lib/sign/normalize`는 step 0에서 끝났다. 고칠 것이 있으면 summary에 적어라.
- `types/contracts.ts`, `mocks/`, `tests/fixtures/`, `package.json`, 설정 파일을 고치지 마라. 이유: 공용 파일과 녹화한 응답이다.
- 네트워크를 호출하지 마라. 이유: 이 모듈은 순수 함수이고 테스트는 네트워크를 쓰지 않는다.
- 기존 테스트를 깨뜨리지 마라
