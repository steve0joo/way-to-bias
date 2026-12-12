import type { FieldsetHTMLAttributes, HTMLAttributes } from "react";

export function FieldSet({ className = "", ...props }: FieldsetHTMLAttributes<HTMLFieldSetElement>) {
  return <fieldset data-slot="field-set" className={`m-0 flex min-w-0 flex-col gap-gutter-sm border-0 p-0 ${className}`} {...props} />;
}

export function FieldLegend({ className = "", ...props }: HTMLAttributes<HTMLLegendElement>) {
  return <legend data-slot="field-legend" className={`mb-gutter-sm p-0 text-body-md font-semibold text-on-surface ${className}`} {...props} />;
}

export function FieldGroup({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="field-group" className={`flex flex-col gap-section ${className}`} {...props} />;
}

export function FieldDescription({ className = "", ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p data-slot="field-description" className={`text-body-sm text-on-surface-variant ${className}`} {...props} />;
}

export function FieldError({ className = "", children, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  if (!children) return null;
  return (
    <p data-slot="field-error" className={`text-body-sm font-semibold text-error ${className}`} {...props}>
      {children}
    </p>
  );
}
