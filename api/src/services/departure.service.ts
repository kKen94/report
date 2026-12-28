import { CONSTANTS } from '@constants';
import { deps } from '@deps';
import { addDays, dayAt, errandKeyOf, errandsOf, kilometresBetween, logger } from '@helpers';
import { tomTomIntegration } from '@integrations';
import { type AgendaDay, type Departure, type Errand, type MapPoint, NotFoundError, type Place } from '@models';
import { calendarService } from './calendar.service.ts';

/**
 * When to leave for the next appointments, by car, with the traffic. What TomTom says is good for an hour at most, so it
 * is kept in memory and never saved, and the addresses with it: when the api starts again, it asks again.
 */
export class DepartureService {
  /** Where the addresses of the next appointments are, and home; `null` when TomTom does not know one. */
  private points = new Map<string, MapPoint | null>();
  /** What it said for each appointment, from where, and when it was asked. */
  private known = new Map<string, { departure: Departure | null; from: string | null; askedAt: number }>();
  /** Not before this moment, after a request that failed. */
  private waitsUntil = 0;
  /** Whether it answered the last time, so the log says once that it does not. */
  private answers = true;

  /**
   * @returns whether the server has what it takes: without the key and home, nobody is asked and nothing is said.
   */
  isOn(): boolean {
    return deps().environment.departures !== undefined;
  }

  /**
   * Writes next to the appointments when to leave for them.
   *
   * @param days - the days of the agenda.
   * @param place - where the person is.
   * @returns the same days. When the person is away nothing is added: they do not leave from home.
   */
  on(days: AgendaDay[], place: Place | null): AgendaDay[] {
    if (this.homeNear(place) === null) return days;
    return days.map(({ day, appointments }) => ({
      day,
      appointments: appointments.map(appointment => {
        const departure = this.known.get(errandKeyOf(appointment) ?? '')?.departure;
        return appointment.allDay || !departure ? appointment : { ...appointment, departure };
      }),
    }));
  }

  /**
   * Asks when to leave for the next appointments: the nearer they are, the more often. When TomTom does not answer, what
   * it said the last time stays.
   *
   * @param place - where the person is.
   * @param now - the moment of the request.
   */
  async refresh(place: Place | null, now = new Date()): Promise<void> {
    const { departures: settings } = deps().environment;
    if (settings === undefined || place === null || now.getTime() < this.waitsUntil) return;
    try {
      const { key } = settings;
      if (!this.points.has(settings.home)) {
        this.points.set(settings.home, await tomTomIntegration.find(settings.home, key));
        if (this.points.get(settings.home) === null) logger.warn('TomTom does not know the address one leaves from');
      }
      const home = this.homeNear(place);
      if (home === null) return;
      const today = dayAt(now, place.timeZone);
      // From yesterday: after midnight one can still be coming from an appointment of the evening before.
      const window = { from: addDays(today, -1), to: addDays(today, 2), timeZone: place.timeZone };
      const errands = errandsOf(await calendarService.agenda(window), now);
      this.forgetAllBut(errands, settings.home);
      let failure: Error | undefined;
      for (const errand of errands) {
        if (!this.isDue(errand, now.getTime())) continue;
        try {
          // One after the other: TomTom takes only a few requests a second.
          const departure = await this.departureFor(errand, { key, home }, now);
          this.known.set(errand.key, { departure, from: errand.from, askedAt: now.getTime() });
        } catch (error: unknown) {
          // One that fails every time must not keep the ones after it without an hour.
          failure ??= error as Error;
        }
      }
      if (failure !== undefined) throw failure;
      this.answers = true;
    } catch (error: unknown) {
      if (this.answers) logger.warn('When to leave was not read', { reason: (error as Error).message });
      this.answers = false;
      this.waitsUntil = now.getTime() + CONSTANTS.DEPARTURES.RETRY_MS;
    }
  }

  /**
   * @param place - where the person is.
   * @returns where home is; `null` when they are away from it, or it is not known.
   */
  private homeNear(place: Place | null): MapPoint | null {
    const home = this.points.get(deps().environment.departures?.home ?? '');
    if (place === null || home == null) return null;
    return kilometresBetween(home, place) <= CONSTANTS.DEPARTURES.HOME_KM ? home : null;
  }

  /**
   * @param errand - an appointment to go to.
   * @param now - the moment it is.
   * @returns whether to ask when to leave for it: never asked, asked from somewhere else, or too long ago.
   */
  private isDue({ key, from, arriveBy }: Errand, now: number): boolean {
    const { NEAR_MS, NEAR_EVERY_MS, FAR_EVERY_MS } = CONSTANTS.DEPARTURES;
    const last = this.known.get(key);
    if (last?.from !== from) return true;
    const left = (last.departure?.at ?? arriveBy).getTime() - now;
    // Once it is time to go the hour stays as it is: they are on their way.
    return left > 0 && now - last.askedAt >= (left <= NEAR_MS ? NEAR_EVERY_MS : FAR_EVERY_MS);
  }

  /**
   * @param errand - an appointment to go to.
   * @param settings - the key of TomTom, and home.
   * @param now - the moment it is.
   * @returns when to leave, to the five minutes; `null` when nobody knows where it is, or one is already there.
   */
  private async departureFor(
    errand: Errand,
    { key, home }: { key: string; home: MapPoint },
    now: Date,
  ): Promise<Departure | null> {
    const { from, to, arriveBy } = errand;
    const { STEP_MS, THERE_KM } = CONSTANTS.DEPARTURES;
    const there = await this.pointOf(to, key, home);
    // An appointment nobody knows where is does not tell where one leaves from.
    const here = (from === null ? null : await this.pointOf(from, key, home)) ?? home;
    if (there === null || kilometresBetween(here, there) <= THERE_KM) return null;
    try {
      const { at, minutes } = await tomTomIntegration.departure({ from: here, to: there, arriveBy }, key);
      return { at: new Date(Math.floor(at.getTime() / STEP_MS) * STEP_MS), minutes };
    } catch (error: unknown) {
      if (!(error instanceof NotFoundError)) throw error;
      logger.warn('There is no hour to leave at for an appointment', { reason: error.message });
      return this.lateFor(errand, now);
    }
  }

  /**
   * @param errand - an appointment there is no way to reach in time.
   * @param now - the moment it is.
   * @returns when to leave for it all the same: the hour it had, as long as it is far, and now once its notice is due,
   *   with all the time that is left for the way; `null` when it had none from there.
   */
  private lateFor({ key, from, arriveBy }: Errand, now: Date): Departure | null {
    const { NOTICE_MS, STEP_MS } = CONSTANTS.DEPARTURES;
    const last = this.known.get(key);
    if (last?.from !== from || last.departure === null) return null;
    if (last.departure.at.getTime() - now.getTime() > NOTICE_MS) return last.departure;
    const minutes = Math.ceil((arriveBy.getTime() - now.getTime()) / CONSTANTS.MINUTE_MS);
    return { at: new Date(Math.floor(now.getTime() / STEP_MS) * STEP_MS), minutes };
  }

  /**
   * @param address - the address of an appointment.
   * @param key - the key of TomTom.
   * @param home - the point one leaves from: the others are looked for around it.
   * @returns where it is; `null` when TomTom does not know it.
   */
  private async pointOf(address: string, key: string, home: MapPoint): Promise<MapPoint | null> {
    const known = this.points.get(address);
    if (known !== undefined) return known;
    // Many calendars write the name of the place before its address, and no street is called so.
    const street = address.slice(address.indexOf(',') + 1).trim();
    const names = [...new Set([address, street])].filter(each => CONSTANTS.DEPARTURES.ADDRESS.test(each));
    let point: MapPoint | null = null;
    for (const name of names) point ??= await tomTomIntegration.find(name, key, home);
    this.points.set(address, point);
    return point;
  }

  /**
   * Forgets what is about appointments that are over, or not there any more.
   *
   * @param errands - the ones that count.
   * @param home - the address one leaves from.
   */
  private forgetAllBut(errands: readonly Errand[], home: string): void {
    const keys = new Set(errands.map(({ key }) => key));
    const addresses = new Set([home, ...errands.flatMap(({ from, to }) => [from, to])]);
    this.known = new Map([...this.known].filter(([key]) => keys.has(key)));
    this.points = new Map([...this.points].filter(([address]) => addresses.has(address)));
  }
}

/** The instance the other services use. */
export const departureService = new DepartureService();
