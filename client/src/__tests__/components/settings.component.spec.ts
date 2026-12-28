import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlacePickerComponent, SettingsComponent } from '@components';
import { CONSTANTS } from '@constants';
import { NoticeService } from '@services';
import { enableDialogs } from '../support/dialogs';
import { find, render, textOf } from '../support/render';

describe('Given the settings', () => {
  const prepare = vi.fn<() => Promise<void>>();
  let fixture: ComponentFixture<SettingsComponent>;
  let sheet: HTMLDialogElement;

  beforeEach(() => {
    enableDialogs();
    prepare.mockResolvedValue();
    const notices = {
      state: signal('ready'),
      wishes: signal(CONSTANTS.NO_NOTICES),
      time: signal('07:30'),
      hasDepartures: signal(true),
      prepare,
    };
    fixture = render(SettingsComponent, {}, [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: NoticeService, useValue: notices },
    ]);
    sheet = find(fixture.nativeElement as HTMLElement, 'dialog') as HTMLDialogElement;
  });

  const open = (): void => {
    fixture.componentInstance.open();
    fixture.detectChanges();
  };

  it('Then closed they hold nothing, and ask for nothing', () => {
    expect.assertions(2);

    expect(textOf(sheet)).toBe('');
    expect(prepare).not.toHaveBeenCalled();
  });

  it('Then open they have the place, the notice and the theme, under their name', () => {
    expect.assertions(5);
    let shownWith: string | undefined;
    vi.spyOn(sheet, 'showModal').mockImplementation(() => {
      shownWith = textOf(sheet.querySelector('[autofocus]'));
      sheet.open = true;
    });

    open();

    expect(sheet.open).toBe(true);
    // Empty, it would take the keyboard's place itself.
    expect(shownWith).toBe('Impostazioni');
    expect([...sheet.querySelectorAll('h2, h3')].map(textOf)).toEqual([
      'Impostazioni',
      'Dove sei',
      'Avvisi',
      'Aspetto',
    ]);
    expect(sheet.getAttribute('aria-labelledby')).toBe(sheet.querySelector('h2')?.id);
    // The key of the notices is asked for now: a browser lets the app put its question only right after a tap.
    expect(prepare).toHaveBeenCalledOnce();
  });

  it.each<[string, () => void]>([
    ['with their button', (): void => find(sheet, '[data-automation=close-settings]').click()],
    [
      'once the report has moved',
      (): void => {
        const picker = fixture.debugElement.query(By.directive(PlacePickerComponent));
        (picker.componentInstance as PlacePickerComponent).moved.emit();
      },
    ],
  ])('Then they close %s, and are empty again', (_how, close) => {
    expect.assertions(2);
    open();

    close();
    fixture.detectChanges();

    expect(sheet.open).toBe(false);
    expect(textOf(sheet)).toBe('');
  });

  it('Then the browser closes them with a tap outside, and with Esc', () => {
    expect.assertions(1);

    expect(sheet.getAttribute('closedby')).toBe('any');
  });
});
