/**
 * Operacje na datach w czasie lokalnym urządzenia. W bazie daty są tekstem ISO 8601 w UTC
 * (Date.toISOString), a „dzień” w regułach biznesowych to dzień kalendarzowy użytkownika.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Dodaje dni kalendarzowe; przy zmianie czasu letni/zimowy godzina 00:00 zostaje 00:00. */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Łączy dzień z jednej daty z godziną i minutą z drugiej (sekundy zerowane). */
export function combineDateAndTime(day: Date, time: Date): Date {
  return new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    time.getHours(),
    time.getMinutes(),
  );
}

export function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Lokalna doba zawierająca datę, jako przedział [from, to) w formacie zapisu bazy. */
export function localDayRange(date: Date): { from: string; to: string } {
  const start = startOfLocalDay(date);
  return { from: start.toISOString(), to: addDays(start, 1).toISOString() };
}

/** Liczba dni kalendarzowych od `from` do `to` (ujemna, gdy `to` jest wcześniej). */
export function calendarDaysBetween(from: Date, to: Date): number {
  return Math.round((startOfLocalDay(to).getTime() - startOfLocalDay(from).getTime()) / DAY_MS);
}

export function isValidDate(date: Date): boolean {
  return !Number.isNaN(date.getTime());
}

function pad(value: number): string {
  return value.toString().padStart(2, '0');
}

export function formatDate(date: Date): string {
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`;
}

export function formatTime(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Np. „02.12.2026, 08:00–08:45”. */
export function formatRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const endText = isSameLocalDay(start, end) ? formatTime(end) : `${formatDate(end)} ${formatTime(end)}`;
  return `${formatDate(start)}, ${formatTime(start)}–${endText}`;
}

export function formatDays(days: number): string {
  return days === 1 ? '1 dzień' : `${days} dni`;
}
