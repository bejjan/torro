"use client";

import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Classes of a sidebar list row; also used to render one through a `render` prop (a popover trigger). */
export const SIDEBAR_NAV_ITEM_CLASS =
  "flex h-8 w-full min-w-0 cursor-default items-center gap-2.5 rounded-md px-2 text-left text-sm text-sidebar-foreground outline-none hover:bg-sidebar-accent/60 dark:hover:bg-sidebar-accent/50 focus-visible:ring-2 focus-visible:ring-ring aria-expanded:bg-sidebar-accent/60 dark:aria-expanded:bg-sidebar-accent/50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

/**
 * A row of the sidebar's action list (Add torrent, Search, Preferences): an
 * icon, a label, and an optional shortcut hint at the right edge.
 */
export function SidebarNavItem({
  icon,
  label,
  hint,
  className,
  ...props
}: Omit<ComponentProps<"button">, "children"> & {
  icon: ReactNode;
  label: string;
  /** A keyboard shortcut such as ⌘F, shown muted at the right. */
  hint?: string;
}) {
  return (
    <button type="button" className={cn(SIDEBAR_NAV_ITEM_CLASS, className)} {...props}>
      <SidebarNavItemContent icon={icon} label={label} hint={hint} />
    </button>
  );
}

export function SidebarNavItemContent({ icon, label, hint }: { icon: ReactNode; label: string; hint?: string }) {
  return (
    <>
      {icon}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {hint ? <kbd className="shrink-0 font-sans text-xs text-muted-foreground">{hint}</kbd> : null}
    </>
  );
}
