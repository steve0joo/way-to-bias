import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Select } from "./Select";

const meta = { title: "범위 밖 (요청으로 추가)/Select", component: Select } satisfies Meta<typeof Select>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { label: "Language", value: "en", onChange: () => {}, options: [{ value: "en", label: "English" }, { value: "ko", label: "한국어" }] } };
