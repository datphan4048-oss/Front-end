import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.scss'
})
export class Profile implements OnInit {
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  user: User | null = null;
  message : string = '';
    form = { name: '', phone: '', address: '' };

  ngOnInit(): void {
    this.user = this.authService.getCurrentUser();
    if (this.user) {
      this.form = {
        name: this.user.name || '',
        phone: this.user.phone || '',
        address: this.user.address || ''
      };
    }
  }

  onSave(): void {
    if (!this.user) return;
    this.authService.updateProfile(this.user._id, this.form).subscribe({
      next: (updated) => {
        this.user = updated;
        this.message = 'Cập nhật hồ sơ thành công!';
        this.cdr.detectChanges();
      },
      error: (err) => alert(err.error?.message || 'Cập nhật thất bại!')
    });
  }
  passwordMessage: string = '';
passwordError: string = '';
passwordForm = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
};

onChangePassword(): void {
  this.passwordMessage = '';
  this.passwordError = '';

  if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) {
    this.passwordError = 'Xác nhận mật khẩu mới không khớp!';
    return;
  }

  this.authService.changePassword(this.passwordForm).subscribe({
    next: (res) => {
      this.passwordMessage = res.message || 'Đổi mật khẩu thành công!';
      this.passwordForm = { currentPassword: '', newPassword: '', confirmPassword: '' };
      this.cdr.detectChanges();
    },
    error: (err) => {
      this.passwordError = err.error?.message || 'Đổi mật khẩu thất bại!';
      this.cdr.detectChanges();
    }
  });
}
}