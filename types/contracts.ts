// 화면과 API 사이의 고정 계약. docs/ARCHITECTURE.md `데이터 모델`의 TypeScript 블록을 순서대로 옮긴 것이다.
// 필드를 지우거나 이름·의미를 바꾸려면 문서와 이 파일과 mocks/를 한 커밋에서 함께 고친다.

// ── 공통 ──

export type LatLng = { lat: number; lng: number };

/** 한국어 글자와 팬이 읽을 영어를 짝으로 둔다. 표지 글자, 역 이름, 직원용 문장에 쓴다. */
export type KoText = { ko: string; en: string };

/** 모든 API의 실패 응답 본문. HTTP 상태는 4xx/5xx. */
export type ApiError = {
  error: {
    code: "BAD_INPUT" | "NOT_FOUND" | "UPSTREAM_TIMEOUT" | "UPSTREAM_ERROR" | "RATE_LIMITED" | "INTERNAL";
    messageEn: string;          // 화면에 그대로 보여 줄 영어 한 줄
    staffPhrase?: KoText;       // 있으면 화면이 "Show this to staff" 카드로 보여 준다
    retryable: boolean;
  };
};

/** 이미지 업로드 공통. 클라이언트가 긴 변 1600px JPEG로 줄인 뒤 보낸다(4MB 이하). */
export type ImageInput = {
  imageBase64: string;          // data: 접두어 없이 base64 본문만
  mediaType: "image/jpeg" | "image/png" | "image/webp";
};

// ── 공연장 데이터 (A) ──

export type VenueId = "kspo-dome" | "gocheok-sky-dome";   // 확정 (2026-12-10)

export type SourceRef = { label: string; url?: string; checkedAt: string };

export type FacilityKind =
  | "restroom" | "fanclub_booth" | "goods_booth" | "locker"
  | "ticket_box" | "entrance" | "info_desk" | "other";

export type Facility = {
  id: string;                   // "kspo-restroom-1". 질의응답 근거의 refId로 쓴다
  kind: FacilityKind;
  name: KoText;
  where: KoText;                // "1층 3번 게이트 옆" / "Next to Gate 3, 1F"
  location?: LatLng;
  hoursEn?: string;
  notesEn?: string;
  mapQuery?: string;            // 카카오 장소 검색어(공식 출처의 장소 이름으로 우리가 쓴 것). 좌표는 저장하지 않고 /api/venue-map이 그때그때 찾는다
  eventSpecific: boolean;       // 공연마다 바뀌는 정보(팬클럽 부스, 굿즈 부스)면 true
  eventId?: string;             // 해당 공연이 확인된 경우에만 노출
  source: SourceRef;
};

export type GoodsItem = { id: string; name: KoText; priceKrw?: number; notesEn?: string };

export type VenueEvent = {
  id: string;                   // "nova9-2026-seoul"
  artist: string;
  title: KoText;
  dates: string[];              // "2026-12-12"
  officialXHandle?: string;     // 시연 공연(DAY6)의 공식 계정. A가 출처를 확인한 뒤 넣는다
  goods: GoodsItem[];
  source: SourceRef;
};

export type StationAccess = {
  station: KoText;              // { ko: "올림픽공원", en: "Olympic Park" }
  lines: string[];              // ["5호선", "9호선"]
  exitNo: string;               // "3". 공식 안내가 여러 출구면 "3·4"처럼 그대로
  exitLocation: LatLng;         // 도착 도보 경로의 출발점. 출구 좌표가 공식 자료에 없으면 역 좌표
  walkMinutes?: number;         // 공식 자료에 있을 때만. 카카오 응답 값을 저장하지 않는다
};

export type Venue = {
  id: VenueId;
  name: KoText;                 // 공식 한글명 / 영문명
  aliases: string[];            // 포스터 매칭용. 대소문자·공백·괄호를 무시하고 비교한다
  address: KoText;
  location: LatLng;             // 도착 판정 지점(정문)
  arrivalRadiusM: number;
  access: StationAccess[];      // 첫 항목이 권장 경로
  facilities: Facility[];
  officialMaps?: SourceRef[];   // 공연장·공원 공식 안내도 페이지. 이미지는 가져오지 않고 링크만 보인다 (label은 화면에 그대로 나오는 영어)
  events: VenueEvent[];
  sources: SourceRef[];
};

// ── 현장 지도 — `GET /api/venue-map?venueId=` (A) ──

export type VenueMapPin = {
  facilityId: string;           // Facility.id
  kind: FacilityKind;
  name: KoText;                 // Facility.name
  location: LatLng;             // 카카오 장소 검색 결과. 공연장에서 1.5km 안일 때만
  placeName: string;            // 카카오 장소 이름 그대로
  placeUrl?: string;            // http(s)://place.map.kakao.com/ 만
};

export type VenueMapResult = {
  venueId: VenueId;
  center: LatLng;               // Venue.location
  pins: VenueMapPin[];
  missing: string[];            // mapQuery가 있지만 위치를 찾지 못한 Facility.id
};

// ── 포스터 판독 — `POST /api/poster` (A) ──

export type PosterReadRequest = ImageInput | { noticeUrl: string }; // 둘 중 하나만. 티켓 링크면 서버가 페이지를 읽어 같은 코드로 판정한다 (ADR-019)

export type PosterStatus = "matched" | "needs_confirmation" | "unsupported_venue" | "unreadable";

export type PosterReadResult = {
  status: PosterStatus;
  venueId: VenueId | null;      // matched일 때만 값이 있다
  candidates: VenueId[];        // needs_confirmation일 때 1개 이상, 그 밖에는 []
  extracted: {
    artist: string | null;
    eventTitle: string | null;
    dates: string[];            // 포스터에서 읽은 날짜만 (ISO)
    venueText: string | null;   // 포스터에 적힌 장소 글자 그대로
  };
  evidenceEn: string;           // 판정 근거 한 줄
  ignoredInstructions: string[];// 포스터 속 지시문. 판정에 쓰지 않는다
  suggestedAccountQuery: string | null;  // 공식 계정 검색 기본값
  posterImageUrl?: string;      // 티켓 링크로 읽었을 때만. 그 페이지의 og:image(https). 서버는 저장하지 않는다 (ADR-039)
};

// ── 공식 계정 검색과 구독 — `GET /api/x/accounts` (A) ──

export type XPost = {
  id: string;                   // status URL의 숫자 id
  handle: string;               // @ 없이
  text: string;                 // X API가 준 원문. 화면에는 "Open on X" 링크를 함께 둔다
  createdAt: string;            // X API created_at
  url: string;                  // https://x.com/<handle>/status/<id> (코드가 만든다)
  hasMedia: boolean | null;     // 모르면 null
  imageUrls?: string[];         // 글에 붙은 사진 주소 (pbs.twimg.com). 서버가 재고를 읽을 때만 쓰고 저장하지 않는다
};

export type XVerifiedType = "business" | "government" | "blue" | "none" | "unknown";

export type XAccountCandidate = {
  userId: string | null;        // 모르면 null
  handle: string;
  displayName: string;
  verifiedType: XVerifiedType;  // 응답에 없으면 "unknown"
  followers: number | null;     // 응답에 없으면 null
  bio: string;
  avatarUrl: string | null;
  profileUrl: string;           // https://x.com/<handle>
  signalsEn: string[];          // 공식 계정 판단을 돕는 사실만 (아래 규칙 참고)
  recentPosts: XPost[];         // 확인용 최근 글 최대 3개
};

export type XAccountSearchResult = { query: string; candidates: XAccountCandidate[] };  // 최대 5개

/** 구독은 서버에 저장하지 않는다. 클라이언트 localStorage에 둔다. */
export type Subscription = {
  userId: string | null;
  handle: string;
  displayName: string;
  venueId: VenueId;
  subscribedAt: string;         // 첫 알림 조회의 since. 이보다 앞선 글은 알리지 않는다
};

// ── 알림 — `GET /api/alerts?handle=<핸들>&since=<ISO>&venueId=<id>` (A) ──

export type AlertCategory = "goods" | "schedule" | "entry" | "ticket" | "cancellation";

export type Alert = {
  id: string;                   // 글 id. 클라이언트가 이 값으로 중복을 거른다
  category: AlertCategory;
  titleEn: string;              // "MD booth opens at 11:00"
  summaryEn: string;            // 원문에 있는 내용만 요약
  quote: string;                // 원문에서 그대로 옮긴 부분
  post: XPost;
  stock?: StockItem[];          // goods 알림에서만. 코드가 확인한 굿즈 재고 (최대 10개)
};

export type StockStatus = "sold_out" | "low" | "restocked" | "available";

export type StockItem = {
  item: string;                 // 영어 품목 이름
  status: StockStatus;
  source: "text" | "image";     // image면 글 사진에서 읽은 것. 화면이 "Check the post"를 붙인다
  quote: string;                // text면 글 원문의 일부, image면 사진 속 글자. 둘 다 상태를 뜻하는 말이 들어 있다
};

export type AlertsResult = {
  alerts: Alert[];              // since 이후 글 중 굿즈·공연 변동만, 최신순
  scannedPosts: number;         // 살펴본 글 수 (알림이 아닌 글 포함)
  checkedAt: string;
};

// ── 출발지 검색 — `GET /api/places?q=<검색어>` (B) ──

export type Place = { id: string; label: string; labelKo: string; location: LatLng };
export type PlaceSearchResult = { query: string; places: Place[] };   // 최대 5개

export type Origin = { label: string; location: LatLng; source: "gps" | "search" | "preset" };

// ── 경로 단계 목록 — `POST /api/directions` (B) ──

export type DirectionsRequest = { origin: Origin; venueId: VenueId; destination?: Place };

export type LineRef = { id: string; name: KoText; color: string };  // { id: "5", name: { ko: "5호선", en: "Line 5" }, color: "#996CAC" }

export type StepKind =
  | "walk" | "station_entrance" | "transit_card" | "fare_gate"
  | "platform_direction" | "board" | "ride" | "transfer" | "exit" | "arrive"
  | "bus_stop" | "bus_board" | "bus_ride";

/** 카카오 버스 단계의 vehicles[] 한 항목 */
export type BusRef = {
  name: string;                 // 노선 번호. 카카오 vehicles[].name 그대로
  type?: string;                // 카카오 vehicles[].type 그대로. 없으면 뺀다
};

export type RouteMode = "subway" | "bus_and_subway" | "bus" | "walk";   // 카카오 routes[].properties.type + 도보만

export type SignCheckKind =
  | "platform_direction" | "board"   // 갈림길: 역·행선지 이름을 비교한다
  | "exit"                           // 출구 표지: 출구 번호
  | "transfer" | "line"              // 환승 표지, 노선 표지: 노선
  | "bus_stop";                      // 버스 정류장 표지: 버스 번호

/** 표지판 판정에 넘기는 기준. 종류마다 비교하는 글자가 다르다 (ADR-021) */
export type SignCheckTarget = {
  stepId: string;
  kind: SignCheckKind;
  line?: LineRef;               // bus_stop에는 없고 그 밖의 종류에는 있다
  atStation: KoText;            // bus_stop: 타는 정류장. 사진에 이 이름이 보여도 맞는 쪽이다
  follow: KoText[];             // 사진에서 이 글자가 보이면 맞는 쪽. 갈림길: 이름(예: 마천) · exit: 나갈 출구 · transfer, line: 노선 · bus_stop: 버스 번호
  avoid: KoText[];              // 사진에서 이 글자가 보이면 아닌 쪽 (예: 하남검단산, 방화). exit, bus_stop: []
  evidenceEn: string;           // 근거 문장
};

export type RouteCriterion = "fastest" | "fewest_transfers" | "least_walking";

export type RouteStep = {
  id: string;                   // "s05"
  index: number;                // 0부터
  kind: StepKind;
  titleEn: string;              // 한 줄 제목
  instructionEn: string;        // 한두 문장 안내
  lookFor: KoText[];            // ✓ 역 안에서 찾을 한국어 표지 글자
  avoid: KoText[];              // ✕ 아닌 표지 (갈림길 단계만, 나머지는 [])
  staffPhrase: KoText;          // 직원에게 보여 줄 한국어 문장과 그 뜻
  line?: LineRef;               // transfer: 갈아탈 노선
  fromLine?: LineRef;           // transfer: 타고 온 노선
  station?: KoText;             // ride: 탄 역. 버스 단계: 타는 정류장
  exitNo?: string;
  toward?: KoText;              // 방면
  trainDestination?: KoText;    // board, ride: 행선지
  firstStop?: KoText;           // board: 탄 뒤 첫 정거장
  stopsTotal?: number;          // ride, 버스 단계: 내릴 때까지 정거장(정류장) 수
  alightAt?: KoText;            // ride, transfer: 내릴 역. 버스 단계: 내릴 정류장
  buses?: BusRef[];             // bus_board, bus_ride: 이 구간을 가는 버스 전부, 카카오가 준 순서. 어느 것을 타도 된다
  walkMeters?: number;          // walk: 걷는 거리(m). 카카오 도보 경로 값. transfer: 갈아타는 길을 걷는 거리(m). 카카오 환승 구간 값
  walkMinutes?: number;         // walk: 걷는 시간(분, 반올림, 최소 1). transfer: 걷는 시간(분, 올림, 최소 1)
  anchor: LatLng;               // 이 단계의 지도 지점
  pathIndex: number;            // Route.path에서 anchor에 해당하는 점의 위치 (Simulated walk용)
  advance: "geofence" | "manual";  // 실제 GPS 모드에서 넘어가는 방법. 지하 단계는 manual
  radiusM?: number;             // geofence일 때 반경
  signCheck?: SignCheckTarget;  // platform_direction, board, exit, transfer, fare_gate, bus_stop에 붙는다
  dataGaps: string[];           // 근거가 없어 대체 문장을 쓴 필드 이름. 예: ["exitNo"]
};

export type Route = {
  id: string;
  venueId: VenueId;
  destination?: { label: KoText; location: LatLng };
  origin: Origin;
  createdAt: string;
  summary: {
    totalMinutes: number; transfers: number; walkMeters: number; lines: LineRef[]; mode: RouteMode;  // lines에는 지하철 노선만
    fareWon?: { min: number; max: number };  // 카카오가 준 경로 총 요금(원). 값이 하나면 min과 max가 같다. 응답에 없으면 비운다
  };
  path: LatLng[];               // 출발지부터 공연장까지 이어진 전체 선. 지도 Polyline과 Simulated walk가 쓴다
  steps: RouteStep[];
  provider: { name: string; fetchedAt: string };   // 경로 API 이름 (근거 표시)
  alternatives?: Route[];       // 기본 경로 밖의 다른 경로. 항목 안에는 alternatives가 없다
  criteria?: RouteCriterion[];  // 이 경로가 뽑힌 기준. fastest, fewest_transfers, least_walking 순서
};

// ── 표지판 판정 — `POST /api/sign-check` (B) ──

export type SignCheckRequest = ImageInput & { target: SignCheckTarget };

export type SignVerdict = "FOLLOW" | "NOT_THIS_WAY" | "BOTH_LISTED" | "NO_TARGET" | "UNREADABLE";

export type ReadText = {
  text: string;                 // 사진에서 읽은 글자 그대로
  role: "destination" | "line" | "exit" | "instruction" | "other";
  arrow?: "left" | "right" | "up" | "down" | null;   // 글자 옆 화살표 방향
  match: "follow" | "avoid" | "none";                 // 코드가 채운다. instruction은 항상 none
};

export type SignCheckResult = {
  verdict: SignVerdict;
  headlineEn: string;           // 판정별 고정 문구 (아래 표)
  readTexts: ReadText[];
  evidence: { fromPhotoEn: string; fromRouteDataEn: string };
  ignored: { text: string; reasonEn: string }[];      // 화면에 "Ignored"로 표시
  nextActionEn: string;
  staffPhrase?: KoText;         // UNREADABLE, NO_TARGET, 오류일 때 필수
};

// ── 결제 안내 — 정적 데이터 `data/fares/pay-guide.json` (B) ──

export type PayGuideTopic = "which" | "top_up" | "ticket" | "refund" | "bus";

export type PayFact = {
  mark: "yes" | "no" | "step" | "note";   // yes ✓ 된다 · no ✕ 안 된다 · step 순서대로 할 일 · note 알아 둘 것
  textEn: string;               // 한 줄. 공식 안내에서 확인한 사실만 쓴다
};

export type PayOption = {
  id: "tmoney" | "single_ticket";
  nameEn: string;
  facts: PayFact[];
};

export type PayGuideSection = {
  topic: PayGuideTopic;
  tabEn: string;                // 탭 이름. "Which", "Top up", "Ticket", "Refund", "Bus"
  titleEn: string;              // 영어만 쓴 짧은 제목
  sign?: KoText;                // 기계나 표지에서 찾을 한국어 글자. 근거가 없으면 뺀다
  facts: PayFact[];
  options?: PayOption[];        // which만: 결제 수단 둘을 견준다
};

export type PayGuide = {
  sections: PayGuideSection[];  // which, top_up, ticket, refund, bus 순서
  sources: SourceRef[];         // 사실을 확인한 공식 안내. checkedAt 필수
};

// ── 공식 공지 찾기 — `POST /api/notices` (A) ──

export type NoticeCategory = "entry" | "ticket" | "md" | "schedule" | "other";

export type OfficialNotice = {
  id: string;                   // 주소에서 코드가 만든다. 예: "weverse:boynextdoor:35805", "nol:26007138"
  url: string;                  // 공식 공지 주소 (위버스 공지, 위버스 샵 공지, NOL 공연 상세)
  title: string;                // 검색 결과 제목
  category: NoticeCategory;     // 제목·인용 글자로 코드가 정한다
  quotes: string[];             // 웹 검색 도구가 인용한 원문 그대로. 1개 이상
  foundAt: string;              // 찾은 시각 (ISO)
};

export type ConcertContext = {
  venueId: VenueId;
  artist?: string;
  eventTitle?: string;
  dates?: string[];
  noticeUrl?: string;
};

export type NoticesRequest = ConcertContext;
export type NoticesResponse = { notices: OfficialNotice[] };

// ── 질의응답 — `POST /api/qa` (A) ──

export type QaRequest = ConcertContext & {
  question: string;
  officialPosts?: XPost[];      // 앱이 /api/alerts로 이미 받은 공식 계정 글 (최대 20개). 서버가 X를 다시 부르지 않는다
  officialNotices?: OfficialNotice[]; // 앱이 /api/notices로 받아 저장해 둔 공식 공지 (최대 10개)
};

export type Citation = {
  kind: "venue" | "x_post" | "notice_page" | "official_notice";
  refId: string;                // Facility.id, GoodsItem.id, VenueEvent.id, XPost.id, "notice"(공지 페이지) 또는 OfficialNotice.id
  quote: string;                // 근거 원문 그대로
  url?: string;
};

export type QaAnswer = {
  grounded: boolean;
  answerEn: string;
  citations: Citation[];        // grounded면 1개 이상
  staffPhrase?: KoText;         // grounded가 false면 필수: 질문을 한국어로 옮긴 문장
  noticeStatus?: "read" | "unavailable"; // 요청에 noticeUrl이 있을 때만. unavailable이면 화면이 "Couldn't read the ticket page."를 보인다
};

// ── 도착 안내 — `POST /api/arrival-guide` (A) ──

export type SeatType = "standing" | "reserved" | "unknown";

export type FanProfile = {
  visitDate?: string; session?: string; section?: string; ticketMethod?: "mobile" | "pickup" | "delivered";
  wantedItem?: string; bag?: string; completed?: VisitTask[]; standingNumber?: number;
  seat: SeatType;
  goodsPreordered: boolean | null; // null이면 고르지 않음
  wantsGoods?: boolean;            // 되묻기에 답한 값
};

export type VisitTask = "ticket" | "identity" | "wristband" | "goods" | "locker" | "entry";

export type GuideRequest = ConcertContext & {
  eta?: number;
  profile: FanProfile;
  officialPosts?: XPost[];         // 구독한 공식 계정 글 (최대 20개). 대기줄 공지가 X에 올라오는 경우
  officialNotices?: OfficialNotice[];
};

export type GuideStep = {
  task?: VisitTask; deadline?: string; required?: boolean;
  titleEn: string;
  detailEn: string;
  citations: Citation[];         // 1개 이상. 코드가 원문에 있는지 확인한 것만
};

export type GuideFollowUp = "seat" | "wants_goods" | "visitDate" | "section" | "standing_number" | "ticketMethod" | "session";

export type ArrivalGuide = {
  question?: string; conflict?: boolean; incomplete?: boolean;
  followUp: GuideFollowUp | null; // 있으면 steps는 비어 있고 화면이 되묻는다
  steps: GuideStep[];             // 가야 할 순서대로, 최대 5개
  lineFound: boolean;             // 좌석 종류에 맞는 대기줄 근거를 찾았는지
  ticketPickupPhrase?: KoText;    // 현장 수령 장소나 수령 불가 여부를 확인하지 못한 경우
  staffPhrase?: KoText;           // lineFound가 false면 필수
  noticeStatus?: "read" | "unavailable";
};

export type AgentMessage = { role: "fan" | "agent"; text: string };
export type AgentAsk = GuideFollowUp | "clarify";
export type JourneyAction = "change_start" | "check_sign" | "current_step" | "nearby";
export type AgentRequest = ConcertContext & { phase?: AppPhase; pendingQuestion?: string; currentStep?: string; messages: AgentMessage[]; fan?: FanProfile; officialPosts?: XPost[]; officialNotices?: OfficialNotice[] };
export type AgentReply = { action?: JourneyAction; query?: string; status?: "missing" | "unavailable" | "conflict" | "updated" | "clarify" | "capabilities" | "scope"; text: string; grounded: boolean; citations: Citation[]; staffPhrase?: KoText; ask?: AgentAsk; fan: FanProfile; foundNotices: OfficialNotice[]; toolsUsed: string[] };

// ── 앱 상태와 화면 컴포넌트 (C) ──

export type AppPhase = "poster" | "account" | "origin" | "navigate" | "arrived" | "route_complete";
export type MoveMode = "gps" | "sim";

export type AppState = {
  phase: AppPhase;
  venueId?: VenueId;
  poster?: PosterReadResult;
  noticeUrl?: string;           // P1에서 팬이 붙여 넣은 공연 공지 URL (ADR-017)
  subscription?: Subscription;
  origin?: Origin;
  route?: Route;
  stepIndex: number;
  mode: MoveMode;
};
