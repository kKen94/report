import { CONSTANTS } from '@constants';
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
  DialComponent: { minutes: 720, slice: 25 },
  IconComponent: { name: 'sun' },
  LoadProblemComponent: { problem: 'offline' },
  SkyComponent: { sky: CONSTANTS.FIRST_SKY, condition: 'clear', now: atHourOf(12) },
};
