import { useState, useRef, useCallback } from 'react';

/**
 * Runs an async action with an immediate ref lock + React loading state
 * so rapid double-clicks or sleeping-backend delays cannot trigger duplicate submits.
 */
export function useAsyncAction() {
  const [isLoading, setIsLoading] = useState(false);
  const lockRef = useRef(false);

  const run = useCallback(async (fn) => {
    if (lockRef.current) return undefined;
    lockRef.current = true;
    setIsLoading(true);
    try {
      return await fn();
    } finally {
      lockRef.current = false;
      setIsLoading(false);
    }
  }, []);

  return [isLoading, run];
}
