import { describe, expect, it } from 'vitest';
import type { Deadline } from '@models';
import { deadlineRowsOf, deadlineWordsOf } from '../../app/helpers/deadlines.helper';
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
    ['2026-12-20', 'Scaduta da 8 giorni', 'scaduta da 8 giorni.'],
    ['2026-12-27', 'Scaduta ieri', 'scaduta ieri.'],
    ['2026-12-28', 'Oggi', 'oggi.'],
    ['2026-12-29', 'Domani', 'domani.'],
    ['2026-12-31', 'Tra 3 giorni, giovedì', 'tra 3 giorni.'],
    ['2027-01-08', 'Tra 11 giorni, l’8 gennaio', 'tra 11 giorni.'],
  ])('Then one of %s says how far it is, in its row and on the tile', (day, detail, rest) => {
    expect.assertions(2);

    expect(deadlineRowsOf([deadline(day)], MONDAY)).toEqual([
      { id: 1, title: 'Pagare il bollo', detail, isTicked: false },
    ]);
    expect(deadlineWordsOf([deadline(day)], MONDAY)).toEqual({ lead: 'Pagare il bollo,', rest });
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

    expect(deadlineWordsOf([done, deadline('2026-12-29')], MONDAY).lead).toBe('Pagare il bollo,');
    expect(deadlineWordsOf([done], MONDAY)).toEqual({ lead: 'Tutto fatto.', rest: '' });
    expect(deadlineWordsOf([], MONDAY)).toEqual({ lead: 'Nessuna scadenza.', rest: '' });
  });

  it('Then on the tile its title has no full stop, and is cut when it is long', () => {
    expect.assertions(2);
    const leadOf = (title: string): string => deadlineWordsOf([deadline(MONDAY, { title })], MONDAY).lead;

    expect(leadOf('Pagare il bollo. ')).toBe('Pagare il bollo,');
    expect(leadOf('Mandare i documenti firmati alla segreteria')).toBe('Mandare i documenti firmati alla…,');
  });
});
