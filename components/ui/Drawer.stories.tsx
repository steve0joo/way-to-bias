import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { Drawer } from "./Drawer";
import { Button } from "./Button";

function DrawerDemo({ initiallyExpanded, withFooter }: { initiallyExpanded: boolean; withFooter: boolean }) {
  const [expanded, setExpanded] = useState(initiallyExpanded);
  return (
    <div className="relative h-screen bg-surface-lowest">
      <div className="absolute inset-x-0 bottom-0 top-gutter-md flex flex-col justify-end">
        <Drawer
          label="Route"
          expanded={expanded}
          onExpandedChange={setExpanded}
          peek={<p className="text-body-md text-on-surface">Arrive 19:42</p>}
          footer={withFooter ? <Button className="w-full">Guide me</Button> : undefined}
        >
          <p className="pt-gutter-md text-body-sm text-on-surface-variant">Route details</p>
        </Drawer>
      </div>
    </div>
  );
}

const meta = { title: "범위 안 (카탈로그)/Drawer", component: DrawerDemo } satisfies Meta<typeof DrawerDemo>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Collapsed: Story = { args: { initiallyExpanded: false, withFooter: false } };
export const Expanded: Story = { args: { initiallyExpanded: true, withFooter: false } };
export const WithFooter: Story = { args: { initiallyExpanded: false, withFooter: true } };
