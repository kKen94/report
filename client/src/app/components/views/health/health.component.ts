import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HeroComponent, PauseComponent, RingsComponent } from '@components';
import { CONSTANTS, PAUSES } from '@constants';
import { TintService } from '@services';

/** Salute: the sleep, the heart and the steps. It is on hold, and says what for. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [HeroComponent, PauseComponent, RingsComponent],
  selector: 'report-health',
  templateUrl: './health.component.html',
})
export class HealthComponent {
  protected readonly link = CONSTANTS.PAGES.HEALTH;
  protected readonly pause = PAUSES.HEALTH;

  constructor() {
    inject(TintService).use({ hue: this.link.hue, chroma: 1, night: false });
  }
}
