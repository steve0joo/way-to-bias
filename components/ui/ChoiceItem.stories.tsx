import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ChoiceItem, ChoiceItemContent, ChoiceItemDescription, ChoiceItemGroup, ChoiceItemMedia, ChoiceItemTitle } from "./ChoiceItem";

const meta = { title: "범위 안 (카탈로그)/ChoiceItem", component: ChoiceItem } satisfies Meta<typeof ChoiceItem>;
export default meta;
type Story = StoryObj<typeof meta>;

const body = (n: number, name: string) => (
  <div className="flex items-start gap-gutter-md p-gutter-md">
    <ChoiceItemMedia>{n}</ChoiceItemMedia>
    <ChoiceItemContent>
      <ChoiceItemTitle>{name}</ChoiceItemTitle>
      <ChoiceItemDescription>Next to Gate 3 on the 1st floor</ChoiceItemDescription>
    </ChoiceItemContent>
  </div>
);

export const Idle: Story = { args: { selected: false, children: body(1, "Restroom") } };
export const Selected: Story = { args: { selected: true, children: body(2, "Lockers") } };
export const Group: Story = {
  render: () => (
    <ChoiceItemGroup>
      <ChoiceItem>{body(1, "Restroom")}</ChoiceItem>
      <ChoiceItem selected>{body(2, "Lockers")}</ChoiceItem>
    </ChoiceItemGroup>
  ),
};
