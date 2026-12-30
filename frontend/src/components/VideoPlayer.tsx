import { useCallback, useEffect, useRef, useState } from "react";
import { IVideo } from "@/types";
import {
  Loader2,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RectangleHorizontal,
  Repeat,
  RotateCcw,
  RotateCw,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useVideoPlayerShortcuts } from "@/hooks/useVideoPlayerShortcuts";
import { formatDuration } from "@/utils/formatDuration";

const AMBIENT_STORAGE_KEY = "videocave-ambient-mode";
const PLAYBACK_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

interface VideoPlayerProps {
  isLoading: boolean;
  video: IVideo;
  isTheater?: boolean;
  onToggleTheater?: () => void;
}

const VideoPlayer = ({
  isLoading,
  video,
  isTheater = false,
  onToggleTheater,
}: VideoPlayerProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  useVideoPlayerShortcuts(videoRef);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isLooping, setIsLooping] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPercent, setHoverPercent] = useState(0);
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(AMBIENT_STORAGE_KEY);
    return saved === null ? true : saved === "true";
  });

  const canUsePiP =
    typeof document !== "undefined" && "pictureInPictureEnabled" in document;

  useEffect(() => {
    localStorage.setItem(AMBIENT_STORAGE_KEY, String(ambientEnabled));
  }, [ambientEnabled]);

  // Ambient glow canvas loop (dark mode only)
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

  // Track fullscreen changes
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    setShowControls(true);
    hideTimerRef.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused && !showSettings) {
        setShowControls(false);
      }
    }, 2600);
  }, [showSettings]);

  const togglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
    scheduleHideControls();
  }, [scheduleHideControls]);

  const skip = useCallback((seconds: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = Math.min(
      Math.max(0, el.currentTime + seconds),
      el.duration || 0
    );
    scheduleHideControls();
  }, [scheduleHideControls]);

  const toggleMute = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setIsMuted(el.muted);
  }, []);

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = videoRef.current;
    const next = parseFloat(e.target.value);
    setVolume(next);
    if (el) {
      el.volume = next;
      el.muted = next === 0;
      setIsMuted(next === 0);
    }
  };

  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  const toggleLoop = () => {
    setIsLooping((prev) => {
      const next = !prev;
      if (videoRef.current) videoRef.current.loop = next;
      return next;
    });
  };

  const togglePiP = async () => {
    const el = videoRef.current;
    if (!el || !canUsePiP) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await el.requestPictureInPicture();
      }
    } catch {
      // Ignore PiP rejection gracefully
    }
  };

  const toggleFullscreen = async () => {
    const container = containerRef.current;
    if (!container) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await container.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen rejection gracefully
    }
  };

  const seekFromClientX = (clientX: number) => {
    const bar = progressBarRef.current;
    const el = videoRef.current;
    if (!bar || !el || !duration) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    el.currentTime = ratio * duration;
    setCurrentTime(ratio * duration);
  };

  const handleProgressHover = (e: React.MouseEvent<HTMLDivElement>) => {
    const bar = progressBarRef.current;
    if (!bar || !duration) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setHoverPercent(ratio * 100);
    setHoverTime(ratio * duration);
  };

  const updateBuffered = () => {
    const el = videoRef.current;
    if (!el || !el.duration || el.buffered.length === 0) return;
    const end = el.buffered.end(el.buffered.length - 1);
    setBufferedPercent(Math.min(100, (end / el.duration) * 100));
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center w-full rounded-xl aspect-video bg-muted/40">
        <Loader2 size={36} className="animate-spin text-sky-500" />
        <p className="ml-3 text-lg text-muted-foreground">Loading video...</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHideControls}
      onMouseLeave={() => {
        if (isPlaying && !showSettings) setShowControls(false);
      }}
      className={`relative w-full select-none group/player ${
        isFullscreen ? "bg-black flex items-center justify-center" : ""
      }`}
    >
      {/* Live Ambient Mode glow (Dark mode only, non-fullscreen) */}
      {ambientEnabled && !isFullscreen && (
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

      <div
        className={`relative z-10 w-full overflow-hidden bg-black ${
          isFullscreen ? "h-full w-full" : "rounded-xl dark:shadow-custom dark:shadow-neutral-900 aspect-video"
        }`}
      >
        <video
          ref={videoRef}
          crossOrigin="anonymous"
          className="w-full h-full object-contain cursor-pointer"
          src={video?.videoFile}
          autoPlay
          playsInline
          onClick={() => {
            if (showSettings) {
              setShowSettings(false);
            } else {
              togglePlay();
            }
          }}
          onDoubleClick={toggleFullscreen}
          onPlay={() => setIsPlaying(true)}
          onPause={() => {
            setIsPlaying(false);
            setShowControls(true);
          }}
          onLoadedMetadata={(e) => {
            setDuration(e.currentTarget.duration || 0);
            updateBuffered();
          }}
          onTimeUpdate={(e) => {
            setCurrentTime(e.currentTarget.currentTime);
            updateBuffered();
          }}
          onProgress={updateBuffered}
          onWaiting={() => setIsBuffering(true)}
          onPlaying={() => setIsBuffering(false)}
          onCanPlay={() => setIsBuffering(false)}
          onEnded={() => {
            setIsPlaying(false);
            setShowControls(true);
          }}
        />

        {/* Center buffering spinner */}
        {isBuffering && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <Loader2 size={44} className="animate-spin text-white drop-shadow" />
          </div>
        )}

        {/* Controls overlay */}
        <div
          className={`absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 px-3 pb-2.5 pt-10 bg-gradient-to-t from-black/85 via-black/45 to-transparent transition-opacity duration-200 ${
            showControls || !isPlaying || showSettings
              ? "opacity-100"
              : "opacity-0 pointer-events-none"
          }`}
        >
          {/* Custom scrub bar */}
          <div
            ref={progressBarRef}
            onClick={(e) => seekFromClientX(e.clientX)}
            onMouseMove={handleProgressHover}
            onMouseLeave={() => setHoverTime(null)}
            className="relative h-3 flex items-center cursor-pointer group/scrub"
          >
            {hoverTime !== null && (
              <div
                style={{ left: `${hoverPercent}%` }}
                className="absolute -top-7 -translate-x-1/2 px-1.5 py-0.5 text-[11px] font-medium text-white bg-black/85 rounded pointer-events-none"
              >
                {formatDuration(Math.floor(hoverTime))}
              </div>
            )}
            <div className="relative w-full h-1 group-hover/scrub:h-1.5 rounded-full bg-white/25 transition-all">
              <div
                style={{ width: `${bufferedPercent}%` }}
                className="absolute inset-y-0 left-0 rounded-full bg-white/40"
              />
              <div
                style={{ width: `${progressPercent}%` }}
                className="absolute inset-y-0 left-0 rounded-full bg-sky-500"
              />
              <div
                style={{ left: `${progressPercent}%` }}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 size-3 rounded-full bg-sky-500 shadow opacity-0 group-hover/scrub:opacity-100 transition-opacity"
              />
            </div>
          </div>

          {/* Bottom buttons row */}
          <div className="flex items-center justify-between text-white">
            {/* Left controls */}
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="p-1.5 rounded-full hover:bg-white/15 transition-colors"
              >
                {isPlaying ? <Pause size={20} /> : <Play size={20} />}
              </button>

              <button
                type="button"
                onClick={() => skip(-10)}
                aria-label="Rewind 10 seconds"
                title="Rewind 10s"
                className="hidden sm:inline-flex p-1.5 rounded-full hover:bg-white/15 transition-colors"
              >
                <RotateCcw size={17} />
              </button>

              <button
                type="button"
                onClick={() => skip(10)}
                aria-label="Forward 10 seconds"
                title="Forward 10s"
                className="hidden sm:inline-flex p-1.5 rounded-full hover:bg-white/15 transition-colors"
              >
                <RotateCw size={17} />
              </button>

              {/* Volume */}
              <div className="flex items-center gap-1 group/vol">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? "Unmute" : "Mute"}
                  className="p-1.5 rounded-full hover:bg-white/15 transition-colors"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX size={19} />
                  ) : (
                    <Volume2 size={19} />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  aria-label="Volume"
                  className="w-0 group-hover/vol:w-16 focus:w-16 opacity-0 group-hover/vol:opacity-100 focus:opacity-100 transition-all accent-sky-500 cursor-pointer"
                />
              </div>

              <span className="ml-1 text-xs tabular-nums text-white/90">
                {formatDuration(Math.floor(currentTime))} /{" "}
                {formatDuration(Math.floor(duration))}
              </span>
            </div>

            {/* Right controls */}
            <div className="relative flex items-center gap-1">
              {/* Settings popover */}
              {showSettings && (
                <div className="absolute right-0 bottom-11 w-56 p-2 rounded-xl bg-neutral-900/95 border border-white/15 backdrop-blur-md text-xs shadow-xl space-y-2">
                  <div className="flex items-center justify-between px-2 py-1">
                    <span className="inline-flex items-center gap-1.5 text-white/90">
                      <Sparkles size={13} />
                      Ambient mode
                    </span>
                    <button
                      type="button"
                      onClick={() => setAmbientEnabled((prev) => !prev)}
                      className={`px-2 py-0.5 rounded-full font-medium ${
                        ambientEnabled
                          ? "bg-sky-500 text-white"
                          : "bg-white/15 text-white/75"
                      }`}
                    >
                      {ambientEnabled ? "On" : "Off"}
                    </button>
                  </div>

                  <div className="flex items-center justify-between px-2 py-1">
                    <span className="inline-flex items-center gap-1.5 text-white/90">
                      <Repeat size={13} />
                      Loop
                    </span>
                    <button
                      type="button"
                      onClick={toggleLoop}
                      className={`px-2 py-0.5 rounded-full font-medium ${
                        isLooping
                          ? "bg-sky-500 text-white"
                          : "bg-white/15 text-white/75"
                      }`}
                    >
                      {isLooping ? "On" : "Off"}
                    </button>
                  </div>

                  <div className="border-t border-white/10 pt-2 px-2">
                    <p className="mb-1.5 text-white/60">Playback speed</p>
                    <div className="grid grid-cols-4 gap-1">
                      {PLAYBACK_RATES.map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => handleRateChange(rate)}
                          className={`py-1 rounded font-medium transition-colors ${
                            playbackRate === rate
                              ? "bg-sky-500 text-white"
                              : "bg-white/10 text-white/80 hover:bg-white/20"
                          }`}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowSettings((prev) => !prev)}
                aria-label="Player settings"
                title="Settings"
                className={`p-1.5 rounded-full hover:bg-white/15 transition-colors ${
                  showSettings ? "bg-white/15" : ""
                }`}
              >
                <Settings size={18} />
              </button>

              {canUsePiP && (
                <button
                  type="button"
                  onClick={togglePiP}
                  aria-label="Picture in picture"
                  title="Picture-in-Picture"
                  className="hidden sm:inline-flex p-1.5 rounded-full hover:bg-white/15 transition-colors"
                >
                  <PictureInPicture2 size={18} />
                </button>
              )}

              {onToggleTheater && !isFullscreen && (
                <button
                  type="button"
                  onClick={onToggleTheater}
                  aria-label={isTheater ? "Default view" : "Theater mode"}
                  title={isTheater ? "Default view" : "Theater mode"}
                  className={`hidden lg:inline-flex p-1.5 rounded-full hover:bg-white/15 transition-colors ${
                    isTheater ? "text-sky-400" : ""
                  }`}
                >
                  <RectangleHorizontal size={18} />
                </button>
              )}

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                className="p-1.5 rounded-full hover:bg-white/15 transition-colors"
              >
                {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoPlayer;
