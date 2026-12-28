import { dayAt, refuseProblems, tripProblems } from '@helpers';
import { openMeteoIntegration } from '@integrations';
import { NotFoundError, type Trip, type TripChanges, type TripDraft } from '@models';
import { tripRepository } from '@repositories';
import { placeService } from './place.service.ts';

/** The trips: the assistant writes them, from what the person says or from a booking, and the app shows them. */
export class TripService {
  /**
   * @param now - the moment they are read at.
   * @returns the trips that are not over, the nearest first.
   */
  async list(now = new Date()): Promise<Trip[]> {
    return tripRepository.list(await this.today(now));
  }

  /**
   * Adds a trip. The same one, by name and first day, is there once: a second time it takes what the new one says, and
   * keeps the note and the stays that the new one leaves out.
   *
   * @param draft - the trip.
   * @param now - the moment it is added.
   * @returns the trip.
   * @throws BadRequestError when it breaks a rule, such as an end that has gone by.
   * @throws NotFoundError when no place has the number given.
   * @throws ServiceUnavailableError when Open-Meteo, which knows the places, does not answer.
   */
  async add({ placeId, ...draft }: TripDraft, now = new Date()): Promise<Trip> {
    const trip = this.tidied(draft);
    const today = await this.today(now);
    refuseProblems(tripProblems(trip, today));
    const place = await openMeteoIntegration.place(placeId);
    const { trip: there, isNew } = await tripRepository.add({ ...trip, place });
    if (isNew) return there;
    const changed = await tripRepository.change(there.id, held => {
      // A stay is the same one as a trip is, by name and first day: the ones the new trip does not have are kept.
      const kept = held.stays.filter(
        ({ name, from }) =>
          !trip.stays.some(each => each.from === from && each.name.toLowerCase() === name.toLowerCase()),
      );
      const whole = this.tidied({ ...trip, note: trip.note ?? held.note, stays: [...kept, ...trip.stays] });
      refuseProblems(tripProblems(whole, today));
      return { ...whole, place };
    });
    return this.found(there.id, changed);
  }

  /**
   * Changes a trip.
   *
   * @param id - the trip.
   * @param changes - what to change: what is left out stays as it is, a `null` note is taken out, and the stays are given
   * all together.
   * @param now - the moment of the change.
   * @returns the trip as it is now.
   * @throws BadRequestError when the trip would break a rule: then nothing changes.
   * @throws NotFoundError when there is none with that id, or no place has the number given.
   * @throws ServiceUnavailableError when Open-Meteo, which knows the places, does not answer.
   */
  async change(id: number, { placeId, ...changes }: TripChanges, now = new Date()): Promise<Trip> {
    const today = await this.today(now);
    // Asked for before the trip is read: Open-Meteo can take seconds, and another change would be lost in them.
    const place = placeId === undefined ? undefined : await openMeteoIntegration.place(placeId);
    const changed = await tripRepository.change(id, held => {
      const trip = this.tidied({
        name: changes.name ?? held.name,
        firstDay: changes.firstDay ?? held.firstDay,
        lastDay: changes.lastDay ?? held.lastDay,
        note: changes.note === undefined ? held.note : changes.note,
        stays: changes.stays ?? held.stays,
      });
      // A trip that is over can still be put right: only a new end has to be one that can be.
      refuseProblems(tripProblems(trip, changes.lastDay === undefined ? held.lastDay : today));
      return { ...trip, place: place ?? held.place };
    });
    return this.found(id, changed);
  }

  /**
   * Takes a trip out, with its stays.
   *
   * @param id - the trip.
   * @returns the trip that was there.
   * @throws NotFoundError when there is none with that id.
   */
  async remove(id: number): Promise<Trip> {
    return this.found(id, await tripRepository.remove(id));
  }

  /**
   * @param now - a moment.
   * @returns the day it is there where the person is.
   */
  private async today(now: Date): Promise<string> {
    return dayAt(now, await placeService.timeZone());
  }

  /**
   * @param trip - a trip, as somebody wrote it.
   * @returns the trip without the spaces around its texts, and with its stays in the order of their days.
   */
  private tidied({ name, firstDay, lastDay, note, stays }: Omit<TripDraft, 'placeId'>): Omit<TripDraft, 'placeId'> {
    const trimmed = stays.map(stay => ({
      ...stay,
      name: stay.name.trim(),
      where: stay.where?.trim() ?? null,
      note: stay.note?.trim() ?? null,
    }));
    const inOrder = trimmed.sort((one, two) => one.from.localeCompare(two.from));
    return { name: name.trim(), firstDay, lastDay, note: note?.trim() ?? null, stays: inOrder };
  }

  /**
   * @param id - the id that was asked for.
   * @param trip - what the database has for it.
   * @returns the trip.
   * @throws NotFoundError when there is none.
   */
  private found(id: number, trip: Trip | null): Trip {
    if (trip === null) throw new NotFoundError(`There is no trip with the id ${id}`);
    return trip;
  }
}

/** The instance the MCP tools and the other services use. */
export const tripService = new TripService();
