import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import route from "@/mocks/route.gwanghwamun-kspo.json";
import { OriginScreen } from "./OriginScreen";

afterEach(cleanup);

describe("OriginScreen", () => {
  it("hands back the sample route and its origin", () => {
    const onRoute = vi.fn();
    render(<OriginScreen venueId="kspo-dome" onRoute={onRoute} />);
    fireEvent.click(screen.getByRole("button", { name: "Use sample route" }));
    expect(onRoute).toHaveBeenCalledExactlyOnceWith(route.origin, route);
  });
});
