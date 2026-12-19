import { RefObject, useEffect } from "react";

import { isModalOpen, isTypingTarget } from "@/lib/keyboardShortcuts";

// Keys the browser's built-in video controls already handle while the
// <video> element itself has focus; handling them again would double-act.
const NATIVE_VIDEO_KEYS = new Set([" ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);

const isInteractiveElement = (el: HTMLElement) =>
  Boolean(el.closest("button, a, summary, [role='button'], [role='menuitem']"));

const seekBy = (video: HTMLVideoElement, seconds: number) => {
  const duration = Number.isFinite(video.duration) ? video.duration : Infinity;
  video.currentTime = Math.min(Math.max(video.currentTime + seconds, 0), duration);
};

const togglePlay = (video: HTMLVideoElement) => {
  if (video.paused || video.ended) {
    video.play().catch(() => {
      /* autoplay policies may reject; nothing else to do */
    });
  } else {
    video.pause();
  }
};

const toggleFullscreen = (video: HTMLVideoElement) => {
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  } else {
    video.requestFullscreen?.().catch(() => {});
  }
};

/** YouTube-style keyboard controls for the watch page's video player. */
export const useVideoPlayerShortcuts = (
  videoRef: RefObject<HTMLVideoElement | null>
) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const video = videoRef.current;
      if (!video || event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target) || isModalOpen()) return;

      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target === video && NATIVE_VIDEO_KEYS.has(event.key)) return;

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

      switch (key) {
        case " ":
          // Space activates focused buttons/links; leave that behaviour alone.
          if (target && isInteractiveElement(target)) return;
          togglePlay(video);
          break;
        case "k":
          togglePlay(video);
          break;
        case "j":
          seekBy(video, -10);
          break;
        case "l":
          seekBy(video, 10);
          break;
        case "ArrowLeft":
          seekBy(video, -5);
          break;
        case "ArrowRight":
          seekBy(video, 5);
          break;
        case "m":
          video.muted = !video.muted;
          break;
        case "f":
          toggleFullscreen(video);
          break;
        default:
          if (/^[0-9]$/.test(key) && !event.shiftKey && Number.isFinite(video.duration)) {
            video.currentTime = (Number(key) / 10) * video.duration;
            break;
          }
          return;
      }

      event.preventDefault();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [videoRef]);
};
