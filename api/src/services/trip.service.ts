import { dayAt, refuseProblems, tripProblems } from '@helpers';
import { openMeteoIntegration } from '@integrations';
import { NotFoundError, type Trip, type TripChanges, type TripDraft } from '@models';
import { tripRepository } from '@repositories';
import { placeService } from './place.service.ts';

/** The trips: Claude writes them, from what the person says or from a booking, and the app shows them. */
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
    refuseProblems(tripProblems(trip, await this.today(now)));
    const place = await openMeteoIntegration.place(placeId);
    const { trip: there, isNew } = await tripRepository.add({ ...trip, place });
    if (isNew) return there;
    const { note, stays, ...given } = trip;
    const told = { note: note ?? undefined, stays: stays.length > 0 ? stays : undefined };
    return this.change(there.id, { ...given, ...told, placeId }, now);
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
  async change(id: number, changes: TripChanges, now = new Date()): Promise<Trip> {
    const held = this.found(id, await tripRepository.find(id));
    const trip = this.tidied({
      name: changes.name ?? held.name,
      firstDay: changes.firstDay ?? held.firstDay,
      lastDay: changes.lastDay ?? held.lastDay,
      note: changes.note === undefined ? held.note : changes.note,
      stays: changes.stays ?? held.stays,
    });
    // A trip that is over can still be put right: only a new end has to be one that can be.
    refuseProblems(tripProblems(trip, changes.lastDay === undefined ? held.lastDay : await this.today(now)));
    const place = changes.placeId === undefined ? held.place : await openMeteoIntegration.place(changes.placeId);
    return this.found(id, await tripRepository.save({ id, ...trip, place }));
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
