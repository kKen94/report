import { describe, expect, it } from 'vitest';
import { errandKeyOf, errandsOf } from '@helpers';
import type { AgendaDay, Appointment } from '@models';
import { SURGERY_ADDRESS, THEATRE_ADDRESS } from '../mocks/departure.mock.ts';
import { appointment, wholeDay } from '../support/sample-report.ts';
import { at } from '../support/sample-weather.ts';

describe('Given the appointments of these days', () => {
  /** An appointment somewhere. */
  const placed = (title: string, where: string | null, from: number, to?: number): Appointment => ({
    ...appointment(title, from, to),
    where,
  });
  const today = (...appointments: Appointment[]): AgendaDay[] => [{ day: '2027-01-04', appointments }];

  it('Then for the next one with an address one leaves from home, to be there ten minutes before', () => {
    expect.assertions(1);

    expect(errandsOf(today(placed('Dentista', SURGERY_ADDRESS, 9)), at(7))).toEqual([
      { key: `2027-01-04T08:00:00.000Z ${SURGERY_ADDRESS}`, from: null, to: SURGERY_ADDRESS, arriveBy: at(8 + 5 / 6) },
    ]);
  });

  it.each([
    ['nobody says where', null],
    ['it is a room', 'Sala grande'],
    ['it is a link', 'https://incontri.example/stanza/12'],
    ['it is a page of text', `${SURGERY_ADDRESS} ${'citofono in fondo '.repeat(12)}`],
  ])('Then there is no way to one when %s', (_case, where) => {
    expect.assertions(1);

    expect(errandsOf(today(placed('Riunione', where, 9)), at(7))).toEqual([]);
  });

  it('Then an address on more lines is one', () => {
    expect.assertions(1);

    const [errand] = errandsOf(today(placed('Dentista', 'Studio Verdi \n Via Lunga 12\n50100 Borgo', 9)), at(7));

    expect(errand?.to).toBe('Studio Verdi, Via Lunga 12, 50100 Borgo');
  });

  it('Then there is none to what has begun, to what takes the whole day, or to what is a day away', () => {
    expect.assertions(1);
    const days = [
      ...today({ ...wholeDay('Fiera'), where: THEATRE_ADDRESS }, placed('Dentista', SURGERY_ADDRESS, 9)),
      { day: '2027-01-05', appointments: [placed('Teatro', THEATRE_ADDRESS, 33.1)] },
    ];

    expect(errandsOf(days, at(9))).toEqual([]);
  });

  it('Then one that begins a day from now is the first to look at', () => {
    expect.assertions(1);
    const days = [{ day: '2027-01-05', appointments: [placed('Teatro', THEATRE_ADDRESS, 33)] }];

    expect(errandsOf(days, at(9))).toHaveLength(1);
  });

  it('Then one leaves from the appointment before, when it ends within two hours from the next', () => {
    expect.assertions(1);
    const days = today(
      placed('Dentista', SURGERY_ADDRESS, 9),
      placed('Telefonata', null, 11),
      placed('Teatro', THEATRE_ADDRESS, 12),
      placed('Cena', SURGERY_ADDRESS, 15.1),
    );

    expect(errandsOf(days, at(7)).map(({ from }) => from)).toEqual([null, SURGERY_ADDRESS, null]);
  });

  it('Then one leaves from the one that is going on too', () => {
    expect.assertions(1);
    const days = today(placed('Convegno', THEATRE_ADDRESS, 8, 18), placed('Dentista', SURGERY_ADDRESS, 11));

    expect(errandsOf(days, at(9))).toEqual([expect.objectContaining({ from: THEATRE_ADDRESS, to: SURGERY_ADDRESS })]);
  });

  it('Then for each of two at the same hour one leaves from home', () => {
    expect.assertions(1);
    const days = today(placed('Calcio', THEATRE_ADDRESS, 17), placed('Dentista', SURGERY_ADDRESS, 17));

    expect(errandsOf(days, at(12)).map(({ from }) => from)).toEqual([null, null]);
  });

  it('Then of two at the same hour and place the last to end is where one leaves from', () => {
    expect.assertions(1);
    const days = today(
      placed('Convegno', THEATRE_ADDRESS, 9, 18),
      placed('Relazione', THEATRE_ADDRESS, 9, 10),
      placed('Dentista', SURGERY_ADDRESS, 18.5),
    );

    expect(errandsOf(days, at(7)).map(({ from }) => from)).toEqual([null, THEATRE_ADDRESS]);
  });

  it('Then they are the five nearest, in order, each once', () => {
    expect.assertions(1);
    const long = placed('Mostra', THEATRE_ADDRESS, 10, 40);
    const days = [
      ...today(...[16, 15, 14, 13, 12].map(hour => placed(`Visita ${hour}`, SURGERY_ADDRESS, hour)), long),
      { day: '2027-01-05', appointments: [long] },
    ];

    expect(errandsOf(days, at(7)).map(({ arriveBy }) => arriveBy)).toEqual(
      [10, 12, 13, 14, 15].map(hour => at(hour - 1 / 6)),
    );
  });

  it('Then an appointment without an hour, or without an address, has no way of its own', () => {
    expect.assertions(1);

    expect([wholeDay('Fiera'), placed('Riunione', 'Sala grande', 9)].map(errandKeyOf)).toEqual([undefined, undefined]);
  });
});
