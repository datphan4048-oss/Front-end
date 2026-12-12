import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss'
})
export class Register {
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  form = { name: '', email: '', phone: '', password: '', confirmPassword: '', address: '' };
  errorMsg = '';
  success = false;

  onSubmit(): void {
    this.errorMsg = '';
    if (this.form.password !== this.form.confirmPassword) {
      this.errorMsg = 'Mật khẩu xác nhận không trùng khớp!';
      return;
    }
    this.authService.register(this.form).subscribe({
      next: () => {
        this.success = true;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMsg = err.error?.message || 'Đăng ký thất bại!';
        this.cdr.detectChanges();
      }
    });
  }
}