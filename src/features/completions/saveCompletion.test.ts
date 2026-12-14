import type { SQLiteDatabase } from 'expo-sqlite';

import { resetStore, store } from '../../test/fakeRepositories';
import type { CompletionInput } from './rules';
import { deleteCompletion, saveCompletion } from './saveCompletion';

jest.mock('../../lib/choreRepository', () => ({
  choreRepository: jest.requireActual('../../test/fakeRepositories').fakeChoreRepository,
}));
jest.mock('../../lib/completionRepository', () => ({
  completionRepository: jest.requireActual('../../test/fakeRepositories').fakeCompletionRepository,
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'generated-id' }));

const db = {} as SQLiteDatabase;
const NOW = new Date(2026, 11, 9, 13, 0);

function input(choreId: string, from: [number, number], to: [number, number]): CompletionInput {
  return {
    choreId,
    date: new Date(2026, 11, 9),
    startTime: new Date(2026, 11, 9, ...from),
    endTime: new Date(2026, 11, 9, ...to),
    notes: '',
  };
}

beforeEach(() => {
  resetStore();
  store.chores.set('vacuum', { id: 'vacuum', name: 'Odkurzanie', intervalDays: 7 });
  store.chores.set('laundry', { id: 'laundry', name: 'Pranie', intervalDays: 3 });
  store.completions.set('p1', {
    id: 'p1',
    choreId: 'vacuum',
    startAt: '2026-12-09T07:00:00.000Z',
    endAt: '2026-12-09T07:45:00.000Z',
  });
});

describe('saveCompletion and deleteCompletion (CRUD, BR-01)', () => {
  it('creates a completion that starts exactly when the previous one ends, stored in UTC', async () => {
    const result = await saveCompletion(db, input('laundry', [8, 45], [9, 30]), null, NOW);

    expect(result.ok).toBe(true);
    expect(store.completions.get('generated-id')).toEqual({
      id: 'generated-id',
      choreId: 'laundry',
      startAt: '2026-12-09T07:45:00.000Z',
      endAt: '2026-12-09T08:30:00.000Z',
      notes: undefined,
    });
  });

  it('rejects a completion overlapping another chore and does not save it', async () => {
    const result = await saveCompletion(db, input('laundry', [8, 30], [9, 0]), null, NOW);

    expect(result.ok).toBe(false);
    expect(!result.ok && result.errors.time).toContain('nakłada się na: Odkurzanie');
    expect(store.completions.size).toBe(1);
  });

  it('updates a completion without conflicting with itself', async () => {
    const result = await saveCompletion(db, input('vacuum', [8, 0], [9, 0]), 'p1', NOW);

    expect(result.ok).toBe(true);
    expect(store.completions.get('p1')?.endAt).toBe('2026-12-09T08:00:00.000Z');
  });

  it('deletes a completion', async () => {
    await expect(deleteCompletion(db, 'p1')).resolves.toEqual({ ok: true });
    expect(store.completions.size).toBe(0);
  });
});
