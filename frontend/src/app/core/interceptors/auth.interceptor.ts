import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();

  if (token) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    });
  }

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401) {
        // Tránh tự logout vô tận nếu đang gọi API login sai mật khẩu
        if (!req.url.includes('/auth/login')) {
          authService.logout();
          router.navigate(['/login']);
        }
      } else if (err.status === 403) {
        router.navigate(['/']);
      }
      return throwError(() => err);
    })
  );
};