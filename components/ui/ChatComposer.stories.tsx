import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ChatComposer } from "./ChatComposer";

const meta = { title: "범위 안 (카탈로그)/ChatComposer", component: ChatComposer } satisfies Meta<typeof ChatComposer>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { onSend: () => {} } };
export const WithHint: Story = { args: { onSend: () => {}, placeholder: "Ask about the venue…" } };
