"use client";

import { AlertBanner } from "@/components/alerts/AlertBanner";
import { ArrivalScreen } from "@/components/arrival/ArrivalScreen";
import { NavigateScreen } from "@/components/nav/NavigateScreen";
import { OriginScreen } from "@/components/nav/OriginScreen";
import { AccountScreen } from "@/components/prep/AccountScreen";
import { PosterScreen } from "@/components/prep/PosterScreen";
import { AppHeader } from "@/components/ui/AppHeader";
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

export default function Home() {
  const { state, dispatch, demo } = useAppState();

  if (state === null) return null;

  const fillsViewport = showsNavigate(state);

  return (
    <div className={fillsViewport ? "flex h-dvh flex-col" : "flex flex-col gap-gutter-md"}>
      <AppHeader title="Road to Bias" />
      {state.subscription && <AlertBanner subscription={state.subscription} pollSeconds={demo.alertPollSec} />}
      <main className={fillsViewport ? "min-h-0 flex-1" : "px-page-margin"}>
        <PhaseScreen state={state} demo={demo} dispatch={dispatch} />
      </main>
    </div>
  );
}
