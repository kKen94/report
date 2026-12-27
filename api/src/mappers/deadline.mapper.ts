import { DeadlineDto, DeadlineListDto } from 'dto';
import { CONSTANTS } from '@constants';
import type { ClaudeDeadline, Deadline } from '@models';

/**
 * @param deadline - a deadline from DeadlineService.
 * @returns the dto the client reads.
 */
export function toDeadlineDto({ id, title, day, note, doneAt }: Deadline): DeadlineDto {
  return Object.assign(new DeadlineDto(), {
    id,
    title,
    day,
    note: note ?? undefined,
    done: doneAt !== null,
  } satisfies DeadlineDto);
}

/**
 * @param deadline - a deadline from DeadlineService.
 * @returns what Claude reads of it: the day of the week too, which tells a wrong day at a glance.
 */
export function toClaudeDeadline({ id, title, day, note, doneAt }: Deadline): ClaudeDeadline {
  const weekday = new Intl.DateTimeFormat(CONSTANTS.LOCALE, { weekday: 'long', timeZone: 'UTC' }).format(
    Date.parse(day),
  );
  return { id, title, day, weekday, note: note ?? undefined, done: doneAt !== null };
}

/**
 * @param deadlines - the deadlines.
 * @returns the dto the routes that change one answer with.
 */
export function toDeadlineListDto(deadlines: readonly Deadline[]): DeadlineListDto {
  return Object.assign(new DeadlineListDto(), { deadlines: deadlines.map(deadline => toDeadlineDto(deadline)) });
}
