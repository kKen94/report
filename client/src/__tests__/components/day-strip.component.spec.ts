import { describe, expect, it, vi } from 'vitest';
import { DayStripComponent } from '@components';
import { find, render, textOf } from '../support/render';
import { enableScrolling } from '../support/scrolling';

describe('Given a row of days to choose from', () => {
  const days = [
    { day: '2026-12-28', short: 'lun', number: '28', label: 'lunedì 28 dicembre, 2 impegni', dots: [0, 1] },
    { day: '2026-12-29', short: 'mar', number: '29', label: 'martedì 29 dicembre, nessun impegno', dots: [] },
    { day: '2026-12-30', short: 'mer', number: '30', label: 'mercoledì 30 dicembre' },
  ];

  it('Then each says its whole name to who hears it, the one chosen is pressed, and a press chooses another', () => {
    expect.assertions(4);
    const fixture = render(DayStripComponent, { days, chosen: '2026-12-29', label: 'La settimana' });
    const element = fixture.nativeElement as HTMLElement;
    const choose = vi.fn<(day: string) => void>();
    fixture.componentInstance.choose.subscribe(choose);
    enableScrolling();

    expect(find(element, '[role=group]').getAttribute('aria-label')).toBe('La settimana');
    expect(
      [...element.querySelectorAll('button')].map(button => [
        textOf(find(button, '.sr-only')),
        textOf(find(button, '[aria-hidden=true]')),
        button.getAttribute('aria-pressed'),
      ]),
    ).toEqual([
      ['lunedì 28 dicembre, 2 impegni', 'lun 28', 'false'],
      ['martedì 29 dicembre, nessun impegno', 'mar 29', 'true'],
      ['mercoledì 30 dicembre', 'mer 30', 'false'],
    ]);
    expect([...element.querySelectorAll('button')].map(button => button.querySelectorAll('.bg-ink').length)).toEqual([
      2, 0, 0,
    ]);

    find(element, '[data-automation="2026-12-30"]').click();

    expect(choose).toHaveBeenCalledExactlyOnceWith('2026-12-30');
  });

  it.each(['focus', 'click'])('Then a day of which the row shows a piece comes wholly into it on %s', what => {
    expect.assertions(2);
    const scrolled = enableScrolling();
    const element = render(DayStripComponent, { days, chosen: undefined, label: 'I giorni', backwards: true })
      .nativeElement as HTMLElement;
    const day = find(element, '[data-automation="2026-12-28"]');

    day.dispatchEvent(new Event(what));

    expect(scrolled).toHaveBeenCalledExactlyOnceWith({ block: 'nearest', inline: 'nearest' });
    expect(scrolled.mock.contexts).toEqual([day]);
  });

  it.each([
    [false, 'grid'],
    [true, 'flex-row-reverse'],
  ])('Then going back from the last one (%s) it is a %s', (backwards, layout) => {
    expect.assertions(1);

    const element = render(DayStripComponent, { days, chosen: undefined, label: 'I giorni', backwards })
      .nativeElement as HTMLElement;

    expect(find(element, '[role=group]').classList.contains(layout)).toBe(true);
  });
});
