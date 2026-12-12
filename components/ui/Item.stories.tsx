import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "./Item";

const meta = { title: "범위 안 (카탈로그)/Item", component: Item } satisfies Meta<typeof Item>;
export default meta;
type Story = StoryObj<typeof meta>;

const body = (n: number, name: string) => (
  <div className="flex items-start gap-gutter-md p-gutter-md">
    <ItemMedia>{n}</ItemMedia>
    <ItemContent>
      <ItemTitle>{name}</ItemTitle>
      <ItemDescription>Next to Gate 3 on the 1st floor</ItemDescription>
    </ItemContent>
  </div>
);

export const Idle: Story = { args: { selected: false, children: body(1, "Restroom") } };
export const Selected: Story = { args: { selected: true, children: body(2, "Lockers") } };
export const Group: Story = {
  render: () => (
    <ItemGroup>
      <Item>{body(1, "Restroom")}</Item>
      <Item selected>{body(2, "Lockers")}</Item>
    </ItemGroup>
  ),
};
