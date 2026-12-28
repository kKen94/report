import { describe, expect, it, vi } from 'vitest';
import { SwitchComponent } from '../../app/components/utils/switch/switch.component';
import { find, render } from '../support/render';

describe('Given a switch', () => {
  it.each([
    [true, false],
    [false, true],
  ])('Then on: %s, busy: %s, it says so with its name, and tells who presses it', (isOn, isBusy) => {
    expect.assertions(4);
    const fixture = render(SwitchComponent, { label: 'Avviso del mattino', isOn, isBusy });
    const pressed = vi.fn<() => void>();
    fixture.componentInstance.pressed.subscribe(pressed);
    const button = find(fixture.nativeElement as HTMLElement, '[role=switch]');

    button.click();

    expect(button.getAttribute('aria-label')).toBe('Avviso del mattino');
    expect(button.getAttribute('aria-checked')).toBe(String(isOn));
    expect(button.getAttribute('aria-busy')).toBe(String(isBusy));
    expect(pressed).toHaveBeenCalledOnce();
  });
});
