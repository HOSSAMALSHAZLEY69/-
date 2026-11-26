import {useEffect, useState} from 'react';

/**
 * Lazily loads a Blob from IndexedDB into an ObjectURL and safely revokes it
 * on unmount or when the blob changes, keeping memory clean across 500+ cards.
 */
export function useBlobUrl(blob: Blob | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [blob]);

  return url;
}
