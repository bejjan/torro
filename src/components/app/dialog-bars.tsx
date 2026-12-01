"use client";

import type { ComponentProps, ReactNode } from "react";
import { DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * Title bar for framed dialogs (Preferences, Connection Manager): the title above a divider.
 * Pair with `LARGE_DIALOG_FRAME` or `LARGE_DIALOG_CLASS` on `DialogContent`, a scrolling body
 * that takes the remaining height, and `DialogActionBar` at the bottom.
 */
export function DialogTitleBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <DialogHeader className={cn("shrink-0 border-b px-3 py-4 sm:px-4", className)}>
      <DialogTitle>{children}</DialogTitle>
    </DialogHeader>
  );
}

/** Footer bar for framed dialogs: the buttons below a divider, flush with the dialog edges. */
export function DialogActionBar({ className, ...props }: ComponentProps<typeof DialogFooter>) {
  return <DialogFooter className={cn("m-0 shrink-0 rounded-none p-3 sm:p-4", className)} {...props} />;
}
