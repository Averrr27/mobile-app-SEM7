import { addDays, calendarDaysBetween, formatDate, formatDays, startOfLocalDay } from '../dates';
import type { ChoreSummary, ChoreWithLastCompletion } from './types';

// ---------- MOB-027-BR-02: termin kolejnego wykonania ----------

/**
 * Termin kolejnego wykonania = data ostatniego wykonania + interwał.
 * „Data wykonania” to lokalny dzień, w którym wykonanie się zaczęło.
 * Bez wykonań termin nie istnieje (null).
 */
export function nextDueDate(lastStartAt: string | null, intervalDays: number): Date | null {
  if (lastStartAt === null) {
    return null;
  }
  return addDays(startOfLocalDay(new Date(lastStartAt)), intervalDays);
}

export function toChoreSummary(chore: ChoreWithLastCompletion): ChoreSummary {
  return { ...chore, nextDueDate: nextDueDate(chore.lastStartAt, chore.intervalDays) };
}

export function isOverdue(nextDue: Date | null, today: Date): boolean {
  return nextDue !== null && calendarDaysBetween(today, nextDue) < 0;
}

/** Tekst terminu dla listy i szczegółów, np. „05.12.2026 (za 3 dni)”. */
export function describeDue(nextDue: Date | null, today: Date): string {
  if (nextDue === null) {
    return 'Brak wykonań: zrób pierwsze';
  }
  const days = calendarDaysBetween(today, nextDue);
  const date = formatDate(nextDue);
  if (days < 0) return `${date} (zaległy o ${formatDays(-days)})`;
  if (days === 0) return `${date} (dziś)`;
  return `${date} (za ${formatDays(days)})`;
}

// ---------- MOB-027-FR-05, FR-07: wyszukiwanie i sortowanie listy ----------

export type ChoreSort = 'name-asc' | 'name-desc' | 'due-asc' | 'due-desc';

export const CHORE_SORT_OPTIONS: { value: ChoreSort; label: string }[] = [
  { value: 'name-asc', label: 'Nazwa A–Z' },
  { value: 'name-desc', label: 'Nazwa Z–A' },
  { value: 'due-asc', label: 'Termin: najbliższy' },
  { value: 'due-desc', label: 'Termin: najdalszy' },
];

function normalize(text: string): string {
  return text.trim().toLowerCase();
}

/** Obowiązek bez wykonań traktujemy jak „do zrobienia od razu”, czyli najwcześniejszy termin. */
function dueValue(chore: ChoreSummary): number {
  return chore.nextDueDate === null ? Number.NEGATIVE_INFINITY : chore.nextDueDate.getTime();
}

function compareNames(a: ChoreSummary, b: ChoreSummary): number {
  return a.name.localeCompare(b.name, 'pl', { sensitivity: 'base' });
}

/**
 * Wyszukiwanie po fragmencie nazwy (bez rozróżniania wielkości liter, także polskich)
 * i sortowanie po nazwie albo terminie w obu kierunkach. Termin jest wyliczany
 * w aplikacji, dlatego sortowanie odbywa się tutaj, a nie w SQL.
 */
export function filterAndSortChores(
  chores: ChoreSummary[],
  search: string,
  sort: ChoreSort,
): ChoreSummary[] {
  const phrase = normalize(search);
  const filtered =
    phrase.length === 0 ? [...chores] : chores.filter((c) => normalize(c.name).includes(phrase));

  const direction = sort.endsWith('desc') ? -1 : 1;
  return filtered.sort((a, b) => {
    if (sort.startsWith('due')) {
      const diff = dueValue(a) - dueValue(b);
      if (diff !== 0 && !Number.isNaN(diff)) return direction * Math.sign(diff);
      return compareNames(a, b);
    }
    return direction * compareNames(a, b);
  });
}
