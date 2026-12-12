import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Bubble, BubbleContent } from "./Bubble";

const meta = { title: "범위 안 (카탈로그)/Bubble", component: Bubble } satisfies Meta<typeof Bubble>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Fan: Story = { args: { variant: "default", children: <BubbleContent>Standing</BubbleContent> } };
export const Guide: Story = { args: { variant: "muted", children: <BubbleContent>Is your ticket standing or a reserved seat?</BubbleContent> } };
export const Outline: Story = { args: { variant: "outline", children: <BubbleContent>Official notice</BubbleContent> } };
