import { CONSTANTS } from '@constants';
import type { AgendaDay, Appointment, Errand } from '@models';

/**
 * Chooses the appointments to say when to leave for: the next ones that have an hour and an address. One leaves from
 * home, or from the appointment before it when there is hardly any time in between.
 *
 * @param days - the days of the agenda.
 * @param now - the moment it is.
 * @returns the nearest ones, in order.
 */
export function errandsOf(days: readonly AgendaDay[], now: Date): Errand[] {
  const { AHEAD_MS, MOST, SAME_OUTING_MS, SPARE_MS } = CONSTANTS.DEPARTURES;
  const stops = days.flatMap(({ appointments }) =>
    appointments.flatMap(appointment => {
      const [key, address] = [errandKeyOf(appointment), addressOf(appointment)];
      if (appointment.allDay || key === undefined || address === null) return [];
      return [{ key, address, start: appointment.start.getTime(), end: appointment.end.getTime() }];
    }),
  );
  // One that takes many days is in each of them; of those with the same hour and place, the last to end stays.
  const inOrder = stops.sort((one, two) => one.start - two.start || one.end - two.end);
  const list = [...new Map(inOrder.map(stop => [stop.key, stop])).values()];
  return list
    .map(({ key, address, start }) => ({
      key,
      // One that has not begun by the time to be at the next is not before it: two at the same hour are both from home.
      from:
        list.findLast(before => before.start < start - SPARE_MS && before.end >= start - SAME_OUTING_MS)?.address ??
        null,
      to: address,
      arriveBy: new Date(start - SPARE_MS),
      start,
    }))
    .filter(({ start }) => start > now.getTime() && start <= now.getTime() + AHEAD_MS)
    .slice(0, MOST)
    .map(({ key, from, to, arriveBy }) => ({ key, from, to, arriveBy }));
}

/**
 * @param appointment - an appointment.
 * @returns what tells the way to it from the others: when it is, and where; nothing when it has no hour, or its calendar
 * does not write an address.
 */
export function errandKeyOf(appointment: Appointment): string | undefined {
  const address = addressOf(appointment);
  return appointment.allDay || address === null ? undefined : `${appointment.start.toISOString()} ${address}`;
}

/**
 * @param appointment - an appointment.
 * @returns where it is, on a line; `null` when that does not look like an address: a room, a link, the name of a friend.
 */
function addressOf({ where }: Appointment): string | null {
  const { ADDRESS, ADDRESS_LETTERS } = CONSTANTS.DEPARTURES;
  const line = where?.replaceAll(/\s*\n\s*/g, ', ');
  return line !== undefined && line.length <= ADDRESS_LETTERS && ADDRESS.test(line) ? line : null;
}
