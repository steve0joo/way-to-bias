const PARENS = /[(（][^)）]*[)）]/g;
const MIDDLE_DOTS = /[·ㆍ・•]/g;
const SEPARATORS = /[·ㆍ・•,/\n]/;
const SUFFIX = /(행|방면|역)$/;

/** 화면에 보여 줄 역 이름: 괄호 부기만 뗀다. "광화문(세종문화회관)" → "광화문" */
export function stripParens(text: string): string {
  return text.replace(PARENS, "").trim();
}

/** 이름 하나를 비교용 키로 바꾼다. 화면에 보여 주는 값이 아니다. */
export function normalizeName(text: string): string {
  let key = text.replace(PARENS, "").replace(/\s+/g, "").replace(MIDDLE_DOTS, "");
  while (SUFFIX.test(key)) {
    const stripped = key.replace(SUFFIX, "");
    if (stripped === "") break;
    key = stripped;
  }
  return key.toLowerCase();
}

/** 표지 글자 한 줄을 이름 키 목록으로 나눈다. 빈 키는 버린다. */
export function splitNames(text: string): string[] {
  return text
    .replace(PARENS, "")
    .split(SEPARATORS)
    .map(normalizeName)
    .filter((key) => key !== "");
}
