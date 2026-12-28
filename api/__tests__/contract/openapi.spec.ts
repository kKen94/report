import { Spectral } from '@stoplight/spectral-core';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { HttpErrorDto, REPORT_VALUES } from 'dto';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { operationsOf } from '@helpers';
import {
  BadRequestError,
  HttpError,
  type HttpErrorBody,
  InternalServerError,
  NotFoundError,
  ServiceUnavailableError,
} from '@models';
import { createOpenApiDocument } from '@openapi';
import { RULESET } from './_ruleset.ts';

/**
 * Lints a document with the rules of _ruleset.ts.
 *
 * @param document - an OpenAPI document.
 * @returns one line per result, whatever its severity: the contract is kept at none.
 */
async function lint(document: object): Promise<string[]> {
  const spectral = new Spectral();
  spectral.setRuleset(RULESET);
  const results = await spectral.run(JSON.stringify(document));
  return results.map(({ code, path, message }) => `${String(code)} at ${path.join('.')}: ${message}`);
}

describe('Given the contract of the api', () => {
  const document = createOpenApiDocument();

  it('Then it is the approved copy, api/openapi.json, which the client is generated from', async () => {
    expect.assertions(1);

    await expect(`${JSON.stringify(document, null, 2)}\n`).toMatchFileSnapshot('../../openapi.json');
  });

  it('Then Spectral finds nothing in it, not even a hint', async () => {
    expect.assertions(1);

    expect(await lint(document)).toEqual([]);
  });

  it('Then every operation answers 500, and every error it answers has the error body', () => {
    expect.assertions(3);

    const operations = operationsOf(document);
    const errorSchema = { $ref: `#/components/schemas/${HttpErrorDto.name}` };
    const errorResponses = operations.flatMap(({ name, operation }) =>
      Object.entries(operation.responses as Record<string, { content?: Record<string, { schema?: unknown }> }>)
        .filter(([status]) => Number(status) >= 400)
        .map(([status, response]) => ({
          at: `${name} ${status}`,
          schema: response.content?.['application/json']?.schema,
        })),
    );

    expect(
      operations.map(({ name }) => name),
      'the walk found no operation',
    ).toContain('GET /api/health');
    expect(operations.filter(({ operation }) => !('500' in operation.responses)).map(({ name }) => name)).toEqual([]);
    expect(
      errorResponses.filter(({ schema }) => JSON.stringify(schema) !== JSON.stringify(errorSchema)).map(({ at }) => at),
      'an error response describes its body with @ResponseSchema(HttpErrorDto, …)',
    ).toEqual([]);
  });

  it('Then each of its tags groups some operations', () => {
    expect.assertions(1);

    const used = new Set(operationsOf(document).flatMap(({ operation }) => operation.tags ?? []));

    expect(
      (document.tags ?? []).map(({ name }) => name).filter(name => !used.has(name)),
      'remove the tag from OPENAPI_TAGS in src/constants.ts',
    ).toEqual([]);
  });
});

describe('Given a contract with an operation that has no description', () => {
  it('Then Spectral reports it: its rules do run on the contract', async () => {
    expect.assertions(1);

    const document = createOpenApiDocument();
    const health = operationsOf(document).find(({ name }) => name === 'GET /api/health');
    if (!health) throw new Error('the contract has no GET /api/health');
    delete health.operation.description;

    expect(await lint(document)).toEqual([
      expect.stringMatching(/^operation-description at paths\.\/api\/health\.get: /),
    ]);
  });
});

describe('Given the values a field of the weather chooses from', () => {
  it('Then the contract has the api’s own, in the same order', () => {
    expect.assertions(1);

    // dto may not import the api's constants, nor the api's constants dto: the two lists must stay the same.
    const { CONDITIONS, DAYLIGHTS } = CONSTANTS.WEATHER;

    expect(REPORT_VALUES).toStrictEqual({
      CONDITIONS,
      DAYLIGHTS,
      SERVICE_STATES: CONSTANTS.HOUSE.STATES,
      PARCEL_STEPS: CONSTANTS.PARCELS.STEPS,
      AISLES: CONSTANTS.KITCHEN.AISLES,
      SHOPPING_STATUSES: CONSTANTS.KITCHEN.STATUSES,
    });
  });
});

describe('Given the errors the api sends', () => {
  it('Then each body is an HttpErrorDto, the schema of every error response in the contract', async () => {
    expect.assertions(1);
    // The api builds the body as a model, which may not import dto (docs/architecture.md): the two must stay the same.
    expectTypeOf<HttpErrorBody>().toEqualTypeOf<HttpErrorDto>();

    const errors = [
      new BadRequestError('Validation failed', { validations: { name: ['name must be a string'] } }),
      new NotFoundError('Cannot GET /api/nothing'),
      new HttpError(413, 'PayloadTooLargeError', 'request entity too large'),
      new ServiceUnavailableError('The database does not answer'),
      new InternalServerError(),
    ];
    const problems = await Promise.all(
      errors.map(error =>
        validate(plainToInstance(HttpErrorDto, error.toJSON()), {
          forbidUnknownValues: true,
          whitelist: true,
          forbidNonWhitelisted: true,
        }),
      ),
    );

    expect(problems.flat().map(problem => problem.toString())).toEqual([]);
  });
});
