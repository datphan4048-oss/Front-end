import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../../core/services/order.service';
import { Order, OrderStatus } from '../../../core/models/order.model';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './orders.html'
})
export class AdminOrders implements OnInit {
  private orderService = inject(OrderService);
  private cdr = inject(ChangeDetectorRef);

  orders: Order[] = [];
  selectedOrder: Order | null = null;
  loading = true;
  errorMessage = '';

  statusFilter = 'all';
  search = '';

  // Lưu trạng thái tạm trước khi bấm nút Lưu
  draftStatuses: Record<string, OrderStatus> = {};
  savingOrderId: string | null = null;

  statusClasses: Record<OrderStatus, string> = {
    pending: 'bg-warning-subtle text-warning-emphasis border-warning fw-semibold',
    confirmed: 'bg-info-subtle text-info-emphasis border-info fw-semibold',
    shipping: 'bg-primary-subtle text-primary-emphasis border-primary fw-semibold',
    completed: 'bg-success-subtle text-success-emphasis border-success fw-semibold',
    cancelled: 'bg-danger-subtle text-danger-emphasis border-danger fw-semibold'
  };

  ngOnInit(): void {
    this.loadOrders();
  }

  getOrderId(order: Order): string {
    return order._id || order.id || '';
  }

  loadOrders(): void {
    this.loading = true;
    this.errorMessage = '';
    this.orderService.getAllOrdersAdmin(this.statusFilter, this.search).subscribe({
      next: (data) => {
        this.orders = data;
        this.draftStatuses = {};
        for (const o of data) {
          const id = this.getOrderId(o);
          if (id) this.draftStatuses[id] = o.status;
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Không tải được danh sách đơn hàng';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  getStatusSelectClass(order: Order): string {
    const id = this.getOrderId(order);
    const current = this.draftStatuses[id] || order.status;
    return this.statusClasses[current] || '';
  }

  hasStatusChanged(order: Order): boolean {
    const id = this.getOrderId(order);
    return !!id && this.draftStatuses[id] !== order.status;
  }

  saveStatus(order: Order): void {
    const id = this.getOrderId(order);
    if (!id) return;

    const newStatus = this.draftStatuses[id];
    if (!newStatus || newStatus === order.status) return;

    this.savingOrderId = id;
    this.orderService.updateOrderStatusAdmin(id, newStatus).subscribe({
      next: (updated) => {
        order.status = updated.status;
        this.draftStatuses[id] = updated.status;
        if (this.selectedOrder && this.getOrderId(this.selectedOrder) === id) {
          this.selectedOrder.status = updated.status;
        }
        this.savingOrderId = null;
        this.cdr.detectChanges();
      },
      error: (err) => {
        alert(err?.error?.message || 'Lỗi cập nhật trạng thái');
        this.draftStatuses[id] = order.status;
        this.savingOrderId = null;
        this.cdr.detectChanges();
      }
    });
  }

  viewDetail(order: Order): void {
    this.selectedOrder = order;
  }

  closeDetail(): void {
    this.selectedOrder = null;
  }
}