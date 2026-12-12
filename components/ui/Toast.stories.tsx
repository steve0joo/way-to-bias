import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Toast } from "./Toast";

const meta = { title: "범위 안 (카탈로그)/Toast", component: Toast } satisfies Meta<typeof Toast>;
export default meta;
type Story = StoryObj<typeof meta>;

export const SlideFromRight: Story = {
  args: { label: "Signs", className: "absolute inset-x-gutter-lg top-gutter-lg", children: null },
  render: (args) => (
    <div className="relative h-60 overflow-hidden rounded-xl bg-band-tint">
      <Toast label={args.label} className={args.className}>
        <p className="w-fit rounded-full bg-surface px-gutter-lg py-gutter-xs text-label-md font-semibold">Leave through Exit 8</p>
      </Toast>
    </div>
  ),
};
