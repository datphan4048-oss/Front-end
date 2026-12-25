import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Order, OrderStatus } from '../models/order.model';
@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private http = inject(HttpClient);
  private readonly API_URL = 'http://localhost:3000/api/orders';

  createOrder(orderData: Omit<Order, '_id' | 'id' | 'userId' | 'status' | 'createdAt'>): Observable<Order> {
    return this.http.post<Order>(this.API_URL, orderData);
  }

  getMyOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.API_URL}/my`);
  }

  getOrderById(orderId: string): Observable<Order> {
    return this.http.get<Order>(`${this.API_URL}/${orderId}`);
  }

  cancelOrder(orderId: string): Observable<Order> {
    return this.http.patch<Order>(`${this.API_URL}/${orderId}/cancel`, {});
  }
    getAllOrdersAdmin(status = 'all', search = ''): Observable<Order[]> {
    let params = new HttpParams();
    if (status && status !== 'all') params = params.set('status', status);
    if (search.trim()) params = params.set('search', search.trim());
    return this.http.get<Order[]>(`${this.API_URL}/admin/all`, { params });
  }

  updateOrderStatusAdmin(orderId: string, status: OrderStatus): Observable<Order> {
    return this.http.patch<Order>(`${this.API_URL}/admin/${orderId}/status`, { status });
  }
}