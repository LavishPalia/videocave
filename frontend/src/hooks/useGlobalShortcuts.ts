import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

import {
  GO_TO_ROUTES,
  SEQUENCE_TIMEOUT_MS,
  isModalOpen,
  isTypingTarget,
} from "@/lib/keyboardShortcuts";

interface GlobalShortcutHandlers {
  focusSearch: () => void;
  openHelp: () => void;
}

/** Site-wide keyboard shortcuts: search, help dialog and "g <key>" navigation. */
export const useGlobalShortcuts = ({
  focusSearch,
  openHelp,
}: GlobalShortcutHandlers) => {
  const navigate = useNavigate();
  const pendingGoAt = useRef<number | null>(null);

  // Keep the latest handlers without re-binding the listener on every render.
  const handlers = useRef({ focusSearch, openHelp, navigate });
  handlers.current = { focusSearch, openHelp, navigate };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;

      // Ctrl/⌘ + K focuses search, even while typing elsewhere.
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === "k"
      ) {
        if (isModalOpen()) return;
        event.preventDefault();
        handlers.current.focusSearch();
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (isTypingTarget(event.target)) {
        // Esc leaves a text field so the shortcuts work again.
        if (event.key === "Escape" && event.target instanceof HTMLElement) {
          event.target.blur();
        }
        return;
      }

      if (isModalOpen()) return;

      const key = event.key;

      // Second key of a "g <key>" sequence.
      if (pendingGoAt.current !== null) {
        const withinWindow =
          Date.now() - pendingGoAt.current <= SEQUENCE_TIMEOUT_MS;
        pendingGoAt.current = null;
        const route = GO_TO_ROUTES[key.toLowerCase()];
        if (withinWindow && route) {
          event.preventDefault();
          handlers.current.navigate(route);
          return;
        }
      }

      if (key === "?") {
        event.preventDefault();
        handlers.current.openHelp();
        return;
      }

      if (key === "/") {
        event.preventDefault();
        handlers.current.focusSearch();
        return;
      }

      if (key === "g" && !event.shiftKey) {
        pendingGoAt.current = Date.now();
      }
    };

    // Capture phase: runs before page-level handlers (e.g. the video player),
    // so the second key of "g l" navigates instead of also seeking the video.
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);
};
