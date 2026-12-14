"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { History, Sparkles, X } from "lucide-react";
import { Fragment, useLayoutEffect, useRef, useState, type ComponentProps, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { locationMatchParts, locationSuggestions } from "@/lib/location-history";
import { releaseFolderCompletion, withReleaseFolder } from "@/lib/release-folder";
import { cn } from "@/lib/utils";

const LIST_HEADING = "px-2 pt-1 pb-0.5 text-xs font-medium text-muted-foreground";

/**
 * A text field for a download folder that searches the folders used before on
 * this daemon (see `useLocationHistory`) as you type: Arrow Down moves into
 * the matches and Return picks the highlighted one. It stays free text. A
 * path that matches nothing is typed as usual, and Return with nothing
 * highlighted is left to the surrounding form.
 *
 * With `releaseFolder` (a folder name read from the torrent's name, see
 * `releaseFolderName`), typing `/tv/Hou` offers `/tv/House Of The Dragon`:
 * grey text after the caret that Tab or Arrow Right accepts, and the first
 * row of the list.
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
  releaseFolder,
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
  /** Folder name the torrent's release name suggests, completed after the last typed separator. */
  releaseFolder?: string | null;
  inputRef?: RefObject<HTMLInputElement | null>;
  /** Wrapper classes; `inputClassName` styles the field itself. */
  className?: string;
  inputClassName?: string;
}) {
  const ownRef = useRef<HTMLInputElement>(null);
  const fieldRef = inputRef ?? ownRef;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  /** True once the user has typed here; unlike `typed` it survives the list closing. */
  const [edited, setEdited] = useState(false);
  const [focused, setFocused] = useState(false);
  const [caretAtEnd, setCaretAtEnd] = useState(true);
  /** False until the user edits the text: a prefilled default path is not a search. */
  const [typed, setTyped] = useState(false);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  /** Arrow Down opened the list: land on the first folder, so Return picks it instead of submitting. */
  const [openedByArrow, setOpenedByArrow] = useState(false);
  /** The text as of the latest keystroke; the open request for it arrives before the re-render. */
  const typedValue = useRef(value);
  const hasHistory = locations.length > 0 && !disabled;
  const shown = locationSuggestions(locations, value, typed);
  /** The whole path the release name completes the text to; never offered for a prefilled default. */
  const completion = edited && !disabled ? releaseFolderCompletion(value, releaseFolder) : null;
  const listed = withReleaseFolder(shown, completion);
  const ghost = completion && focused && caretAtEnd ? completion.slice(value.length) : "";

  // The grey completion sits over the field in the field's own font and padding,
  // and is hidden once the typed text scrolls sideways.
  useLayoutEffect(() => {
    const field = fieldRef.current;
    const overlay = ghostRef.current;
    if (!ghost || !field || !overlay) return;
    const style = getComputedStyle(field);
    overlay.style.font = style.font;
    overlay.style.letterSpacing = style.letterSpacing;
    overlay.style.paddingLeft = style.paddingLeft;
    overlay.style.paddingRight = style.paddingRight;
    overlay.style.visibility = field.scrollLeft > 0 ? "hidden" : "visible";
  }, [ghost, value, fieldRef]);

  /** What the list would hold for freshly typed `text`. */
  function suggestionsFor(text: string): string[] {
    return withReleaseFolder(
      locationSuggestions(locations, text, true),
      disabled ? null : releaseFolderCompletion(text, releaseFolder)
    );
  }

  function acceptCompletion() {
    if (!completion) return;
    typedValue.current = completion;
    setOpen(false);
    onValueChange(completion);
  }
  function forget(path: string) {
    // Nothing left to list once the last match is gone.
    if (listed.length <= 1) setOpen(false);
    onForget(path);
  }

  return (
    <Autocomplete.Root
      items={withReleaseFolder(locations, completion)}
      // Matching is done by locationSuggestions, not by Base UI's own filter.
      filteredItems={listed}
      value={value}
      disabled={disabled}
      // `open` is only ever true with something to show, so Escape and Return
      // never spend a press on closing an empty list.
      open={open && listed.length > 0}
      // Never while typing: Return on typed text must stay free text for the form.
      autoHighlight={openedByArrow ? "always" : false}
      onValueChange={(next, details) => {
        // Base UI clears the field on Escape while the list is closed. A path must survive that.
        if (details.reason === "escape-key") return;
        if (details.reason === "input-change") {
          typedValue.current = next;
          setTyped(true);
          setEdited(true);
          setOpenedByArrow(false);
          if (suggestionsFor(next).length === 0) setOpen(false);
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
          ? suggestionsFor(typedValue.current)
          : withReleaseFolder(locations, completion);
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
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSelect={(event) => {
            const field = event.currentTarget;
            setCaretAtEnd(field.selectionStart === field.selectionEnd && field.selectionEnd === field.value.length);
          }}
          onKeyDown={(event) => {
            // Tab or Arrow Right takes the grey completion, as in a shell.
            const plain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
            if (ghost && plain && (event.key === "Tab" || event.key === "ArrowRight")) {
              event.preventDefault();
              event.preventBaseUIHandler();
              acceptCompletion();
              return;
            }
            // Keyboard route to Forget; the list's own keys ignore modified presses.
            if (!event.shiftKey || (event.key !== "Delete" && event.key !== "Backspace")) return;
            if (!open || highlighted == null || highlighted === completion) return;
            event.preventDefault();
            forget(highlighted);
          }}
          {...inputProps}
        />
        {ghost ? (
          <div
            ref={ghostRef}
            aria-hidden
            data-slot="location-completion"
            className="pointer-events-none absolute inset-0 flex items-center border border-transparent"
          >
            <span className="min-w-0 overflow-hidden whitespace-pre">
              <span className="invisible">{value}</span>
              <span className="text-muted-foreground">{ghost}</span>
            </span>
          </div>
        ) : null}
        {hasHistory ? (
          <Autocomplete.Trigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                // Auto margins, not a translate, which the button's pressed state would replace.
                className="absolute inset-y-0 right-1 my-auto text-muted-foreground"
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
            className="w-(--anchor-width) min-w-56 origin-(--transform-origin) rounded-lg popup-glass bg-popover p-1 text-sm text-popover-foreground shadow-popup ring-1 ring-foreground/10 outline-hidden"
          >
            <Autocomplete.List aria-label="Recent locations" className="max-h-64 overflow-y-auto">
              {listed.map((path, index) =>
                path === completion ? (
                  <Fragment key={path}>
                    <div className={LIST_HEADING} aria-hidden>
                      From torrent name
                    </div>
                    <Autocomplete.Item
                      value={path}
                      index={index}
                      className="flex min-w-0 cursor-default items-center gap-1.5 rounded-md px-2 py-1.5 font-mono text-xs break-all outline-none hover:bg-muted data-highlighted:bg-muted"
                    >
                      <Sparkles className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="min-w-0">{path}</span>
                    </Autocomplete.Item>
                  </Fragment>
                ) : (
                  <Fragment key={path}>
                    {index === (completion ? 1 : 0) ? (
                      <div className={LIST_HEADING} aria-hidden>
                        Recent locations
                      </div>
                    ) : null}
                    <div
                      role="presentation"
                      className="flex items-center gap-0.5 rounded-md pr-1 hover:bg-muted has-data-highlighted:bg-muted"
                    >
                      <Autocomplete.Item
                        value={path}
                        index={index}
                        className="min-w-0 flex-1 cursor-default rounded-md px-2 py-1.5 font-mono text-xs break-all outline-none"
                      >
                        {locationMatchParts(path, typed ? value : "").map((part, partIndex) =>
                          part.match ? (
                            <mark key={partIndex} className="search-hit">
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
                  </Fragment>
                )
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
