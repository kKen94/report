import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { SwPush } from '@angular/service-worker';
import { catchError, firstValueFrom, from, of, timeout } from 'rxjs';
import { NoticeController } from '@api';
import { CONSTANTS } from '@constants';
import { keptNoticeOf, loadProblemOf } from '@helpers';
import type { KeptNotice, NoticeProblem, NoticeState } from '@models';

/**
 * The morning notice on this device. The browser asks the person and gives an address of its own; the api sends the
 * notice there, every morning at the time chosen, even when the app is closed.
 */
@Injectable({ providedIn: 'root' })
export class NoticeService {
  private readonly api = inject(NoticeController);
  private readonly push = inject(SwPush);
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly options = { timeout: CONSTANTS.REQUEST_TIMEOUT_MS };
  private readonly isSupported = this.push.isEnabled && this.window !== null && 'PushManager' in this.window;
  private readonly subscription = toSignal(
    this.isSupported ? this.push.subscription.pipe(catchError(() => of(null))) : of(null),
    { initialValue: null },
  );
  private readonly permission = signal(this.readPermission());
  private readonly asked = signal(this.saved());
  private key: string | undefined;

  /** How the notice is on this device. */
  readonly state = computed<NoticeState>(() => {
    if (!this.isSupported) return this.isUninstalledIphone() ? 'install' : 'unsupported';
    if (this.permission() === 'denied') return 'blocked';
    // An address the browser has changed since is not the one the api writes to.
    const isAsked = this.asked() !== undefined && this.asked()?.endpoint === this.subscription()?.endpoint;
    return isAsked ? 'on' : 'off';
  });
  /** The time it arrives at, or is proposed at, as `HH:MM`. */
  readonly time = computed(() => this.asked()?.time ?? CONSTANTS.NOTICE_TIME);

  /**
   * Gets ready to ask, when the person opens the settings or comes back to them: in the meantime the notices may have
   * been blocked, or allowed again. The browser shows its question only right after a tap: with the api's key at hand
   * nothing has to be waited for in between.
   */
  async prepare(): Promise<void> {
    this.permission.set(this.readPermission());
    if (!this.isSupported || this.key !== undefined) return;
    try {
      await this.readKey();
    } catch {
      // Asking says why, when the person does.
    }
  }

  /**
   * Has the notice arrive every morning from now on, after the browser has asked the person; and one right away, to see
   * that it works. Asking again changes the time.
   *
   * @param time - when, as `HH:MM`.
   * @returns why it did not work; nothing when it did, or when the person did not say yes.
   */
  async ask(time: string): Promise<NoticeProblem | undefined> {
    try {
      const serverPublicKey = this.key ?? (await this.readKey());
      this.permission.set(await Notification.requestPermission());
      if (this.permission() !== 'granted') return undefined;
      const subscription = await this.readSubscription(serverPublicKey);
      if (!subscription) return 'no-address';
      const { endpoint, keys = {} } = subscription.toJSON();
      const address = { endpoint: endpoint ?? '', p256dh: keys['p256dh'] ?? '', auth: keys['auth'] ?? '' };
      await firstValueFrom(this.api.subscribe({ ...address, time }, this.options));
      this.keep({ endpoint: address.endpoint, time });
      return undefined;
    } catch (error) {
      return loadProblemOf(error);
    }
  }

  /** Stops the notice on this device. */
  async stop(): Promise<void> {
    const endpoint = this.subscription()?.endpoint;
    this.keep(undefined);
    if (endpoint === undefined) return;
    try {
      await this.push.unsubscribe();
      await firstValueFrom(this.api.unsubscribe({ endpoint }, this.options));
    } catch {
      // The address is no longer good: the next notice sent there tells the api.
    }
  }

  /**
   * @returns the public half of the api's keys, which the browser wants to know who will write to it.
   */
  private async readKey(): Promise<string> {
    const { publicKey } = await firstValueFrom(this.api.key(this.options));
    this.key = publicKey;
    return publicKey;
  }

  /**
   * Has the browser get an address for this device from its maker, who may never answer: this wait has an end, unlike
   * the one for the person, which is over by now.
   *
   * @param serverPublicKey - the public half of the api's keys.
   * @returns the address, with the keys to write to it; nothing when the browser did not get one.
   */
  private readSubscription(serverPublicKey: string): Promise<PushSubscription | undefined> {
    const asked = from(this.push.requestSubscription({ serverPublicKey }));
    return firstValueFrom(
      asked.pipe(
        timeout(CONSTANTS.REQUEST_TIMEOUT_MS),
        catchError(() => of(undefined)),
      ),
    );
  }

  /**
   * @returns what the person has said to the browser about the notices of this app.
   */
  private readPermission(): NotificationPermission {
    return this.window && 'Notification' in this.window ? this.window.Notification.permission : 'default';
  }

  /**
   * @returns whether this is an iPhone, or an iPad, with the app open in Safari: there only an installed app gets
   *   notices. Safari alone has `standalone`, which says so.
   */
  private isUninstalledIphone(): boolean {
    const navigator = this.window?.navigator;
    return navigator !== undefined && 'standalone' in navigator && navigator.standalone !== true;
  }

  /**
   * Keeps what the api was asked for, and has the browser keep it.
   *
   * @param asked - the time, and the address it was given; nothing once the notice has stopped.
   */
  private keep(asked: KeptNotice | undefined): void {
    this.asked.set(asked);
    try {
      const storage = this.window?.localStorage;
      if (asked === undefined) storage?.removeItem(CONSTANTS.NOTICE_STORAGE_KEY);
      else storage?.setItem(CONSTANTS.NOTICE_STORAGE_KEY, JSON.stringify(asked));
    } catch {
      // The browser refused its storage: it holds until the app closes.
    }
  }

  /**
   * @returns what the browser kept; nothing when there is none, or it is not readable.
   */
  private saved(): KeptNotice | undefined {
    try {
      return keptNoticeOf(this.window?.localStorage.getItem(CONSTANTS.NOTICE_STORAGE_KEY) ?? null);
    } catch {
      return undefined;
    }
  }
}
