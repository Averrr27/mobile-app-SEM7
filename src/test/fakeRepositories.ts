import type { Chore } from '../features/chores/types';
import type { Completion, CompletionWithChore } from '../features/completions/types';

export const store = {
  chores: new Map<string, Chore>(),
  completions: new Map<string, Completion>(),
};

export function resetStore(): void {
  store.chores.clear();
  store.completions.clear();
}

function withChoreName(completion: Completion): CompletionWithChore {
  return { ...completion, choreName: store.chores.get(completion.choreId)?.name ?? '' };
}

export const fakeChoreRepository = {
  insert: async (_db: unknown, chore: Chore) => {
    store.chores.set(chore.id, { ...chore });
  },
  update: async (_db: unknown, chore: Chore) => {
    if (!store.chores.has(chore.id)) return false;
    store.chores.set(chore.id, { ...chore });
    return true;
  },
  remove: async (_db: unknown, id: string) => store.chores.delete(id),
  getById: async (_db: unknown, id: string) => store.chores.get(id) ?? null,
};

export const fakeCompletionRepository = {
  insert: async (_db: unknown, completion: Completion) => {
    store.completions.set(completion.id, { ...completion });
  },
  update: async (_db: unknown, completion: Completion) => {
    if (!store.completions.has(completion.id)) return false;
    store.completions.set(completion.id, { ...completion });
    return true;
  },
  remove: async (_db: unknown, id: string) => store.completions.delete(id),
  countByChore: async (_db: unknown, choreId: string) =>
    [...store.completions.values()].filter((c) => c.choreId === choreId).length,
  findIntersecting: async (_db: unknown, from: string, to: string, excludeId: string | null) =>
    [...store.completions.values()]
      .filter((c) => c.startAt < to && from < c.endAt && c.id !== excludeId)
      .map(withChoreName),
};
