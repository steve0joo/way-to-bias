import type { XVerifiedType } from "@/types/contracts";

/**
 * 공식 계정 판단을 돕는 사실 문장. 앱은 계정을 대신 고르지 않고 사실만 보여 준다.
 * 응답에 없는 값("unknown", null)은 문장으로 만들지 않는다.
 */
export function buildSignals(args: {
  handle: string;
  posterHandles: string[];
  venueHandles: string[];
  recentPostCount: number;
  verifiedType: XVerifiedType;
  followers: number | null;
}): string[] {
  const same = (h: string) => norm(h) === norm(args.handle);
  const out: string[] = [];
  if (args.posterHandles.some(same)) out.push("Handle appears on the poster");
  if (args.venueHandles.some(same)) out.push("Listed in this show's venue data");
  if (args.recentPostCount > 0) out.push("Recent posts found by X search");
  const badge = BADGES[args.verifiedType];
  if (badge) out.push(badge);
  if (args.followers !== null) out.push(formatFollowers(args.followers));
  return out;
}

const BADGES: Partial<Record<XVerifiedType, string>> = {
  business: "Gold checkmark (business)",
  government: "Gray checkmark (government)",
  blue: "Blue checkmark",
};

export function formatFollowers(n: number): string {
  if (n === 1) return "1 follower";
  if (n < 1_000) return `${n} followers`;
  if (n < 1_000_000) return `${trim(n / 1_000)}K followers`;
  return `${trim(n / 1_000_000)}M followers`;
}

function trim(v: number): string {
  return (Math.floor(v * 10) / 10).toFixed(1).replace(/\.0$/, "");
}

function norm(h: string): string {
  return h.trim().replace(/^@/, "").toLowerCase();
}
