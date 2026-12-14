import { validateChoreInput } from './validation';

describe('validateChoreInput (BR-01, BR-03)', () => {
  it('accepts a valid chore and trims the name', () => {
    const result = validateChoreInput({ name: '  Odkurzanie  ', intervalDays: '7' });

    expect(result).toEqual({ ok: true, value: { name: 'Odkurzanie', intervalDays: 7 } });
  });

  it('rejects an empty name and an interval of 0', () => {
    const result = validateChoreInput({ name: '   ', intervalDays: '0' });

    expect(result).toEqual({
      ok: false,
      errors: {
        name: 'Podaj nazwę obowiązku.',
        intervalDays: 'Interwał musi być liczbą całkowitą większą od 0.',
      },
    });
  });
});
