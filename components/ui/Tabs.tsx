import * as RadixTabs from "@radix-ui/react-tabs";

export function Tabs({
  items,
  value,
  onChange,
}: {
  items: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <RadixTabs.Root value={value} onValueChange={onChange}>
      <RadixTabs.List className="flex gap-gutter-xs rounded-full bg-surface-low p-gutter-xs">
        {items.map((t) => (
          <RadixTabs.Trigger
            key={t.id}
            value={t.id}
            className="min-h-touch flex-1 rounded-full px-gutter-md text-label-md font-semibold text-on-surface-variant transition-colors duration-120 ease-out motion-reduce:transition-none data-[state=active]:bg-primary data-[state=active]:text-on-primary"
          >
            {t.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
    </RadixTabs.Root>
  );
}
