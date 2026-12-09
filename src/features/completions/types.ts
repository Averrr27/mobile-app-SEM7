export type Completion = {
  id: string;
  choreId: string;
  startAt: string;
  endAt: string;
  notes?: string;
};

export type CompletionWithChore = Completion & {
  choreName: string;
};

export type CompletionSort = 'newest' | 'oldest';

export type CompletionListQuery = {
  choreId?: string;
  startFrom?: string;
  sort: CompletionSort;
};
