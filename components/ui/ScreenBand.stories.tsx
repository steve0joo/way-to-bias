import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "./Button";
import { DisplayTitle } from "./DisplayTitle";
import { ScreenBand } from "./ScreenBand";

const meta = {
  title: "화면 틀/ScreenBand",
  component: ScreenBand,
  parameters: {
    docs: {
      description: {
        component:
          "화면 위나 아래를 채우는 색 띠다. 제목과 주 버튼을 담는다. 라임 띠 위의 버튼은 `inverse`를 쓴다. 알림처럼 위에서 덮는 띠는 `crimson`과 `round=\"bottom\"`, 아래에서 올라오는 띠는 `round=\"top\"`이다.",
      },
    },
  },
} satisfies Meta<typeof ScreenBand>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Lime: Story = {
  args: { round: "top", className: "flex flex-col gap-gutter-lg" },
  render: (args) => (
    <ScreenBand {...args}>
      <DisplayTitle>Is this your venue?</DisplayTitle>
      <Button variant="inverse" size="lg">Confirm</Button>
    </ScreenBand>
  ),
};

export const Crimson: Story = { args: { tone: "crimson", round: "bottom", children: "On-site MD sales: booth info posted" } };
