import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Marker, MarkerContent } from "./Marker";

const meta = { title: "범위 안 (카탈로그)/Marker", component: Marker } satisfies Meta<typeof Marker>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Separator: Story = { args: { variant: "separator", children: <MarkerContent>Arrived</MarkerContent> } };
export const Status: Story = { args: { variant: "default", children: <MarkerContent>Checking official notices…</MarkerContent> } };
