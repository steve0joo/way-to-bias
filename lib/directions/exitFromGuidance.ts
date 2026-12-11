const EXIT = /(\d+(?:-\d+)?)번 출구/;

/** 도보 안내문에서 출구 번호를 뽑는다. 없으면 null. 정규식: (\d+(?:-\d+)?)번 출구 */
export function exitFromGuidance(guidance: string): string | null {
  return EXIT.exec(guidance)?.[1] ?? null;
}
