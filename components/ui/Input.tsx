import { useId, type InputHTMLAttributes } from "react";

type Tone = "dark" | "light";

const tones: Record<Tone, { label: string; input: string }> = {
  dark: {
    label: "text-on-surface-variant",
    input: "border-outline-variant bg-surface-lowest text-on-surface placeholder:text-outline",
  },
  light: {
    label: "text-light-on-surface-variant",
    input: "border-light-outline bg-light-surface text-light-on-surface placeholder:text-light-on-surface-variant",
  },
};

export function Input({
  label,
  value,
  onChange,
  tone = "dark",
  ...props
}: { label: string; value: string; onChange: (v: string) => void; tone?: Tone } & Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  const id = useId();
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={id} className={`text-label-md font-semibold ${tones[tone].label}`}>{label}</label>
      <input
        id={id}
        value={value}
        data-tone={tone}
        onChange={(e) => onChange(e.target.value)}
        className={`min-h-touch rounded-md border px-gutter-lg text-body-md ${tones[tone].input}`}
        {...props}
      />
    </div>
  );
}
