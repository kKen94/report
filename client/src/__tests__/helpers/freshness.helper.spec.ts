import { describe, expect, it } from 'vitest';
import { oldReportOf, stoppedCalendarsOf } from '../../app/helpers/freshness.helper';
import { atHourOf, isoAt, sampleReport } from '../support/sample-report';

describe('Given a report that was read a while ago', () => {
  it.each([
    [11, undefined],
    [11.1, 'Impegni letti alle 10: quelli arrivati dopo non ci sono.'],
    [58, 'Impegni letti lunedì alle 10: quelli arrivati dopo non ci sono.'],
  ])('Then at hour %f of Monday it says «%s»', (hour, expected) => {
    expect.assertions(1);

    const line = oldReportOf(sampleReport({ writtenAt: isoAt(10) }), atHourOf(hour), 'Europe/Rome');

    expect(line?.replaceAll('\u00a0', ' ')).toBe(expected);
  });
});

describe('Given the calendars of the report', () => {
  it('Then the ones that have not answered for more than an hour are named, with since when', () => {
    expect.assertions(1);
    const report = sampleReport({
      writtenAt: isoAt(10),
      calendars: [
        { name: 'Casa', readAt: isoAt(9.5) },
        { name: 'Limite', readAt: isoAt(9) },
        { name: 'Lavoro', readAt: isoAt(-2) },
        { readAt: isoAt(8) },
        { name: 'Nuovo' },
        {},
      ],
    });

    const lines = stoppedCalendarsOf(report, atHourOf(10), 'Europe/Rome');

    expect(lines.map(line => line.replaceAll('\u00a0', ' '))).toEqual([
      'Il calendario «Lavoro» non risponde: ultima lettura ieri alle 22.',
      'Il calendario non risponde: ultima lettura alle 8.',
      'Il calendario «Nuovo» non risponde.',
      'Il calendario non risponde.',
    ]);
  });

  it('Then a report read much later says nothing of the time since', () => {
    expect.assertions(1);

    expect(stoppedCalendarsOf(sampleReport(), atHourOf(40), 'Europe/Rome')).toEqual([]);
  });
});
