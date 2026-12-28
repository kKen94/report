/**
 * How the notices are on this device: they can be asked for (`ready`), they need the installed app (`install`), the
 * person has refused them (`blocked`), or the browser has none (`unsupported`).
 */
export type NoticeState = 'ready' | 'install' | 'blocked' | 'unsupported';
