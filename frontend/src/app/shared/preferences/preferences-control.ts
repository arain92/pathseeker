import { Component, inject } from '@angular/core';
import { FontPreference, PreferencesService, ThemePreference } from '../../core/preferences/preferences.service';

@Component({
  selector: 'app-preferences-control',
  template: `
    <div class="preferences" aria-label="Display preferences">
      <div class="seg" role="group" aria-label="Theme">
        <button
          type="button"
          [class.active]="preferences.theme() === 'light'"
          [attr.aria-pressed]="preferences.theme() === 'light'"
          title="Light theme"
          (click)="setTheme('light')"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="4"/>
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>
          </svg>
          <span>Light</span>
        </button>
        <button
          type="button"
          [class.active]="preferences.theme() === 'dark'"
          [attr.aria-pressed]="preferences.theme() === 'dark'"
          title="Dark theme"
          (click)="setTheme('dark')"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.4 14.8A8.5 8.5 0 0 1 9.2 3.6a8.5 8.5 0 1 0 11.2 11.2Z"/>
          </svg>
          <span>Dark</span>
        </button>
        <button
          type="button"
          [class.active]="preferences.theme() === 'system'"
          [attr.aria-pressed]="preferences.theme() === 'system'"
          title="Match system theme"
          (click)="setTheme('system')"
        >
          <span>Auto</span>
        </button>
      </div>

      <div class="seg" role="group" aria-label="Text size">
        <button
          type="button"
          [class.active]="preferences.font() === 'default'"
          [attr.aria-pressed]="preferences.font() === 'default'"
          title="Default text size"
          (click)="setFont('default')"
        >
          <span>A</span>
        </button>
        <button
          type="button"
          [class.active]="preferences.font() === 'larger'"
          [attr.aria-pressed]="preferences.font() === 'larger'"
          title="Larger text size"
          (click)="setFont('larger')"
        >
          <span>A+</span>
        </button>
        <button
          type="button"
          [class.active]="preferences.font() === 'largest'"
          [attr.aria-pressed]="preferences.font() === 'largest'"
          title="Largest text size"
          (click)="setFont('largest')"
        >
          <span>A++</span>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .preferences{display:inline-flex;align-items:center;flex-wrap:wrap;gap:.5rem;max-width:100%}
    .seg{display:inline-flex;flex-wrap:wrap;max-width:100%;align-items:center;gap:2px;min-height:42px;padding:3px;border:1px solid var(--border);border-radius:.7rem;background:var(--surface)}
    .seg button{display:inline-flex;align-items:center;justify-content:center;gap:.3rem;height:34px;min-height:0;padding:0 .58rem;border:0;border-radius:.5rem;background:transparent;color:var(--text-secondary);font-size:.72rem;font-weight:750;line-height:1;cursor:pointer;transition:background var(--motion-fast),color var(--motion-fast),box-shadow var(--motion-fast)}
    .seg button:hover:not(.active){color:var(--text-primary);background:color-mix(in srgb,var(--brand-primary) 9%,transparent)}
    .seg button.active{background:var(--brand-primary);color:#fff;box-shadow:0 2px 8px color-mix(in srgb,var(--brand-primary) 28%,transparent)}
    .seg svg{width:.92rem;height:.92rem;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:0 0 auto}
  `],
})
export class PreferencesControl {
  protected readonly preferences = inject(PreferencesService);

  protected setTheme(value: ThemePreference): void {
    this.preferences.setTheme(value);
  }

  protected setFont(value: FontPreference): void {
    this.preferences.setFont(value);
  }
}
