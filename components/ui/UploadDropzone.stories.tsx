import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { UploadDropzone } from "./UploadDropzone";

const meta = {
  title: "범위 안 (카탈로그)/UploadDropzone",
  component: UploadDropzone,
  parameters: {
    docs: {
      description: {
        component:
          "사진 찍기·고르기 입력 (포스터, 표지판). 카탈로그 upload-dropzone / camera-viewfinder. 폰에서 카메라와 저장된 사진 중에 고를 수 있게 `capture`를 두지 않는다.",
      },
    },
  },
} satisfies Meta<typeof UploadDropzone>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { label: "Take or choose a photo", onFile: () => {} } };
