import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ShareCard } from "./ShareCard";

const meta = { title: "범위 밖 (요청으로 추가)/ShareCard", component: ShareCard } satisfies Meta<typeof ShareCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { title: "Share route", href: "https://example.com" } };
