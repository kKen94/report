import { CONSTANTS } from '@constants';
import { dayAt, parcelAfter, parcelProblems, refuseProblems, startOfDay, windowProblems } from '@helpers';
import { NotFoundError, type Parcel, type ParcelDraft } from '@models';
import { parcelRepository } from '@repositories';
import { placeService } from './place.service.ts';

/**
 * What is on its way to the person: the assistant writes it, from what they say or from the mails of the shops and of
 * the couriers, and the app says when it has arrived.
 */
export class ParcelService {
  /**
   * @param now - the moment they are read at.
   * @returns the ones on their way and the ones that arrived today, so a tick by mistake can be taken back; the nearest
   * first.
   */
  async list(now = new Date()): Promise<Parcel[]> {
    const timeZone = await placeService.timeZone();
    return parcelRepository.list(startOfDay(dayAt(now, timeZone), timeZone));
  }

  /**
   * @param now - the moment they are read at.
   * @returns the ones on their way and all the ones remembered: who reads the mails has to know which have arrived.
   */
  async listAll(now = new Date()): Promise<Parcel[]> {
    return parcelRepository.list(this.oldest(now));
  }

  /**
   * Writes what is known of a parcel: over the one with that id, or with the same code, or on its way with the same
   * title; or beside them, when there is none.
   *
   * @param draft - what is known: what is left out stays as it is.
   * @param now - the moment it is told.
   * @returns the parcel as it is now. One that has arrived stays so, unless its id is given with another step.
   * @throws BadRequestError when it breaks a rule, such as a day gone by: then nothing changes.
   * @throws NotFoundError when there is none with that id, or the one that is said to have arrived was never written.
   */
  async save(draft: ParcelDraft, now = new Date()): Promise<Parcel> {
    const told = this.tidied(draft);
    refuseProblems(parcelProblems(told, dayAt(now, await placeService.timeZone())));
    await parcelRepository.forget(this.oldest(now));
    return parcelRepository.save(told, there => {
      if (told.id !== undefined) this.found(told.id, there);
      if (there === null && told.step === 'arrived') {
        throw new NotFoundError('There is no such parcel on its way, so there is nothing to write');
      }
      const parcel = parcelAfter(there, told, now);
      refuseProblems(windowProblems(parcel));
      return parcel;
    });
  }

  /**
   * Says whether a parcel has arrived.
   *
   * @param id - the parcel.
   * @param arrived - whether it has: saying it twice changes nothing more.
   * @param now - the moment it is said.
   * @returns the parcel as it is now.
   * @throws NotFoundError when there is none with that id.
   */
  async setArrived(id: number, arrived: boolean, now = new Date()): Promise<Parcel> {
    return this.found(id, await parcelRepository.setArrived(id, arrived ? now : null));
  }

  /**
   * @param now - a moment.
   * @returns the moment from which on the ones that have arrived are remembered.
   */
  private oldest(now: Date): Date {
    return new Date(now.getTime() - CONSTANTS.PARCELS.REMEMBERED_MS);
  }

  /**
   * @param draft - what is known of a parcel, as somebody wrote it.
   * @returns the same without the spaces around its texts; the code without any, and in capitals, as each mail writes it
   * its own way.
   */
  private tidied(draft: ParcelDraft): ParcelDraft {
    const { title, where, courier, code, note } = draft;
    return {
      ...draft,
      title: title.trim(),
      where: where?.trim() ?? where,
      courier: courier?.trim() ?? courier,
      code: code?.replaceAll(/\s/g, '').toUpperCase() ?? code,
      note: note?.trim() ?? note,
    };
  }

  /**
   * @param id - the id that was asked for.
   * @param parcel - what the database has for it.
   * @returns the parcel.
   * @throws NotFoundError when there is none.
   */
  private found(id: number, parcel: Parcel | null): Parcel {
    if (parcel === null) throw new NotFoundError(`There is no parcel with the id ${id}`);
    return parcel;
  }
}

/** The instance the controllers, the MCP tools and the other services use. */
export const parcelService = new ParcelService();
