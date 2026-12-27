/**
 * Writes the file of a calendar as calendars do: lines that end with a carriage return.
 *
 * @param events - the lines of each appointment, without its `BEGIN` and its `END`.
 * @param header - other lines of the calendar, such as its name.
 * @returns the file.
 */
export function calendarFile(events: readonly (readonly string[])[], header: readonly string[] = []): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Example//Calendar//IT',
    ...header,
    ...events.flatMap(lines => ['BEGIN:VEVENT', 'DTSTAMP:20261201T000000Z', ...lines, 'END:VEVENT']),
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
