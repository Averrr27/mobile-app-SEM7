import {
  calendarDaysBetween,
  combineDateAndTime,
  formatDate,
  formatRange,
  isSameLocalDay,
  isValidDate,
  startOfLocalDay,
} from '../dates';
import type { Completion, CompletionWithChore } from './types';

export type CompletionInput = {
  choreId: string | null;
  date: Date;
  startTime: Date;
  endTime: Date;
  notes: string;
};

export type CompletionErrors = {
  choreId?: string;
  date?: string;
  time?: string;
  notes?: string;
};

export type ValidCompletion = {
  choreId: string;
  startAt: Date;
  endAt: Date;
  notes?: string;
};

export type CompletionValidationResult =
  | { ok: true; value: ValidCompletion }
  | { ok: false; errors: CompletionErrors };

export const NOTES_MAX_LENGTH = 500;

export function validateCompletionInput(
  input: CompletionInput,
  now: Date,
): CompletionValidationResult {
  const errors: CompletionErrors = {};

  if (!input.choreId) {
    errors.choreId = 'Wybierz obowiązek.';
  }

  const datesValid =
    isValidDate(input.date) && isValidDate(input.startTime) && isValidDate(input.endTime);
  const startAt = combineDateAndTime(input.date, input.startTime);
  const endAt = combineDateAndTime(input.date, input.endTime);
  if (!datesValid) {
    errors.date = 'Podaj poprawną datę i godziny.';
  } else if (endAt.getTime() <= startAt.getTime()) {
    errors.time = 'Koniec musi być później niż początek.';
  } else if (endAt.getTime() > now.getTime()) {
    errors.time = 'Wykonanie nie może kończyć się w przyszłości.';
  }

  const notes = input.notes.trim();
  if (notes.length > NOTES_MAX_LENGTH) {
    errors.notes = `Uwagi mogą mieć najwyżej ${NOTES_MAX_LENGTH} znaków.`;
  }

  if (errors.choreId || errors.date || errors.time || errors.notes || !input.choreId) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      choreId: input.choreId,
      startAt,
      endAt,
      notes: notes.length > 0 ? notes : undefined,
    },
  };
}

export function intervalsOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart.getTime() < bEnd.getTime() && bStart.getTime() < aEnd.getTime();
}

export type CompletionCandidate = {
  choreId: string;
  startAt: Date;
  endAt: Date;
};

export type CompletionConflicts = {
  sameDay?: CompletionWithChore;
  overlap?: CompletionWithChore;
};

export function findCompletionConflicts(
  candidate: CompletionCandidate,
  others: CompletionWithChore[],
): CompletionConflicts {
  const conflicts: CompletionConflicts = {};
  for (const other of others) {
    const otherStart = new Date(other.startAt);
    const otherEnd = new Date(other.endAt);
    if (
      !conflicts.sameDay &&
      other.choreId === candidate.choreId &&
      isSameLocalDay(otherStart, candidate.startAt)
    ) {
      conflicts.sameDay = other;
    }
    if (
      !conflicts.overlap &&
      intervalsOverlap(candidate.startAt, candidate.endAt, otherStart, otherEnd)
    ) {
      conflicts.overlap = other;
    }
  }
  return conflicts;
}

export function sameDayMessage(other: CompletionWithChore): string {
  return `„${other.choreName}” ma już wykonanie w tym dniu (${formatRange(other.startAt, other.endAt)}).`;
}

export function overlapMessage(other: CompletionWithChore): string {
  return `To wykonanie nakłada się na: ${other.choreName} (${formatRange(other.startAt, other.endAt)}).`;
}

const DEFAULT_DURATION_MS = 30 * 60 * 1000;

export function defaultCompletionInput(now: Date, choreId: string | null): CompletionInput {
  const end = new Date(now);
  end.setSeconds(0, 0);
  const dayStart = startOfLocalDay(now);
  const start = new Date(Math.max(end.getTime() - DEFAULT_DURATION_MS, dayStart.getTime()));
  return { choreId, date: dayStart, startTime: start, endTime: end, notes: '' };
}

export function completionToInput(completion: Completion): CompletionInput {
  const start = new Date(completion.startAt);
  return {
    choreId: completion.choreId,
    date: startOfLocalDay(start),
    startTime: start,
    endTime: new Date(completion.endAt),
    notes: completion.notes ?? '',
  };
}

export type CompletionDaySection = {
  key: string;
  title: string;
  data: CompletionWithChore[];
};

export function dayTitle(day: Date, now: Date): string {
  const diff = calendarDaysBetween(day, now);
  if (diff === 0) return 'Dziś';
  if (diff === 1) return 'Wczoraj';
  return formatDate(day);
}

export function groupCompletionsByDay(
  completions: CompletionWithChore[],
  now: Date,
): CompletionDaySection[] {
  const sections: CompletionDaySection[] = [];
  for (const completion of completions) {
    const day = new Date(completion.startAt);
    const key = formatDate(day);
    const last = sections[sections.length - 1];
    if (last && last.key === key) {
      last.data.push(completion);
    } else {
      sections.push({ key, title: dayTitle(day, now), data: [completion] });
    }
  }
  return sections;
}
