import type { SQLiteDatabase } from 'expo-sqlite';

import { resetStore, store } from '../../test/fakeRepositories';
import { deleteChore, saveChore } from './saveChore';

jest.mock('../../lib/choreRepository', () => ({
  choreRepository: jest.requireActual('../../test/fakeRepositories').fakeChoreRepository,
}));
jest.mock('../../lib/completionRepository', () => ({
  completionRepository: jest.requireActual('../../test/fakeRepositories').fakeCompletionRepository,
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'generated-id' }));

const db = {} as SQLiteDatabase;

beforeEach(resetStore);

describe('saveChore and deleteChore (create, BR-04)', () => {
  it('creates a chore with a generated id and normalized values', async () => {
    const result = await saveChore(db, { name: ' Odkurzanie ', intervalDays: '7' });

    expect(result.ok).toBe(true);
    expect(store.chores.get('generated-id')).toEqual({
      id: 'generated-id',
      name: 'Odkurzanie',
      intervalDays: 7,
    });
  });

  it('blocks deleting a chore that has completions and keeps it', async () => {
    store.chores.set('c1', { id: 'c1', name: 'Pranie', intervalDays: 7 });
    for (const id of ['p1', 'p2']) {
      store.completions.set(id, {
        id,
        choreId: 'c1',
        startAt: '2026-12-01T08:00:00.000Z',
        endAt: '2026-12-01T09:00:00.000Z',
      });
    }

    const result = await deleteChore(db, 'c1');

    expect(result).toEqual({
      ok: false,
      message: 'Nie można usunąć obowiązku, bo ma 2 wykonania. Usuń najpierw wykonania.',
    });
    expect(store.chores.has('c1')).toBe(true);
  });
});
