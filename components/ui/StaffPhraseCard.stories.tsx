import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StaffPhraseCard } from "./StaffPhraseCard";

const meta = { title: "공용 (PRD)/StaffPhraseCard", component: StaffPhraseCard } satisfies Meta<typeof StaffPhraseCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { ko: "3번 출구가 어디예요?", en: "Where is exit 3?" } };
export const AskSomeoneButton: Story = { args: { ko: "3번 출구가 어디예요?", en: "Where is exit 3?", trigger: "button" } };
