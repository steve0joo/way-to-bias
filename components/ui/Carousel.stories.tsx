import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Carousel } from "./Carousel";

const meta = { title: "범위 밖 (요청으로 추가)/Carousel", component: Carousel } satisfies Meta<typeof Carousel>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { items: ["One", "Two", "Three"].map((t) => <div key={t} className="rounded-lg bg-surface-container p-section">{t}</div>) } };
