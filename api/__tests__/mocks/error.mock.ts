/** The body the caller gets for a title that is a number and a step of 0 minutes, with class-validator's messages. */
export const VALIDATION_BODY = {
  code: 400,
  name: 'BadRequestError',
  message: 'Validation failed',
  errors: {
    validations: {
      title: ['title must be a string'],
      'steps.0.minutes': ['minutes must not be less than 1'],
    },
  },
};

/** The body of an error the caller must learn nothing from. */
export const GENERIC_500 = { code: 500, name: 'InternalServerError', message: 'Internal Server Error' };

/** What the system answers for a name nobody has. */
export const UNKNOWN_NAME = Object.assign(new Error('getaddrinfo ENOTFOUND nessuno.example'), { code: 'ENOTFOUND' });
