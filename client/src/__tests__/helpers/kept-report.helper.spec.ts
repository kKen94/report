import { describe, expect, it } from 'vitest';
import { arrivedOf, keptReportOf, savedOf, tickedOf, unsentAfter } from '@helpers';
import { BOOK, BOOTS, LAMP } from '../mocks/parcel.mock';
import { sampleAnswer } from '../support/sample-report';

describe('Given what the browser kept of the report', () => {
  it('Then a report the app wrote comes back whole, with the ticks still to send', () => {
    expect.assertions(1);
    const kept = { answer: sampleAnswer(), unsent: { 4: true }, arrived: { 7: false }, saved: { film: true } };

    expect(keptReportOf(JSON.stringify(kept))).toEqual(kept);
  });

  it.each([
    ['nothing', null],
    ['a text that is not one of the app', '{'],
    ['another kind of thing', '12'],
    ['a report of an older release', JSON.stringify({ answer: { writtenAt: '2026-12-28T09:00:00Z' } })],
    ['a report without its moment', JSON.stringify({ answer: { ...sampleAnswer(), writtenAt: '' }, unsent: {} })],
  ])('Then %s is no report', (_case, saved) => {
    expect.assertions(1);

    expect(keptReportOf(saved)).toEqual({ unsent: {}, arrived: {}, saved: {} });
  });

  it('Then a release that did not know the parcels, nor the saved stories, left no ticks on them', () => {
    expect.assertions(1);
    const older = { answer: sampleAnswer(), unsent: { 4: true } };

    expect(keptReportOf(JSON.stringify(older))).toEqual({ ...older, arrived: {}, saved: {} });
  });

  it('Then what is not a tick is left out of the ones to send', () => {
    expect.assertions(1);
    const ticks = { 1: true, 2: 'yes', three: true, 4: false };

    expect(keptReportOf(JSON.stringify({ unsent: ticks, arrived: ticks, saved: ticks }))).toEqual({
      unsent: { 1: true, 4: false },
      arrived: { 1: true, 4: false },
      // The id of a story is a text.
      saved: { 1: true, three: true, 4: false },
    });
  });

  it('Then a tick to send wins over what the api said', () => {
    expect.assertions(1);
    const deadlines = [
      { id: 1, title: 'Bollo', day: '2026-12-31', done: false },
      { id: 2, title: 'Libri', day: '2027-01-02', done: true },
      { id: 3, title: 'Foto', day: '2027-01-09', done: false },
    ];

    expect(tickedOf(deadlines, { 1: true, 2: false }).map(({ done }) => done)).toEqual([true, false, false]);
  });

  it('Then a parcel is where the person left it', () => {
    expect.assertions(1);
    const parcels = [BOOTS, { ...LAMP, arrived: true }, BOOK];

    expect(arrivedOf(parcels, { 1: true, 2: false }).map(({ arrived }) => arrived)).toEqual([true, false, false]);
  });

  it.each([
    ['one just saved is there, once', { ponte: true, film: true }, ['film', 'libro', 'ponte']],
    ['one taken off is not', { film: false, ponte: false }, ['libro']],
    ['without ticks they are the ones of the api', {}, ['film', 'libro']],
  ])('Then of the saved stories %s', (_case, saved, expected) => {
    expect.assertions(1);

    expect(savedOf(['film', 'libro'], saved)).toEqual(expected);
  });

  it('Then a tick the api was told is forgotten, but not one changed meanwhile', () => {
    expect.assertions(2);

    expect(unsentAfter({ 1: true, 2: false }, '1', true)).toEqual({ 2: false });
    expect(unsentAfter({ 1: false, 2: false }, '1', true)).toEqual({ 1: false, 2: false });
  });
});
