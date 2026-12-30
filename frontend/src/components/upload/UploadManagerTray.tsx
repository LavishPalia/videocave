import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Pause,
  Play,
  X,
} from "lucide-react";
import { UploadJob, useUploadManager } from "@/contexts/UploadManagerContext";

const formatEta = (seconds: number | null) => {
  if (seconds === null || !Number.isFinite(seconds)) return "";
  if (seconds < 60) return `${seconds}s left`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s left`;
};

const formatSize = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const UploadJobRow = ({
  job,
  onPause,
  onResume,
  onCancel,
  onDismiss,
}: {
  job: UploadJob;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  onDismiss: () => void;
}) => {
  const isActive =
    job.status === "uploading" ||
    job.status === "queued" ||
    job.status === "processing";

  return (
    <div className="p-3 border-b border-border last:border-b-0">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium truncate text-foreground">
            {job.title || job.fileName}
          </p>
          <p className="text-xs text-muted-foreground">
            {job.status === "uploading" && (
              <>
                {job.progress}% • {formatSize(job.uploadedBytes)} /{" "}
                {formatSize(job.fileSize)}
                {job.etaSeconds !== null ? ` • ${formatEta(job.etaSeconds)}` : ""}
              </>
            )}
            {job.status === "paused" && `Paused at ${job.progress}%`}
            {job.status === "processing" && "Processing & running moderation check..."}
            {job.status === "completed" && "Upload complete"}
            {job.status === "flagged" && (
              <span className="text-amber-500">
                {job.moderationNote || "Flagged for moderation review"}
              </span>
            )}
            {job.status === "error" && (
              <span className="text-red-500">{job.error || "Upload failed"}</span>
            )}
            {job.status === "cancelled" && "Cancelled"}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {job.status === "uploading" && (
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause upload"
              title="Pause"
              className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
            >
              <Pause size={14} />
            </button>
          )}
          {(job.status === "paused" || job.status === "error") && (
            <button
              type="button"
              onClick={onResume}
              aria-label="Resume upload"
              title="Resume"
              className="p-1 rounded hover:bg-muted text-sky-500"
            >
              <Play size={14} />
            </button>
          )}
          {job.status === "processing" && (
            <Loader2 size={14} className="animate-spin text-sky-500" />
          )}
          {job.status === "completed" && (
            <CheckCircle2 size={15} className="text-emerald-500" />
          )}
          {job.status === "flagged" && (
            <AlertTriangle size={15} className="text-amber-500" />
          )}
          {isActive || job.status === "paused" ? (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Cancel upload"
              title="Cancel"
              className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-red-500"
            >
              <X size={14} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss upload"
              title="Dismiss"
              className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {(job.status === "uploading" ||
        job.status === "paused" ||
        job.status === "processing") && (
        <div className="mt-2 h-1.5 w-full rounded-full bg-secondary overflow-hidden">
          <div
            style={{ width: `${job.progress}%` }}
            className={`h-full transition-all duration-200 ${
              job.status === "paused" ? "bg-amber-500" : "bg-sky-500"
            }`}
          />
        </div>
      )}
    </div>
  );
};

const UploadManagerTray = () => {
  const {
    jobs,
    pauseUpload,
    resumeUpload,
    cancelUpload,
    dismissUpload,
    clearCompleted,
  } = useUploadManager();
  const [collapsed, setCollapsed] = useState(false);

  if (jobs.length === 0) return null;

  const activeCount = jobs.filter(
    (j) =>
      j.status === "uploading" ||
      j.status === "queued" ||
      j.status === "processing"
  ).length;
  const hasFinished = jobs.some(
    (j) =>
      j.status === "completed" ||
      j.status === "flagged" ||
      j.status === "cancelled" ||
      j.status === "error"
  );

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80 sm:w-96 rounded-xl border border-border bg-card shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2.5 bg-muted/60 border-b border-border">
        <span className="text-sm font-semibold text-foreground">
          {activeCount > 0
            ? `Uploading ${activeCount} video${activeCount === 1 ? "" : "s"}`
            : `${jobs.length} upload${jobs.length === 1 ? "" : "s"}`}
        </span>
        <div className="flex items-center gap-2">
          {hasFinished && (
            <button
              type="button"
              onClick={clearCompleted}
              className="text-xs text-sky-500 hover:underline"
            >
              Clear done
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand uploads" : "Collapse uploads"}
            className="p-1 rounded hover:bg-muted"
          >
            {collapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="max-h-72 overflow-y-auto">
          {jobs.map((job) => (
            <UploadJobRow
              key={job.id}
              job={job}
              onPause={() => pauseUpload(job.id)}
              onResume={() => resumeUpload(job.id)}
              onCancel={() => cancelUpload(job.id)}
              onDismiss={() => dismissUpload(job.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default UploadManagerTray;
