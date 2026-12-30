import { CONSTANTS, PAUSES } from '@constants';
import { dayLineOf } from '../../app/helpers/day-line.helper';
import { nextHourRowsOf } from '../../app/helpers/weather-hours.helper';
import { atHourOf, sampleReport } from '../support/sample-report';
import { weatherOf } from '../support/sample-weather';
import { ROME } from './place.mock';

/** The required inputs of the components that have some, by the name of the class. */
export const COMPONENT_INPUTS: Record<string, Record<string, unknown>> = {
  CaptionComponent: { title: ['Lunedì 28 dicembre', 'Borgo'], highLow: { high: '7°', low: '−2°' } },
  ChecklistComponent: { done: [false, true] },
  CompassComponent: { from: 315 },
  DayLineComponent: {
    line: dayLineOf(sampleReport(), atHourOf(12), ROME),
    now: atHourOf(12),
    reading: 'Adesso 6°, nuvole',
  },
  DayListComponent: { days: [] },
  DayStripComponent: { days: [], chosen: undefined, label: 'La settimana' },
  DialComponent: { minutes: 720, slice: 25 },
  DropComponent: { level: 70 },
  FacadeComponent: { windows: ['lit', 'unlit', 'unknown'] },
  HeroComponent: { link: CONSTANTS.PAGES.TRIPS, words: undefined },
  HorizonComponent: { way: 0.5, now: atHourOf(12) },
  HourListComponent: {
    hours: nextHourRowsOf(weatherOf(sampleReport()), atHourOf(12), ROME),
    label: 'Ora per ora',
  },
  IconComponent: { name: 'sun' },
  LoadProblemComponent: { problem: 'offline' },
  MoonComponent: { now: atHourOf(12) },
  PaperComponent: { read: [true, false] },
  PauseComponent: { pause: PAUSES.TRIPS },
  RaysComponent: { index: 3 },
  RowListComponent: { section: { id: 'stays', title: 'Dove dormi', rows: [] } },
  SkyCardComponent: { link: CONSTANTS.PAGES.WEATHER, sky: CONSTANTS.FIRST_SKY, now: atHourOf(12) },
  SkyComponent: { sky: CONSTANTS.FIRST_SKY, condition: 'clear', now: atHourOf(12) },
  SunPathComponent: { way: 0.5 },
  SwitchComponent: { label: 'Avviso del mattino', isOn: false },
  TickListComponent: { rows: [], empty: 'Niente' },
  TileComponent: {
    link: CONSTANTS.PAGES.AGENDA,
    said: { words: { lead: 'Giornata libera.', rest: '' }, details: ['Domani alle 9'] },
  },
  UmbrellaComponent: { share: 85 },
  WeatherSourceComponent: { updated: 'Aggiornato alle 9:45', stations: 12 },
};
