import type { ClaudeStay, Stay } from '@models';

/**
 * @param stay - a place to sleep, as Claude writes it.
 * @returns it as the services take it.
 */
export function toStay({ name, where, from, to, cancelBy, note }: ClaudeStay): Stay {
  return { name, where: where ?? null, from, to, cancelBy: cancelBy ?? null, note: note ?? null };
}

/**
 * @param stay - a place to sleep.
 * @returns it without what nobody has said.
 */
export function toClaudeStay({ name, where, from, to, cancelBy, note }: Stay): ClaudeStay {
  return { name, where: where ?? undefined, from, to, cancelBy: cancelBy ?? undefined, note: note ?? undefined };
}
