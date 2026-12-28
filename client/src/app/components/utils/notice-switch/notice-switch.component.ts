import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CONSTANTS } from '@constants';
import type { NoticeProblem, NoticeWishes } from '@models';
import { NoticeService } from '@services';
import { SwitchComponent } from '../switch/switch.component';

/**
 * The notices, on this device: a switch for each and the time of the morning one, or what to do first where they cannot
 * arrive yet. A change of the time counts at once when that one is on.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:visibilitychange)': 'comeBack()' },
  imports: [SwitchComponent],
  selector: 'report-notice-switch',
  templateUrl: './notice-switch.component.html',
})
export class NoticeSwitchComponent {
  private readonly notices = inject(NoticeService);
  private readonly problem = signal<NoticeProblem | undefined>(undefined);

  /** Whether this device can have them. */
  protected readonly state = this.notices.state;
  /** Whether there is one that says when to leave. */
  protected readonly hasDepartures = this.notices.hasDepartures;
  /** Whether each is on. */
  protected readonly isMorningOn = computed(() => this.notices.wishes().time !== null);
  protected readonly isDepartureOn = computed(() => this.notices.wishes().departures);
  /** The time in the field. */
  protected readonly time = signal(this.notices.time());
  /** Whether the last change is on its way. */
  protected readonly busy = signal(false);
  /** What is going on, what to do to have the notices, or why they did not work. */
  protected readonly text = computed(() => {
    if (this.busy()) return 'Un attimo…';
    const problem = this.problem();
    if (problem === 'no-address') return CONSTANTS.NOTICE_NO_ADDRESS;
    return problem ? CONSTANTS.LOAD_PROBLEMS[problem].title : CONSTANTS.NOTICE_TEXTS[this.state()];
  });

  /** The person comes back, maybe from the phone's settings, where the notices are blocked and allowed. */
  protected comeBack(): void {
    void this.notices.prepare();
  }

  /**
   * Changes the time.
   *
   * @param event - the new time: empty while the person is still writing it.
   */
  protected setTime(event: Event): void {
    const { value } = event.target as HTMLInputElement;
    if (value === '') return;
    this.time.set(value);
    if (this.isMorningOn()) void this.ask({ time: value, departures: this.isDepartureOn() });
  }

  /** Switches the morning notice on, or off. */
  protected toggleMorning(): void {
    this.want({ time: this.isMorningOn() ? null : this.time(), departures: this.isDepartureOn() });
  }

  /** Switches the one that says when to leave on, or off. */
  protected toggleDepartures(): void {
    this.want({ time: this.isMorningOn() ? this.time() : null, departures: !this.isDepartureOn() });
  }

  /**
   * Asks for what is wanted now, or for nothing more.
   *
   * @param wishes - which notices.
   */
  private want(wishes: NoticeWishes): void {
    if (this.busy()) return;
    if (wishes.time !== null || wishes.departures) {
      void this.ask(wishes);
      return;
    }
    this.problem.set(undefined);
    void this.notices.stop();
  }

  /**
   * Asks for the notices. The wheels of a phone's clock change the time at every stop: one request at a time, and the
   * time that is there when it ends goes out after it.
   *
   * @param wishes - which ones.
   */
  private async ask(wishes: NoticeWishes): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    let { time } = wishes;
    this.problem.set(await this.notices.ask(wishes));
    while (time !== null && time !== this.time()) {
      time = this.time();
      this.problem.set(await this.notices.ask({ ...wishes, time }));
    }
    // A new time that did not get through leaves the notice at the old one: the field says when it really arrives.
    if (this.isMorningOn()) this.time.set(this.notices.time());
    this.busy.set(false);
  }
}
