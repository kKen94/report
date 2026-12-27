import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, model } from '@angular/core';
import { CONSTANTS } from '@constants';
import type { DayLine } from '@models';

/**
 * The line of the day, from the sunrise to the sunset. Its bar is the hour it is; dragging it, or moving it with the
 * arrows, shows the sky of another hour, and a moment after it is let go it comes back to now.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block relative' },
  selector: 'report-day-line',
  styleUrl: './day-line.component.css',
  templateUrl: './day-line.component.html',
})
export class DayLineComponent {
  /** The day to draw. */
  readonly line = input.required<DayLine>();
  /** The moment it is. */
  readonly now = input.required<number>();
  /** The words under the line, which the bar says too: the weather of the hour shown. */
  readonly reading = input.required<string>();
  /** The moment the person looks at; nothing when it is now. */
  readonly peek = model<number>();

  /** The moment the bar is at. */
  protected readonly shown = computed(() => {
    const { from, to } = this.line();
    return Math.min(to, Math.max(from, this.peek() ?? this.now()));
  });
  /** Where the bar is, in hundredths of the line. */
  protected readonly share = computed(() => {
    const { from, to } = this.line();
    return ((this.shown() - from) / (to - from)) * 100;
  });
  private back: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.back));
  }

  /**
   * Shows another hour.
   *
   * @param event - the bar has moved.
   */
  protected look(event: Event): void {
    clearTimeout(this.back);
    this.peek.set((event.target as HTMLInputElement).valueAsNumber);
  }

  /**
   * Comes back to now, in a moment. A finger that ends where it began changes nothing, so the browser does not say that
   * the bar has changed: that it was let go is told by the touch.
   */
  protected letGo(): void {
    clearTimeout(this.back);
    this.back = setTimeout(() => this.peek.set(undefined), CONSTANTS.PEEK_MS);
  }
}
