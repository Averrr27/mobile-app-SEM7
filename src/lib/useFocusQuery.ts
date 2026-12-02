import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useState } from 'react';

export type QueryState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error' };

/** Odczyt z bazy przy każdym wejściu na ekran i przy zmianie zapytania (np. filtra). */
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

/**
 * Jednorazowy komunikat po operacji (zapis, usunięcie), pokazywany na ekranie,
 * na który aplikacja wraca. Stan chwilowy UI: nie jest zapisywany w bazie.
 */
let pendingFlash: string | undefined;

export function setFlash(message: string): void {
  pendingFlash = message;
}

/** Odbiera komunikat przy wejściu na ekran i chowa go po opuszczeniu ekranu. */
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
