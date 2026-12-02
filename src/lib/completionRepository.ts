import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  Completion,
  CompletionListQuery,
  CompletionWithChore,
} from '../features/completions/types';

type CompletionRow = {
  id: string;
  chore_id: string;
  chore_name: string;
  start_at: string;
  end_at: string;
  notes: string | null;
};

const SELECT_COMPLETION = `
  SELECT p.id, p.chore_id, c.name AS chore_name, p.start_at, p.end_at, p.notes
  FROM completions p
  JOIN chores c ON c.id = p.chore_id`;

function toCompletion(row: CompletionRow): CompletionWithChore {
  return {
    id: row.id,
    choreId: row.chore_id,
    choreName: row.chore_name,
    startAt: row.start_at,
    endAt: row.end_at,
    notes: row.notes ?? undefined,
  };
}

async function insert(db: SQLiteDatabase, completion: Completion): Promise<void> {
  await db.runAsync(
    'INSERT INTO completions (id, chore_id, start_at, end_at, notes) VALUES (?, ?, ?, ?, ?)',
    completion.id,
    completion.choreId,
    completion.startAt,
    completion.endAt,
    completion.notes ?? null,
  );
}

async function update(db: SQLiteDatabase, completion: Completion): Promise<boolean> {
  const result = await db.runAsync(
    'UPDATE completions SET chore_id = ?, start_at = ?, end_at = ?, notes = ? WHERE id = ?',
    completion.choreId,
    completion.startAt,
    completion.endAt,
    completion.notes ?? null,
    completion.id,
  );
  return result.changes > 0;
}

async function remove(db: SQLiteDatabase, id: string): Promise<boolean> {
  const result = await db.runAsync('DELETE FROM completions WHERE id = ?', id);
  return result.changes > 0;
}

async function getById(db: SQLiteDatabase, id: string): Promise<CompletionWithChore | null> {
  const row = await db.getFirstAsync<CompletionRow>(`${SELECT_COMPLETION} WHERE p.id = ?`, id);
  return row ? toCompletion(row) : null;
}

/**
 * Lista wykonań z opcjonalnym filtrem po obowiązku i dacie początku.
 * Kierunek sortowania pochodzi z zamkniętego zbioru wartości, nigdy z tekstu użytkownika.
 */
async function list(db: SQLiteDatabase, query: CompletionListQuery): Promise<CompletionWithChore[]> {
  const conditions: string[] = [];
  const params: string[] = [];
  if (query.choreId) {
    conditions.push('p.chore_id = ?');
    params.push(query.choreId);
  }
  if (query.startFrom) {
    conditions.push('p.start_at >= ?');
    params.push(query.startFrom);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const direction = query.sort === 'oldest' ? 'ASC' : 'DESC';
  const rows = await db.getAllAsync<CompletionRow>(
    `${SELECT_COMPLETION} ${where} ORDER BY p.start_at ${direction}`,
    ...params,
  );
  return rows.map(toCompletion);
}

async function countByChore(db: SQLiteDatabase, choreId: string): Promise<number> {
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM completions WHERE chore_id = ?',
    choreId,
  );
  return row?.count ?? 0;
}

/**
 * Wykonania, których przedział [start_at, end_at) przecina przedział [from, to),
 * z pominięciem rekordu excludeId (edytowanego). Decyzję o konflikcie podejmuje logika.
 */
async function findIntersecting(
  db: SQLiteDatabase,
  from: string,
  to: string,
  excludeId: string | null,
): Promise<CompletionWithChore[]> {
  const rows = await db.getAllAsync<CompletionRow>(
    `${SELECT_COMPLETION}
     WHERE p.start_at < ? AND ? < p.end_at AND p.id IS NOT ?
     ORDER BY p.start_at`,
    to,
    from,
    excludeId,
  );
  return rows.map(toCompletion);
}

export const completionRepository = {
  insert,
  update,
  remove,
  getById,
  list,
  countByChore,
  findIntersecting,
};
