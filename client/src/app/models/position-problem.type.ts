import type { LoadProblem } from './load-problem.type';

/**
 * Why the report could not go where the device is: the api did not get it ({@link LoadProblem}), the person has not said
 * yes to the browser's question (`blocked`), or the device does not know where it is (`not-found`).
 */
export type PositionProblem = LoadProblem | 'blocked' | 'not-found';
