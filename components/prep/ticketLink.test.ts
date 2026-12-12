import { describe, expect, it } from "vitest";
import { ALLOWED_NOTICE_HOSTS } from "@/lib/notice/client";
import { checkTicketLink, SUPPORTED_TICKET_SITES, ticketSiteName } from "./ticketLink";

describe("checkTicketLink", () => {
  it("is quiet while the field is empty", () => {
    expect(checkTicketLink("   ")).toEqual({ kind: "empty" });
  });

  it("accepts a supported page as is", () => {
    expect(checkTicketLink(" https://nol.yanolja.com/ticket/products/26013161 ")).toEqual({
      kind: "ok",
      url: "https://nol.yanolja.com/ticket/products/26013161",
    });
  });

  it("adds https when the fan pastes a link without it", () => {
    expect(checkTicketLink("nol.yanolja.com/ticket/products/1")).toEqual({ kind: "ok", url: "https://nol.yanolja.com/ticket/products/1" });
  });

  it("upgrades an http Interpark link, the form Interpark itself shares", () => {
    expect(checkTicketLink("http://ticket.interpark.com/Ticket/Goods/GoodsInfo.asp?GoodsCode=26013161")).toEqual({
      kind: "ok",
      url: "https://ticket.interpark.com/Ticket/Goods/GoodsInfo.asp?GoodsCode=26013161",
    });
  });

  it("says the site isn't supported for other ticket or fan sites", () => {
    expect(checkTicketLink("https://popga.co.kr/popup/12760")).toEqual({ kind: "problem", message: "That link isn't a ticket page I can read. Paste the ticket page from NOL, Interpark or Melon Ticket, or upload the poster." });
  });

  it("asks for the whole link when the text isn't a link", () => {
    expect(checkTicketLink("KSPO DOME")).toEqual({ kind: "problem", message: "Paste the whole ticket page link." });
  });
});

describe("supported ticket sites", () => {
  it("names every host the server accepts", () => {
    for (const host of ALLOWED_NOTICE_HOSTS) expect(ticketSiteName(host)).toBeTruthy();
  });

  it("lists each site once", () => {
    expect(SUPPORTED_TICKET_SITES).toEqual(["NOL Ticket", "Interpark", "Melon Ticket"]);
  });
});
