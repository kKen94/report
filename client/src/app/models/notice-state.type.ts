/**
 * How the morning notice is on this device: it arrives (`on`) or not (`off`), it needs the installed app (`install`),
 * the person has refused it (`blocked`), or the browser has none (`unsupported`).
 */
export type NoticeState = 'on' | 'off' | 'install' | 'blocked' | 'unsupported';
