import { describe, expect, it, vi } from "vitest";
import type { OfficialNotice } from "@/types/contracts";
import { MAX_BODIES, readNoticeBodies } from "./readBodies";

const notice = (n: number): OfficialNotice => ({
  id: `weverse:a:${n}`,
  url: `https://weverse.io/a/notice/${n}`,
  title: "t",
  category: "md",
  quotes: ["q"],
  foundAt: "x",
});

describe("readNoticeBodies", () => {
  it("reads each notice page at once and skips the ones that fail", async () => {
    const read = vi.fn(async (url: string) => {
      if (url.endsWith("/2")) throw new Error("down");
      return { url, text: `body of ${url}` };
    });
    expect(await readNoticeBodies([notice(1), notice(2)], read)).toEqual({ "weverse:a:1": "body of https://weverse.io/a/notice/1" });
  });

  it("reads at most a few pages", async () => {
    const read = vi.fn(async (url: string) => ({ url, text: "b" }));
    await readNoticeBodies(Array.from({ length: 9 }, (_, i) => notice(i)), read);
    expect(read).toHaveBeenCalledTimes(MAX_BODIES);
  });
});
