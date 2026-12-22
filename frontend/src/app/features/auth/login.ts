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
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label>Email
            <input type="email" autocomplete="email" formControlName="email"
              [attr.aria-invalid]="showError('email') || null" aria-describedby="login-email-error">
            @if (showError('email')) {
              <small class="field-error" id="login-email-error" role="alert">
                {{ form.controls.email.hasError('required') ? 'Email is required.' : 'Enter a valid email address.' }}
              </small>
            }
          </label>
          <label>Password
            <span class="password-field">
              <input [type]="showPassword() ? 'text' : 'password'" autocomplete="current-password" formControlName="password"
                [attr.aria-invalid]="showError('password') || null" aria-describedby="login-password-error">
              <button type="button" class="password-toggle" (click)="showPassword.update(v => !v)"
                [attr.aria-pressed]="showPassword()" [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'">
                {{ showPassword() ? 'Hide' : 'Show' }}
              </button>
            </span>
            @if (showError('password')) {
              <small class="field-error" id="login-password-error" role="alert">Password is required.</small>
            }
          </label>
          <a class="forgot" routerLink="/auth/forgot-password">Forgot password?</a>
          @if (error()) {
            <div class="error" role="alert">{{ error() }}</div>
          }
          <button class="button button--primary" [disabled]="loading()">
            {{ loading() ? 'Signing in…' : 'Sign in' }}
          </button>
        </form>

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
  protected readonly showPassword = signal(false);

  protected readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  protected showError(field: 'email' | 'password'): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || control.dirty);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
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
