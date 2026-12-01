import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ToastService } from '../../shared/toast/toast.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="auth">
      <a class="brand" routerLink="/"><svg class="brand-mark" aria-hidden="true"><use href="#ps-logo"/></svg><span>PathSeeker</span></a>
      <section>
        <p class="eyebrow">Welcome back</p>
        <h1>Continue your journey.</h1>
        <p>Sign in to your Career Passport.</p>
        <form [formGroup]="form" (ngSubmit)="submit()">
          <label>Email<input type="email" autocomplete="email" formControlName="email"></label>
          <label>Password<input type="password" autocomplete="current-password" formControlName="password"></label>
          <a class="forgot" routerLink="/auth/forgot-password">Forgot password?</a>
          @if (error()) {
            <div class="error" role="alert">{{ error() }}</div>
          }
          <button class="button button--primary" [disabled]="form.invalid || loading()">
            {{ loading() ? 'Signing in…' : 'Sign in' }}
          </button>
        </form>

        <div class="demo-box">
          <small>Quick demo sign-in (seeded accounts)</small>
          <div class="demo-grid">
            @for (account of demoAccounts; track account.email) {
              <button type="button" [disabled]="loading()" (click)="quickSignIn(account.email)">
                <b>{{ account.role }}</b>
                <span>{{ account.email }}</span>
              </button>
            }
          </div>
        </div>

        <p class="switch">New here? <a routerLink="/auth/register">Create your passport</a></p>
      </section>
    </main>
  `,
  styleUrl: './auth.scss',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly demoAccounts = [
    { role: 'Student', email: 'student@pathseeker.test' },
    { role: 'Graduate', email: 'graduate@pathseeker.test' },
    { role: 'Professional', email: 'professional@pathseeker.test' },
    { role: 'Administrator', email: 'admin@pathseeker.test' },
  ];

  protected readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  protected quickSignIn(email: string): void {
    this.form.setValue({ email, password: 'PathSeeker2026!' });
    this.submit();
  }

  protected submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set('');
    this.auth
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (r) => {
          this.toast.show(`Signed in as ${r.data.user.name}.`);
          void this.router.navigateByUrl(r.data.user.role === 'admin' ? '/admin' : '/app');
        },
        error: (e) => this.error.set(e.error?.message ?? 'We could not sign you in. Check your details.'),
      });
  }
}
