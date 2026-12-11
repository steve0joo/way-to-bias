import { Toggle } from "./Toggle";

/** 용도: 지도 위 보기 전환 (3D Map 등). 카탈로그 gps-map-controls. (PRD 범위 밖, 사용자 요청으로 추가) */
export function MapToggle(props: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <Toggle {...props} />;
}
