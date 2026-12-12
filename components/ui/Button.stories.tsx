import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "./Button";

const meta = { title: "공용 (PRD)/Button", component: Button } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { children: "Next" } };
export const Secondary: Story = { args: { children: "Myeongdong", variant: "secondary" } };
export const Outline: Story = { args: { children: "Skip for now", variant: "outline" } };
export const Ghost: Story = { args: { children: "Ask staff", variant: "ghost" } };
export const Pending: Story = { args: { children: "Search", pending: true, pendingText: "Searching…" } };
export const InverseLarge: Story = { args: { children: "Confirm", variant: "inverse", size: "lg" } };
export const Small: Story = { args: { children: "Map", variant: "secondary", size: "sm" } };
