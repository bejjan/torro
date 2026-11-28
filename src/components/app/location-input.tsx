"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { History, X } from "lucide-react";
import { useRef, useState, type ComponentProps, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { locationMatchParts, locationSuggestions } from "@/lib/location-history";
import { cn } from "@/lib/utils";

/**
 * A text field for a download folder that searches the folders used before on
 * this daemon (see `useLocationHistory`) as you type: Arrow Down moves into
 * the matches and Return picks the highlighted one. It stays free text. A
 * path that matches nothing is typed as usual, and Return with nothing
 * highlighted is left to the surrounding form.
 *
 * Built on Base UI's Autocomplete, which supplies the combobox semantics
 * (`role="combobox"`, `aria-activedescendant`, a `listbox` of options). The
 * matching itself is `locationSuggestions` in the pure module.
 */
export function LocationInput({
  value,
  onValueChange,
  locations,
  onForget,
  inputRef,
  className,
  inputClassName,
  disabled,
  ...inputProps
}: Omit<ComponentProps<typeof Input>, "value" | "onChange" | "ref" | "className"> & {
  value: string;
  onValueChange: (value: string) => void;
  /** Folders to offer, best first. */
  locations: readonly string[];
  /** Remove one folder from the history. */
  onForget: (path: string) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
  /** Wrapper classes; `inputClassName` styles the field itself. */
  className?: string;
  inputClassName?: string;
}) {
  const ownRef = useRef<HTMLInputElement>(null);
  const fieldRef = inputRef ?? ownRef;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  /** False until the user edits the text: a prefilled default path is not a search. */
  const [typed, setTyped] = useState(false);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  /** Arrow Down opened the list: land on the first folder, so Return picks it instead of submitting. */
  const [openedByArrow, setOpenedByArrow] = useState(false);
  /** The text as of the latest keystroke; the open request for it arrives before the re-render. */
  const typedValue = useRef(value);
  const hasHistory = locations.length > 0 && !disabled;
  const shown = locationSuggestions(locations, value, typed);

  function forget(path: string) {
    // Nothing left to list once the last match is gone.
    if (shown.length <= 1) setOpen(false);
    onForget(path);
  }

  return (
    <Autocomplete.Root
      items={locations}
      // Matching is done by locationSuggestions, not by Base UI's own filter.
      filteredItems={shown}
      value={value}
      disabled={disabled}
      // `open` is only ever true with something to show, so Escape and Return
      // never spend a press on closing an empty list.
      open={open && shown.length > 0}
      // Never while typing: Return on typed text must stay free text for the form.
      autoHighlight={openedByArrow ? "always" : false}
      onValueChange={(next, details) => {
        // Base UI clears the field on Escape while the list is closed. A path must survive that.
        if (details.reason === "escape-key") return;
        if (details.reason === "input-change") {
          typedValue.current = next;
          setTyped(true);
          setOpenedByArrow(false);
          if (locationSuggestions(locations, next, true).length === 0) setOpen(false);
        }
        onValueChange(next);
      }}
      onOpenChange={(next, details) => {
        if (!next) {
          setOpen(false);
          setTyped(false);
          setOpenedByArrow(false);
          return;
        }
        // Typing opens the list only when something matches. The button and
        // Arrow Down ask for the list itself, so they show every folder.
        const byTyping = details.reason === "input-change";
        const candidates = byTyping
          ? locationSuggestions(locations, typedValue.current, true)
          : locations;
        if (candidates.length === 0) return;
        if (!byTyping) setTyped(false);
        setOpenedByArrow(details.reason === "list-navigation");
        setOpen(true);
      }}
      onItemHighlighted={(path) => setHighlighted(typeof path === "string" ? path : null)}
    >
      <div ref={wrapperRef} className={cn("relative min-w-0", className)}>
        <Autocomplete.Input
          ref={fieldRef}
          render={<Input className={cn(hasHistory && "pr-8", inputClassName)} />}
          onKeyDown={(event) => {
            // Keyboard route to Forget; the list's own keys ignore modified presses.
            if (!event.shiftKey || (event.key !== "Delete" && event.key !== "Backspace")) return;
            if (!open || highlighted == null) return;
            event.preventDefault();
            forget(highlighted);
          }}
          {...inputProps}
        />
        {hasHistory ? (
          <Autocomplete.Trigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
                aria-label="Recent locations"
                title="Recent locations"
              />
            }
          >
            <History />
          </Autocomplete.Trigger>
        ) : null}
      </div>
      <Autocomplete.Portal>
        <Autocomplete.Positioner
          anchor={wrapperRef}
          align="start"
          sideOffset={4}
          className="isolate z-50"
        >
          <Autocomplete.Popup
            data-slot="location-suggestions"
            className="w-(--anchor-width) min-w-56 origin-(--transform-origin) rounded-lg bg-popover p-1 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
          >
            <div className="px-2 pt-1 pb-0.5 text-xs font-medium text-muted-foreground" aria-hidden>
              Recent locations
            </div>
            <Autocomplete.List aria-label="Recent locations" className="max-h-64 overflow-y-auto">
              {(path: string) => (
                <div
                  key={path}
                  role="presentation"
                  className="flex items-center gap-0.5 rounded-md pr-1 hover:bg-muted has-data-highlighted:bg-muted"
                >
                  <Autocomplete.Item
                    value={path}
                    className="min-w-0 flex-1 cursor-default rounded-md px-2 py-1.5 font-mono text-xs break-all outline-none"
                  >
                    {locationMatchParts(path, typed ? value : "").map((part, index) =>
                      part.match ? (
                        <mark key={index} className="search-hit">
                          {part.text}
                        </mark>
                      ) : (
                        part.text
                      )
                    )}
                  </Autocomplete.Item>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="text-muted-foreground"
                    // Focus stays in the field, so this is a pointer target; Shift+Delete is the key for it.
                    tabIndex={-1}
                    aria-label={`Forget ${path}`}
                    title="Forget this location (Shift+Delete)"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => forget(path)}
                  >
                    <X />
                  </Button>
                </div>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
