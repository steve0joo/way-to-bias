import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { KoSignChip } from "./KoSignChip";

const meta = { title: "공용 (PRD)/KoSignChip", component: KoSignChip } satisfies Meta<typeof KoSignChip>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { kind: "follow", ko: "마천행", en: "Macheon" } };
export const Avoid: Story = { args: { kind: "avoid", ko: "하남검단산행", en: "Hanam Geomdansan" } };
export const KoreanOnly: Story = { args: { kind: "avoid", ko: "방화 방면" } };
