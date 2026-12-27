// Appointments as an iCal file has them, a line each.

/** Every Tuesday evening, at the same hour on the clock all year. */
export const YOGA = [
  'UID:yoga',
  'SUMMARY:Yoga',
  'DTSTART;TZID=Europe/Rome:20260908T193000',
  'DTEND;TZID=Europe/Rome:20260908T203000',
  'RRULE:FREQ=WEEKLY;BYDAY=TU',
];

/** One evening. */
export const DINNER = ['UID:a', 'SUMMARY:Cena', 'DTSTART:20270105T190000Z', 'DTEND:20270105T210000Z'];

/** What a calendar says of itself: whose it is. */
export const OWNER = ['X-WR-CALNAME:someone@example.com'];
