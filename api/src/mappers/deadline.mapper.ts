import { DeadlineDto, DeadlineListDto } from 'dto';
import type { AssistantDeadline, Deadline } from '@models';
import { toWeekday } from './day.mapper.ts';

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
 * @returns what the assistant reads of it: the day of the week too, which tells a wrong day at a glance.
 */
export function toAssistantDeadline({ id, title, day, note, doneAt }: Deadline): AssistantDeadline {
  return { id, title, day, weekday: toWeekday(day), note: note ?? undefined, done: doneAt !== null };
}

/**
 * @param deadlines - the deadlines.
 * @returns the dto the routes that change one answer with.
 */
export function toDeadlineListDto(deadlines: readonly Deadline[]): DeadlineListDto {
  return Object.assign(new DeadlineListDto(), { deadlines: deadlines.map(deadline => toDeadlineDto(deadline)) });
}
