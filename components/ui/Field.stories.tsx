import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { FieldDescription, FieldError, FieldLegend, FieldSet } from "./Field";

const meta = { title: "공용 (PRD)/Field", component: FieldSet } satisfies Meta<typeof FieldSet>;
export default meta;
type Story = StoryObj<typeof meta>;

export const RadioGroup: Story = {
  render: () => (
    <FieldSet role="radiogroup">
      <FieldLegend>What kind of ticket do you have?</FieldLegend>
      <label className="flex items-center gap-gutter-sm text-body-md"><input type="radio" name="seat" /> Standing</label>
      <label className="flex items-center gap-gutter-sm text-body-md"><input type="radio" name="seat" /> Reserved seat</label>
      <FieldDescription>Optional. Saved on this phone only.</FieldDescription>
      <FieldError>Pick one to continue.</FieldError>
    </FieldSet>
  ),
};
