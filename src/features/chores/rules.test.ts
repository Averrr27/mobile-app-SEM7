import { describeDue, nextDueDate, NO_COMPLETIONS_STATUS } from './rules';

describe('nextDueDate (BR-02)', () => {
  it('returns no date and the "Do wykonania" status when the chore has no completions', () => {
    expect(nextDueDate(null, 7)).toBeNull();
    expect(describeDue(null, new Date())).toBe(NO_COMPLETIONS_STATUS);
  });

  it('adds the interval to the latest start and keeps the local hour across the time change', () => {
    const lastStart = new Date(2026, 9, 20, 8, 15).toISOString();

    expect(nextDueDate(lastStart, 7)).toEqual(new Date(2026, 9, 27, 8, 15));
  });
});
