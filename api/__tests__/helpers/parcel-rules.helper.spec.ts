import { describe, expect, it } from 'vitest';
import { parcelAfter, parcelProblems, windowProblems } from '@helpers';
import { MONDAY } from '../mocks/day.mock.ts';
import { BOOTS, BOOTS_NEWS, LAMP } from '../mocks/parcel.mock.ts';
import { sampleParcel } from '../support/sample-report.ts';
import { at } from '../support/sample-weather.ts';

describe('Given what somebody tells of a parcel', () => {
  const { arrivedAt: _arrivedAt, ...lamp } = LAMP;

  it.each([
    [{ title: 'Scarponi', step: 'ordered' as const }],
    [BOOTS_NEWS],
    [lamp],
    [{ title: 'Scarponi', step: 'arrived' as const, day: null, note: null }],
    [{ title: 'Scarponi', step: 'sent' as const, day: '2027-01-05', from: '00:00', to: '23:59' }],
    [{ title: 'Scarponi del www', step: 'sent' as const }],
    [{ title: 'Scarponi', step: 'sent' as const, where: 'P.zza del Porto 3/A, int. 2/B' }],
    [{ title: 'Scarponi', step: 'sent' as const, where: 'F.lli Vento S.r.l., Loc.Pianello, S.S.16/B km 3.5' }],
    [{ title: 'Scarponi', step: 'sent' as const, note: 'Tra le 9.30 e le 10.30/11. Al portone, c/o Vento' }],
  ])('Then %j breaks no rule', draft => {
    expect.assertions(1);

    expect(parcelProblems(draft, MONDAY)).toEqual([]);
  });

  it.each([
    [{ title: ' ' }, 'title', 'is blank'],
    [{ title: 'a'.repeat(201) }, 'title', 'has 201 characters: 200 is the most'],
    [{ day: '2027-01-03' }, 'day', 'is 2027-01-03, which has gone by: today is 2027-01-04'],
    [{ day: 'domani' }, 'day', 'is "domani": write a day that exists, as YYYY-MM-DD'],
    [{ from: '9:30' }, 'from', 'is "9:30": write an hour of the day, as HH:MM'],
    [{ to: '24:00' }, 'to', 'is "24:00": write an hour of the day, as HH:MM'],
    [{ to: '10:00 circa' }, 'to', 'is "10:00 circa": write an hour of the day, as HH:MM'],
    [{ where: 'a'.repeat(201) }, 'where', 'has 201 characters: 200 is the most'],
    [{ keptUntil: '2027-01-03' }, 'keptUntil', 'is 2027-01-03, which has gone by: today is 2027-01-04'],
    [{ courier: 'a'.repeat(61) }, 'courier', 'has 61 characters: 60 is the most'],
    [{ code: 'a'.repeat(61) }, 'code', 'has 61 characters: 60 is the most'],
    [{ code: '' }, 'code', 'is blank'],
    [{ note: 'a'.repeat(501) }, 'note', 'has 501 characters: 500 is the most'],
    // What is after the last character it may have is not looked at.
    [{ note: `${'a'.repeat(500)} su corriere.example` }, 'note', 'has 520 characters: 500 is the most'],
    [{ note: 'Paga su HTTPS://corriere.example' }, 'note', 'has a web address'],
    [{ where: 'www.corriere.example' }, 'where', 'has a web address'],
    [{ note: 'Paga 1,99 euro su sblocca-pacco.example/IT123' }, 'note', 'has a web address'],
    [{ note: 'Vai su p.example/3xYz' }, 'note', 'has a web address'],
    [{ title: 'Pacco fermo su Consegna-Lenta.com' }, 'title', 'of a shop write its name alone'],
  ])('Then %j has a problem, which says what to write', (told, field, problem) => {
    expect.assertions(2);

    const problems = parcelProblems({ title: 'Scarponi', step: 'sent', ...told }, MONDAY);

    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ field, problem: expect.stringContaining(problem) as string });
  });
});

describe('Given the hours a parcel arrives between', () => {
  it.each([
    [{ day: null, from: null, to: null }, []],
    [{ day: MONDAY, from: '10:00', to: null }, []],
    [{ day: MONDAY, from: null, to: '13:00' }, []],
    [{ day: MONDAY, from: '10:00', to: '13:00' }, []],
    [{ day: MONDAY, from: '13:00', to: '13:00' }, ['to']],
    [{ day: null, from: '10:00', to: null }, ['day']],
    [{ day: null, from: null, to: '13:00' }, ['day']],
  ])('Then %j has these problems: %j', (hours, fields) => {
    expect.assertions(1);

    expect(windowProblems(hours).map(({ field }) => field)).toEqual(fields);
  });
});

describe('Given the news of a parcel', () => {
  const now = at(9);

  it('Then a new one holds what is told, and nothing of what is not', () => {
    expect.assertions(1);

    expect(parcelAfter(null, BOOTS_NEWS, now)).toEqual({
      ...BOOTS,
      step: 'out',
      day: '2027-01-04',
      from: '10:00',
      to: '13:00',
      code: 'BOOTS1',
    });
  });

  it('Then of one that is there what is left out stays, and null takes it out', () => {
    expect.assertions(1);
    const there = sampleParcel({ courier: 'Corriere Lento', code: 'BOOTS1', note: 'Al portone' });

    expect(parcelAfter(there, { title: 'Scarponi nuovi', step: 'out', note: null }, now)).toEqual({
      ...BOOTS,
      title: 'Scarponi nuovi',
      step: 'out',
      courier: 'Corriere Lento',
      code: 'BOOTS1',
    });
  });

  it('Then the hours go with their day', () => {
    expect.assertions(2);
    const there = sampleParcel({ day: MONDAY, from: '10:00', to: '13:00' });

    expect(parcelAfter(there, { title: 'Scarponi', step: 'sent', day: '2027-01-05' }, now)).toMatchObject({
      day: '2027-01-05',
      from: null,
      to: null,
    });
    expect(parcelAfter(there, { title: 'Scarponi', step: 'sent', from: '11:00' }, now)).toMatchObject({
      day: MONDAY,
      from: '11:00',
      to: '13:00',
    });
  });

  it('Then they stay when the same day is told again, unless somebody takes them out', () => {
    expect.assertions(2);
    const there = sampleParcel({ day: MONDAY, from: '10:00', to: '13:00' });

    expect(parcelAfter(there, { title: 'Scarponi', step: 'out', day: MONDAY }, now)).toMatchObject({
      from: '10:00',
      to: '13:00',
    });
    expect(parcelAfter(there, { title: 'Scarponi', step: 'out', day: MONDAY, to: null }, now)).toMatchObject({
      from: '10:00',
      to: null,
    });
  });

  it('Then one that waits to be picked up arrives no more, and one that goes on waits no more', () => {
    expect.assertions(2);
    const arriving = sampleParcel({ day: MONDAY, from: '10:00', to: '13:00', where: 'Edicola' });
    const waiting = { id: 2, ...LAMP };

    expect(parcelAfter(arriving, { title: 'Scarponi', step: 'ready', keptUntil: '2027-01-08' }, now)).toEqual({
      ...BOOTS,
      step: 'ready',
      where: 'Edicola',
      keptUntil: '2027-01-08',
    });
    expect(parcelAfter(waiting, { title: 'Lampada', step: 'sent' }, now)).toEqual({
      ...LAMP,
      step: 'sent',
      keptUntil: null,
    });
  });

  it('Then one that arrives has done so now, and stays as far as it was', () => {
    expect.assertions(1);

    expect(parcelAfter({ id: 2, ...LAMP }, { title: 'Lampada', step: 'arrived' }, now)).toEqual({
      ...LAMP,
      arrivedAt: now,
    });
  });

  it('Then of one that has arrived nothing changes, unless its id says that it had not', () => {
    expect.assertions(3);
    const there = sampleParcel({ arrivedAt: at(1), code: 'BOOTS1' });
    const { id: _id, ...held } = there;

    expect(parcelAfter(there, { title: 'Altro', step: 'sent', code: 'BOOTS1' }, now)).toEqual(held);
    expect(parcelAfter(there, { id: 1, title: 'Altro', step: 'arrived' }, now)).toEqual(held);
    expect(parcelAfter(there, { id: 1, title: 'Altro', step: 'sent' }, now)).toEqual({
      ...held,
      title: 'Altro',
      arrivedAt: null,
    });
  });
});
