import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./Card";

const meta = { title: "공용 (PRD)/Card", component: Card } satisfies Meta<typeof Card>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { args: { children: "Card content" } };

export const Outline: Story = {
  render: () => (
    <Card tone="outline" className="flex flex-col gap-gutter-lg">
      <CardHeader>
        <CardTitle>Your ticket</CardTitle>
        <CardDescription>For arrival directions. Saved on this phone only.</CardDescription>
      </CardHeader>
      <CardContent>Card content</CardContent>
      <CardFooter className="text-body-sm">Card footer</CardFooter>
    </Card>
  ),
};
