export type Chore = {
  id: string;
  name: string;
  intervalDays: number;
};

/** Obowiązek z początkiem ostatniego wykonania, tak jak zwraca go repozytorium. */
export type ChoreWithLastCompletion = Chore & {
  lastStartAt: string | null;
};

/** Obowiązek z wyliczonym terminem kolejnego wykonania (MOB-027-BR-02). */
export type ChoreSummary = ChoreWithLastCompletion & {
  nextDueDate: Date | null;
};
