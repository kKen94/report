import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, model } from '@angular/core';
import { CONSTANTS } from '@constants';
import type { DayLine } from '@models';

/**
 * The line of the day, from the sunrise to the sunset. Its bar is the hour it is, or waits at the sunrise of tomorrow; a
 * finger or the mouse, anywhere on the line, and the arrows of the keyboard move it to another hour, to see its sky. A
 * moment after it is let go it comes back.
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
  /** The words under the line: the hour shown, and its weather. */
  readonly reading = input.required<string>();
  /** What the bar says to a screen reader, when the words under the line leave out what is next to it. */
  readonly spoken = input<string>();
  /** How long another hour stays once it is let go, in milliseconds. */
  readonly stay = input<number>(CONSTANTS.PEEK_MS);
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
  /** The finger that holds the line, or the mouse, where it came down; nothing when none does. */
  private hold: PointerEvent | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.back));
  }

  /**
   * Shows another hour, with the keyboard or a screen reader.
   *
   * @param event - the slider has moved.
   */
  protected step(event: Event): void {
    this.look((event.target as HTMLInputElement).valueAsNumber);
  }

  /**
   * Takes the line. The browser's own slider would not do: on an iPhone it moves only when the finger comes down on its
   * bar.
   *
   * @param event - a finger, or the mouse, has come down on it.
   */
  protected take(event: PointerEvent): void {
    // A second finger, and the other buttons of the mouse, are for something else.
    if (!event.isPrimary || event.button !== 0) return;
    this.hold = event;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  /**
   * Brings the bar under the finger. Until the finger goes along the line it may be moving the page, which the browser
   * says a little later.
   *
   * @param event - the finger, or the mouse, has moved.
   */
  protected drag(event: PointerEvent): void {
    if (event.pointerId !== this.hold?.pointerId) return;
    const along = Math.abs(event.clientX - this.hold.clientX);
    const across = Math.abs(event.clientY - this.hold.clientY);
    if (this.peek() !== undefined || along > across) this.look(this.momentUnder(event));
  }

  /**
   * Shows the hour the finger leaves the line at: with one that has not moved, the one it has pressed.
   *
   * @param event - the finger, or the button of the mouse, has come up.
   */
  protected drop(event: PointerEvent): void {
    if (event.pointerId !== this.hold?.pointerId) return;
    this.look(this.momentUnder(event));
    this.letGo();
  }

  /** Comes back, in a moment. */
  protected letGo(): void {
    this.hold = undefined;
    clearTimeout(this.back);
    this.back = setTimeout(() => this.peek.set(undefined), this.stay());
  }

  /**
   * @param moment - the moment to look at.
   */
  private look(moment: number): void {
    clearTimeout(this.back);
    this.peek.set(moment);
  }

  /**
   * @param event - where the finger is, over the line or beyond its ends.
   * @returns the moment of the day that is there.
   */
  private momentUnder({ clientX, currentTarget }: PointerEvent): number {
    const { left, width } = (currentTarget as HTMLElement).getBoundingClientRect();
    const { from, to } = this.line();
    return from + Math.min(1, Math.max(0, (clientX - left) / width)) * (to - from);
  }
}
