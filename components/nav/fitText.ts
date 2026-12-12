const ELLIPSIS = "…";

function glyphEm(char: string): number {
  if (/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af\u4e00-\u9fff]/.test(char)) return 1;
  if (char === " ") return 0.3;
  if (/[A-Z0-9]/.test(char)) return 0.68;
  return 0.6;
}

export function fitLabel(text: string, fontSize: number, maxWidth: number): string {
  const widthOf = (s: string) => [...s].reduce((sum, c) => sum + glyphEm(c) * fontSize, 0);
  if (widthOf(text) <= maxWidth) return text;
  const room = maxWidth - widthOf(ELLIPSIS);
  let cut = "";
  for (const char of text) {
    if (widthOf(cut + char) > room) break;
    cut += char;
  }
  return `${cut.trimEnd()}${ELLIPSIS}`;
}

export function fitFontSize(text: string, fontSize: number, maxWidth: number): number {
  const width = [...text].reduce((sum, c) => sum + glyphEm(c) * fontSize, 0);
  return width <= maxWidth ? fontSize : Math.floor((fontSize * maxWidth * 10) / width) / 10;
}
