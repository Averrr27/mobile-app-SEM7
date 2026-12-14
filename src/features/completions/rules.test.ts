import { validateCompletionInput } from './rules';

describe('validateCompletionInput (BR-01)', () => {
  it('rejects a completion whose end is not later than its start', () => {
    const result = validateCompletionInput(
      {
        choreId: 'chore-1',
        date: new Date(2026, 11, 9),
        startTime: new Date(2026, 11, 9, 8, 0),
        endTime: new Date(2026, 11, 9, 8, 0),
        notes: '',
      },
      new Date(2026, 11, 9, 13, 0),
    );

    expect(result).toEqual({
      ok: false,
      errors: { time: 'Koniec musi być później niż początek.' },
    });
  });
});
