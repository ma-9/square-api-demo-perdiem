import { useState } from 'react';

/** Tracks an image's load/error state so the UI can fade it in over a placeholder. */
export function useImageLoader() {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return {
    loaded,
    failed,
    onLoad: () => setLoaded(true),
    onError: () => setFailed(true),
  };
}
