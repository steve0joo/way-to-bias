import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Input } from "./Input";

const meta = { title: "범위 안 (카탈로그)/Input", component: Input } satisfies Meta<typeof Input>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { label: "Search a place", value: "", onChange: () => {} } };
export const HiddenLabel: Story = { args: { label: "Which section is on your ticket?", hideLabel: true, value: "", onChange: () => {} } };
export const WithError: Story = { args: { label: "What's your standing entry number?", value: "12a", error: "Use numbers only, like 120.", inputMode: "numeric", onChange: () => {} } };
export const WithAction: Story = { args: { label: "Which section is on your ticket?", hideLabel: true, value: "A3", action: <button type="button" className="min-h-touch rounded-full bg-primary-container px-gutter-md text-body-sm font-semibold text-on-primary-container">Continue</button>, onChange: () => {} } };
