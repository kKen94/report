import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ColumnsComponent, HeroComponent, PauseComponent } from '@components';
import { CONSTANTS, PAUSES } from '@constants';
import { TintService } from '@services';

/** Soldi: what is spent, the taxes to come and some advice. It is on hold, and says what for. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ColumnsComponent, HeroComponent, PauseComponent],
  selector: 'report-money',
  templateUrl: './money.component.html',
})
export class MoneyComponent {
  protected readonly link = CONSTANTS.PAGES.MONEY;
  protected readonly pause = PAUSES.MONEY;

  constructor() {
    inject(TintService).use({ hue: this.link.hue, chroma: 1, night: false });
  }
}
