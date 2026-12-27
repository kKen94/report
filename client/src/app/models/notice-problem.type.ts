import type { LoadProblem } from './load-problem.type';

/**
 * Why the morning notice could not be switched on: the api did not get it ({@link LoadProblem}), or the browser has no
 * address to receive it at (`no-address`), which its maker gives it over the network.
 */
export type NoticeProblem = LoadProblem | 'no-address';
