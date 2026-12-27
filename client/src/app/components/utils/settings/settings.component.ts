import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  Injector,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NoticeService } from '@services';
import { IconComponent } from '../icon/icon.component';
import { NoticeSwitchComponent } from '../notice-switch/notice-switch.component';
import { PlacePickerComponent } from '../place-picker/place-picker.component';
import { ThemeSwitchComponent } from '../theme-switch/theme-switch.component';

/** The settings, in a sheet over the page: where the person is, the morning notice, and the theme. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, NoticeSwitchComponent, PlacePickerComponent, ThemeSwitchComponent],
  selector: 'report-settings',
  templateUrl: './settings.component.html',
})
export class SettingsComponent {
  private readonly notices = inject(NoticeService);
  private readonly injector = inject(Injector);
  private readonly sheet = viewChild.required<ElementRef<HTMLDialogElement>>('sheet');

  /** Whether the sheet is open: closed, it holds nothing, so it opens as new every time. */
  protected readonly isOpen = signal(false);

  /** Opens the sheet. */
  open(): void {
    this.isOpen.set(true);
    // Once what it holds is drawn: the keyboard goes to its title then, and to the sheet itself when it is empty.
    afterNextRender({ write: () => this.sheet().nativeElement.showModal() }, { injector: this.injector });
    void this.notices.prepare();
  }
}
