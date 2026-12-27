import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CONSTANTS } from '@constants';
import type { NoticeProblem } from '@models';
import { NoticeService } from '@services';

/**
 * The morning notice, on this device: the time and the switch, or what to do first where it cannot arrive yet. A change
 * of the time counts at once when the notice is on.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:visibilitychange)': 'comeBack()' },
  selector: 'report-notice-switch',
  templateUrl: './notice-switch.component.html',
})
export class NoticeSwitchComponent {
  private readonly notices = inject(NoticeService);
  private readonly problem = signal<NoticeProblem | undefined>(undefined);

  /** How the notice is on this device. */
  protected readonly state = this.notices.state;
  /** The time in the field. */
  protected readonly time = signal(this.notices.time());
  /** Whether the last change is on its way. */
  protected readonly busy = signal(false);
  /** What the notice says, what to do to have it, or why it did not work. */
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
    if (this.state() === 'on') void this.ask();
  }

  /** Switches the notice on, or off. */
  protected toggle(): void {
    if (this.busy()) return;
    if (this.state() === 'on') void this.notices.stop();
    else void this.ask();
  }

  /**
   * Asks for the notice at the time in the field. The wheels of a phone's clock change it at every stop: one request at a
   * time, and the time that is there when it ends goes out after it.
   */
  private async ask(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    for (let asked: string | undefined; asked !== this.time();) {
      asked = this.time();
      this.problem.set(await this.notices.ask(asked));
    }
    // A new time that did not get through leaves the notice at the old one: the field says when it really arrives.
    if (this.state() === 'on') this.time.set(this.notices.time());
    this.busy.set(false);
  }
}
