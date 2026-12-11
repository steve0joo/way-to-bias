import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RadioCard } from "./RadioCard";

const meta = { title: "범위 밖 (요청으로 추가)/RadioCard", component: RadioCard } satisfies Meta<typeof RadioCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { name: "s", value: "a", onChange: () => {}, options: [{ value: "a", label: "12/18" }, { value: "b", label: "12/19" }] } };
