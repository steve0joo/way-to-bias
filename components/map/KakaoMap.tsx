"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { LatLng } from "@/types/contracts";
import type { KakaoMapInstance, KakaoNamespace } from "@/types/kakao-maps";
import type { PathSegment } from "@/lib/geo/segments";
import { BlueDot } from "./BlueDot";
import { loadKakaoSdk } from "./loadKakaoSdk";

export type MapMe = { position: LatLng; accuracyM: number | null; headingDeg: number | null };

type LoadedMap = { kakao: KakaoNamespace; map: KakaoMapInstance; dotNode: HTMLDivElement };

const MAP_LEVEL = 4;
const ACCURACY_CIRCLE_MIN_M = 50;
const SEOUL_CITY_HALL: LatLng = { lat: 37.5665, lng: 126.978 };

function tokenColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function fitSegments({ kakao, map }: LoadedMap, segments: PathSegment[]): void {
  const points = segments.flatMap((segment) => segment.path);
  if (points.length === 0) return;
  const bounds = new kakao.maps.LatLngBounds();
  points.forEach((point) => bounds.extend(new kakao.maps.LatLng(point.lat, point.lng)));
  map.setBounds(bounds);
}

function panToPoint({ kakao, map }: LoadedMap, point: LatLng): void {
  map.panTo(new kakao.maps.LatLng(point.lat, point.lng));
}

function anchorPoint(isCurrent: boolean, label?: string, press?: { name?: string; onPress(): void }): HTMLElement {
  const point = document.createElement(press && label !== undefined ? "button" : "div");
  point.dataset.point = isCurrent ? "current" : "step";
  if (press && point instanceof HTMLButtonElement) {
    point.type = "button";
    point.setAttribute("aria-label", press.name ? `${label}. ${press.name}` : String(label));
    point.setAttribute("aria-pressed", String(isCurrent));
    point.addEventListener("click", press.onPress);
  }
  if (label !== undefined) {
    point.textContent = label;
    point.className = isCurrent
      ? "flex size-section items-center justify-center rounded-full border-2 border-surface bg-primary text-label-md font-semibold text-on-primary"
      : "flex size-section items-center justify-center rounded-full border-2 border-primary bg-surface text-label-md font-semibold text-primary";
    if (press) point.className += " cursor-pointer after:absolute after:-inset-gutter-sm relative focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
    return point;
  }
  point.className = isCurrent
    ? "size-4 rounded-full border-2 border-surface bg-primary"
    : "size-2 rounded-full border border-surface bg-on-surface-variant";
  return point;
}

export function KakaoMap({
  segments,
  anchors,
  anchorLabels,
  anchorNames,
  onAnchorClick,
  currentAnchor,
  centerOn = "me",
  me,
  fit,
}: {
  segments: PathSegment[];
  anchors: LatLng[];
  anchorLabels?: string[];
  anchorNames?: string[];
  onAnchorClick?(index: number): void;
  currentAnchor: number;
  centerOn?: "me" | "anchor";
  me: MapMe | null;
  fit?: "route";
}) {
  const [loaded, setLoaded] = useState<LoadedMap | null>(null);
  const [failed, setFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const chosen = anchors[currentAnchor];
  const focus = (centerOn === "anchor" ? chosen : undefined) ?? me?.position ?? chosen ?? anchors[0] ?? SEOUL_CITY_HALL;
  const focusRef = useRef(focus);
  const fitRoute = fit === "route";
  const reapplyViewRef = useRef<(target: LoadedMap) => void>(() => {});
  const onAnchorClickRef = useRef(onAnchorClick);
  const pressable = onAnchorClick !== undefined;
  useEffect(() => {
    onAnchorClickRef.current = onAnchorClick;
    focusRef.current = focus;
    reapplyViewRef.current = (target) => {
      if (fitRoute) fitSegments(target, segments);
      else panToPoint(target, focus);
    };
  });

  useEffect(() => {
    let cancelled = false;
    loadKakaoSdk(process.env.NEXT_PUBLIC_KAKAO_JS_KEY)
      .then((kakao) => {
        const container = containerRef.current;
        if (cancelled || !container) return;
        const { lat, lng } = focusRef.current;
        const map = new kakao.maps.Map(container, { center: new kakao.maps.LatLng(lat, lng), level: MAP_LEVEL });
        setLoaded({ kakao, map, dotNode: document.createElement("div") });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const { kakao, map } = loaded;
    const walkColor = tokenColor("--color-outline");
    const transitColor = tokenColor("--color-primary");
    const polylines = segments.map(
      (segment) =>
        new kakao.maps.Polyline({
          map,
          path: segment.path.map((point) => new kakao.maps.LatLng(point.lat, point.lng)),
          strokeWeight: segment.transit ? 6 : 4,
          strokeColor: segment.transit ? (segment.lineColor ?? transitColor) : walkColor,
          strokeOpacity: 1,
          strokeStyle: segment.transit ? "solid" : "shortdash",
        }),
    );
    return () => polylines.forEach((polyline) => polyline.setMap(null));
  }, [loaded, segments]);

  useEffect(() => {
    if (!loaded) return;
    const { kakao, map } = loaded;
    const points = anchors.map(
      (anchor, index) =>
        new kakao.maps.CustomOverlay({
          map,
          position: new kakao.maps.LatLng(anchor.lat, anchor.lng),
          content: anchorPoint(
            index === currentAnchor,
            anchorLabels?.[index],
            pressable ? { name: anchorNames?.[index], onPress: () => onAnchorClickRef.current?.(index) } : undefined,
          ),
          clickable: pressable,
          xAnchor: 0.5,
          yAnchor: 0.5,
          zIndex: index === currentAnchor ? 2 : 1,
        }),
    );
    return () => points.forEach((point) => point.setMap(null));
  }, [loaded, anchors, anchorLabels, anchorNames, pressable, currentAnchor]);

  const focusLat = focus.lat;
  const focusLng = focus.lng;
  useEffect(() => {
    if (!loaded || fitRoute) return;
    panToPoint(loaded, { lat: focusLat, lng: focusLng });
  }, [loaded, fitRoute, focusLat, focusLng]);

  useEffect(() => {
    if (!loaded || !fitRoute) return;
    fitSegments(loaded, segments);
  }, [loaded, fitRoute, segments]);

  useEffect(() => {
    const container = containerRef.current;
    if (!loaded || !container || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      loaded.map.relayout();
      reapplyViewRef.current(loaded);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [loaded]);

  const meLat = me?.position.lat;
  const meLng = me?.position.lng;
  const accuracyM = me?.accuracyM ?? null;

  useEffect(() => {
    if (!loaded || meLat === undefined || meLng === undefined) return;
    const { kakao, map, dotNode } = loaded;
    const dot = new kakao.maps.CustomOverlay({
      map,
      position: new kakao.maps.LatLng(meLat, meLng),
      content: dotNode,
      xAnchor: 0.5,
      yAnchor: 0.5,
      zIndex: 3,
    });
    return () => dot.setMap(null);
  }, [loaded, meLat, meLng]);

  useEffect(() => {
    if (!loaded || meLat === undefined || meLng === undefined) return;
    if (accuracyM === null || accuracyM <= ACCURACY_CIRCLE_MIN_M) return;
    const { kakao, map } = loaded;
    const accuracyColor = tokenColor("--color-primary");
    const circle = new kakao.maps.Circle({
      map,
      center: new kakao.maps.LatLng(meLat, meLng),
      radius: accuracyM,
      strokeWeight: 1,
      strokeColor: accuracyColor,
      strokeOpacity: 0.6,
      fillColor: accuracyColor,
      fillOpacity: 0.15,
    });
    return () => circle.setMap(null);
  }, [loaded, meLat, meLng, accuracyM]);

  if (failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-surface-container p-gutter-lg">
        <p className="text-body-md text-on-surface-variant">Map unavailable</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-full w-full bg-surface-container">
      {loaded && me && createPortal(<BlueDot headingDeg={me.headingDeg} />, loaded.dotNode)}
    </div>
  );
}
