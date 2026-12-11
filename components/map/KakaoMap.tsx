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
const CASING_EXTRA_WEIGHT = 4;
const SEOUL_CITY_HALL: LatLng = { lat: 37.5665, lng: 126.978 };

function tokenColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function anchorPoint(isCurrent: boolean): HTMLDivElement {
  const point = document.createElement("div");
  point.dataset.point = isCurrent ? "current" : "step";
  point.className = isCurrent
    ? "size-4 rounded-full border-2 border-surface bg-primary"
    : "size-2 rounded-full border border-surface bg-on-surface-variant";
  return point;
}

export function KakaoMap({
  segments,
  anchors,
  currentAnchor,
  me,
}: {
  segments: PathSegment[];
  anchors: LatLng[];
  currentAnchor: number;
  me: MapMe | null;
}) {
  const [loaded, setLoaded] = useState<LoadedMap | null>(null);
  const [failed, setFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const focus = me?.position ?? anchors[currentAnchor] ?? anchors[0] ?? SEOUL_CITY_HALL;
  const focusRef = useRef(focus);
  useEffect(() => {
    focusRef.current = focus;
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
    const walkColor = tokenColor("--color-map-walk");
    const transitColor = tokenColor("--color-map-transit");
    const casingColor = tokenColor("--color-map-casing");
    const toPath = (segment: PathSegment) => segment.path.map((point) => new kakao.maps.LatLng(point.lat, point.lng));
    const weightOf = (segment: PathSegment) => (segment.transit ? 6 : 4);
    const casings = segments.map(
      (segment) =>
        new kakao.maps.Polyline({
          map,
          path: toPath(segment),
          strokeWeight: weightOf(segment) + CASING_EXTRA_WEIGHT,
          strokeColor: casingColor,
          strokeOpacity: 1,
          strokeStyle: "solid",
        }),
    );
    const lines = segments.map(
      (segment) =>
        new kakao.maps.Polyline({
          map,
          path: toPath(segment),
          strokeWeight: weightOf(segment),
          strokeColor: segment.transit ? (segment.lineColor ?? transitColor) : walkColor,
          strokeOpacity: 1,
          strokeStyle: segment.transit ? "solid" : "shortdash",
        }),
    );
    const polylines = [...casings, ...lines];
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
          content: anchorPoint(index === currentAnchor),
          xAnchor: 0.5,
          yAnchor: 0.5,
          zIndex: index === currentAnchor ? 2 : 1,
        }),
    );
    return () => points.forEach((point) => point.setMap(null));
  }, [loaded, anchors, currentAnchor]);

  const focusLat = focus.lat;
  const focusLng = focus.lng;
  useEffect(() => {
    if (!loaded) return;
    loaded.map.panTo(new loaded.kakao.maps.LatLng(focusLat, focusLng));
  }, [loaded, focusLat, focusLng]);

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
    const accuracyColor = tokenColor("--color-map-transit");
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
