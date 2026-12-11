const PARENS = /[(（][^)）]*[)）]/g;
const MIDDLE_DOTS = /[·ㆍ・•]/g;
const SEPARATORS = /[·ㆍ・•,/\n]/;
const SUFFIX = /(행|방면|역)$/;

export function stripParens(text: string): string {
  return text.replace(PARENS, "").trim();
}

export function normalizeName(text: string): string {
  let key = text.replace(PARENS, "").replace(/\s+/g, "").replace(MIDDLE_DOTS, "");
  while (SUFFIX.test(key)) {
    const stripped = key.replace(SUFFIX, "");
    if (stripped === "") break;
    key = stripped;
  }
  return key.toLowerCase();
}

export function splitNames(text: string): string[] {
  return text
    .replace(PARENS, "")
    .split(SEPARATORS)
    .map(normalizeName)
    .filter((key) => key !== "");
}
