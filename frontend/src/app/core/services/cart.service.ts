import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';
import { CartItem } from '../models/cart.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private readonly API_URL = 'http://localhost:3000/api/cart';

  private cartItemsSubject = new BehaviorSubject<CartItem[]>([]);
  cartItems$ = this.cartItemsSubject.asObservable();

  constructor() {
    // Tự động load giỏ hàng từ Backend khi đăng nhập, và xóa khi đăng xuất
    this.authService.currentUser$.subscribe(user => {
      if (user) {
        this.loadCart();
      } else {
        this.cartItemsSubject.next([]);
      }
    });
  }

  // Chuyển dữ liệu populate từ Backend về đúng kiểu CartItem của Frontend
  private mapBackendItems(rawItems: any[]): CartItem[] {
    return (rawItems || [])
      .filter(i => i.productId)
      .map(i => ({
        productId: i.productId._id,
        name: i.productId.name,
        price: i.productId.price,
        image: i.productId.image || (i.productId.images && i.productId.images[0]) || 'img/balo.jpg',
        quantity: i.quantity
      }));
  }

  loadCart(): void {
    this.http.get<any[]>(this.API_URL).subscribe({
      next: (items) => this.cartItemsSubject.next(this.mapBackendItems(items)),
      error: (err) => console.error('Lỗi tải giỏ hàng:', err)
    });
  }
  addToCart(product: any, quantity: number = 1): boolean {
    if (!this.authService.getToken()) {
      alert('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng!');
      return false;
    }

    const productId = product._id?.$oid || product._id || product.id;
    this.http.post<any[]>(`${this.API_URL}/add`, { productId, quantity }).subscribe({
      next: (items) => {
        this.cartItemsSubject.next(this.mapBackendItems(items));
        alert(`Đã thêm "${product.name}" vào giỏ hàng!`);
      },
      error: (err) => {
        console.error('Lỗi thêm giỏ hàng:', err);
        alert(err.error?.message || 'Không thể thêm vào giỏ hàng!');
      }
    });
    return true;
  }

  updateQuantity(productId: string, quantity: number): void {
    this.http.put<any[]>(`${this.API_URL}/update`, { productId, quantity }).subscribe({
      next: (items) => this.cartItemsSubject.next(this.mapBackendItems(items)),
      error: (err) => console.error('Lỗi cập nhật giỏ hàng:', err)
    });
  }

  removeItem(productId: string): void {
    this.http.delete<any[]>(`${this.API_URL}/remove/${productId}`).subscribe({
      next: (items) => this.cartItemsSubject.next(this.mapBackendItems(items)),
      error: (err) => console.error('Lỗi xóa sản phẩm:', err)
    });
  }

  getTotalQuantity(): number {
    return this.cartItemsSubject.getValue().reduce((sum, item) => sum + item.quantity, 0);
  }

  getTotalPrice(): number {
    return this.cartItemsSubject.getValue().reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }
    clearCart(): void {
    this.cartItemsSubject.next([]);
    if (this.authService.getToken()) {
      this.http.delete(`${this.API_URL}/clear`).subscribe({
        error: (err) => console.error('Lỗi xóa giỏ hàng:', err)
      });
    }
  }
}
