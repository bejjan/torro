"use client";

import { ChevronDown, Info, LogOut, Search, Server, Settings, X } from "lucide-react";
import type { ReactNode } from "react";
import { Brand } from "@/components/app/brand";
import { DragResizeHandle } from "@/components/app/drag-resize-handle";
import { SidebarNavItem } from "@/components/app/sidebar-nav-item";
import { ThemeMenuSub } from "@/components/app/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/**
 * The desktop sidebar holds what the top bar used to. The logo opens the app
 * menu (About, Connection Manager, Theme, Sign out). Below it, a list of
 * actions like Claude's: Search (which turns into the search field while in
 * use), Add file…, Add magnet…, Add from URL… and Settings…. Then the filters,
 * and the activity monitor at the foot, as tall as its top edge is dragged.
 * Phones keep the top bar, since their sidebar is a sheet that is usually closed.
 */
export function AppSidebar({
  watchFolder,
  addActions,
  search,
  searchOpen,
  searchHint,
  onOpenSearch,
  onCloseSearch,
  activity,
  onResizeActivity,
  children,
  showConnectionManager,
  onAbout,
  onConnectionManager,
  onPreferences,
  onSignOut,
  className,
}: {
  /** The watched folder's row, above the add rows (absent unless a folder is watched). */
  watchFolder?: ReactNode;
  /** The Add file, Add magnet and Add from URL rows. */
  addActions: ReactNode;
  /** The search field, in place of the Search row while `searchOpen`. */
  search: ReactNode;
  searchOpen: boolean;
  /** The search shortcut (⌘F), shown on the Search row. */
  searchHint?: string;
  onOpenSearch: () => void;
  /** The close button in the field: clear the search and turn it back into the row. */
  onCloseSearch: () => void;
  /** The activity monitor, at the foot. */
  activity?: ReactNode;
  /** Drag of the activity panel's top edge, in pixels (negative is up). */
  onResizeActivity?: (dy: number) => void;
  /** The filters; they take the remaining height and scroll. */
  children: ReactNode;
  showConnectionManager: boolean;
  onAbout: () => void;
  onConnectionManager: () => void;
  onPreferences: () => void;
  onSignOut: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex h-full min-h-0 min-w-0 flex-col", className)}>
      <div className="flex min-w-0 shrink-0 items-center px-2 pt-2">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                className="h-8 min-w-0 shrink justify-start gap-1 px-1.5"
                aria-label="torro menu"
              />
            }
          >
            <Brand className="min-w-0" markClassName="size-6" />
            <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-52">
            <DropdownMenuItem className="whitespace-nowrap" onClick={onAbout}>
              <Info /> About torro
            </DropdownMenuItem>
            {showConnectionManager ? (
              <DropdownMenuItem className="whitespace-nowrap" onClick={onConnectionManager}>
                <Server /> Connection Manager…
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator />
            <ThemeMenuSub />
            <DropdownMenuSeparator />
            <DropdownMenuItem className="whitespace-nowrap" onClick={onSignOut}>
              <LogOut /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <nav aria-label="Actions" className="grid min-w-0 shrink-0 gap-0.5 px-2 pt-2">
        {searchOpen ? (
          // The same height as the row it replaces, so nothing below moves.
          <div className="relative min-w-0">
            {search}
            <Button
              variant="ghost"
              size="icon-xs"
              // Centered with auto margins, not a translate: the button's pressed state sets its
              // own translate, which would drop it half its height.
              className="absolute inset-y-0 right-1 my-auto text-muted-foreground hover:text-foreground"
              aria-label="Close search"
              title="Close search (Esc)"
              // Keep focus in the field, so closing is not first a blur.
              onMouseDown={(event) => event.preventDefault()}
              onClick={onCloseSearch}
            >
              <X />
            </Button>
          </div>
        ) : (
          <SidebarNavItem icon={<Search />} label="Search" hint={searchHint} onClick={onOpenSearch} />
        )}
        {watchFolder}
        {addActions}
        {/* Rows that open a dialog end in an ellipsis; Search does not. */}
        <SidebarNavItem icon={<Settings />} label="Settings…" onClick={onPreferences} />
      </nav>
      <div className="min-h-0 flex-1">{children}</div>
      {activity ? (
        <div className="relative min-w-0 shrink-0 border-t border-sidebar-border px-1">
          {onResizeActivity ? (
            <DragResizeHandle variant="row" ariaLabel="Resize activity monitor" onDelta={onResizeActivity} />
          ) : null}
          {activity}
        </div>
      ) : null}
    </div>
  );
}
