import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, AdminUser } from '../../../core/services/admin.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './users.html',
})
export class AdminUsers implements OnInit {
  private adminService = inject(AdminService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  users: AdminUser[] = [];
  isLoading = true;
  errorMessage = '';
  successMessage = '';

  // Bộ lọc
  search = '';
  roleFilter = '';

  // Phân quyền tạm trước khi bấm Lưu
  draftRoles: Record<string, 'user' | 'staff' | 'admin'> = {};
  savingUserId: string | null = null;

  // Form thêm nhân viên / tài khoản mới
  showCreateForm = false;
  isCreating = false;
  newUser = {
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    role: 'staff' as 'user' | 'staff' | 'admin',
  };

  readonly roleBadgeClasses: Record<'user' | 'staff' | 'admin', string> = {
    user: 'bg-secondary-subtle text-secondary border-secondary',
    staff: 'bg-info-subtle text-info-emphasis border-info',
    admin: 'bg-danger-subtle text-danger border-danger',
  };

  get currentUserId(): string {
    return this.authService.getCurrentUser()?._id || '';
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.adminService.getUsers({ search: this.search, role: this.roleFilter }).subscribe({
      next: (res) => {
        this.users = res.users || [];
        this.draftRoles = {};
        for (const u of this.users) {
          this.draftRoles[u._id] = u.role;
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Không thể tải danh sách tài khoản!';
        this.isLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  createStaff(): void {
    this.errorMessage = '';
    this.successMessage = '';
    if (!this.newUser.name.trim() || !this.newUser.email.trim() || !this.newUser.password.trim()) {
      this.errorMessage = 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu!';
      return;
    }

    this.isCreating = true;
    this.adminService.createUser(this.newUser).subscribe({
      next: (res) => {
        this.successMessage = res.message || 'Thêm tài khoản thành công!';
        this.newUser = { name: '', email: '', password: '', phone: '', address: '', role: 'staff' };
        this.showCreateForm = false;
        this.isCreating = false;
        this.loadUsers();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Không thể tạo tài khoản!';
        this.isCreating = false;
        this.cdr.detectChanges();
      },
    });
  }

  hasRoleChanged(user: AdminUser): boolean {
    return (this.draftRoles[user._id] ?? user.role) !== user.role;
  }

  saveRole(user: AdminUser): void {
    const newRole = this.draftRoles[user._id];
    if (!newRole || newRole === user.role) return;

    this.savingUserId = user._id;
    this.errorMessage = '';
    this.successMessage = '';

    this.adminService.updateUserRole(user._id, newRole).subscribe({
      next: (res) => {
        user.role = res.user.role;
        this.draftRoles[user._id] = res.user.role;
        this.successMessage = `Đã cập nhật quyền cho ${user.name}!`;
        this.savingUserId = null;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.draftRoles[user._id] = user.role;
        this.errorMessage = err?.error?.message || 'Cập nhật quyền thất bại!';
        this.savingUserId = null;
        this.cdr.detectChanges();
      },
    });
  }

  toggleStatus(user: AdminUser): void {
    const nextStatus = !user.isActive;
    this.errorMessage = '';
    this.successMessage = '';

    this.adminService.updateUserStatus(user._id, nextStatus).subscribe({
      next: (res) => {
        user.isActive = res.user.isActive;
        this.successMessage = res.message;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Không thể đổi trạng thái tài khoản!';
        this.cdr.detectChanges();
      },
    });
  }

  deleteUser(user: AdminUser): void {
    if (!confirm(`Bạn có chắc muốn xóa tài khoản "${user.email}"?`)) return;

    this.errorMessage = '';
    this.successMessage = '';
    this.adminService.deleteUser(user._id).subscribe({
      next: (res) => {
        this.successMessage = res.message;
        this.users = this.users.filter((u) => u._id !== user._id);
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Không thể xóa tài khoản!';
        this.cdr.detectChanges();
      },
    });
  }
}