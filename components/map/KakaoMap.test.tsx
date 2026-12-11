import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import type { KakaoNamespace } from "@/types/kakao-maps";
import type { PathSegment } from "@/lib/geo/segments";
import { loadKakaoSdk } from "./loadKakaoSdk";
import { KakaoMap, type MapMe } from "./KakaoMap";

vi.mock("./loadKakaoSdk", () => ({ loadKakaoSdk: vi.fn() }));

const MAP_WALK = "#58606a";
const MAP_TRANSIT = "#2964d9";
const MAP_CASING = "#ffffff";

class FakeLatLng {
  constructor(
    public lat: number,
    public lng: number,
  ) {}
  getLat() {
    return this.lat;
  }
  getLng() {
    return this.lng;
  }
}

class FakeMap {
  static instances: FakeMap[] = [];
  panTo = vi.fn();
  setCenter = vi.fn();
  setBounds = vi.fn();
  relayout = vi.fn();
  constructor(
    public container: HTMLElement,
    public options: unknown,
  ) {
    FakeMap.instances.push(this);
  }
}

class FakeLatLngBounds {
  static instances: FakeLatLngBounds[] = [];
  extend = vi.fn();
  constructor() {
    FakeLatLngBounds.instances.push(this);
  }
}

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  observe = vi.fn();
  disconnect = vi.fn();
  constructor(public callback: () => void) {
    FakeResizeObserver.instances.push(this);
  }
}

class FakeOverlay {
  setMap = vi.fn();
  setPosition = vi.fn();
  constructor(public options: Record<string, unknown>) {}
}

class FakePolyline extends FakeOverlay {
  static instances: FakePolyline[] = [];
  constructor(options: Record<string, unknown>) {
    super(options);
    FakePolyline.instances.push(this);
  }
}

class FakeCircle extends FakeOverlay {
  static instances: FakeCircle[] = [];
  setRadius = vi.fn();
  constructor(options: Record<string, unknown>) {
    super(options);
    FakeCircle.instances.push(this);
  }
}

class FakeCustomOverlay extends FakeOverlay {
  static instances: FakeCustomOverlay[] = [];
  constructor(options: Record<string, unknown>) {
    super(options);
    FakeCustomOverlay.instances.push(this);
  }
}

const fakeKakao = {
  maps: {
    load: (callback: () => void) => callback(),
    LatLng: FakeLatLng,
    LatLngBounds: FakeLatLngBounds,
    Map: FakeMap,
    Polyline: FakePolyline,
    Circle: FakeCircle,
    CustomOverlay: FakeCustomOverlay,
  },
} as unknown as KakaoNamespace;

const segments: PathSegment[] = [
  { transit: false, lineColor: null, path: [{ lat: 37.571, lng: 126.976 }, { lat: 37.5715, lng: 126.9765 }] },
  { transit: true, lineColor: "#996CAC", path: [{ lat: 37.5715, lng: 126.9765 }, { lat: 37.52, lng: 127.12 }] },
  { transit: false, lineColor: null, path: [{ lat: 37.52, lng: 127.12 }, { lat: 37.5194, lng: 127.1271 }] },
];
const anchors = [segments[0].path[0], segments[1].path[0], segments[2].path[0]];

function me(lat: number, lng: number, accuracyM: number | null): MapMe {
  return { position: { lat, lng }, accuracyM, headingDeg: null };
}

beforeEach(() => {
  FakeMap.instances = [];
  FakeLatLngBounds.instances = [];
  FakeResizeObserver.instances = [];
  FakePolyline.instances = [];
  FakeCircle.instances = [];
  FakeCustomOverlay.instances = [];
  document.documentElement.style.setProperty("--color-map-walk", MAP_WALK);
  document.documentElement.style.setProperty("--color-map-transit", MAP_TRANSIT);
  document.documentElement.style.setProperty("--color-map-casing", MAP_CASING);
  vi.mocked(loadKakaoSdk).mockResolvedValue(fakeKakao);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.documentElement.style.removeProperty("--color-map-walk");
  document.documentElement.style.removeProperty("--color-map-transit");
  document.documentElement.style.removeProperty("--color-map-casing");
});

describe("KakaoMap", () => {
  it("shows Map unavailable when the SDK fails to load", async () => {
    vi.mocked(loadKakaoSdk).mockRejectedValue(new Error("blocked"));
    render(<KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={null} />);
    expect(await screen.findByText("Map unavailable")).toBeTruthy();
  });

  it("draws one polyline per segment, solid in the line color and dashed outline for walks", async () => {
    render(<KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={null} />);
    await waitFor(() => expect(FakePolyline.instances).toHaveLength(6));

    const [walkIn, ride, walkOut] = FakePolyline.instances.slice(3).map((polyline) => polyline.options);
    expect(ride.strokeColor).toBe("#996CAC");
    expect(ride.strokeStyle).toBe("solid");
    for (const walk of [walkIn, walkOut]) {
      expect(walk.strokeColor).toBe(MAP_WALK);
      expect(walk.strokeStyle).toBe("shortdash");
    }
    expect(FakeMap.instances[0].options).toMatchObject({ level: 4 });
  });

  it("draws a bus ride as a solid primary line of weight 6 and keeps walks as dashed outline of weight 4", async () => {
    const busSegments: PathSegment[] = [
      { ...segments[0] },
      { transit: true, lineColor: null, path: segments[1].path },
      { ...segments[2] },
    ];
    render(<KakaoMap segments={busSegments} anchors={anchors} currentAnchor={0} me={null} />);
    await waitFor(() => expect(FakePolyline.instances).toHaveLength(6));

    const [walkIn, bus, walkOut] = FakePolyline.instances.slice(3).map((polyline) => polyline.options);
    expect(bus).toMatchObject({ strokeColor: MAP_TRANSIT, strokeStyle: "solid", strokeWeight: 6 });
    for (const walk of [walkIn, walkOut]) {
      expect(walk).toMatchObject({ strokeColor: MAP_WALK, strokeStyle: "shortdash", strokeWeight: 4 });
    }
  });

  it("draws a wider casing under every segment so lines stand out on the light map", async () => {
    render(<KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={null} />);
    await waitFor(() => expect(FakePolyline.instances).toHaveLength(6));

    const options = FakePolyline.instances.map((polyline) => polyline.options);
    const casings = options.slice(0, 3);
    const lines = options.slice(3);
    casings.forEach((casing, index) => {
      expect(casing).toMatchObject({ strokeColor: MAP_CASING, strokeStyle: "solid", path: lines[index].path });
      expect(casing.strokeWeight as number).toBeGreaterThan(lines[index].strokeWeight as number);
    });
  });

  it("draws one point per step and marks the current one", async () => {
    render(<KakaoMap segments={segments} anchors={anchors} currentAnchor={1} me={null} />);
    await waitFor(() => expect(FakeCustomOverlay.instances.length).toBeGreaterThanOrEqual(3));
    const points = FakeCustomOverlay.instances
      .map((overlay) => overlay.options.content as HTMLElement)
      .filter((content) => content.dataset.point !== undefined);
    expect(points.map((content) => content.dataset.point)).toEqual(["step", "current", "step"]);
  });

  it("draws an accuracy circle of 120 m when accuracy is 120 m", async () => {
    render(<KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={me(37.571, 126.976, 120)} />);
    await waitFor(() => expect(FakeCircle.instances).toHaveLength(1));
    expect(FakeCircle.instances[0].options.radius).toBe(120);
  });

  it("draws no accuracy circle when accuracy is 20 m", async () => {
    render(<KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={me(37.571, 126.976, 20)} />);
    await waitFor(() => expect(FakePolyline.instances).toHaveLength(6));
    expect(FakeCircle.instances).toHaveLength(0);
  });

  it("pans to the new position when me changes", async () => {
    const { rerender } = render(
      <KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={me(37.571, 126.976, null)} />,
    );
    await waitFor(() => expect(FakePolyline.instances).toHaveLength(6));
    const map = FakeMap.instances[0];
    map.panTo.mockClear();

    rerender(<KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={me(37.5715, 126.9765, null)} />);

    expect(map.panTo).toHaveBeenCalledOnce();
    const target = map.panTo.mock.calls[0][0] as FakeLatLng;
    expect([target.lat, target.lng]).toEqual([37.5715, 126.9765]);
  });

  it("renders the blue dot inside the map overlay when me is known", async () => {
    render(<KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={me(37.571, 126.976, null)} />);
    await waitFor(() => {
      const dot = FakeCustomOverlay.instances.find((overlay) =>
        (overlay.options.content as HTMLElement).querySelector('[aria-label="Your location"]'),
      );
      expect(dot?.options.map).toBe(FakeMap.instances[0]);
    });
  });

  it("fits every segment point into view when fit is route", async () => {
    render(<KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={me(37.571, 126.976, null)} fit="route" />);
    await waitFor(() => expect(FakeMap.instances[0]?.setBounds).toHaveBeenCalledOnce());
    const map = FakeMap.instances[0];
    const bounds = map.setBounds.mock.calls[0][0] as FakeLatLngBounds;
    const pointCount = segments.reduce((sum, segment) => sum + segment.path.length, 0);
    expect(bounds.extend).toHaveBeenCalledTimes(pointCount);
    expect(map.panTo).not.toHaveBeenCalled();
  });

  it("passes fitPadding to setBounds as top, right, bottom and left", async () => {
    const fitPadding = { top: 10, right: 20, bottom: 200, left: 30 };
    render(<KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={null} fit="route" fitPadding={fitPadding} />);
    await waitFor(() => expect(FakeMap.instances[0]?.setBounds).toHaveBeenCalledOnce());
    const [bounds, ...padding] = FakeMap.instances[0].setBounds.mock.calls[0];
    expect(bounds).toBeInstanceOf(FakeLatLngBounds);
    expect(padding).toEqual([10, 20, 200, 30]);
  });

  it("fits again with the new padding when fitPadding changes, and not when an equal one arrives", async () => {
    const view = (bottom: number) => (
      <KakaoMap
        segments={segments}
        anchors={anchors}
        currentAnchor={0}
        me={null}
        fit="route"
        fitPadding={{ top: 10, right: 20, bottom, left: 30 }}
      />
    );
    const { rerender } = render(view(200));
    await waitFor(() => expect(FakeMap.instances[0]?.setBounds).toHaveBeenCalledOnce());
    const map = FakeMap.instances[0];
    rerender(view(200));
    expect(map.setBounds).toHaveBeenCalledOnce();
    rerender(view(300));
    expect(map.setBounds).toHaveBeenCalledTimes(2);
    expect(map.setBounds.mock.calls[1].slice(1)).toEqual([10, 20, 300, 30]);
  });

  it("follows the focus as before without fit", async () => {
    render(<KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={me(37.571, 126.976, null)} />);
    await waitFor(() => expect(FakeMap.instances[0]?.panTo).toHaveBeenCalled());
    expect(FakeMap.instances[0].setBounds).not.toHaveBeenCalled();
  });

  it("relayouts and fits again when the container resizes", async () => {
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    render(<KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={null} fit="route" />);
    await waitFor(() => expect(FakeResizeObserver.instances).toHaveLength(1));
    const map = FakeMap.instances[0];
    const observer = FakeResizeObserver.instances[0];
    expect(observer.observe).toHaveBeenCalledWith(map.container);
    expect(map.setBounds).toHaveBeenCalledOnce();

    observer.callback();

    expect(map.relayout).toHaveBeenCalledOnce();
    expect(map.setBounds).toHaveBeenCalledTimes(2);
  });

  it("relayouts and pans to the focus again on resize without fit, and stops observing on unmount", async () => {
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    const { unmount } = render(
      <KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={me(37.571, 126.976, null)} />,
    );
    await waitFor(() => expect(FakeResizeObserver.instances).toHaveLength(1));
    const map = FakeMap.instances[0];
    const observer = FakeResizeObserver.instances[0];
    map.panTo.mockClear();

    observer.callback();

    expect(map.relayout).toHaveBeenCalledOnce();
    expect(map.panTo).toHaveBeenCalledOnce();
    expect(map.setBounds).not.toHaveBeenCalled();

    unmount();
    expect(observer.disconnect).toHaveBeenCalledOnce();
  });

  it("works where ResizeObserver is missing", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    render(<KakaoMap segments={segments} anchors={anchors} currentAnchor={0} me={null} fit="route" />);
    await waitFor(() => expect(FakeMap.instances[0]?.setBounds).toHaveBeenCalledOnce());
    expect(FakePolyline.instances).toHaveLength(6);
    expect(screen.queryByText("Map unavailable")).toBeNull();
  });
});
