const EXIT = /(\d+(?:-\d+)?)번 출구/;

export function exitFromGuidance(guidance: string): string | null {
  return EXIT.exec(guidance)?.[1] ?? null;
}
