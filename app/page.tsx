"use client";

import { useEffect, useRef, useState } from "react";
import { AlertBanner } from "@/components/alerts/AlertBanner";
import { ArrivalScreen } from "@/components/arrival/ArrivalScreen";
import { DemoMenu } from "@/components/nav/DemoMenu";
import { NavigateScreen } from "@/components/nav/NavigateScreen";
import { OriginScreen } from "@/components/nav/OriginScreen";
import { AccountScreen } from "@/components/prep/AccountScreen";
import { PosterScreen } from "@/components/prep/PosterScreen";
import { AppHeader } from "@/components/ui/AppHeader";
import { DisplayTitle } from "@/components/ui/DisplayTitle";
import { ScreenBand } from "@/components/ui/ScreenBand";
import { StepProgress } from "@/components/ui/StepProgress";
import { getVenue } from "@/lib/venues";
import type { AppAction } from "@/lib/state/reducer";
import type { DemoSettings } from "@/lib/state/storage";
import { useAppState } from "@/lib/state/useAppState";
import type { AppState, Route, VenueId } from "@/types/contracts";

type NavigateState = AppState & { venueId: VenueId; route: Route };

function showsNavigate(state: AppState): state is NavigateState {
  return state.phase === "navigate" && Boolean(state.venueId) && state.route !== undefined;
}

function PhaseScreen({
  state,
  demo,
  dispatch,
}: {
  state: AppState;
  demo: DemoSettings;
  dispatch(a: AppAction): void;
}) {
  const { phase, venueId } = state;

  if (phase === "poster" || !venueId) {
    return (
      <PosterScreen
        onConfirmed={(id, poster, noticeUrl) => dispatch({ type: "posterConfirmed", venueId: id, poster, noticeUrl })}
      />
    );
  }
  if (phase === "account") {
    return (
      <AccountScreen
        venueId={venueId}
        query={state.poster?.suggestedAccountQuery ?? null}
        onSubscribed={(subscription) => dispatch({ type: "subscribed", subscription })}
        onSkip={() => dispatch({ type: "accountSkipped" })}
      />
    );
  }
  if (phase === "arrived") {
    return (
      <ArrivalScreen
        venueId={venueId}
        subscription={state.subscription}
        noticeUrl={state.noticeUrl}
        onSubscribed={(subscription) => dispatch({ type: "subscribed", subscription })}
      />
    );
  }
  if (showsNavigate(state)) {
    return (
      <NavigateScreen
        route={state.route}
        stepIndex={state.stepIndex}
        mode={state.mode}
        simSegmentSec={demo.simSegmentSec}
        onStep={(index) => dispatch({ type: "stepChanged", index })}
        onMode={(mode) => dispatch({ type: "modeChanged", mode })}
        onArrived={() => dispatch({ type: "arrived" })}
        onChangeOrigin={() => dispatch({ type: "originChangeRequested" })}
        onSwitchRoute={(index) => dispatch({ type: "routeSwitched", index })}
      />
    );
  }
  return (
    <OriginScreen
      venueId={venueId}
      onRoute={(origin, nextRoute) => dispatch({ type: "routeReady", origin, route: nextRoute })}
    />
  );
}

function ArrivalBand({ state }: { state: AppState }) {
  const venue = state.venueId ? getVenue(state.venueId) : undefined;
  const total = state.route?.steps.length;
  return (
    <ScreenBand className="flex flex-col gap-gutter-lg">
      {total !== undefined && <StepProgress current={total} total={total} label="Arrived" />}
      <DisplayTitle>You&apos;re at {venue?.name.en ?? "the venue"}</DisplayTitle>
    </ScreenBand>
  );
}

const LONG_PRESS_MS = 600;

function useLongPress(onLongPress: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  };

  useEffect(() => cancel, []);

  return {
    onPointerDown: () => {
      cancel();
      timer.current = setTimeout(() => {
        timer.current = null;
        onLongPress();
      }, LONG_PRESS_MS);
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (event: { preventDefault(): void }) => event.preventDefault(),
  };
}

export default function Home() {
  const { state, dispatch, demo, setDemo, reset } = useAppState();
  const [menuOpen, setMenuOpen] = useState(false);
  const longPress = useLongPress(() => setMenuOpen(true));

  if (state === null) return null;

  const fillsViewport = showsNavigate(state);
  const screenPadsItself = state.phase !== "origin" || !state.venueId;

  return (
    <div className={fillsViewport ? "flex h-dvh flex-col" : "flex min-h-dvh flex-col"}>
      <div className="select-none" {...longPress}>
        <AppHeader title="Road to Bias" />
      </div>
      {state.subscription && <AlertBanner subscription={state.subscription} pollSeconds={demo.alertPollSec} />}
      {state.phase === "arrived" && state.venueId && <ArrivalBand state={state} />}
      <main className={fillsViewport ? "min-h-0 flex-1" : screenPadsItself ? "flex flex-1 flex-col" : "px-page-margin py-gutter-md"}>
        <PhaseScreen state={state} demo={demo} dispatch={dispatch} />
      </main>
      <DemoMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        settings={demo}
        onChange={setDemo}
        onReset={() => {
          reset();
          setMenuOpen(false);
        }}
      />
    </div>
  );
}
