import { describe, expect, it } from 'vitest';
import { keptNoticeOf } from '../../app/helpers/kept-notice.helper';

describe('Given what the browser kept of the morning notice', () => {
  it('Then it is the time, and the address the api was given', () => {
    expect.assertions(1);

    expect(keptNoticeOf('{"endpoint":"https://push.example/device","time":"06:45","more":1}')).toEqual({
      endpoint: 'https://push.example/device',
      time: '06:45',
    });
  });

  it.each([null, '', '06:45', 'null', '{"time":"06:45"}', '{"endpoint":"x","time":"6:45"}', '{"endpoint":1,"time":2}'])(
    'Then %s is nothing',
    saved => {
      expect.assertions(1);

      expect(keptNoticeOf(saved)).toBeUndefined();
    },
  );
});
