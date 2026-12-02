import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { completionRepository } from '../../lib/completionRepository';
import { useFocusQuery } from '../../lib/useFocusQuery';
import { addDays, startOfLocalDay } from '../dates';
import type { CompletionListQuery, CompletionSort } from './types';

export type CompletionPeriod = 'all' | '7d' | '30d';

export const COMPLETION_PERIOD_OPTIONS: { value: CompletionPeriod; label: string }[] = [
  { value: 'all', label: 'Cały czas' },
  { value: '7d', label: 'Ostatnie 7 dni' },
  { value: '30d', label: 'Ostatnie 30 dni' },
];

export const COMPLETION_SORT_OPTIONS: { value: CompletionSort; label: string }[] = [
  { value: 'newest', label: 'Najnowsze' },
  { value: 'oldest', label: 'Najstarsze' },
];

/** Początek okresu filtra: „ostatnie 7 dni” to dziś i 6 poprzednich dni kalendarzowych. */
export function periodStart(period: CompletionPeriod, today: Date): string | undefined {
  if (period === 'all') return undefined;
  const days = period === '7d' ? 7 : 30;
  return addDays(startOfLocalDay(today), -(days - 1)).toISOString();
}

export function useCompletions(choreId: string | undefined, period: CompletionPeriod, sort: CompletionSort) {
  const query = useCallback(
    (db: SQLiteDatabase) => {
      const listQuery: CompletionListQuery = {
        choreId,
        startFrom: periodStart(period, new Date()),
        sort,
      };
      return completionRepository.list(db, listQuery);
    },
    [choreId, period, sort],
  );
  return useFocusQuery(query);
}

export function useCompletion(id: string) {
  const query = useCallback((db: SQLiteDatabase) => completionRepository.getById(db, id), [id]);
  return useFocusQuery(query);
}
