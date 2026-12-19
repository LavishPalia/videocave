export const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);

/** Label for the platform's primary modifier key. */
export const modKeyLabel = isMac ? "⌘" : "Ctrl";

export interface ShortcutDefinition {
  /** Keys shown in the help dialog, e.g. ["g", "h"] for a sequence. */
  keys: string[];
  description: string;
}

export interface ShortcutGroup {
  title: string;
  shortcuts: ShortcutDefinition[];
}

/** Single source of truth for the shortcuts shown in the help dialog. */
export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: "General",
    shortcuts: [
      { keys: ["/"], description: "Focus search" },
      { keys: [modKeyLabel, "K"], description: "Focus search" },
      { keys: ["?"], description: "Show keyboard shortcuts" },
      { keys: ["Esc"], description: "Leave search box / close dialog" },
    ],
  },
  {
    title: "Navigation",
    shortcuts: [
      { keys: ["g", "h"], description: "Go to Home" },
      { keys: ["g", "s"], description: "Go to Subscriptions" },
      { keys: ["g", "y"], description: "Go to History" },
      { keys: ["g", "p"], description: "Go to Playlists" },
      { keys: ["g", "v"], description: "Go to Your videos" },
      { keys: ["g", "w"], description: "Go to Watch later" },
      { keys: ["g", "l"], description: "Go to Liked videos" },
      { keys: ["g", ","], description: "Go to Settings" },
    ],
  },
  {
    title: "Video player",
    shortcuts: [
      { keys: ["k"], description: "Play / pause" },
      { keys: ["Space"], description: "Play / pause" },
      { keys: ["j"], description: "Rewind 10 seconds" },
      { keys: ["l"], description: "Forward 10 seconds" },
      { keys: ["←"], description: "Rewind 5 seconds" },
      { keys: ["→"], description: "Forward 5 seconds" },
      { keys: ["m"], description: "Mute / unmute" },
      { keys: ["f"], description: "Toggle full screen" },
      { keys: ["0–9"], description: "Jump to 0% – 90% of the video" },
    ],
  },
];

/** Routes reached with the "g then <key>" sequences. */
export const GO_TO_ROUTES: Record<string, string> = {
  h: "/",
  s: "/subscriptions",
  y: "/history",
  p: "/playlists",
  v: "/your-videos",
  w: "/playlist?list=WL",
  l: "/playlist?list=LL",
  ",": "/settings",
};

/** Milliseconds allowed between the two keys of a sequence such as "g h". */
export const SEQUENCE_TIMEOUT_MS = 1000;

/**
 * True when the key event comes from somewhere the user is typing, so
 * single-key shortcuts must not fire.
 */
export const isTypingTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") {
    const type = (target as HTMLInputElement).type;
    return !["checkbox", "radio", "button", "submit", "range", "file"].includes(
      type
    );
  }
  return false;
};

/** True while a modal dialog is open; page-level shortcuts stay inactive. */
export const isModalOpen = () =>
  Boolean(
    document.querySelector(
      '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]'
    )
  );

/** Leaves fullscreen (e.g. a fullscreen video) so page UI is visible again. */
export const exitFullscreen = async () => {
  if (!document.fullscreenElement) return;
  try {
    await document.exitFullscreen();
  } catch {
    // Already left fullscreen, or the browser refused; nothing to do.
  }
};
