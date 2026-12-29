import { CONSTANTS, PAUSES } from '@constants';
import { dayLineOf } from '../../app/helpers/day-line.helper';
import { atHourOf, sampleReport } from '../support/sample-report';
import { ROME } from './place.mock';

/** The required inputs of the components that have some, by the name of the class. */
export const COMPONENT_INPUTS: Record<string, Record<string, unknown>> = {
  ChecklistComponent: { done: [false, true] },
  DayLineComponent: {
    line: dayLineOf(sampleReport(), atHourOf(12), ROME),
    now: atHourOf(12),
    reading: 'Adesso 6°, nuvole',
  },
  DayListComponent: { days: [] },
  DayStripComponent: { days: [], chosen: undefined, label: 'La settimana' },
  DialComponent: { minutes: 720, slice: 25 },
  FacadeComponent: { windows: ['lit', 'unlit', 'unknown'] },
  HeroComponent: { link: CONSTANTS.PAGES.TRIPS, words: undefined },
  HorizonComponent: { way: 0.5, now: atHourOf(12) },
  IconComponent: { name: 'sun' },
  LoadProblemComponent: { problem: 'offline' },
  PaperComponent: { read: [true, false] },
  PauseComponent: { pause: PAUSES.TRIPS },
  RowListComponent: { section: { id: 'stays', title: 'Dove dormi', rows: [] } },
  SkyComponent: { sky: CONSTANTS.FIRST_SKY, condition: 'clear', now: atHourOf(12) },
  SwitchComponent: { label: 'Avviso del mattino', isOn: false },
  TickListComponent: { rows: [], empty: 'Niente' },
  TileComponent: { link: CONSTANTS.PAGES.AGENDA, line: 'Niente fino a domani' },
  WeatherSourceComponent: { updated: 'Aggiornato alle 9:45', stations: 12 },
};
