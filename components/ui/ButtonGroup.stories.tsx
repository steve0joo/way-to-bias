import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "./Button";
import { ButtonGroup } from "./ButtonGroup";

const meta = { title: "공용 (PRD)/ButtonGroup", component: ButtonGroup } satisfies Meta<typeof ButtonGroup>;
export default meta;
type Story = StoryObj<typeof meta>;

export const ConfirmAccount: Story = {
  args: {
    "aria-label": "Is this the official account?",
    children: (
      <>
        <Button size="lg">Yes, subscribe</Button>
        <Button variant="outline">Back to results</Button>
        <Button variant="outline">Skip for now</Button>
      </>
    ),
  },
};

export const Horizontal: Story = {
  args: {
    "aria-label": "Answer",
    orientation: "horizontal",
    children: (
      <>
        <Button>Yes</Button>
        <Button variant="outline">No</Button>
      </>
    ),
  },
};
