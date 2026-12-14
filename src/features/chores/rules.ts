import { addDaysKeepingTime, calendarDaysBetween, formatDate, formatDays, formatTime } from '../dates';
import type { ChoreSummary, ChoreWithLastCompletion } from './types';

export const NO_COMPLETIONS_STATUS = 'Do wykonania';

export function nextDueDate(lastStartAt: string | null, intervalDays: number): Date | null {
  if (lastStartAt === null) {
    return null;
  }
  return addDaysKeepingTime(new Date(lastStartAt), intervalDays);
}

export function toChoreSummary(chore: ChoreWithLastCompletion): ChoreSummary {
  return { ...chore, nextDueDate: nextDueDate(chore.lastStartAt, chore.intervalDays) };
}

export function isOverdue(nextDue: Date | null, now: Date): boolean {
  return nextDue !== null && nextDue.getTime() < now.getTime();
}

export function describeDue(nextDue: Date | null, now: Date): string {
  if (nextDue === null) {
    return NO_COMPLETIONS_STATUS;
  }
  const days = calendarDaysBetween(now, nextDue);
  const when = `${formatDate(nextDue)}, ${formatTime(nextDue)}`;
  if (days < 0) return `${when} (zaległy o ${formatDays(-days)})`;
  if (days === 0) return isOverdue(nextDue, now) ? `${when} (dziś, po terminie)` : `${when} (dziś)`;
  return `${when} (za ${formatDays(days)})`;
}

export type ChoreSort = 'name-asc' | 'name-desc' | 'due-asc' | 'due-desc';

export const CHORE_SORT_OPTIONS: { value: ChoreSort; label: string }[] = [
  { value: 'name-asc', label: 'Nazwa A-Z' },
  { value: 'name-desc', label: 'Nazwa Z-A' },
  { value: 'due-asc', label: 'Termin: najbliższy' },
  { value: 'due-desc', label: 'Termin: najdalszy' },
];

function normalize(text: string): string {
  return text.trim().toLowerCase();
}

function dueValue(chore: ChoreSummary): number {
  return chore.nextDueDate === null ? Number.NEGATIVE_INFINITY : chore.nextDueDate.getTime();
}

function compareNames(a: ChoreSummary, b: ChoreSummary): number {
  return a.name.localeCompare(b.name, 'pl', { sensitivity: 'base' });
}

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

export type ChoreStatus = 'overdue' | 'today' | 'upcoming' | 'new';

export function choreStatus(nextDue: Date | null, now: Date): ChoreStatus {
  if (nextDue === null) return 'new';
  const days = calendarDaysBetween(now, nextDue);
  if (days < 0) return 'overdue';
  return days === 0 ? 'today' : 'upcoming';
}

export function shortDue(nextDue: Date | null, now: Date): string {
  if (nextDue === null) return NO_COMPLETIONS_STATUS;
  const days = calendarDaysBetween(now, nextDue);
  if (days < 0) return `zaległe ${formatDays(-days)}`;
  if (days === 0) return `dziś ${formatTime(nextDue)}`;
  if (days === 1) return `jutro ${formatTime(nextDue)}`;
  return `za ${formatDays(days)}`;
}

const STATUS_SECTIONS: { status: ChoreStatus; title: string }[] = [
  { status: 'overdue', title: 'Zaległe' },
  { status: 'today', title: 'Dziś' },
  { status: 'upcoming', title: 'Nadchodzące' },
  { status: 'new', title: 'Bez wykonań' },
];

export type ChoreSection = {
  status: ChoreStatus;
  title: string;
  data: ChoreSummary[];
};

export function groupChoresByStatus(chores: ChoreSummary[], now: Date): ChoreSection[] {
  return STATUS_SECTIONS.map(({ status, title }) => ({
    status,
    title,
    data: chores.filter((chore) => choreStatus(chore.nextDueDate, now) === status),
  })).filter((section) => section.data.length > 0);
}
