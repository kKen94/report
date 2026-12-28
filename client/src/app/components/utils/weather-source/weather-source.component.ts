import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Says when a forecast was made and by whom, and who has put it right: the licences of both ask for their name next to it
 * (https://open-meteo.com/en/licence, https://meteohub.agenziaitaliameteo.it).
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  selector: 'report-weather-source',
  templateUrl: './weather-source.component.html',
})
export class WeatherSourceComponent {
  /** When it was made: `Aggiornato alle 9:45`. */
  readonly updated = input.required<string | undefined>();
  /** How many weather stations around have put its temperatures right; nothing when none has. */
  readonly stations = input.required<number | undefined>();
}
