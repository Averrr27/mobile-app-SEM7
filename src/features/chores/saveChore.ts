import { randomUUID } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { choreRepository } from '../../lib/choreRepository';
import { completionRepository } from '../../lib/completionRepository';
import type { Chore } from './types';
import { validateChoreInput, type ChoreErrors, type ChoreInput } from './validation';

export type SaveChoreResult =
  | { ok: true; chore: Chore }
  | { ok: false; errors: ChoreErrors; formError?: string };

/**
 * Tworzy obowiązek (id === null) albo aktualizuje istniejący (id podane).
 * Przy edycji identyfikator pochodzi z trasy, a nie z formularza, więc zapis nie może
 * utworzyć duplikatu: UPDATE dotyczy dokładnie jednego wiersza albo żadnego.
 */
export async function saveChore(
  db: SQLiteDatabase,
  input: ChoreInput,
  id: string | null = null,
): Promise<SaveChoreResult> {
  const validation = validateChoreInput(input);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors };
  }

  const chore: Chore = { id: id ?? randomUUID(), ...validation.value };
  try {
    if (id === null) {
      await choreRepository.insert(db, chore);
    } else {
      const updated = await choreRepository.update(db, chore);
      if (!updated) {
        return { ok: false, errors: {}, formError: 'Ten obowiązek już nie istnieje.' };
      }
    }
    return { ok: true, chore };
  } catch (error) {
    console.error('saveChore failed', error);
    return {
      ok: false,
      errors: {},
      formError: 'Nie udało się zapisać obowiązku. Spróbuj ponownie.',
    };
  }
}

export type DeleteChoreResult = { ok: true } | { ok: false; message: string };

function completionsLabel(count: number): string {
  if (count === 1) return '1 wykonanie';
  const lastDigit = count % 10;
  const lastTwo = count % 100;
  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) {
    return `${count} wykonania`;
  }
  return `${count} wykonań`;
}

/**
 * MOB-027-BR-04: obowiązku z wykonaniami nie można usunąć.
 * Logika sprawdza to przed DELETE i zwraca czytelny komunikat; klucz obcy
 * z ON DELETE RESTRICT w bazie jest drugim zabezpieczeniem.
 */
export async function deleteChore(db: SQLiteDatabase, id: string): Promise<DeleteChoreResult> {
  try {
    const count = await completionRepository.countByChore(db, id);
    if (count > 0) {
      return {
        ok: false,
        message: `Nie można usunąć obowiązku, bo ma ${completionsLabel(count)}. Usuń najpierw wykonania.`,
      };
    }
    const removed = await choreRepository.remove(db, id);
    if (!removed) {
      return { ok: false, message: 'Ten obowiązek został już usunięty.' };
    }
    return { ok: true };
  } catch (error) {
    console.error('deleteChore failed', error);
    return { ok: false, message: 'Nie udało się usunąć obowiązku. Spróbuj ponownie.' };
  }
}
