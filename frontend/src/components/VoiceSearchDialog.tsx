import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, RotateCcw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionResultEvent {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognition(): SpeechRecognitionConstructor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

interface VoiceSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onResult: (transcript: string) => void;
  onCloseAutoFocus?: (event: Event) => void;
}

const VoiceSearchDialog = ({
  open,
  onOpenChange,
  onResult,
  onCloseAutoFocus,
}: VoiceSearchDialogProps) => {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [canRetry, setCanRetry] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onResultRef = useRef(onResult);
  const onOpenChangeRef = useRef(onOpenChange);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  }, [onOpenChange]);

  useEffect(() => {
    if (!open) {
      const active = recognitionRef.current;
      recognitionRef.current = null;
      if (active) {
        active.onresult = null;
        active.onerror = null;
        active.onend = null;
        active.abort();
      }
      setListening(false);
      setCanRetry(false);
      return;
    }

    const SpeechRecognitionCtor = getSpeechRecognition();
    if (!SpeechRecognitionCtor) {
      setError("Voice search is not supported in this browser.");
      setListening(false);
      setCanRetry(false);
      return;
    }

    let isActive = true;
    let hasFinalResult = false;
    let hasError = false;

    setTranscript("");
    setError(null);
    setCanRetry(false);

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = navigator.language || "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      if (!isActive) return;
      let combined = "";
      let isFinal = false;
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        combined += res[0].transcript;
        if (res.isFinal) isFinal = true;
      }
      setTranscript(combined);
      if (isFinal && combined.trim()) {
        hasFinalResult = true;
        onResultRef.current(combined.trim());
        onOpenChangeRef.current(false);
      }
    };

    recognition.onerror = (event) => {
      if (!isActive) return;
      hasError = true;
      if (event.error === "not-allowed") {
        setError(
          "Microphone permission denied. Please allow access and try again."
        );
      } else if (event.error === "no-speech") {
        setError("Didn't hear anything. Click retry and speak clearly.");
      } else {
        setError(`Voice search error: ${event.error}`);
      }
      setListening(false);
      setCanRetry(true);
    };

    recognition.onend = () => {
      if (!isActive) return;
      setListening(false);
      if (!hasFinalResult && !hasError) {
        setError("No speech recognized. Click retry and speak clearly.");
        setCanRetry(true);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      hasError = true;
      setError("Could not start voice recognition.");
      setListening(false);
      setCanRetry(true);
    }

    return () => {
      isActive = false;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
      recognition.abort();
    };
  }, [open, retryCount]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-sm text-center"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle className="text-center">
            {listening ? "Listening..." : error ? "Voice search" : "Processing..."}
          </DialogTitle>
          <DialogDescription className="text-center">
            {error ?? (transcript || "Speak now to search videos")}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4 py-4">
          <div
            className={`flex items-center justify-center rounded-full size-20 transition-all ${
              listening
                ? "bg-brand text-brand-foreground animate-pulse shadow-lg shadow-brand/40"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {error ? <MicOff size={32} /> : <Mic size={32} />}
          </div>

          <div className="flex items-center gap-2">
            {canRetry && (
              <Button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="inline-flex items-center gap-1.5 bg-brand text-brand-foreground hover:bg-brand-hover"
              >
                <RotateCcw size={15} />
                Retry
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default VoiceSearchDialog;
