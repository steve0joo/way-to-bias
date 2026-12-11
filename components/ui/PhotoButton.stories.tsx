import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PhotoButton } from "./PhotoButton";

const meta = {
  title: "범위 안 (카탈로그)/PhotoButton",
  component: PhotoButton,
  parameters: {
    docs: {
      description: {
        component:
          "아이콘이 붙은 사진 입력 버튼. `camera`는 주 버튼 모양이고 `capture=\"environment\"`로 폰의 뒤 카메라를 바로 연다. `library`는 보조 버튼 모양이고 저장된 사진을 고른다. JPG·PNG만 받는다.",
      },
    },
  },
} satisfies Meta<typeof PhotoButton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Camera: Story = { args: { source: "camera", label: "Scan your poster", onFile: () => {} } };
export const Library: Story = { args: { source: "library", label: "Choose a photo", onFile: () => {} } };
export const Soft: Story = {
  args: { source: "library", variant: "soft", label: "Choose a photo", onFile: () => {} },
  parameters: { backgrounds: { default: "light" } },
};
