"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { isMacPlatform } from "@/lib/deluge/escape-selection";
import {
  NOTIFY_TEST_SENT_TITLE,
  notifyTestSentHint,
  testDownloadFinishedNotificationFromGesture,
} from "@/lib/notify-complete";
import { cn } from "@/lib/utils";

const FULL_LABEL = "Test notification";

export function NotifyTestButton({
  className,
  size = "xs",
  variant = "ghost",
  label = FULL_LABEL,
}: {
  className?: string;
  size?: "xs" | "sm" | "default";
  variant?: "ghost" | "outline" | "secondary";
  /** Visible text. A short label keeps the full name for screen readers and as a tooltip. */
  label?: string;
}) {
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={cn("shrink-0", className)}
      title={label === FULL_LABEL ? undefined : "Send a test notification"}
      aria-label={label === FULL_LABEL ? undefined : "Send a test notification"}
      onClick={() => {
        void testDownloadFinishedNotificationFromGesture().then((result) => {
          if (result.ok) {
            // The browser accepted it; whether the OS shows it is out of our hands.
            toast.success(NOTIFY_TEST_SENT_TITLE, {
              description: notifyTestSentHint(isMacPlatform(navigator.userAgent)),
            });
            return;
          }
          if (result.reason === "error") toast.error(result.message);
          else toast.message(result.message);
        });
      }}
    >
      {label}
    </Button>
  );
}
