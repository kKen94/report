import { CONSTANTS } from '@constants';
import { dayAt, deadlineProblems, refuseProblems, startOfDay } from '@helpers';
import { type Deadline, type DeadlineChanges, type NewDeadline, NotFoundError } from '@models';
import { deadlineRepository } from '@repositories';
import { placeService } from './place.service.ts';

/** What there is to do by a day: Claude writes it, from what the person says, and the app ticks it off. */
export class DeadlineService {
  /**
   * @param now - the moment they are read at.
   * @returns the ones to do and the ones done today, so a tick by mistake can be taken back; the nearest first.
   */
  async list(now = new Date()): Promise<Deadline[]> {
    const timeZone = await this.timeZone();
    return deadlineRepository.list(startOfDay(dayAt(now, timeZone), timeZone));
  }

  /**
   * Adds a deadline. The same one, by title and day, is added once.
   *
   * @param deadline - what to do, and by which day.
   * @param now - the moment it is added.
   * @returns the deadline.
   * @throws BadRequestError when it breaks a rule, such as a day gone by.
   */
  async add({ title, day, note }: NewDeadline, now = new Date()): Promise<Deadline> {
    const deadline = { title: title.trim(), day, note: note?.trim() ?? null };
    refuseProblems(deadlineProblems(deadline, dayAt(now, await this.timeZone())));
    return deadlineRepository.add(deadline);
  }

  /**
   * Changes a deadline.
   *
   * @param id - the deadline.
   * @param changes - what to change: what is left out stays as it is, and a `null` note is taken out.
   * @param now - the moment of the change.
   * @returns the deadline as it is now.
   * @throws BadRequestError when a change breaks a rule: then nothing changes.
   * @throws NotFoundError when there is none with that id.
   */
  async change(id: number, { title, day, note }: DeadlineChanges, now = new Date()): Promise<Deadline> {
    const changes = { title: title?.trim(), day, note: note?.trim() ?? note };
    refuseProblems(deadlineProblems(changes, dayAt(now, await this.timeZone())));
    return this.found(id, await deadlineRepository.change(id, changes));
  }

  /**
   * Says whether a deadline is done.
   *
   * @param id - the deadline.
   * @param done - whether it is: saying it twice changes nothing more.
   * @param now - the moment it is said.
   * @returns the deadline as it is now.
   * @throws NotFoundError when there is none with that id.
   */
  async setDone(id: number, done: boolean, now = new Date()): Promise<Deadline> {
    return this.found(id, await deadlineRepository.change(id, { doneAt: done ? now : null }));
  }

  /**
   * Takes a deadline out, for one written by mistake: one that was done is ticked off instead.
   *
   * @param id - the deadline.
   * @returns the deadline that was there.
   * @throws NotFoundError when there is none with that id.
   */
  async remove(id: number): Promise<Deadline> {
    return this.found(id, await deadlineRepository.remove(id));
  }

  /**
   * @returns the zone of the place the report is for: a deadline is of the day it is there.
   */
  private async timeZone(): Promise<string> {
    const { current } = await placeService.list();
    return current?.timeZone ?? CONSTANTS.FIRST_TIME_ZONE;
  }

  /**
   * @param id - the id that was asked for.
   * @param deadline - what the database has for it.
   * @returns the deadline.
   * @throws NotFoundError when there is none.
   */
  private found(id: number, deadline: Deadline | null): Deadline {
    if (deadline === null) throw new NotFoundError(`There is no deadline with the id ${id}`);
    return deadline;
  }
}

/** The instance the controllers, the MCP tools and the other services use. */
export const deadlineService = new DeadlineService();
