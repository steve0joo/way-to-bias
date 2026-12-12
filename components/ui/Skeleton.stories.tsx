import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Skeleton, SkeletonShape } from "./Skeleton";

const meta = { title: "범위 안 (카탈로그)/Skeleton", component: Skeleton } satisfies Meta<typeof Skeleton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { lines: 3 } };

export const Shapes: Story = {
  args: { lines: 0 },
  render: () => (
    <div className="flex items-start gap-gutter-md">
      <SkeletonShape className="size-10 rounded-full" />
      <div className="flex flex-1 flex-col gap-gutter-sm">
        <SkeletonShape className="h-4 w-1/2 rounded-sm" />
        <SkeletonShape className="h-3 w-1/3 rounded-sm" />
      </div>
    </div>
  ),
};
