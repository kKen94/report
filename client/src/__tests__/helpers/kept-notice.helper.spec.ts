import { describe, expect, it } from 'vitest';
import { keptNoticeOf } from '../../app/helpers/kept-notice.helper';

describe('Given what the browser kept of the notices', () => {
  it.each([
    ['both', '{"endpoint":"x","time":"06:45","departures":true,"more":1}', { time: '06:45', departures: true }],
    ['the morning one', '{"endpoint":"x","time":"06:45","departures":false}', { time: '06:45', departures: false }],
    ['the other one', '{"endpoint":"x","time":null,"departures":true}', { time: null, departures: true }],
    [
      'the time alone, as an earlier release did',
      '{"endpoint":"x","time":"06:45"}',
      { time: '06:45', departures: false },
    ],
  ])('Then with %s it is what the api was asked for, and its address', (_case, saved, wishes) => {
    expect.assertions(1);

    expect(keptNoticeOf(saved)).toEqual({ endpoint: 'x', ...wishes });
  });

  it.each([
    null,
    '',
    '06:45',
    'null',
    '{"time":"06:45"}',
    '{"endpoint":"x"}',
    '{"endpoint":"x","time":null,"departures":false}',
    '{"endpoint":"x","time":"06:45","departures":1}',
    '{"endpoint":"x","time":"6:45"}',
    '{"endpoint":"x","time":2}',
    '{"endpoint":1,"time":"06:45"}',
  ])('Then %s is nothing', saved => {
    expect.assertions(1);

    expect(keptNoticeOf(saved)).toBeUndefined();
  });
});
