import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Says when a forecast was made and by whom: its licence asks for a link next to it (https://open-meteo.com/en/licence).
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
}
