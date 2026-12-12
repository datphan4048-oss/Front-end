import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  email = '';
  password = '';
  errorMsg = '';

  ngOnInit(): void {
    // Nhận token nếu user vừa bấm link xác thực từ email Quên mật khẩu
    const token = this.route.snapshot.queryParamMap.get('token');
    const userRaw = this.route.snapshot.queryParamMap.get('user');
    if (token && userRaw) {
      this.authService.setSession(token, JSON.parse(userRaw));
      this.router.navigate(['/']);
    }
  }

  onSubmit(): void {
    this.errorMsg = '';
    this.authService.login(this.email, this.password).subscribe({
      next: (res) => {
        if (res.user.role === 'admin' || res.user.role === 'staff') {
          this.router.navigate(['/']); // Bước 5 sẽ đổi thành '/admin'
        } else {
          this.router.navigate(['/']);
        }
      },
      error: (err) => {
        this.errorMsg = err.error?.message || 'Email hoặc mật khẩu không chính xác!';
        this.cdr.detectChanges();
      }
    });
  }
}