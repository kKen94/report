import type { AssistantStay, Stay } from '@models';

/**
 * @param stay - a place to sleep, as the assistant writes it.
 * @returns it as the services take it.
 */
export function toStay({ name, where, from, to, cancelBy, note }: AssistantStay): Stay {
  return { name, where: where ?? null, from, to, cancelBy: cancelBy ?? null, note: note ?? null };
}

/**
 * @param stay - a place to sleep.
 * @returns it without what nobody has said.
 */
export function toAssistantStay({ name, where, from, to, cancelBy, note }: Stay): AssistantStay {
  return { name, where: where ?? undefined, from, to, cancelBy: cancelBy ?? undefined, note: note ?? undefined };
}
