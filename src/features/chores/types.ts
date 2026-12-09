export type Chore = {
  id: string;
  name: string;
  intervalDays: number;
};

export type ChoreWithLastCompletion = Chore & {
  lastStartAt: string | null;
};

export type ChoreSummary = ChoreWithLastCompletion & {
  nextDueDate: Date | null;
};
