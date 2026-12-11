import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { UploadDropzone } from "./UploadDropzone";

const meta = { title: "범위 안 (카탈로그)/UploadDropzone", component: UploadDropzone } satisfies Meta<typeof UploadDropzone>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { label: "Take or choose a photo", onFile: () => {} } };
