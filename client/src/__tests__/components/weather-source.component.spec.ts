import { describe, expect, it } from 'vitest';
import { WeatherSourceComponent } from '@components';
import { render, textOf } from '../support/render';

describe('Given the line that says where the weather comes from', () => {
  it.each([
    ['the forecast alone', undefined, 'Aggiornato alle 9:45 da Open-Meteo.com', ['open-meteo.com']],
    [
      'a forecast the stations have put right',
      12,
      'Aggiornato alle 9:45 da Open-Meteo.com e corretto con 12 stazioni vicine di Meteo-Hub',
      ['open-meteo.com', 'meteohub.agenziaitaliameteo.it'],
    ],
  ])('Then for %s it names whoever has made it, with a link', (_case, stations, words, hosts) => {
    expect.assertions(2);

    const element = render(WeatherSourceComponent, { updated: 'Aggiornato alle 9:45', stations })
      .nativeElement as HTMLElement;

    expect(textOf(element)).toBe(words);
    expect([...element.querySelectorAll('a')].map(({ href }) => new URL(href).hostname)).toEqual(hosts);
  });
});
