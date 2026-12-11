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
import type { AppState } from "@/types/contracts";

function PhaseScreen({
  state,
  demo,
  dispatch,
}: {
  state: AppState;
  demo: DemoSettings;
  dispatch(a: AppAction): void;
}) {
  const { phase, venueId, route } = state;

  if (phase === "poster" || !venueId) {
    return <PosterScreen onConfirmed={(id, poster) => dispatch({ type: "posterConfirmed", venueId: id, poster })} />;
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
        onSubscribed={(subscription) => dispatch({ type: "subscribed", subscription })}
      />
    );
  }
  if (phase === "navigate" && route) {
    return (
      <NavigateScreen
        route={route}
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

  return (
    <div className="flex flex-col gap-gutter-md">
      <AppHeader title="Road to Bias" />
      {state.subscription && <AlertBanner subscription={state.subscription} pollSeconds={demo.alertPollSec} />}
      <main className="px-page-margin">
        <PhaseScreen state={state} demo={demo} dispatch={dispatch} />
      </main>
    </div>
  );
}
