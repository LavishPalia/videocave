import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { toast } from "react-toastify";
import { BASE_URL, UPLOADS_URL } from "@/constants";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { apiSlice } from "@/slices/apiSlice";

const CHUNK_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB chunks

export type UploadStatus =
  | "queued"
  | "uploading"
  | "paused"
  | "processing"
  | "completed"
  | "flagged"
  | "error"
  | "cancelled";

export interface UploadJob {
  id: string;
  serverUploadId?: string;
  title: string;
  fileName: string;
  fileSize: number;
  uploadedBytes: number;
  progress: number;
  speedBps: number;
  etaSeconds: number | null;
  status: UploadStatus;
  error?: string;
  moderationNote?: string;
}

export interface EnqueueUploadInput {
  file: File;
  thumbnail?: File | null;
  title: string;
  description?: string;
  visibility?: "public" | "private";
  category?: string;
  tags?: string[];
  isShort?: boolean;
  playlistIds?: string[];
}

interface UploadRuntime {
  file: File;
  thumbnail?: File | null;
  title: string;
  description: string;
  visibility: "public" | "private";
  category: string;
  tags: string[];
  isShort: boolean;
  playlistIds: string[];
  serverUploadId?: string;
  totalChunks: number;
  nextChunkIndex: number;
  paused: boolean;
  cancelled: boolean;
  activeXhr: XMLHttpRequest | null;
  startedAt: number;
  bytesAtLastTick: number;
  lastTickAt: number;
}

interface UploadManagerContextValue {
  jobs: UploadJob[];
  enqueueUpload: (input: EnqueueUploadInput) => string;
  pauseUpload: (id: string) => void;
  resumeUpload: (id: string) => void;
  cancelUpload: (id: string) => void;
  dismissUpload: (id: string) => void;
  clearCompleted: () => void;
}

const UploadManagerContext = createContext<UploadManagerContextValue | null>(
  null
);

export const UploadManagerProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [jobs, setJobs] = useState<UploadJob[]>([]);
  const runtimesRef = useRef<Map<string, UploadRuntime>>(new Map());
  const dispatch = useAppDispatch();
  const accessToken = useAppSelector((state) => state.auth.accessToken);
  const tokenRef = useRef(accessToken);
  tokenRef.current = accessToken;

  const updateJob = useCallback((id: string, patch: Partial<UploadJob>) => {
    setJobs((prev) =>
      prev.map((job) => (job.id === id ? { ...job, ...patch } : job))
    );
  }, []);

  const authHeaders = () => {
    const headers: Record<string, string> = {};
    if (tokenRef.current) {
      headers.Authorization = `Bearer ${tokenRef.current}`;
    }
    return headers;
  };

  const runUpload = useCallback(
    async (id: string) => {
      const rt = runtimesRef.current.get(id);
      if (!rt || rt.cancelled || rt.paused) return;

      updateJob(id, { status: "uploading", error: undefined });
      rt.lastTickAt = Date.now();
      rt.bytesAtLastTick = rt.nextChunkIndex * CHUNK_SIZE_BYTES;

      try {
        // Initialize server chunked session if not yet created
        if (!rt.serverUploadId) {
          const initRes = await fetch(`${BASE_URL}${UPLOADS_URL}/init`, {
            method: "POST",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
              ...authHeaders(),
            },
            body: JSON.stringify({
              fileName: rt.file.name,
              fileSize: rt.file.size,
              mimeType: rt.file.type || "video/mp4",
              totalChunks: rt.totalChunks,
              title: rt.title,
              description: rt.description,
              visibility: rt.visibility,
              category: rt.category,
              tags: rt.tags,
              isShort: rt.isShort,
              playlistIds: rt.playlistIds,
            }),
          });

          if (!initRes.ok) {
            const errData = await initRes.json().catch(() => ({}));
            throw new Error(errData?.message || "Failed to start upload");
          }

          const initJson = await initRes.json();
          rt.serverUploadId = initJson?.data?.uploadId;
          updateJob(id, { serverUploadId: rt.serverUploadId });
        }

        // Upload chunks sequentially (resumable from exact nextChunkIndex)
        while (rt.nextChunkIndex < rt.totalChunks) {
          if (rt.cancelled || rt.paused) return;

          const idx = rt.nextChunkIndex;
          const start = idx * CHUNK_SIZE_BYTES;
          const end = Math.min(rt.file.size, start + CHUNK_SIZE_BYTES);
          const blob = rt.file.slice(start, end);

          const formData = new FormData();
          formData.append("uploadId", rt.serverUploadId!);
          formData.append("chunkIndex", String(idx));
          formData.append("chunk", blob, `chunk-${idx}`);

          await new Promise<void>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            rt.activeXhr = xhr;
            xhr.open("POST", `${BASE_URL}${UPLOADS_URL}/chunk`, true);
            xhr.withCredentials = true;
            if (tokenRef.current) {
              xhr.setRequestHeader(
                "Authorization",
                `Bearer ${tokenRef.current}`
              );
            }

            xhr.upload.onprogress = (event) => {
              if (!event.lengthComputable || rt.paused || rt.cancelled) return;
              const uploadedBytes = Math.min(
                rt.file.size,
                start + event.loaded
              );
              const progress = Math.min(
                99,
                Math.round((uploadedBytes / rt.file.size) * 100)
              );
              const now = Date.now();
              const elapsedSec = (now - rt.lastTickAt) / 1000;
              let speedBps = 0;
              let etaSeconds: number | null = null;
              if (elapsedSec >= 0.35) {
                speedBps = Math.max(
                  0,
                  (uploadedBytes - rt.bytesAtLastTick) / elapsedSec
                );
                rt.lastTickAt = now;
                rt.bytesAtLastTick = uploadedBytes;
                etaSeconds =
                  speedBps > 0
                    ? Math.ceil((rt.file.size - uploadedBytes) / speedBps)
                    : null;
                updateJob(id, {
                  uploadedBytes,
                  progress,
                  speedBps,
                  etaSeconds,
                });
              } else {
                updateJob(id, { uploadedBytes, progress });
              }
            };

            xhr.onload = () => {
              rt.activeXhr = null;
              if (xhr.status >= 200 && xhr.status < 300) {
                resolve();
              } else {
                reject(new Error(`Chunk ${idx + 1} failed (${xhr.status})`));
              }
            };

            xhr.onerror = () => {
              rt.activeXhr = null;
              reject(new Error("Network error while uploading chunk"));
            };

            xhr.onabort = () => {
              rt.activeXhr = null;
              resolve();
            };

            xhr.send(formData);
          });

          if (rt.cancelled || rt.paused) return;
          rt.nextChunkIndex = idx + 1;
        }

        // Complete upload & trigger server-side moderation/piracy check
        updateJob(id, {
          status: "processing",
          progress: 99,
          etaSeconds: null,
          speedBps: 0,
        });

        const completeForm = new FormData();
        completeForm.append("uploadId", rt.serverUploadId!);
        if (rt.thumbnail) {
          completeForm.append("thumbnail", rt.thumbnail);
        }

        const completeRes = await fetch(`${BASE_URL}${UPLOADS_URL}/complete`, {
          method: "POST",
          credentials: "include",
          headers: authHeaders(),
          body: completeForm,
        });

        if (!completeRes.ok) {
          const errData = await completeRes.json().catch(() => ({}));
          throw new Error(errData?.message || "Failed to finalize upload");
        }

        const result = await completeRes.json();
        const modStatus = result?.data?.moderation?.status;
        const modNotes = result?.data?.moderation?.notes;

        dispatch(apiSlice.util.invalidateTags(["Video"]));

        if (modStatus === "flagged") {
          updateJob(id, {
            status: "flagged",
            progress: 100,
            uploadedBytes: rt.file.size,
            moderationNote: modNotes || "Held for moderation review",
          });
          toast.warning(`"${rt.title}" uploaded — held for moderation review.`);
        } else {
          updateJob(id, {
            status: "completed",
            progress: 100,
            uploadedBytes: rt.file.size,
          });
          toast.success(`"${rt.title}" uploaded successfully!`);
        }
      } catch (err) {
        if (rt.cancelled || rt.paused) return;
        const msg = err instanceof Error ? err.message : "Upload failed";
        updateJob(id, { status: "error", error: msg, etaSeconds: null });
        toast.error(`Upload failed: ${msg}`);
      }
    },
    [dispatch, updateJob]
  );

  const enqueueUpload = useCallback(
    (input: EnqueueUploadInput) => {
      const id = crypto.randomUUID();
      const totalChunks = Math.max(
        1,
        Math.ceil(input.file.size / CHUNK_SIZE_BYTES)
      );

      runtimesRef.current.set(id, {
        file: input.file,
        thumbnail: input.thumbnail,
        title: input.title,
        description: input.description ?? "",
        visibility: input.visibility ?? "private",
        category: input.category ?? "General",
        tags: input.tags ?? [],
        isShort: Boolean(input.isShort),
        playlistIds: input.playlistIds ?? [],
        totalChunks,
        nextChunkIndex: 0,
        paused: false,
        cancelled: false,
        activeXhr: null,
        startedAt: Date.now(),
        bytesAtLastTick: 0,
        lastTickAt: Date.now(),
      });

      setJobs((prev) => [
        {
          id,
          title: input.title,
          fileName: input.file.name,
          fileSize: input.file.size,
          uploadedBytes: 0,
          progress: 0,
          speedBps: 0,
          etaSeconds: null,
          status: "queued",
        },
        ...prev,
      ]);

      void runUpload(id);
      return id;
    },
    [runUpload]
  );

  const pauseUpload = useCallback(
    (id: string) => {
      const rt = runtimesRef.current.get(id);
      if (!rt) return;
      rt.paused = true;
      rt.activeXhr?.abort();
      updateJob(id, { status: "paused", speedBps: 0, etaSeconds: null });
    },
    [updateJob]
  );

  const resumeUpload = useCallback(
    (id: string) => {
      const rt = runtimesRef.current.get(id);
      if (!rt || rt.cancelled) return;
      rt.paused = false;
      void runUpload(id);
    },
    [runUpload]
  );

  const cancelUpload = useCallback(
    (id: string) => {
      const rt = runtimesRef.current.get(id);
      if (!rt) return;
      rt.cancelled = true;
      rt.activeXhr?.abort();
      if (rt.serverUploadId) {
        fetch(`${BASE_URL}${UPLOADS_URL}/${rt.serverUploadId}`, {
          method: "DELETE",
          credentials: "include",
          headers: authHeaders(),
        }).catch(() => {});
      }
      runtimesRef.current.delete(id);
      updateJob(id, { status: "cancelled", speedBps: 0, etaSeconds: null });
    },
    [updateJob]
  );

  const dismissUpload = useCallback((id: string) => {
    runtimesRef.current.delete(id);
    setJobs((prev) => prev.filter((job) => job.id !== id));
  }, []);

  const clearCompleted = useCallback(() => {
    setJobs((prev) =>
      prev.filter(
        (job) =>
          job.status === "uploading" ||
          job.status === "paused" ||
          job.status === "queued" ||
          job.status === "processing"
      )
    );
  }, []);

  return (
    <UploadManagerContext.Provider
      value={{
        jobs,
        enqueueUpload,
        pauseUpload,
        resumeUpload,
        cancelUpload,
        dismissUpload,
        clearCompleted,
      }}
    >
      {children}
    </UploadManagerContext.Provider>
  );
};

export const useUploadManager = () => {
  const ctx = useContext(UploadManagerContext);
  if (!ctx) {
    throw new Error(
      "useUploadManager must be used inside UploadManagerProvider"
    );
  }
  return ctx;
};
