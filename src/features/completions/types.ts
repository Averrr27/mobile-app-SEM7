export type Completion = {
  id: string;
  choreId: string;
  /** ISO 8601 w UTC, np. 2026-12-02T07:00:00.000Z */
  startAt: string;
  /** ISO 8601 w UTC, późniejszy niż startAt */
  endAt: string;
  notes?: string;
};

export type CompletionWithChore = Completion & {
  choreName: string;
};

export type CompletionSort = 'newest' | 'oldest';

export type CompletionListQuery = {
  choreId?: string;
  /** Tylko wykonania rozpoczęte od tej chwili (ISO UTC). */
  startFrom?: string;
  sort: CompletionSort;
};
