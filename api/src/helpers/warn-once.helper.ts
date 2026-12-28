import { logger } from './logger.helper.ts';

/**
 * Writes in the log why something was not read. It is asked again every minute, so each reason is said once: when the
 * reason changes, the new one is worth a line too.
 *
 * @param told - the reasons already in the log since it last answered; the new one is added.
 * @param message - what was not read.
 * @param error - why.
 */
export function warnOnce(told: Set<string>, message: string, error: unknown): void {
  const { message: reason } = error as Error;
  if (told.has(reason)) return;
  told.add(reason);
  logger.warn(message, { reason });
}
