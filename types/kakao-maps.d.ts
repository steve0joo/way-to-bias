export interface KakaoLatLng {
  getLat(): number;
  getLng(): number;
}

export interface KakaoLatLngBounds {
  extend(p: KakaoLatLng): void;
}

export interface KakaoMapInstance {
  panTo(position: KakaoLatLng): void;
  setCenter(position: KakaoLatLng): void;
  setBounds(b: KakaoLatLngBounds, paddingTop?: number, paddingRight?: number, paddingBottom?: number, paddingLeft?: number): void;
  relayout(): void;
}

export interface KakaoOverlay {
  setMap(map: KakaoMapInstance | null): void;
}

export interface KakaoPolylineOptions {
  map?: KakaoMapInstance;
  path: KakaoLatLng[];
  strokeWeight?: number;
  strokeColor?: string;
  strokeOpacity?: number;
  strokeStyle?: "solid" | "shortdash";
}

export interface KakaoCircleOptions {
  map?: KakaoMapInstance;
  center: KakaoLatLng;
  radius: number;
  strokeWeight?: number;
  strokeColor?: string;
  strokeOpacity?: number;
  fillColor?: string;
  fillOpacity?: number;
}

export interface KakaoCustomOverlayOptions {
  map?: KakaoMapInstance;
  position: KakaoLatLng;
  content: HTMLElement;
  xAnchor?: number;
  yAnchor?: number;
  zIndex?: number;
}

export interface KakaoCustomOverlay extends KakaoOverlay {
  setPosition(position: KakaoLatLng): void;
}

export interface KakaoMaps {
  load(callback: () => void): void;
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  LatLngBounds: new () => KakaoLatLngBounds;
  Map: new (container: HTMLElement, options: { center: KakaoLatLng; level: number }) => KakaoMapInstance;
  Polyline: new (options: KakaoPolylineOptions) => KakaoOverlay;
  Circle: new (options: KakaoCircleOptions) => KakaoOverlay;
  CustomOverlay: new (options: KakaoCustomOverlayOptions) => KakaoCustomOverlay;
}

export interface KakaoNamespace {
  maps: KakaoMaps;
}

declare global {
  interface Window {
    kakao?: KakaoNamespace;
  }
}
