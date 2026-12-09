import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useState } from 'react';

export type QueryState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error' };

export function useFocusQuery<T>(query: (db: SQLiteDatabase) => Promise<T>) {
  const db = useSQLiteContext();
  const [state, setState] = useState<QueryState<T>>({ status: 'loading' });

  const load = useCallback(() => {
    let active = true;
    query(db)
      .then((data) => {
        if (active) setState({ status: 'ready', data });
      })
      .catch((error: unknown) => {
        console.error('query failed', error);
        if (active) setState({ status: 'error' });
      });
    return () => {
      active = false;
    };
  }, [db, query]);

  useFocusEffect(load);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    load();
  }, [load]);

  return { state, retry };
}

let pendingFlash: string | undefined;

export function setFlash(message: string): void {
  pendingFlash = message;
}

export function useFlashMessage(): string | undefined {
  const [message, setMessage] = useState<string>();

  useFocusEffect(
    useCallback(() => {
      const next = pendingFlash;
      pendingFlash = undefined;
      if (next) setMessage(next);
      return () => setMessage(undefined);
    }, []),
  );

  return message;
}
