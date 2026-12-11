import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ErrorState } from "./ErrorState";

const meta = { title: "공용 (PRD)/ErrorState", component: ErrorState } satisfies Meta<typeof ErrorState>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { message: "X search isn't responding right now.", onRetry: () => {}, staffPhrase: { ko: "도움이 필요해요.", en: "I need help." } } };
