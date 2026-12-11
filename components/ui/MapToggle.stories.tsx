import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MapToggle } from "./MapToggle";

const meta = { title: "범위 밖 (요청으로 추가)/MapToggle", component: MapToggle } satisfies Meta<typeof MapToggle>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { label: "3D Map", checked: false, onChange: () => {} } };
