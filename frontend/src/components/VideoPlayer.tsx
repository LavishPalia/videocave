import { useEffect, useRef, useState } from "react";
import { IVideo } from "@/types";
import { Loader2, Sparkles } from "lucide-react";
import { useVideoPlayerShortcuts } from "@/hooks/useVideoPlayerShortcuts";

const AMBIENT_STORAGE_KEY = "videocave-ambient-mode";

const VideoPlayer = ({
  isLoading,
  video,
}: {
  isLoading: boolean;
  video: IVideo;
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useVideoPlayerShortcuts(videoRef);
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(AMBIENT_STORAGE_KEY);
    return saved === null ? true : saved === "true";
  });

  useEffect(() => {
    localStorage.setItem(AMBIENT_STORAGE_KEY, String(ambientEnabled));
  }, [ambientEnabled]);

  useEffect(() => {
    if (!ambientEnabled) return;
    const videoEl = videoRef.current;
    const canvasEl = canvasRef.current;
    if (!videoEl || !canvasEl) return;

    const ctx = canvasEl.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;
    const FRAME_INTERVAL_MS = 150;

    const drawFrame = () => {
      if (videoEl.readyState < 2) return;
      try {
        ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
      } catch (_err) {
        // Ignore CORS-tainted frames gracefully
      }
    };

    const tick = (now: number) => {
      if (now - lastDraw >= FRAME_INTERVAL_MS) {
        drawFrame();
        lastDraw = now;
      }
      if (!videoEl.paused && !videoEl.ended) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      cancelAnimationFrame(rafId);
      drawFrame();
      rafId = requestAnimationFrame(tick);
    };

    const handleStop = () => {
      cancelAnimationFrame(rafId);
      drawFrame();
    };

    videoEl.addEventListener("play", startLoop);
    videoEl.addEventListener("loadeddata", drawFrame);
    videoEl.addEventListener("seeked", drawFrame);
    videoEl.addEventListener("pause", handleStop);
    videoEl.addEventListener("ended", handleStop);

    if (!videoEl.paused && !videoEl.ended) {
      startLoop();
    } else {
      drawFrame();
    }

    return () => {
      cancelAnimationFrame(rafId);
      videoEl.removeEventListener("play", startLoop);
      videoEl.removeEventListener("loadeddata", drawFrame);
      videoEl.removeEventListener("seeked", drawFrame);
      videoEl.removeEventListener("pause", handleStop);
      videoEl.removeEventListener("ended", handleStop);
    };
  }, [ambientEnabled, video?.videoFile]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 size={40} className="animate-spin" />
        &nbsp;<p className="text-3xl">Loading...</p>
      </div>
    );
  }

  return (
    <div className="relative w-full group/player">
      {/* Live Ambient Mode glow (Dark mode only, zero clipped edges) */}
      {ambientEnabled && (
        <div
          aria-hidden="true"
          className="hidden dark:block absolute -inset-x-4 -top-5 -bottom-4 z-0 pointer-events-none"
          style={{
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, black 15%, black 85%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 14%, black 58%, transparent 100%)",
            WebkitMaskComposite: "source-in",
            maskImage:
              "linear-gradient(to right, transparent 0%, black 15%, black 85%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 14%, black 58%, transparent 100%)",
            maskComposite: "intersect",
          }}
        >
          <canvas
            ref={canvasRef}
            width={32}
            height={18}
            className="w-full h-full blur-[48px] saturate-[1.4] opacity-45"
          />
        </div>
      )}

      {/* Ambient Mode Toggle (shown on player hover in Dark mode) */}
      <button
        type="button"
        onClick={() => setAmbientEnabled((prev) => !prev)}
        title={ambientEnabled ? "Disable ambient mode" : "Enable ambient mode"}
        className={`hidden dark:inline-flex items-center gap-1.5 absolute top-3 right-3 z-20 px-2.5 py-1 text-xs font-medium rounded-full backdrop-blur-md transition-opacity opacity-0 group-hover/player:opacity-100 focus:opacity-100 ${
          ambientEnabled
            ? "bg-black/65 text-sky-400 border border-sky-400/40"
            : "bg-black/65 text-gray-300 border border-white/15"
        }`}
      >
        <Sparkles size={13} />
        <span>Ambient {ambientEnabled ? "On" : "Off"}</span>
      </button>

      <video
        ref={videoRef}
        crossOrigin="anonymous"
        className="relative z-10 w-full rounded-xl dark:shadow-custom dark:shadow-neutral-900 aspect-video bg-black"
        src={video?.videoFile}
        autoPlay
        controls
      />
    </div>
  );
};

export default VideoPlayer;
