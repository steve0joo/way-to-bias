import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DisplayTitle } from "./DisplayTitle";

const meta = {
  title: "화면 틀/DisplayTitle",
  component: DisplayTitle,
  parameters: {
    docs: {
      description: {
        component: "화면마다 하나 두는 큰 대문자 영어 제목이다. 두 줄까지 쓴다. 한국어 문장과 본문에는 쓰지 않는다 (ADR-030).",
      },
    },
  },
} satisfies Meta<typeof DisplayTitle>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { children: "Is this your venue?" } };
