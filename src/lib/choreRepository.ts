import type { SQLiteDatabase } from 'expo-sqlite';

import type { Chore, ChoreWithLastCompletion } from '../features/chores/types';

type ChoreRow = {
  id: string;
  name: string;
  interval_days: number;
};

type ChoreWithLastCompletionRow = ChoreRow & {
  last_start_at: string | null;
};

const SELECT_CHORE = 'SELECT id, name, interval_days FROM chores';

function toChore(row: ChoreRow): Chore {
  return {
    id: row.id,
    name: row.name,
    intervalDays: row.interval_days,
  };
}

async function insert(db: SQLiteDatabase, chore: Chore): Promise<void> {
  await db.runAsync(
    'INSERT INTO chores (id, name, interval_days) VALUES (?, ?, ?)',
    chore.id,
    chore.name,
    chore.intervalDays,
  );
}

async function update(db: SQLiteDatabase, chore: Chore): Promise<boolean> {
  const result = await db.runAsync(
    'UPDATE chores SET name = ?, interval_days = ? WHERE id = ?',
    chore.name,
    chore.intervalDays,
    chore.id,
  );
  return result.changes > 0;
}

async function remove(db: SQLiteDatabase, id: string): Promise<boolean> {
  const result = await db.runAsync('DELETE FROM chores WHERE id = ?', id);
  return result.changes > 0;
}

async function getAll(db: SQLiteDatabase): Promise<Chore[]> {
  const rows = await db.getAllAsync<ChoreRow>(`${SELECT_CHORE} ORDER BY name COLLATE NOCASE`);
  return rows.map(toChore);
}

/** Obowiązki z datą rozpoczęcia ostatniego wykonania (null, jeśli brak wykonań). */
async function getAllWithLastCompletion(db: SQLiteDatabase): Promise<ChoreWithLastCompletion[]> {
  const rows = await db.getAllAsync<ChoreWithLastCompletionRow>(
    `SELECT c.id, c.name, c.interval_days, MAX(p.start_at) AS last_start_at
     FROM chores c
     LEFT JOIN completions p ON p.chore_id = c.id
     GROUP BY c.id`,
  );
  return rows.map((row) => ({ ...toChore(row), lastStartAt: row.last_start_at }));
}

async function getById(db: SQLiteDatabase, id: string): Promise<Chore | null> {
  const row = await db.getFirstAsync<ChoreRow>(`${SELECT_CHORE} WHERE id = ?`, id);
  return row ? toChore(row) : null;
}

export const choreRepository = {
  insert,
  update,
  remove,
  getAll,
  getAllWithLastCompletion,
  getById,
};
