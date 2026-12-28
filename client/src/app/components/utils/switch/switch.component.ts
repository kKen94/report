import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** A switch: on or off. Who uses it says what it switches, and does it. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'shrink-0' },
  selector: 'report-switch',
  templateUrl: './switch.component.html',
})
export class SwitchComponent {
  /** What it switches, for who hears the page. */
  readonly label = input.required<string>();
  /** Whether it is on. */
  readonly isOn = input.required<boolean>();
  /** Whether the last change is on its way. */
  readonly isBusy = input(false);
  /** The person has pressed it. */
  readonly pressed = output();
}
