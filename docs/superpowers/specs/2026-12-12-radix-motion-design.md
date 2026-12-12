# 사용감과 모션 보강 (Radix 동작 + 기존 토큰 스타일)

## 의도

shadcn/ui의 모양이 아니라 사용감을 가져온다. 열고 닫을 때의 전환, 포커스 처리, 키보드 조작이다. 모양은 ADR-029~033의 토큰을 그대로 쓴다.

## 목표 / 비목표 / 금지

- 목표: BottomSheet과 Tabs의 동작을 Radix로 바꾸고, 열림·닫힘 모션을 토큰 이징으로 붙인다. 버튼 계열에 눌림 전환을 CSS로 추가한다.
- 비목표: shadcn CLI 설치, shadcn 스타일 복사, Select 교체, Toggle 교체, 새 화면.
- 금지: 그림자, 그라데이션, 어두운 테마, 토큰 밖의 색·`px` 값. 컴포넌트 props 계약 변경.

## 제약

- `components/ui`는 C 소유. 소유자 확인 후 반영한다.
- 새 의존성이므로 ADR-042를 추가한다.
- TDD: 테스트를 먼저 쓴다. `*.stories.tsx`와 `/dev/ui`도 함께 고친다.
- `prefers-reduced-motion` 규칙(`globals.css`)을 깨지 않는다.

## 접근법

| 안 | 내용 | 평가 |
|---|---|---|
| A (선택) | Radix 동작 + 기존 클래스 | 동작을 직접 짜지 않는다. `data-state`로 퇴장 모션을 CSS만으로 처리한다 |
| B | 네이티브 `<dialog>` + `@starting-style` | 의존성은 없지만 Tabs 키보드 이동을 직접 구현해야 한다 |
| C | shadcn CLI 통째 설치 | 그림자·`dark:`·자체 토큰을 일일이 지워야 한다 |

## 설계

범위는 코드 확인 후 줄였다. Toggle은 이미 `role="switch"`에 `transition`이 있어 Radix Switch로 얻는 것이 거의 없다. 교체하지 않는다.

1. **BottomSheet → `@radix-ui/react-dialog`.** Esc, 포커스 가두기와 복귀, 배경 스크롤 잠금을 얻는다. 열릴 때 아래에서 올라오고 닫힐 때 내려가는 모션을 `data-[state=open|closed]` 클래스로 붙인다. props(`open`, `onClose`, `title`, `children`)는 유지한다.
2. **Tabs → `@radix-ui/react-tabs`.** 좌우 방향키 이동, roving tabindex를 얻는다. 선택 전환에 배경색 전환을 준다. props(`items`, `value`, `onChange`)는 유지한다.
3. **모션 토큰.** `globals.css`에 `--animate-sheet-in`, `--animate-sheet-out`, `--animate-scrim-in`, `--animate-scrim-out`을 기존 `--ease-surface-*`로 추가한다.
4. **눌림 전환.** Button, RadioCard 등에 `active:` 상태와 `transition`을 토큰 값으로 추가한다.

## 검증

각 부품에 대해 Esc 닫기, 포커스 복귀, 방향키 이동, `data-state` 전환 테스트를 먼저 쓴다. 이후 `npx eslint . && npx vitest run && npm run build`를 돌린다.

## 빌더에게 남기는 것

퇴장 애니메이션의 정확한 길이와 이동 거리는 기존 toast(240ms/200ms) 값에 맞춰 정한다.
