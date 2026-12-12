import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { StatusDot, Tooltip, TooltipContent, TooltipTrigger } from "./Tooltip";

const meta = { title: "공용 (PRD)/Tooltip", component: Tooltip } satisfies Meta<typeof Tooltip>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AlertsOn: Story = {
  args: {
    children: (
      <>
        <TooltipTrigger className="text-label-md font-medium">
          <StatusDot tone="live" />
          Alerts on
        </TooltipTrigger>
        <TooltipContent>Watching @NOVA9_official for new posts. Last checked 16:02.</TooltipContent>
      </>
    ),
  },
};

export const AlertsPaused: Story = {
  args: {
    children: (
      <>
        <TooltipTrigger className="text-label-md font-medium text-on-surface-variant">
          <StatusDot tone="off" />
          Alerts paused
        </TooltipTrigger>
        <TooltipContent>Couldn&apos;t check @NOVA9_official. Tap Retry to try again.</TooltipContent>
      </>
    ),
  },
};
