import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Tabs } from "./Tabs";

const meta = { title: "범위 안 (카탈로그)/Tabs", component: Tabs } satisfies Meta<typeof Tabs>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { value: "a", onChange: () => {}, items: [{ id: "a", label: "Photo" }, { id: "b", label: "URL" }] } };
