import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { choreRepository } from '../../lib/choreRepository';
import { completionRepository } from '../../lib/completionRepository';
import { localDayRange } from '../dates';
import {
  findCompletionConflicts,
  overlapMessage,
  sameDayMessage,
  validateCompletionInput,
  type CompletionErrors,
  type CompletionInput,
} from './rules';
import type { Completion } from './types';

export type SaveCompletionResult =
  | { ok: true; completion: Completion }
  | { ok: false; errors: CompletionErrors; formError?: string };

/**
 * Tworzy wykonanie (id === null) albo aktualizuje istniejące.
 * Kolejność: walidacja pól → istnienie obowiązku (BR-04) → konflikty z innymi
 * wykonaniami (BR-01) → zapis. Przy edycji edytowany rekord nie jest liczony jako konflikt.
 */
export async function saveCompletion(
  db: SQLiteDatabase,
  input: CompletionInput,
  id: string | null = null,
  now: Date = new Date(),
): Promise<SaveCompletionResult> {
  const validation = validateCompletionInput(input, now);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors };
  }
  const { choreId, startAt, endAt, notes } = validation.value;

  try {
    const chore = await choreRepository.getById(db, choreId);
    if (chore === null) {
      return { ok: false, errors: { choreId: 'Wybrany obowiązek już nie istnieje.' } };
    }

    const day = localDayRange(startAt);
    const others = await completionRepository.findIntersecting(db, day.from, day.to, id);
    const conflicts = findCompletionConflicts({ choreId, startAt, endAt }, others);
    if (conflicts.sameDay || conflicts.overlap) {
      return {
        ok: false,
        errors: {
          date: conflicts.sameDay ? sameDayMessage(conflicts.sameDay) : undefined,
          time: conflicts.overlap ? overlapMessage(conflicts.overlap) : undefined,
        },
      };
    }

    const completion: Completion = {
      id: id ?? randomUUID(),
      choreId,
      startAt: startAt.toISOString(),
      endAt: endAt.toISOString(),
      notes,
    };
    if (id === null) {
      await completionRepository.insert(db, completion);
    } else {
      const updated = await completionRepository.update(db, completion);
      if (!updated) {
        return { ok: false, errors: {}, formError: 'To wykonanie już nie istnieje.' };
      }
    }
    return { ok: true, completion };
  } catch (error) {
    console.error('saveCompletion failed', error);
    return {
      ok: false,
      errors: {},
      formError: 'Nie udało się zapisać wykonania. Spróbuj ponownie.',
    };
  }
}

export type DeleteCompletionResult = { ok: true } | { ok: false; message: string };

/**
 * Wykonanie nie ma rekordów zależnych. Termin obowiązku nie jest zapisany w bazie,
 * tylko wyliczany przy odczycie, więc po usunięciu sam wraca do poprzedniego wykonania.
 */
export async function deleteCompletion(
  db: SQLiteDatabase,
  id: string,
): Promise<DeleteCompletionResult> {
  try {
    const removed = await completionRepository.remove(db, id);
    if (!removed) {
      return { ok: false, message: 'To wykonanie zostało już usunięte.' };
    }
    return { ok: true };
  } catch (error) {
    console.error('deleteCompletion failed', error);
    return { ok: false, message: 'Nie udało się usunąć wykonania. Spróbuj ponownie.' };
  }
}
