"use client";

import { useId, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * A text field with its unit (`KiB/s`, `minutes`) inside, at the right edge.
 * The unit shows once there is a value, so an empty field can read
 * "Unlimited" or another placeholder; the room for it is kept either way, so
 * typing never shifts the text. Number spinners are hidden so they don't
 * cover the unit.
 */
export function UnitInput({
  unit,
  value,
  className,
  inputClassName,
  "aria-describedby": describedBy,
  ...props
}: Omit<ComponentProps<typeof Input>, "value" | "className"> & {
  unit?: string;
  value: string;
  /** Wrapper classes (width); `inputClassName` styles the field itself. */
  className?: string;
  inputClassName?: string;
}) {
  const unitId = useId();
  const shown = Boolean(unit && value.trim());
  return (
    <div className={cn("relative min-w-0", className)}>
      <Input
        value={value}
        aria-describedby={cn(describedBy, shown && unitId) || undefined}
        className={cn(
          "w-full min-w-0 tabular [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
          inputClassName
        )}
        // Room for the unit in the field's own font: `ch` slightly over-reserves for the smaller unit text.
        style={unit ? { paddingRight: `calc(${unit.length}ch + 1rem)` } : undefined}
        {...props}
      />
      {shown ? (
        <span
          id={unitId}
          className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-muted-foreground"
        >
          {unit}
        </span>
      ) : null}
    </div>
  );
}
