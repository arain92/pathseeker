import { Component, Injectable, inject, signal } from '@angular/core';

export interface ToastItem {
  id: number;
  message: string;
  kind: 'success' | 'info' | 'error';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  readonly items = signal<ToastItem[]>([]);

  show(message: string, kind: 'success' | 'info' | 'error' = 'success'): void {
    const id = this.nextId++;
    this.items.update((list) => [...list.slice(-3), { id, message, kind }]);
    setTimeout(() => this.dismiss(id), 3200);
  }

  dismiss(id: number): void {
    this.items.update((list) => list.filter((item) => item.id !== id));
  }
}

@Component({
  selector: 'app-toast-container',
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="true">
      @for (toast of service.items(); track toast.id) {
        <div class="toast" [attr.data-kind]="toast.kind" role="status">
          <span class="dot" aria-hidden="true"></span>
          <p>{{ toast.message }}</p>
          <button type="button" aria-label="Dismiss notification" (click)="service.dismiss(toast.id)">×</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-stack{position:fixed;right:1.25rem;bottom:1.25rem;z-index:1200;display:grid;gap:.55rem;width:min(360px,calc(100vw - 2rem));pointer-events:none}
    .toast{pointer-events:auto;display:flex;align-items:center;gap:.65rem;padding:.75rem .9rem;border:1px solid var(--border-strong);border-radius:.85rem;background:var(--surface-elevated);color:var(--text-primary);box-shadow:var(--shadow);animation:toast-in .22s var(--ease-out)}
    .toast[data-kind='success'] .dot{background:var(--success)}
    .toast[data-kind='info'] .dot{background:var(--brand-primary)}
    .toast[data-kind='error'] .dot{background:var(--danger)}
    .dot{width:.55rem;height:.55rem;border-radius:999px;flex:0 0 auto}
    .toast p{margin:0;flex:1;font-size:.82rem;font-weight:650;line-height:1.35}
    .toast button{border:0;background:transparent;color:var(--text-secondary);font-size:1.15rem;line-height:1;padding:.15rem .3rem;cursor:pointer}
    .toast button:hover{color:var(--text-primary)}
    @keyframes toast-in{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}
  `],
})
export class ToastContainer {
  protected readonly service = inject(ToastService);
}
