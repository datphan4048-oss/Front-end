import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AdminService,
  DashboardStats,
  LowStockProduct,
  RecentOrder,
  RevenueDay,
  TopProduct
} from '../../../core/services/admin.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.html'
})
export class AdminDashboard implements OnInit {
  private adminService = inject(AdminService);
  private cdr = inject(ChangeDetectorRef);

  loading = true;
  errorMessage = '';

  stats: DashboardStats = {
    totalProducts: 0,
    totalUsers: 0,
    totalOrders: 0,
    pendingOrders: 0,
    lowStockCount: 0,
    totalRevenue: 0,
    todayRevenue: 0,
    monthRevenue: 0
  };

  ordersByStatus: Record<string, number> = {};
  revenueLast7Days: RevenueDay[] = [];
  topProducts: TopProduct[] = [];
  lowStockProducts: LowStockProduct[] = [];
  recentOrders: RecentOrder[] = [];

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading = true;
    this.errorMessage = '';
       this.adminService.getDashboard().subscribe({
      next: (res) => {
        this.stats = res.stats;
        this.ordersByStatus = res.ordersByStatus || {};
        this.revenueLast7Days = res.revenueLast7Days || [];
        this.topProducts = res.topProducts || [];
        this.lowStockProducts = res.lowStockProducts || [];
        this.recentOrders = res.recentOrders || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Không thể tải dữ liệu Dashboard!';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  getMaxRevenue(): number {
    const max = Math.max(...this.revenueLast7Days.map(d => d.revenue), 0);
    return max > 0 ? max : 1;
  }

  getBarHeight(revenue: number): number {
    return Math.round((revenue / this.getMaxRevenue()) * 100);
  }

  getStatusBadgeClass(status: string): string {
    const map: Record<string, string> = {
      pending: 'bg-warning text-dark',
      confirmed: 'bg-primary',
      shipping: 'bg-info text-dark',
      completed: 'bg-success',
      delivered: 'bg-success',
      cancelled: 'bg-danger'
    };
    return map[status] || 'bg-secondary';
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      pending: 'Chờ xác nhận',
      confirmed: 'Đã xác nhận',
      shipping: 'Đang giao',
      completed: 'Hoàn thành',
      delivered: 'Đã giao',
      cancelled: 'Đã hủy'
    };
    return map[status] || status;
  }
}