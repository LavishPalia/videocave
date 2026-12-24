import { useEffect, useState } from "react";

export function useObjectUrl(
  source: File | string | null | undefined
): string | undefined {
  const [objectUrl, setObjectUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!source || typeof source === "string") {
      setObjectUrl(undefined);
      return;
    }

    const url = URL.createObjectURL(source);
    setObjectUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [source]);

  if (typeof source === "string") {
    return source;
  }

  return objectUrl;
}
