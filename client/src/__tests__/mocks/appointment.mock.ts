import { appointment } from '../support/sample-report';

/** Two appointments of the sample Monday, one with its place, and the day after with its own. */
export const CALL = appointment('Videochiamata', [11.5, 12.25]);
export const DINNER = appointment('Cena con i cugini.', [20, 23], 'Trattoria da Anna, via Verdi 8');
export const TOMORROW = { day: '2026-12-29', appointments: [appointment('Riunione', [33, 34], 'Sala grande')] };
