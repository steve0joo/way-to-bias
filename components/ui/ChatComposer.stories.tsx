import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ChatComposer } from "./ChatComposer";

const meta = { title: "범위 밖 (요청으로 추가)/ChatComposer", component: ChatComposer } satisfies Meta<typeof ChatComposer>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { onSend: () => {} } };
