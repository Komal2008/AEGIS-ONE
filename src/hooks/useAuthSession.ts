import { useCallback, useEffect, useState } from 'react';
import {
  getCurrentUser,
  type AuthenticatedUser,
} from '@/src/services/authService';

export function useAuthSession() {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      setError(null);
      return currentUser;
    } catch (requestError) {
      const message = requestError instanceof Error
        ? requestError.message
        : 'The authentication session could not be checked.';
      setUser(null);
      setError(message);
      throw requestError;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clear = useCallback(() => {
    setUser(null);
    setError(null);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    getCurrentUser().then(
      (currentUser) => {
        if (!active) return;
        setUser(currentUser);
        setError(null);
        setIsLoading(false);
      },
      (requestError: unknown) => {
        if (!active) return;
        setUser(null);
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'The authentication session could not be checked.',
        );
        setIsLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  return { user, isLoading, error, refresh, clear };
}
