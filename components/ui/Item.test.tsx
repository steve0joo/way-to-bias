import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle, itemTargetClass, itemOverTargetClass } from "./Item";

afterEach(cleanup);

describe("Item", () => {
  it("lists items in a named list with a line between rows", () => {
    render(
      <ItemGroup aria-label="Accounts on X">
        <Item>
          <ItemMedia>A</ItemMedia>
          <ItemContent>
            <ItemTitle>NOVA9</ItemTitle>
            <ItemDescription>@NOVA9_official</ItemDescription>
          </ItemContent>
          <ItemActions>go</ItemActions>
        </Item>
        <Item>two</Item>
      </ItemGroup>,
    );
    const list = screen.getByRole("list", { name: "Accounts on X" });
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(list.className).toContain("divide-y");
    for (const slot of ["item-media", "item-content", "item-title", "item-description", "item-actions"]) {
      expect(document.querySelector(`[data-slot="${slot}"]`)).not.toBeNull();
    }
  });

  it("answers hover, press and keyboard focus anywhere on an interactive row", () => {
    render(
      <ItemGroup aria-label="Accounts">
        <Item interactive>
          <button type="button" className={itemTargetClass}>Open</button>
          <a href="https://x.com/a" className={itemOverTargetClass}>Open on X</a>
        </Item>
      </ItemGroup>,
    );
    const row = screen.getByRole("listitem");
    expect(row.getAttribute("data-interactive")).toBe("true");
    expect(row.className).toMatch(/\brelative\b/);
    expect(row.className).toContain("hover:bg-surface-low");
    expect(row.className).toContain("has-focus-visible:");
    expect(row.className).toContain("transition-colors");
    expect(screen.getByRole("button", { name: "Open" }).className).toContain("after:absolute");
    expect(screen.getByRole("link", { name: "Open on X" }).className).toContain("z-10");
  });

  it("leaves a plain row still", () => {
    render(<ItemGroup><Item>plain</Item></ItemGroup>);
    expect(screen.getByRole("listitem").className).not.toContain("hover:");
  });
});
