/** The secret addresses of two made-up calendars. */
export const HOME_CALENDAR = 'https://calendar.test/private-secret-1/basic.ics';
export const WORK_CALENDAR = 'https://calendar.test/private-secret-2/basic.ics';

/** A calendars' file, as a person writes it: a comment, a blank line, spaces, an address twice. */
export const CALENDARS_FILE = `
# Casa
${HOME_CALENDAR}

  ${WORK_CALENDAR.replace('https:', 'webcal:')}  
${HOME_CALENDAR}
`;
