import { describe, expect, it } from 'vitest';
import type { Deadline } from '@models';
import { deadlineLineOf, deadlineRowsOf } from '../../app/helpers/deadlines.helper';
import { MONDAY } from '../mocks/day.mock';

/**
 * @param day - its day.
 * @param change - what else is different.
 * @returns a deadline still to do.
 */
function deadline(day: string, change: Partial<Deadline> = {}): Deadline {
  return { id: 1, title: 'Pagare il bollo', day, done: false, ...change };
}

describe('Given the deadlines', () => {
  it.each([
    ['2026-12-20', 'Scaduta da 8 giorni', 'Pagare il bollo, scaduta da 8 giorni'],
    ['2026-12-27', 'Scaduta ieri', 'Pagare il bollo, scaduta ieri'],
    ['2026-12-28', 'Oggi', 'Pagare il bollo oggi'],
    ['2026-12-29', 'Domani', 'Pagare il bollo domani'],
    ['2026-12-31', 'Tra 3 giorni, giovedì', 'Pagare il bollo tra 3 giorni'],
    ['2027-01-08', 'Tra 11 giorni, l’8 gennaio', 'Pagare il bollo tra 11 giorni'],
  ])('Then one of %s says how far it is, in its row and on the tile', (day, detail, line) => {
    expect.assertions(2);

    expect(deadlineRowsOf([deadline(day)], MONDAY)).toEqual([
      { id: 1, title: 'Pagare il bollo', detail, isTicked: false },
    ]);
    expect(deadlineLineOf([deadline(day)], MONDAY)).toBe(line);
  });

  it('Then a row has its note too, and one that is done says only that', () => {
    expect.assertions(1);
    const note = 'Servono due foto';

    expect(
      deadlineRowsOf([deadline(MONDAY, { note }), deadline(MONDAY, { note, done: true })], MONDAY).map(
        ({ detail }) => detail,
      ),
    ).toEqual(['Oggi. Servono due foto', 'Fatta. Servono due foto']);
  });

  it('Then the tile has the first one to do, or says that there is none', () => {
    expect.assertions(3);
    const done = deadline('2026-12-28', { id: 2, title: 'Libri', done: true });

    expect(deadlineLineOf([done, deadline('2026-12-29')], MONDAY)).toBe('Pagare il bollo domani');
    expect(deadlineLineOf([done], MONDAY)).toBe('Tutto fatto');
    expect(deadlineLineOf([], MONDAY)).toBe('Nessuna scadenza');
  });
});
