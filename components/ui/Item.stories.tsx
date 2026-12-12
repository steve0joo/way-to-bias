import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Avatar } from "./Avatar";
import { Badge } from "./Badge";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "./Item";

const meta = { title: "공용 (PRD)/Item", component: ItemGroup } satisfies Meta<typeof ItemGroup>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AccountList: Story = {
  render: () => (
    <ItemGroup aria-label="Accounts on X">
      <Item>
        <ItemMedia>
          <Avatar src={null} name="NOVA9" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>NOVA9 (노바나인)</ItemTitle>
          <ItemDescription>@NOVA9_official</ItemDescription>
          <Badge tone="brand">Listed in this show&apos;s venue data</Badge>
        </ItemContent>
        <ItemActions>›</ItemActions>
      </Item>
      <Item>
        <ItemMedia>
          <Avatar src={null} name="nova9 fan updates" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>NOVA9 fan updates</ItemTitle>
          <ItemDescription>@nova9_fanpage</ItemDescription>
        </ItemContent>
      </Item>
    </ItemGroup>
  ),
};
