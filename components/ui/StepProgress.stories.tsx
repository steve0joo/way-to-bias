import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StepProgress } from "./StepProgress";

const meta = {
  title: "화면 틀/StepProgress",
  component: StepProgress,
  parameters: {
    docs: {
      description: {
        component: "단계 수(`6 / 10`)와 단계마다 한 칸인 눈금이다. `ScreenBand` 안에 두면 띠의 글자색을 따른다. 오른쪽 `label`에는 탈것 칩이나 `Arrived`를 넣는다.",
      },
    },
  },
} satisfies Meta<typeof StepProgress>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Midway: Story = { args: { current: 6, total: 10 } };
export const Arrived: Story = { args: { current: 10, total: 10, label: "Arrived" } };
