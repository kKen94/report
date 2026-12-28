import { describe, expect, it } from 'vitest';
import { deadlineProblems } from '@helpers';
import { MONDAY } from '../mocks/day.mock.ts';

describe('Given a deadline to write', () => {
  it.each([
    [{ title: 'Pagare il bollo', day: MONDAY, note: null }],
    [{ title: 'Pagare il bollo', day: '2027-01-31', note: 'Alle poste' }],
    [{ day: '2027-01-31' }],
    [{}],
  ])('Then %j breaks no rule', deadline => {
    expect.assertions(1);

    expect(deadlineProblems(deadline, MONDAY)).toEqual([]);
  });

  it.each([
    [{ title: ' ' }, 'title', 'is blank'],
    [{ title: 'a'.repeat(201) }, 'title', 'has 201 characters: 200 is the most'],
    [{ note: '' }, 'note', 'is blank'],
    [{ note: 'a'.repeat(1_001) }, 'note', 'has 1001 characters: 1000 is the most'],
    [{ day: '2027-01-03' }, 'day', 'is 2027-01-03, which has gone by: today is 2027-01-04'],
    [{ day: '2027-02-30' }, 'day', 'is "2027-02-30": write a day that exists, as YYYY-MM-DD'],
    [{ day: '2026-02-30' }, 'day', 'is "2026-02-30": write a day that exists, as YYYY-MM-DD'],
    [{ day: 'domani' }, 'day', 'is "domani": write a day that exists, as YYYY-MM-DD'],
  ])('Then %j has a problem, which says what to write', (deadline, field, problem) => {
    expect.assertions(2);

    const problems = deadlineProblems(deadline, MONDAY);

    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatchObject({ field, problem: expect.stringContaining(problem) as string });
  });

  it('Then every problem is told at once', () => {
    expect.assertions(1);

    expect(deadlineProblems({ title: '', day: '2026-12-31' }, MONDAY).map(({ field }) => field)).toEqual([
      'title',
      'day',
    ]);
  });
});
