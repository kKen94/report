import { type Mock, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { deps, initDeps } from '@deps';
import { agendaOf, logger } from '@helpers';
import { tomTomIntegration } from '@integrations';
import { type Appointment, type Departure, type Deps, NotFoundError, ServiceUnavailableError } from '@models';
import { DepartureService, calendarService } from '@services';
import {
  BY_NINE,
  HOME,
  SETTINGS,
  SURGERY,
  SURGERY_ADDRESS,
  THEATRE,
  THEATRE_ADDRESS,
} from '../mocks/departure.mock.ts';
import { ISLAND, TOWN } from '../mocks/place.mock.ts';
import { appointment } from '../support/sample-report.ts';
import { at } from '../support/sample-weather.ts';

// TomTom and the calendars are replaced here, at the service's edges.
describe('Given the hours to leave at', () => {
  const { key, home } = SETTINGS;
  const places = new Map([
    [home, HOME],
    [SURGERY_ADDRESS, SURGERY],
    [THEATRE_ADDRESS, THEATRE],
  ]);
  let bound: Deps;
  let find: Mock<typeof tomTomIntegration.find>;
  let departure: Mock<typeof tomTomIntegration.departure>;

  /** An appointment of the first day, at the surgery unless it says where. */
  const placed = (title: string, from: number, where = SURGERY_ADDRESS): Appointment => ({
    ...appointment(title, from),
    where,
  });

  /** Writes the appointments in the calendar. */
  const agenda = (...appointments: Appointment[]): void => {
    vi.spyOn(calendarService, 'agenda').mockResolvedValue([{ day: '2027-01-04', appointments }]);
  };

  /** What the service says of the appointments. */
  const said = (service: DepartureService, ...appointments: Appointment[]): (Departure | undefined)[] =>
    service
      .on([{ day: '2027-01-04', appointments }], TOWN)
      .flatMap(day => day.appointments)
      .map(each => (each.allDay ? undefined : each.departure));

  beforeEach(() => {
    bound = deps();
    initDeps({ ...bound, environment: { ...bound.environment, departures: SETTINGS } });
    find = vi
      .spyOn(tomTomIntegration, 'find')
      .mockImplementation(address => Promise.resolve(places.get(address) ?? null));
    // Twenty-four minutes and a half before the hour to be there.
    departure = vi
      .spyOn(tomTomIntegration, 'departure')
      .mockImplementation(({ arriveBy }) =>
        Promise.resolve({ at: new Date(arriveBy.getTime() - 24.5 * 60_000), minutes: 25 }),
      );
    vi.spyOn(logger, 'warn');
    agenda(placed('Dentista', 9));
  });

  afterEach(() => {
    initDeps(bound);
  });

  it('Then it says whether the server has what it takes', () => {
    expect.assertions(2);

    expect(new DepartureService().isOn()).toBe(true);

    initDeps(bound);

    expect(new DepartureService().isOn()).toBe(false);
  });

  describe('When TomTom answers', () => {
    it('Then the appointment has when to leave, to the five minutes before, and how long it takes', async () => {
      expect.assertions(4);
      const service = new DepartureService();

      await service.refresh(TOWN, at(7));

      expect(said(service, placed('Dentista', 9), placed('Spesa', 10), appointment('Telefonata', 11))).toEqual([
        { at: at(8 + 25 / 60), minutes: 25 },
        undefined,
        undefined,
      ]);
      expect(find.mock.calls).toEqual([
        [home, key],
        [SURGERY_ADDRESS, key, HOME],
      ]);
      expect(departure).toHaveBeenCalledExactlyOnceWith({ from: HOME, to: SURGERY, arriveBy: BY_NINE }, key);
      expect(calendarService.agenda).toHaveBeenCalledExactlyOnceWith({
        from: '2027-01-03',
        to: '2027-01-06',
        timeZone: 'Europe/Rome',
      });
    });

    it('Then it is asked again every hour, and every ten minutes in the last two hours, until it is time to go', async () => {
      expect.assertions(1);
      agenda(placed('Dentista', 12));
      const service = new DepartureService();
      const asked: number[] = [];

      // A look a minute, from seven to noon.
      for (let minutes = 0; minutes <= 300; minutes += 1) {
        const before = departure.mock.calls.length;
        await service.refresh(TOWN, at(7 + minutes / 60));
        if (departure.mock.calls.length > before) asked.push(minutes);
      }

      // It is time to go at 11:25, and the two hours before begin at 9:25, the minute 145.
      expect(asked).toEqual([0, 60, 120, 145, 155, 165, 175, 185, 195, 205, 215, 225, 235, 245, 255]);
    });

    it('Then the addresses are asked for once, as long as somebody has to go there', async () => {
      expect.assertions(1);
      const service = new DepartureService();
      await service.refresh(TOWN, at(7));
      await service.refresh(TOWN, at(8));
      agenda();
      await service.refresh(TOWN, at(9));
      agenda(placed('Controllo', 12));

      await service.refresh(TOWN, at(10));

      expect(find.mock.calls.map(([address]) => address)).toEqual([home, SURGERY_ADDRESS, SURGERY_ADDRESS]);
    });

    it('Then one that has begun has nothing to say any more', async () => {
      expect.assertions(1);
      const service = new DepartureService();
      await service.refresh(TOWN, at(7));

      await service.refresh(TOWN, at(9));

      expect(said(service, placed('Dentista', 9))).toEqual([undefined]);
    });

    it('Then one leaves from the appointment before, and as soon as there is one the hour is asked again', async () => {
      expect.assertions(1);
      const service = new DepartureService();
      await service.refresh(TOWN, at(7));
      agenda(placed('Prove', 8, THEATRE_ADDRESS), placed('Dentista', 9));

      await service.refresh(TOWN, at(7.1));

      expect(departure.mock.calls.map(([{ from, to }]) => [from, to])).toEqual([
        [HOME, SURGERY],
        [HOME, THEATRE],
        [THEATRE, SURGERY],
      ]);
    });
  });

  describe('When it is just past midnight', () => {
    it('Then one still leaves from the appointment of the evening before', async () => {
      expect.assertions(1);
      const evening = [placed('Cena', 23, THEATRE_ADDRESS), placed('Festa', 24.5)];
      vi.spyOn(calendarService, 'agenda').mockImplementation(window => Promise.resolve(agendaOf(evening, window)));

      await new DepartureService().refresh(TOWN, at(24));

      expect(departure).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ from: THEATRE, to: SURGERY }), key);
    });
  });

  describe('When there is no way to say it', () => {
    it('Then without a key, or without a place, nobody is asked', async () => {
      expect.assertions(2);
      const service = new DepartureService();
      await service.refresh(null, at(7));
      initDeps(bound);
      await service.refresh(TOWN, at(7));

      expect(find).not.toHaveBeenCalled();
      expect(said(service, placed('Dentista', 9))).toEqual([undefined]);
    });

    it('Then away from home nothing is asked, and what was said is not there until they are back', async () => {
      expect.assertions(3);
      const appointments = [placed('Dentista', 12)];
      agenda(...appointments);
      const service = new DepartureService();
      await service.refresh(TOWN, at(7));

      // At home it would be time to ask again.
      await service.refresh(ISLAND, at(8.5));

      const days = [{ day: '2027-01-04', appointments }];
      expect(departure).toHaveBeenCalledTimes(1);
      expect([ISLAND, null].map(place => service.on(days, place))).toEqual([days, days]);
      expect(said(service, ...appointments)).toEqual([expect.objectContaining({ minutes: 25 })]);
    });

    it('Then a home TomTom does not know is said in the log, once, without the address', async () => {
      expect.assertions(2);
      find.mockResolvedValue(null);
      const service = new DepartureService();

      await service.refresh(TOWN, at(7));
      await service.refresh(TOWN, at(7.1));

      expect(vi.mocked(logger.warn).mock.calls).toEqual([['TomTom does not know the address one leaves from']]);
      expect(departure).not.toHaveBeenCalled();
    });

    it('Then an address it does not know is tried without the name in front, once', async () => {
      expect.assertions(3);
      agenda(placed('Pilates', 9, 'Palestra 2000, Via Corta 3, Borgo'), placed('Riunione', 9.5, 'Sala 4'));
      const service = new DepartureService();

      await service.refresh(TOWN, at(7));
      await service.refresh(TOWN, at(8));

      expect(find.mock.calls.map(([address]) => address)).toEqual([
        home,
        'Palestra 2000, Via Corta 3, Borgo',
        'Via Corta 3, Borgo',
        'Sala 4',
      ]);
      expect(departure).not.toHaveBeenCalled();
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('Then what is left of an address without its street is not asked for: a town is not an address', async () => {
      expect.assertions(1);
      agenda(placed('Pilates', 9, 'Via Corta 3, Borgo'));

      await new DepartureService().refresh(TOWN, at(7));

      expect(find.mock.calls.map(([address]) => address)).toEqual([home, 'Via Corta 3, Borgo']);
    });

    it('Then with the name of the place in front it finds the street', async () => {
      expect.assertions(1);
      find.mockImplementation(address => Promise.resolve(address === 'Via Corta 3, Borgo' ? THEATRE : HOME));
      find.mockResolvedValueOnce(HOME).mockResolvedValueOnce(null);
      agenda(placed('Pilates', 9, 'Palestra 2000, Via Corta 3, Borgo'));

      await new DepartureService().refresh(TOWN, at(7));

      expect(departure).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ to: THEATRE }), key);
    });

    it('Then from an appointment nobody knows where is, one leaves from home', async () => {
      expect.assertions(1);
      agenda(placed('Riunione', 8, 'Sala 4'), placed('Dentista', 9));

      await new DepartureService().refresh(TOWN, at(7));

      expect(departure).toHaveBeenCalledExactlyOnceWith({ from: HOME, to: SURGERY, arriveBy: BY_NINE }, key);
    });

    it('Then nobody leaves for an appointment that is at home, or where they already are', async () => {
      expect.assertions(1);
      agenda(
        placed('Idraulico', 9, home),
        placed('Prove', 10, THEATRE_ADDRESS),
        placed('Concerto', 11, THEATRE_ADDRESS),
      );

      await new DepartureService().refresh(TOWN, at(7));

      expect(departure).toHaveBeenCalledExactlyOnceWith({ from: HOME, to: THEATRE, arriveBy: at(10 - 1 / 6) }, key);
    });

    it('Then when there is no way in time the others have theirs, and the log says why', async () => {
      expect.assertions(2);
      departure.mockRejectedValueOnce(new NotFoundError(CONSTANTS.DEPARTURES.NO_WAY.message));
      agenda(placed('Dentista', 9), placed('Teatro', 21, THEATRE_ADDRESS));
      const service = new DepartureService();

      await service.refresh(TOWN, at(8.8));

      expect(said(service, placed('Dentista', 9), placed('Teatro', 21, THEATRE_ADDRESS))).toEqual([
        undefined,
        expect.objectContaining({ minutes: 25 }),
      ]);
      expect(vi.mocked(logger.warn).mock.calls).toEqual([
        ['There is no hour to leave at for an appointment', { reason: CONSTANTS.DEPARTURES.NO_WAY.message }],
      ]);
    });
  });

  describe('When the road gets so slow that one should have left already', () => {
    it('Then the hour it had stays, and once its notice is due it is time to go', async () => {
      expect.assertions(2);
      const service = new DepartureService();
      await service.refresh(TOWN, at(7));
      departure.mockRejectedValue(new NotFoundError(CONSTANTS.DEPARTURES.NO_WAY.message));

      await service.refresh(TOWN, at(8));

      expect(said(service, placed('Dentista', 9))).toEqual([{ at: at(8 + 25 / 60), minutes: 25 }]);

      await service.refresh(TOWN, at(8 + 16 / 60));

      expect(said(service, placed('Dentista', 9))).toEqual([{ at: at(8.25), minutes: 34 }]);
    });

    it('Then from another place, where nobody has said an hour, there is none', async () => {
      expect.assertions(1);
      const service = new DepartureService();
      await service.refresh(TOWN, at(7));
      agenda(placed('Prove', 8, THEATRE_ADDRESS), placed('Dentista', 9));
      departure.mockRejectedValue(new NotFoundError(CONSTANTS.DEPARTURES.NO_WAY.message));

      await service.refresh(TOWN, at(7.5));

      expect(said(service, placed('Dentista', 9))).toEqual([undefined]);
    });
  });

  describe('When TomTom does not answer', () => {
    it('Then one whose request always fails does not keep the ones after it without an hour', async () => {
      expect.assertions(2);
      const failed = new ServiceUnavailableError('TomTom answered with an error (status 500)');
      find.mockImplementation(address =>
        address === 'Sala 4' ? Promise.reject(failed) : Promise.resolve(places.get(address) ?? null),
      );
      const appointments = [placed('Riunione', 13, 'Sala 4'), placed('Teatro', 21, THEATRE_ADDRESS)];
      agenda(...appointments);
      const service = new DepartureService();

      await service.refresh(TOWN, at(7));

      expect(said(service, ...appointments)).toEqual([undefined, expect.objectContaining({ minutes: 25 })]);
      expect(vi.mocked(logger.warn).mock.calls).toEqual([['When to leave was not read', { reason: failed.message }]]);
    });

    it('Then what it said stays, the log says it once, and it is asked again after five minutes', async () => {
      expect.assertions(5);
      const service = new DepartureService();
      await service.refresh(TOWN, at(7));
      departure.mockRejectedValue(new ServiceUnavailableError('TomTom does not answer (TimeoutError)'));

      for (const minutes of [10, 11, 14, 15, 20]) await service.refresh(TOWN, at(7 + minutes / 60));

      expect(departure).toHaveBeenCalledTimes(4);
      expect(said(service, placed('Dentista', 9))).toEqual([{ at: at(8 + 25 / 60), minutes: 25 }]);
      expect(vi.mocked(logger.warn).mock.calls).toEqual([
        ['When to leave was not read', { reason: 'TomTom does not answer (TimeoutError)' }],
      ]);

      departure.mockResolvedValue({ at: at(8.3), minutes: 30 });
      await service.refresh(TOWN, at(7.5));

      expect(said(service, placed('Dentista', 9))).toEqual([{ at: at(8.25), minutes: 30 }]);

      departure.mockRejectedValue(new ServiceUnavailableError('TomTom does not answer (TimeoutError)'));
      await service.refresh(TOWN, at(7.75));

      expect(logger.warn).toHaveBeenCalledTimes(2);
    });
  });
});
