# docs/design — Stitch 산출물 (참고 자료)

이 폴더는 참고 자료이고 정본이 아니다. 정본은 코드의 토큰 파일이다 (ADR-013). 둘이 다르면 토큰 파일이 이긴다.

| 파일 | 쓰임 |
|---|---|
| `iris_blue_venue_design_system_16cc8b.md` | 정본 후보 원본. 어두운 테마, 방향 판정 토큰(`direction-follow-*`, `direction-avoid-*`) |
| `code_596029.html` | 위 시스템의 Tailwind 설정. 토큰을 옮길 때의 원본 (`light-*`는 가져오지 않는다) |
| `road_to_bias_design_system.md` | Stitch가 합성한 파생물. 모서리·그림자·GPS 섹션은 다른 출처가 섞여 있어 쓰지 않는다 |
| `road_to_bias_component_catalog_by_purpose/code.html` | `components/ui` 구현 시 참고하는 부품 카탈로그. PRD 범위 밖 부품(채팅 UI, 캐러셀, 티켓 업로드, 회차 선택, 3D Map 토글)은 만들지 않는다 |

쓰지 않는 것: `DEMO` 뱃지·샘플 공지·시계 뱃지(ADR-006), 밝은 테마, 샘플 노선 색(`transit-green`, `subway-magenta`).
