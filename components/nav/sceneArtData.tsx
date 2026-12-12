import type { ReactNode } from "react";
import { fitFontSize } from "./fitText";

export type ArtKind = "entrance" | "gate" | "platform" | "board" | "ride" | "exit" | "transfer" | "busStop" | "busBoard" | "busRide";

export type ArtSlots = { lineId?: string; fromLineId?: string; exitNo?: string; buses: string[]; strip?: ReactNode };

export const ART_VIEW_BOX: Record<ArtKind, string> = {
  entrance: "0 0 366 340",
  gate: "0 0 366 345",
  platform: "0 0 366 196",
  board: "0 0 366 245",
  ride: "0 0 366 345",
  exit: "0 0 366 345",
  transfer: "0 0 366 345",
  busStop: "0 0 366 340",
  busBoard: "0 0 366 276",
  busRide: "0 0 366 345",
};

export const ART: Record<ArtKind, (s: ArtSlots) => ReactNode> = {
  entrance: (s) => (
    <>
  <g className="fill-art-papaya-deep">
    <rect x="-8" y="86" width="74" height="190" rx="6"/><rect x="78" y="36" width="66" height="240" rx="6"/>
    <rect x="234" y="58" width="66" height="220" rx="6"/><rect x="308" y="110" width="70" height="170" rx="6"/>
  </g>
  <rect x="4" y="100" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="100" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="100" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="100" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="4" y="119" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="119" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="119" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="119" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="4" y="138" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="138" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="138" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="138" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="4" y="157" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="157" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="157" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="157" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="4" y="176" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="176" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="176" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="176" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="4" y="195" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="195" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="195" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="195" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="4" y="214" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="214" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="214" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="214" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="4" y="233" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="233" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="233" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="233" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="92" y="50" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="107" y="50" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="122" y="50" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="92" y="69" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="107" y="69" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="122" y="69" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="92" y="88" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="107" y="88" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="122" y="88" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="92" y="107" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="107" y="107" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="122" y="107" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="92" y="126" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="107" y="126" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="122" y="126" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="92" y="145" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="107" y="145" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="122" y="145" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="92" y="164" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="107" y="164" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="122" y="164" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="92" y="183" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="107" y="183" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="122" y="183" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="92" y="202" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="107" y="202" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="122" y="202" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="92" y="221" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="107" y="221" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="122" y="221" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="246" y="72" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="261" y="72" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="276" y="72" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="246" y="91" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="261" y="91" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="276" y="91" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="246" y="110" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="261" y="110" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="276" y="110" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="246" y="129" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="261" y="129" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="276" y="129" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="246" y="148" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="261" y="148" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="276" y="148" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="246" y="167" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="261" y="167" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="276" y="167" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="246" y="186" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="261" y="186" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="276" y="186" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="246" y="205" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="261" y="205" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="276" y="205" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="246" y="224" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="261" y="224" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="276" y="224" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="320" y="124" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="335" y="124" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="350" y="124" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="320" y="143" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="335" y="143" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="350" y="143" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="320" y="162" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="335" y="162" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="350" y="162" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="320" y="181" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="335" y="181" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="350" y="181" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="320" y="200" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="335" y="200" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="350" y="200" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="320" y="219" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="335" y="219" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="350" y="219" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="320" y="238" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="335" y="238" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="350" y="238" width="8" height="10" rx="2" className="fill-art-papaya-pale"/>
  <rect y="256" width="366" height="84" className="fill-primary"/>
  <path d="M0 290H366M104 256L30 340M262 256L336 340" strokeWidth="2" className="stroke-art-ink-soft"/>
  <rect x="9" y="206" width="6" height="56" className="fill-band-aubergine"/>
  <circle cx="-6" cy="204" r="16" className="fill-art-ink-soft"/><circle cx="30" cy="204" r="17" className="fill-art-ink-soft"/><circle cx="12" cy="186" r="28" className="fill-art-ink-soft"/>
  <circle cx="20" cy="178" r="10" className="fill-art-ink-softer"/>
  <rect x="120" y="122" width="126" height="30" className="fill-art-aubergine-mid"/>
  <path d="M96 270H270L246 150H120Z" className="fill-band-aubergine"/>
  <path d="M118.6 157.2H247.4" strokeWidth="1.85" className="stroke-art-aubergine-soft"/><path d="M116.3 168.5H249.7" strokeWidth="2.10" className="stroke-art-aubergine-soft"/><path d="M113.6 181.9H252.4" strokeWidth="2.35" className="stroke-art-aubergine-soft"/><path d="M110.6 197.1H255.4" strokeWidth="2.60" className="stroke-art-aubergine-soft"/><path d="M107.3 213.6H258.7" strokeWidth="2.85" className="stroke-art-aubergine-soft"/><path d="M103.7 231.4H262.3" strokeWidth="3.10" className="stroke-art-aubergine-soft"/><path d="M100.0 250.2H266.0" strokeWidth="3.35" className="stroke-art-aubergine-soft"/><path d="M96.0 270.0H270.0" strokeWidth="3.60" className="stroke-art-aubergine-soft"/>
  <path d="M96 268H270" strokeWidth="4" className="stroke-band-accent"/>
  <path d="M183 266V154" strokeWidth="3" opacity="0.85" strokeLinecap="round" className="stroke-surface"/>
  <path d="M84 108L120 124V150L96 270H84Z" opacity="0.42" className="fill-surface"/>
  <path d="M282 108L246 124V150L270 270H282Z" opacity="0.42" className="fill-surface"/>
  <path d="M72 108H294L246 124H120Z" className="fill-art-ink-soft"/>
  <rect x="80" y="104" width="8" height="166" className="fill-primary"/><rect x="278" y="104" width="8" height="166" className="fill-primary"/>
  <rect x="64" y="82" width="238" height="26" rx="10" className="fill-primary"/>
  <rect x="78" y="98" width="210" height="4" rx="2" className="fill-(--line)"/>
  <circle cx="183" cy="222" r="19" className="fill-surface"/>
  <path d="M174 214l9 8 9-8M174 225l9 8 9-8" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="stroke-primary"/>
  <rect x="326" y="150" width="5" height="112" className="fill-primary"/>
  <rect x="308" y="104" width="41" height="54" rx="10" className="fill-primary"/>
{s.lineId && (<><circle cx="328.5" cy="121" r="9.5" className="fill-(--line)"/><text x="328.5" y="125" textAnchor="middle" fontSize={fitFontSize(s.lineId, 11, 16)} fontWeight="700" className="fill-surface">{s.lineId}</text></>)}
{s.exitNo && (<><rect x="318" y="135" width="21" height="16" rx="4" className="fill-band-accent"/><text x="328.5" y="147.5" textAnchor="middle" fontSize={fitFontSize(s.exitNo, 12, 19)} fontWeight="800" className="fill-primary">{s.exitNo}</text></>)}
  <g transform="translate(64 330) scale(0.95)">
    <rect x="-14" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="2" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="-17" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="1" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="-28" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="16" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="-20" y="-90" width="40" height="52" rx="15" className="fill-surface"/>
    <rect x="17" y="-106" width="4" height="30" rx="2" className="fill-band-aubergine"/>
    <circle cx="19" cy="-110" r="7" strokeWidth="2.5" className="fill-band-accent stroke-band-aubergine"/>
    <rect x="-15" y="-84" width="30" height="38" rx="10" className="fill-band-accent"/>
    <rect x="-9" y="-64" width="18" height="11" rx="4" className="fill-art-accent-deep"/>
    <path d="M-6 -84v-3a6 6 0 0 1 12 0v3" fill="none" strokeWidth="3" className="stroke-art-accent-deep"/>
    <circle cx="0" cy="-104" r="13" className="fill-band-aubergine"/>
  </g>
    </>
  ),
  gate: () => (
    <>
  <rect y="36" width="366" height="10" className="fill-(--line)"/>
  <rect x="24" y="66" width="84" height="100" rx="8" className="fill-art-candy-deep"/><rect x="30" y="72" width="72" height="88" rx="5" className="fill-art-candy-pale"/>
  <rect x="258" y="66" width="84" height="100" rx="8" className="fill-art-candy-deep"/><rect x="264" y="72" width="72" height="88" rx="5" className="fill-art-candy-pale"/>
  <rect x="134" y="66" width="98" height="44" rx="8" className="fill-primary"/>
  <rect x="144" y="78" width="58" height="5" rx="2.5" className="fill-band-accent"/><rect x="144" y="91" width="78" height="5" rx="2.5" opacity="0.5" className="fill-band-accent"/>
  <rect y="236" width="366" height="109" className="fill-primary"/>
  <path d="M0 266H366M0 302H366M92 236L20 345M274 236L346 345" strokeWidth="2" className="stroke-art-ink-soft"/>
  <g opacity="0.78" className="fill-surface">
    <rect x="66" y="214" width="27" height="46" rx="8"/><rect x="94" y="214" width="26" height="46" rx="8"/>
    <rect x="156" y="214" width="8" height="46" rx="4"/><rect x="202" y="214" width="8" height="46" rx="4"/>
    <rect x="246" y="214" width="27" height="46" rx="8"/><rect x="274" y="214" width="26" height="46" rx="8"/>
  </g>
  <rect x="30" y="156" width="36" height="146" rx="12" className="fill-band-aubergine"/><path d="M30 188v-20a12 12 0 0 1 12-12h12a12 12 0 0 1 12 12v20Z" className="fill-art-aubergine-mid"/><circle cx="48" cy="172" r="9" className="fill-band-accent"/><circle cx="48" cy="172" r="3.5" className="fill-band-aubergine"/><rect x="37" y="196" width="22" height="22" rx="6" className="fill-mark-no"/><path d="M43 202l10 10M53 202l-10 10" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-surface"/><rect x="120" y="156" width="36" height="146" rx="12" className="fill-band-aubergine"/><path d="M120 188v-20a12 12 0 0 1 12-12h12a12 12 0 0 1 12 12v20Z" className="fill-art-aubergine-mid"/><circle cx="138" cy="172" r="9" className="fill-band-accent"/><circle cx="138" cy="172" r="3.5" className="fill-band-aubergine"/><rect x="127" y="196" width="22" height="22" rx="6" className="fill-mark-yes"/><path d="M138 213v-11M133 206l5-5 5 5" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="stroke-surface"/><rect x="210" y="156" width="36" height="146" rx="12" className="fill-band-aubergine"/><path d="M210 188v-20a12 12 0 0 1 12-12h12a12 12 0 0 1 12 12v20Z" className="fill-art-aubergine-mid"/><circle cx="228" cy="172" r="9" className="fill-band-accent"/><circle cx="228" cy="172" r="3.5" className="fill-band-aubergine"/><rect x="217" y="196" width="22" height="22" rx="6" className="fill-mark-yes"/><path d="M228 213v-11M223 206l5-5 5 5" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="stroke-surface"/><rect x="300" y="156" width="36" height="146" rx="12" className="fill-band-aubergine"/><path d="M300 188v-20a12 12 0 0 1 12-12h12a12 12 0 0 1 12 12v20Z" className="fill-art-aubergine-mid"/><circle cx="318" cy="172" r="9" className="fill-band-accent"/><circle cx="318" cy="172" r="3.5" className="fill-band-aubergine"/><rect x="307" y="196" width="22" height="22" rx="6" className="fill-mark-no"/><path d="M313 202l10 10M323 202l-10 10" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-surface"/>
  <g transform="translate(180 334) scale(1.0)">
    <rect x="-14" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="2" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="-17" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="1" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="-28" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="-20" y="-90" width="40" height="52" rx="15" className="fill-surface"/>
    <rect x="17" y="-106" width="4" height="30" rx="2" className="fill-band-aubergine"/>
    <circle cx="19" cy="-110" r="7" strokeWidth="2.5" className="fill-band-accent stroke-band-aubergine"/>
    <rect x="-15" y="-84" width="30" height="38" rx="10" className="fill-band-accent"/>
    <rect x="-9" y="-64" width="18" height="11" rx="4" className="fill-art-accent-deep"/>
    <path d="M-6 -84v-3a6 6 0 0 1 12 0v3" fill="none" strokeWidth="3" className="stroke-art-accent-deep"/>
    <circle cx="0" cy="-104" r="13" className="fill-band-aubergine"/>
  </g>
  <path d="M200 254L221 190" strokeWidth="12" strokeLinecap="round" className="stroke-surface"/>
  <g transform="rotate(-14 228 168)">
    <rect x="213" y="158" width="30" height="20" rx="4.5" className="fill-surface"/>
    <path d="M213 165v-2.500a4.500 4.500 0 0 1 4.500-4.500h21a4.500 4.500 0 0 1 4.500 4.500v2.500Z" className="fill-band-accent"/>
  </g>
    </>
  ),
  platform: () => (
    <>
  <rect y="30" width="366" height="120" className="fill-band-aubergine"/>
  <g opacity="0.07" className="fill-surface"><path d="M20 30h34L14 150h-34Z"/><path d="M236 30h22l-40 120h-22Z"/><path d="M330 30h20l-40 120h-20Z"/></g>
  <rect y="8" width="366" height="22" className="fill-surface"/><rect y="8" width="366" height="6" className="fill-(--line)"/>
  <g fill="none" className="stroke-surface">
    <path d="M40 30V150M150 30V150M216 30V150M326 30V150" strokeWidth="5"/>
    <path d="M95 30V150M271 30V150" strokeWidth="2"/>
    <path d="M0 98H40M150 98H216M326 98H366" strokeWidth="3"/>
  </g>
  <rect x="162" y="44" width="42" height="40" rx="4" className="fill-surface"/>
  <path d="M168 60h30" strokeWidth="3" strokeLinecap="round" className="stroke-(--line)"/>
  <g strokeWidth="1.5" className="fill-surface stroke-(--line)"><circle cx="168" cy="60" r="2.5"/><circle cx="183" cy="60" r="2.5"/><circle cx="198" cy="60" r="2.5"/></g>
  <rect x="168" y="70" width="30" height="3" rx="1.5" className="fill-art-steel-pale"/><rect x="168" y="76" width="20" height="3" rx="1.5" className="fill-art-steel-pale"/>
  <g className="fill-band-accent"><circle cx="67.500" cy="92" r="5"/><circle cx="122.500" cy="92" r="5"/><circle cx="243.500" cy="92" r="5"/><circle cx="298.500" cy="92" r="5"/></g>
  <rect y="150" width="366" height="46" className="fill-primary"/>
  <rect y="153" width="366" height="10" className="fill-band-accent"/><circle cx="6" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="18" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="30" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="42" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="54" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="66" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="78" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="90" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="102" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="114" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="126" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="138" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="150" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="162" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="174" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="186" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="198" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="210" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="222" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="234" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="246" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="258" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="270" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="282" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="294" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="306" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="318" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="330" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="342" cy="158" r="1.6" className="fill-art-accent-deep"/><circle cx="354" cy="158" r="1.6" className="fill-art-accent-deep"/>
  <g fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="stroke-surface">
    <path d="M95 190V174M88 181l7-7 7 7"/><path d="M48 172v18M142 172v18"/>
  </g>
    </>
  ),
  board: () => (
    <>
  <rect y="28" width="366" height="170" className="fill-art-steel-paler"/>
  <rect y="142" width="366" height="12" className="fill-(--line)"/>
  <rect x="12" y="50" width="78" height="66" rx="10" className="fill-art-accent-pale"/><rect x="276" y="50" width="78" height="66" rx="10" className="fill-art-accent-pale"/>
  <g fill="none" strokeWidth="2.5" className="stroke-art-steel">
    <path d="M12 62H90M276 62H354"/><circle cx="32" cy="73" r="5"/><circle cx="51" cy="73" r="5"/><circle cx="70" cy="73" r="5"/>
    <circle cx="296" cy="73" r="5"/><circle cx="315" cy="73" r="5"/><circle cx="334" cy="73" r="5"/>
  </g>
  <rect x="118" y="34" width="130" height="164" className="fill-art-accent-pale"/>
  <rect x="150" y="52" width="66" height="124" className="fill-art-steel-paler"/>
  <rect x="156" y="60" width="24" height="56" rx="5" className="fill-band-aubergine"/><rect x="186" y="60" width="24" height="56" rx="5" className="fill-band-aubergine"/>
  <path d="M183 52V176" strokeWidth="2" className="stroke-art-steel"/>
  <rect x="118" y="126" width="30" height="50" rx="7" className="fill-(--line)"/><rect x="218" y="126" width="30" height="50" rx="7" className="fill-(--line)"/>
  <rect x="118" y="160" width="34" height="16" rx="6" className="fill-(--line-deep)"/><rect x="214" y="160" width="34" height="16" rx="6" className="fill-(--line-deep)"/>
  <rect x="118" y="176" width="130" height="22" className="fill-art-steel-pale"/>
  <g fill="none" strokeWidth="2.5" className="stroke-art-steel">
    <path d="M118 46H248"/><path d="M134 46v8M232 46v8"/><circle cx="134" cy="59" r="5"/><circle cx="232" cy="59" r="5"/>
  </g>
  <rect x="96" y="34" width="22" height="164" className="fill-art-steel-pale"/><rect x="248" y="34" width="22" height="164" className="fill-art-steel-pale"/>
  <rect x="101" y="50" width="12" height="60" rx="4" className="fill-band-aubergine"/><rect x="253" y="50" width="12" height="60" rx="4" className="fill-band-aubergine"/>
  <rect x="84" y="34" width="20" height="164" opacity="0.55" className="fill-surface"/><rect x="262" y="34" width="20" height="164" opacity="0.55" className="fill-surface"/>
  <path d="M84 30V198M104 30V198M262 30V198M282 30V198" strokeWidth="4" className="stroke-surface"/>
  <rect y="6" width="366" height="22" className="fill-surface"/><rect y="6" width="366" height="6" className="fill-(--line)"/>
  <rect y="198" width="366" height="47" className="fill-primary"/>
  <rect y="198" width="366" height="10" className="fill-band-accent"/><circle cx="6" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="18" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="30" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="42" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="54" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="66" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="78" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="90" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="102" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="114" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="126" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="138" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="150" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="162" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="174" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="186" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="198" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="210" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="222" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="234" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="246" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="258" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="270" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="282" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="294" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="306" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="318" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="330" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="342" cy="203" r="1.6" className="fill-art-accent-deep"/><circle cx="354" cy="203" r="1.6" className="fill-art-accent-deep"/>
  <g transform="translate(176 241) scale(0.95)">
    <rect x="-14" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="2" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="-17" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="1" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="-28" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="16" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="-20" y="-90" width="40" height="52" rx="15" className="fill-surface"/>
    <rect x="17" y="-106" width="4" height="30" rx="2" className="fill-band-aubergine"/>
    <circle cx="19" cy="-110" r="7" strokeWidth="2.5" className="fill-band-accent stroke-band-aubergine"/>
    <rect x="-15" y="-84" width="30" height="38" rx="10" className="fill-band-accent"/>
    <rect x="-9" y="-64" width="18" height="11" rx="4" className="fill-art-accent-deep"/>
    <path d="M-6 -84v-3a6 6 0 0 1 12 0v3" fill="none" strokeWidth="3" className="stroke-art-accent-deep"/>
    <circle cx="0" cy="-104" r="13" className="fill-band-aubergine"/>
  </g>
    </>
  ),
  ride: (s) => (
    <>
  <path d="M0 345V24a24 24 0 0 1 24-24h318a24 24 0 0 1 24 24v321Z" className="fill-surface"/>
  <rect x="14" y="14" width="338" height="86" rx="16" className="fill-band-tint"/>
{s.strip}
  <rect x="10" y="152" width="92" height="70" rx="12" className="fill-band-aubergine"/><rect x="264" y="152" width="92" height="70" rx="12" className="fill-band-aubergine"/>
  <g strokeWidth="3" strokeLinecap="round">
    <path d="M20 172h30M56 196h34M274 170h34M300 192h28" className="stroke-band-accent"/>
    <path d="M24 210h20M280 210h18" opacity="0.5" className="stroke-surface"/>
  </g>
  <path d="M0 116H104M262 116H366" strokeWidth="4" className="stroke-art-steel"/>
  <rect x="21.5" y="116" width="5" height="15" className="fill-band-aubergine"/><circle cx="24" cy="138" r="7.5" fill="none" strokeWidth="3.5" className="stroke-band-aubergine"/><rect x="53.5" y="116" width="5" height="15" className="fill-band-aubergine"/><circle cx="56" cy="138" r="7.5" fill="none" strokeWidth="3.5" className="stroke-band-aubergine"/><rect x="85.5" y="116" width="5" height="15" className="fill-band-aubergine"/><circle cx="88" cy="138" r="7.5" fill="none" strokeWidth="3.5" className="stroke-band-aubergine"/><rect x="275.5" y="116" width="5" height="15" className="fill-band-aubergine"/><circle cx="278" cy="138" r="7.5" fill="none" strokeWidth="3.5" className="stroke-band-aubergine"/><rect x="307.5" y="116" width="5" height="15" className="fill-band-aubergine"/><circle cx="310" cy="138" r="7.5" fill="none" strokeWidth="3.5" className="stroke-band-aubergine"/><rect x="339.5" y="116" width="5" height="15" className="fill-band-aubergine"/><circle cx="342" cy="138" r="7.5" fill="none" strokeWidth="3.5" className="stroke-band-aubergine"/>
  <rect x="113" y="110" width="140" height="190" rx="6" strokeWidth="3" className="fill-art-steel-paler stroke-art-steel"/>
  <path d="M183 110V300" strokeWidth="2.500" className="stroke-art-steel"/>
  <rect x="123" y="124" width="50" height="88" rx="10" className="fill-band-aubergine"/><rect x="193" y="124" width="50" height="88" rx="10" className="fill-band-aubergine"/>
  <g strokeWidth="3" strokeLinecap="round">
    <path d="M129 150h22M146 176h20M199 142h18M214 168h24" className="stroke-band-accent"/>
    <path d="M133 196h14M200 190h16" opacity="0.5" className="stroke-surface"/>
  </g>
  <circle cx="148" cy="238" r="7" className="fill-band-accent"/><circle cx="218" cy="238" r="7" className="fill-band-accent"/>
  <path d="M106 110V236M260 110V236" strokeWidth="4" className="stroke-art-steel"/>
  <rect x="-10" y="236" width="114" height="44" rx="12" className="fill-(--line)"/><rect x="262" y="236" width="114" height="44" rx="12" className="fill-(--line)"/>
  <rect x="-10" y="268" width="118" height="22" rx="8" className="fill-(--line-deep)"/><rect x="258" y="268" width="118" height="22" rx="8" className="fill-(--line-deep)"/>
  <rect x="103" y="226" width="6" height="74" rx="3" className="fill-art-steel"/><rect x="257" y="226" width="6" height="74" rx="3" className="fill-art-steel"/>
  <rect y="300" width="366" height="45" className="fill-primary"/>
  <rect x="113" y="297" width="140" height="6" className="fill-band-accent"/>
  <g transform="translate(183 338) scale(1.05)">
    <rect x="-14" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="2" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="-17" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="1" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="-28" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="16" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="-20" y="-90" width="40" height="52" rx="15" className="fill-surface"/>
    <rect x="17" y="-106" width="4" height="30" rx="2" className="fill-band-aubergine"/>
    <circle cx="19" cy="-110" r="7" strokeWidth="2.5" className="fill-band-accent stroke-band-aubergine"/>
    <rect x="-15" y="-84" width="30" height="38" rx="10" className="fill-band-accent"/>
    <rect x="-9" y="-64" width="18" height="11" rx="4" className="fill-art-accent-deep"/>
    <path d="M-6 -84v-3a6 6 0 0 1 12 0v3" fill="none" strokeWidth="3" className="stroke-art-accent-deep"/>
    <circle cx="0" cy="-104" r="13" className="fill-band-aubergine"/>
  </g>
    </>
  ),
  exit: (s) => (
    <>
  <path d="M0 0H366L250 26H116Z" className="fill-art-candy-deeper"/>
  <path d="M0 0L116 26V96L36 300H0Z" className="fill-art-candy-deep"/><path d="M366 0L250 26V96L330 300H366Z" className="fill-art-candy-deep"/>
  <path d="M0 122L116 74V82L0 138Z" className="fill-(--line)"/><path d="M366 122L250 74V82L366 138Z" className="fill-(--line)"/>
  <rect x="116" y="26" width="134" height="70" className="fill-surface"/>
  <circle cx="186" cy="46" r="8" className="fill-band-accent"/>
  <rect x="126" y="50" width="34" height="46" rx="3" className="fill-art-steel-pale"/>
  <g className="fill-surface"><rect x="132" y="58" width="6" height="8" rx="1.5"/><rect x="146" y="58" width="6" height="8" rx="1.5"/><rect x="132" y="74" width="6" height="8" rx="1.5"/><rect x="146" y="74" width="6" height="8" rx="1.5"/></g>
  <rect x="224" y="74" width="4" height="22" className="fill-band-aubergine"/><circle cx="226" cy="68" r="15" className="fill-art-ink-soft"/><circle cx="231" cy="62" r="6" className="fill-art-ink-softer"/>
  <path d="M36 300H330L250 96H116Z" className="fill-art-steel-palest"/>
  <path d="M113.2 103.1H252.8" strokeWidth="1.60" className="stroke-art-steel-soft"/><path d="M108.6 114.8H257.4" strokeWidth="1.80" className="stroke-art-steel-soft"/><path d="M103.0 129.1H263.0" strokeWidth="2.00" className="stroke-art-steel-soft"/><path d="M96.6 145.5H269.4" strokeWidth="2.20" className="stroke-art-steel-soft"/><path d="M89.5 163.6H276.5" strokeWidth="2.40" className="stroke-art-steel-soft"/><path d="M81.8 183.3H284.2" strokeWidth="2.60" className="stroke-art-steel-soft"/><path d="M73.5 204.3H292.5" strokeWidth="2.80" className="stroke-art-steel-soft"/><path d="M64.8 226.6H301.2" strokeWidth="3.00" className="stroke-art-steel-soft"/><path d="M55.6 250.0H310.4" strokeWidth="3.20" className="stroke-art-steel-soft"/><path d="M46.0 274.5H320.0" strokeWidth="3.40" className="stroke-art-steel-soft"/><path d="M36.0 300.0H330.0" strokeWidth="3.60" className="stroke-art-steel-soft"/>
  <path d="M183 292V92" strokeWidth="4" strokeLinecap="round" className="stroke-primary"/>
  <path d="M50 252L121 72M316 252L245 72" strokeWidth="5" strokeLinecap="round" className="stroke-primary"/>
  <path d="M50 252v24M316 252v24M86 161l-10-4M280 161l10-4" strokeWidth="4" strokeLinecap="round" className="stroke-primary"/>
{s.exitNo && (<><circle cx="308" cy="170" r="18" className="fill-band-accent"/><text x="308" y="178" textAnchor="middle" fontSize={fitFontSize(s.exitNo, 22, 32)} fontWeight="800" className="fill-primary">{s.exitNo}</text></>)}
  <circle cx="238" cy="222" r="19" className="fill-primary"/>
  <path d="M229 219l9-8 9 8M229 230l9-8 9 8" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="stroke-surface"/>
  <rect y="300" width="366" height="45" className="fill-primary"/>
  <rect y="300" width="366" height="10" className="fill-band-accent"/><circle cx="6" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="18" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="30" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="42" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="54" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="66" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="78" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="90" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="102" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="114" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="126" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="138" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="150" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="162" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="174" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="186" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="198" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="210" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="222" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="234" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="246" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="258" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="270" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="282" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="294" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="306" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="318" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="330" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="342" cy="305" r="1.6" className="fill-art-accent-deep"/><circle cx="354" cy="305" r="1.6" className="fill-art-accent-deep"/>
  <g transform="translate(112 326) scale(0.95)">
    <rect x="-14" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="2" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="-17" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="1" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="-28" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="16" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="-20" y="-90" width="40" height="52" rx="15" className="fill-surface"/>
    <rect x="17" y="-106" width="4" height="30" rx="2" className="fill-band-aubergine"/>
    <circle cx="19" cy="-110" r="7" strokeWidth="2.5" className="fill-band-accent stroke-band-aubergine"/>
    <rect x="-15" y="-84" width="30" height="38" rx="10" className="fill-band-accent"/>
    <rect x="-9" y="-64" width="18" height="11" rx="4" className="fill-art-accent-deep"/>
    <path d="M-6 -84v-3a6 6 0 0 1 12 0v3" fill="none" strokeWidth="3" className="stroke-art-accent-deep"/>
    <circle cx="0" cy="-104" r="13" className="fill-band-aubergine"/>
  </g>
    </>
  ),
  transfer: (s) => (
    <>
  <path d="M0 0H366L262 60H104Z" className="fill-art-candy-deeper"/>
  <path d="M0 0L104 60V200L0 300Z" className="fill-art-candy-deep"/><path d="M366 0L262 60V200L366 300Z" className="fill-art-candy-deep"/>
  <rect x="104" y="60" width="158" height="140" className="fill-art-candy-pale"/>
  <path d="M0 150L104 122V132L0 166Z" className="fill-(--line-from)"/>
  <path d="M366 150L262 122V132L366 166Z" className="fill-(--line)"/>
  <rect x="104" y="122" width="158" height="10" className="fill-(--line)"/>
  <rect x="124" y="72" width="118" height="38" rx="12" className="fill-primary"/>
{s.fromLineId && (<><circle cx="148" cy="91" r="12" className="fill-(--line-from)"/><text x="148" y="95.6" textAnchor="middle" fontSize={fitFontSize(s.fromLineId, 13.8, 20)} fontWeight="700" className="fill-surface">{s.fromLineId}</text></>)}
  <path d="M168 91h26M186 83l8 8-8 8" fill="none" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" className="stroke-surface"/>
{s.lineId && (<><circle cx="218" cy="91" r="12" className="fill-(--line)"/><text x="218" y="95.6" textAnchor="middle" fontSize={fitFontSize(s.lineId, 13.8, 20)} fontWeight="700" className="fill-surface">{s.lineId}</text></>)}
  <rect x="150" y="146" width="66" height="54" rx="6" className="fill-art-candy-deeper"/>
  <path d="M0 300L104 200H262L366 300V345H0Z" className="fill-primary"/>
  <path d="M0 300L104 200M366 300L262 200" strokeWidth="4" className="stroke-band-accent"/>
  <path d="M150 345L178 200H188L216 345Z" className="fill-(--line)"/>
  <g fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="stroke-surface">
    <path d="M170 306l13-12 13 12"/><path d="M174 262l9-9 9 9"/><path d="M177 228l6-6 6 6"/>
  </g>
  <g transform="translate(92 336) scale(0.95)">
    <rect x="-14" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="2" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="-17" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="1" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="-28" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="16" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="-20" y="-90" width="40" height="52" rx="15" className="fill-surface"/>
    <rect x="17" y="-106" width="4" height="30" rx="2" className="fill-band-aubergine"/>
    <circle cx="19" cy="-110" r="7" strokeWidth="2.5" className="fill-band-accent stroke-band-aubergine"/>
    <rect x="-15" y="-84" width="30" height="38" rx="10" className="fill-band-accent"/>
    <rect x="-9" y="-64" width="18" height="11" rx="4" className="fill-art-accent-deep"/>
    <path d="M-6 -84v-3a6 6 0 0 1 12 0v3" fill="none" strokeWidth="3" className="stroke-art-accent-deep"/>
    <circle cx="0" cy="-104" r="13" className="fill-band-aubergine"/>
  </g>
    </>
  ),
  busStop: (s) => (
    <>
  <g className="fill-art-papaya-deep"><rect x="-8" y="96" width="74" height="180" rx="6"/><rect x="96" y="56" width="70" height="220" rx="6"/><rect x="186" y="84" width="60" height="190" rx="6"/></g>
  <rect x="4" y="110" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="110" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="110" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="110" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="4" y="129" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="129" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="129" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="129" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="4" y="148" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="148" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="148" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="148" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="4" y="167" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="167" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="167" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="167" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="4" y="186" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="186" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="186" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="186" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="4" y="205" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="205" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="205" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="205" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="4" y="224" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="19" y="224" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="34" y="224" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="49" y="224" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="110" y="70" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="125" y="70" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="140" y="70" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="110" y="89" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="125" y="89" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="140" y="89" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="110" y="108" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="125" y="108" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="140" y="108" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="110" y="127" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="125" y="127" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="140" y="127" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="110" y="146" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="125" y="146" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="140" y="146" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="110" y="165" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="125" y="165" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="140" y="165" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="110" y="184" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="125" y="184" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="140" y="184" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="110" y="203" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="125" y="203" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="140" y="203" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="110" y="222" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="125" y="222" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="140" y="222" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="198" y="98" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="213" y="98" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="228" y="98" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="198" y="117" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="213" y="117" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="228" y="117" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="198" y="136" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="213" y="136" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="228" y="136" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="198" y="155" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="213" y="155" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="228" y="155" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="198" y="174" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="213" y="174" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="228" y="174" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="198" y="193" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="213" y="193" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="228" y="193" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="198" y="212" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="213" y="212" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="228" y="212" width="8" height="10" rx="2" className="fill-art-papaya-pale"/>
  <rect y="256" width="366" height="84" className="fill-primary"/>
  <path d="M0 300H366" strokeWidth="2" className="stroke-art-ink-soft"/>
  <rect y="256" width="366" height="8" className="fill-band-accent"/>
  <rect x="46" y="146" width="180" height="94" opacity="0.42" className="fill-surface"/>
  <rect x="150" y="158" width="62" height="56" rx="6" className="fill-surface"/>
  <path d="M160 174h42M160 186h30M160 198h36" strokeWidth="4" strokeLinecap="round" className="stroke-art-steel-pale"/>
  <rect x="28" y="128" width="216" height="18" rx="9" className="fill-band-aubergine"/>
  <rect x="40" y="146" width="6" height="114" className="fill-band-aubergine"/><rect x="226" y="146" width="6" height="114" className="fill-band-aubergine"/>
  <rect x="60" y="222" width="120" height="10" rx="5" className="fill-band-aubergine"/><rect x="72" y="232" width="5" height="26" className="fill-band-aubergine"/><rect x="163" y="232" width="5" height="26" className="fill-band-aubergine"/>
  <rect x="292" y="150" width="6" height="110" className="fill-primary"/>
  <rect x="260" y="60" width="70" height="95" rx="12" className="fill-primary"/>
  <rect x="279" y="70" width="32" height="20" rx="6" className="fill-surface"/>
  <rect x="283" y="74" width="24" height="7" rx="2" className="fill-primary"/>
  <circle cx="286" cy="91" r="3" className="fill-surface"/><circle cx="304" cy="91" r="3" className="fill-surface"/>
{s.buses.slice(0, 2).map((bus, i) => (<g key={bus} transform={`translate(0 ${i * 24})`}><rect x="270" y="102" width="50" height="19" rx="6" className="fill-band-accent"/><text x="295" y="116" textAnchor="middle" fontSize={fitFontSize(bus, 13, 46)} fontWeight="800" className="fill-primary">{bus}</text></g>))}
  <g transform="translate(118 330) scale(0.95)">
    <rect x="-14" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="2" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="-17" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="1" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="-28" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="16" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="-20" y="-90" width="40" height="52" rx="15" className="fill-surface"/>
    <rect x="17" y="-106" width="4" height="30" rx="2" className="fill-band-aubergine"/>
    <circle cx="19" cy="-110" r="7" strokeWidth="2.5" className="fill-band-accent stroke-band-aubergine"/>
    <rect x="-15" y="-84" width="30" height="38" rx="10" className="fill-band-accent"/>
    <rect x="-9" y="-64" width="18" height="11" rx="4" className="fill-art-accent-deep"/>
    <path d="M-6 -84v-3a6 6 0 0 1 12 0v3" fill="none" strokeWidth="3" className="stroke-art-accent-deep"/>
    <circle cx="0" cy="-104" r="13" className="fill-band-aubergine"/>
  </g>
    </>
  ),
  busBoard: (s) => (
    <>
  <g className="fill-art-papaya-deep"><rect x="-8" y="70" width="64" height="170" rx="6"/><rect x="306" y="56" width="70" height="180" rx="6"/></g>
  <rect x="2" y="84" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="17" y="84" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="32" y="84" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="2" y="103" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="17" y="103" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="32" y="103" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="2" y="122" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="17" y="122" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="32" y="122" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="2" y="141" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="17" y="141" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="32" y="141" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="2" y="160" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="17" y="160" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="32" y="160" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="318" y="70" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="333" y="70" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="348" y="70" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="318" y="89" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="333" y="89" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="348" y="89" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="318" y="108" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="333" y="108" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="348" y="108" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="318" y="127" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="333" y="127" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="348" y="127" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="318" y="146" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="333" y="146" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="348" y="146" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="318" y="165" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="333" y="165" width="8" height="10" rx="2" className="fill-art-papaya-pale"/><rect x="348" y="165" width="8" height="10" rx="2" className="fill-art-papaya-pale"/>
  <rect y="226" width="366" height="50" className="fill-primary"/>
  <path d="M0 250H366" strokeWidth="2" className="stroke-art-ink-soft"/>
  <rect x="110" y="60" width="120" height="16" rx="6" className="fill-art-aubergine-mid"/>
  <rect x="18" y="70" width="330" height="140" rx="24" className="fill-band-aubergine"/>
  <rect x="18" y="170" width="330" height="6" className="fill-band-accent"/>
  <g className="fill-art-steel-paler"><rect x="34" y="86" width="44" height="50" rx="8"/><rect x="84" y="86" width="44" height="50" rx="8"/><rect x="184" y="86" width="58" height="50" rx="8"/><rect x="298" y="86" width="38" height="58" rx="10"/></g>
  <path d="M213 86V100" strokeWidth="3" className="stroke-art-steel"/>
  <circle cx="213" cy="113" r="14" className="fill-mark-no"/>
  <text x="213" y="116" textAnchor="middle" fontSize="7.500" fontWeight="800" className="fill-surface">STOP</text>
  <rect x="186" y="146" width="54" height="22" rx="6" className="fill-band-accent"/>
{s.buses[0] && (<><text x="213" y="162.500" textAnchor="middle" fontSize={fitFontSize(s.buses[0], 15, 50)} fontWeight="800" className="fill-primary">{s.buses[0]}</text></>)}
  <rect x="136" y="84" width="40" height="120" rx="6" strokeWidth="4" className="fill-art-accent-pale stroke-band-accent"/><path d="M156 86V202" strokeWidth="2" className="stroke-art-accent-deep"/><circle cx="156" cy="128" r="16" fill="none" strokeWidth="3" opacity="0.3" className="stroke-primary"/><circle cx="156" cy="128" r="9" className="fill-primary"/><circle cx="156" cy="128" r="3.500" className="fill-band-accent"/><rect x="250" y="84" width="40" height="120" rx="6" strokeWidth="4" className="fill-art-accent-pale stroke-band-accent"/><path d="M270 86V202" strokeWidth="2" className="stroke-art-accent-deep"/><circle cx="270" cy="128" r="16" fill="none" strokeWidth="3" opacity="0.3" className="stroke-primary"/><circle cx="270" cy="128" r="9" className="fill-primary"/><circle cx="270" cy="128" r="3.500" className="fill-band-accent"/>
  <rect x="338" y="180" width="10" height="14" rx="4" className="fill-band-accent"/>
  <g className="fill-art-aubergine-deep"><circle cx="84" cy="208" r="23"/><circle cx="296" cy="208" r="23"/></g>
  <g className="fill-art-steel-paler"><circle cx="84" cy="208" r="8"/><circle cx="296" cy="208" r="8"/></g>
    </>
  ),
  busRide: (s) => (
    <>
  <path d="M0 345V24a24 24 0 0 1 24-24h318a24 24 0 0 1 24 24v321Z" className="fill-surface"/>
  <rect x="14" y="14" width="338" height="86" rx="16" className="fill-band-tint"/>
{s.strip}
  <rect x="10" y="116" width="346" height="98" rx="14" className="fill-art-accent-pale"/>
  <g className="fill-band-papaya"><rect x="30" y="150" width="40" height="64"/><rect x="82" y="134" width="34" height="80"/><rect x="250" y="142" width="44" height="72"/><rect x="304" y="162" width="36" height="52"/></g>
  <path d="M126 116V214M240 116V214" strokeWidth="8" className="stroke-surface"/>
  <path d="M10 214H356" strokeWidth="4" className="stroke-art-steel"/>
  <rect x="-10" y="232" width="112" height="58" rx="14" className="fill-band-aubergine"/><rect x="8" y="222" width="68" height="14" rx="7" className="fill-band-accent"/>
  <rect x="264" y="232" width="112" height="58" rx="14" className="fill-band-aubergine"/><rect x="290" y="222" width="68" height="14" rx="7" className="fill-band-accent"/>
  <rect x="228" y="100" width="6" height="200" rx="3" className="fill-art-steel"/>
  <circle cx="231" cy="178" r="18" className="fill-mark-no"/>
  <text x="231" y="181.500" textAnchor="middle" fontSize="9.500" fontWeight="800" className="fill-surface">STOP</text>
  <rect y="300" width="366" height="45" className="fill-primary"/>
  <g transform="translate(150 338) scale(1.05)">
    <rect x="-14" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="2" y="-44" width="12" height="42" rx="6" className="fill-band-papaya"/>
    <rect x="-17" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="1" y="-7" width="16" height="9" rx="4.5" className="fill-surface"/>
    <rect x="-28" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="16" y="-86" width="12" height="42" rx="6" className="fill-surface"/>
    <rect x="-20" y="-90" width="40" height="52" rx="15" className="fill-surface"/>
    <rect x="17" y="-106" width="4" height="30" rx="2" className="fill-band-aubergine"/>
    <circle cx="19" cy="-110" r="7" strokeWidth="2.5" className="fill-band-accent stroke-band-aubergine"/>
    <rect x="-15" y="-84" width="30" height="38" rx="10" className="fill-band-accent"/>
    <rect x="-9" y="-64" width="18" height="11" rx="4" className="fill-art-accent-deep"/>
    <path d="M-6 -84v-3a6 6 0 0 1 12 0v3" fill="none" strokeWidth="3" className="stroke-art-accent-deep"/>
    <circle cx="0" cy="-104" r="13" className="fill-band-aubergine"/>
  </g>
    </>
  ),
};
