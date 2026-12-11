import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import matched from "@/mocks/poster.matched.json";
import { PosterScan } from "./PosterScan";

const meta = { title: "공용 (PRD)/PosterScan", component: PosterScan } satisfies Meta<typeof PosterScan>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Reading: Story = { args: { source: "photo", extracted: null } };
export const ReadingLink: Story = { args: { source: "link", extracted: null } };
export const Revealing: Story = { args: { source: "photo", extracted: matched.extracted } };
export const SomeMissing: Story = { args: { source: "link", extracted: { ...matched.extracted, artist: null, dates: [] } } };
