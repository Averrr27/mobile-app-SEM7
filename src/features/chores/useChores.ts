import type { SQLiteDatabase } from 'expo-sqlite';
import { useCallback } from 'react';

import { choreRepository } from '../../lib/choreRepository';
import { useFocusQuery } from '../../lib/useFocusQuery';
import { toChoreSummary } from './rules';
import type { ChoreSummary } from './types';

async function getChoreSummaries(db: SQLiteDatabase): Promise<ChoreSummary[]> {
  const chores = await choreRepository.getAllWithLastCompletion(db);
  return chores.map(toChoreSummary);
}

/** Lista obowiązków z wyliczonym terminem kolejnego wykonania. */
export function useChoreSummaries() {
  return useFocusQuery(getChoreSummaries);
}

/** Obowiązki do wyboru w formularzu i filtrze wykonań (posortowane po nazwie). */
export function useChores() {
  return useFocusQuery(choreRepository.getAll);
}

export function useChore(id: string) {
  const query = useCallback((db: SQLiteDatabase) => choreRepository.getById(db, id), [id]);
  return useFocusQuery(query);
}
