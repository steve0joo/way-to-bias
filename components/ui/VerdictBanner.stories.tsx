import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { VerdictBanner } from "./VerdictBanner";

const meta = { title: "공용 (PRD)/VerdictBanner", component: VerdictBanner } satisfies Meta<typeof VerdictBanner>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { verdict: "FOLLOW" } };
export const NotThisWay: Story = { args: { verdict: "NOT_THIS_WAY" } };
export const BothListed: Story = { args: { verdict: "BOTH_LISTED" } };
export const NoTarget: Story = { args: { verdict: "NO_TARGET" } };
export const Unreadable: Story = { args: { verdict: "UNREADABLE" } };
