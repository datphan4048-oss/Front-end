import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface BackpackSpecs {
  capacityL?: number;
  laptopSize?: string;
  material?: string;
  waterproof?: boolean;
  usbPort?: boolean;
}

export interface AdminProduct {
  _id?: string;
  name: string;
  sku?: string;
  price: number;
  salePrice?: number;
  image: string;
  images?: string[];
  category: string;
  brand: string;
  stock: number;
  description?: string;
  specs?: BackpackSpecs;
}

export interface AdminProductsResponse {
  success: boolean;
  products: AdminProduct[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    categories: string[];
    brands: string[];
  };
}
export interface DashboardStats {
  totalProducts: number;
  totalUsers: number;
  totalOrders: number;
  pendingOrders: number;
  lowStockCount: number;
  totalRevenue: number;
  todayRevenue: number;
  monthRevenue: number;
}

export interface RevenueDay {
  date: string;
  revenue: number;
  orders: number;
}

export interface TopProduct {
  _id: string;
  name: string;
  image: string;
  totalSold: number;
  revenue: number;
}
export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: 'user' | 'staff' | 'admin';
  isActive: boolean;
  createdAt?: string;
}
export interface LowStockProduct {
  _id: string;
  name: string;
  stock: number;
  price: number;
  image: string;
}

export interface RecentOrder {
  _id: string;
  customerName: string;
  phone: string;
  totalPrice: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

export interface DashboardResponse {
  success: boolean;
  stats: DashboardStats;
  ordersByStatus: Record<string, number>;
  revenueLast7Days: RevenueDay[];
  topProducts: TopProduct[];
  lowStockProducts: LowStockProduct[];
  recentOrders: RecentOrder[];
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api/admin';

  checkHealth(): Observable<any> {
    return this.http.get(`${this.apiUrl}/health`);
  }

  getDashboard(): Observable<DashboardResponse> {
    return this.http.get<DashboardResponse>(`${this.apiUrl}/dashboard`);
  }
    getProducts(query: {
    search?: string;
    category?: string;
    brand?: string;
    stockStatus?: string;
    page?: number;
    limit?: number;
  }): Observable<AdminProductsResponse> {
    let params = new HttpParams();
    Object.entries(query).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        params = params.set(key, String(val));
      }
    });
    return this.http.get<AdminProductsResponse>(`${this.apiUrl}/products`, { params });
  }

  createProduct(data: AdminProduct): Observable<any> {
    return this.http.post(`${this.apiUrl}/products`, data);
  }

  updateProduct(id: string, data: AdminProduct): Observable<any> {
    return this.http.put(`${this.apiUrl}/products/${id}`, data);
  }

  deleteProduct(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/products/${id}`);
  }

  uploadImage(file: File): Observable<{ success: boolean; imageUrl: string }> {
    const formData = new FormData();
    formData.append('image', file);
    return this.http.post<{ success: boolean; imageUrl: string }>(`${this.apiUrl}/upload`, formData);
  }
    getUsers(query: { search?: string; role?: string } = {}): Observable<{ success: boolean; users: AdminUser[] }> {
    let params = new HttpParams();
    if (query.search) params = params.set('search', query.search);
    if (query.role) params = params.set('role', query.role);
    return this.http.get<{ success: boolean; users: AdminUser[] }>(`${this.apiUrl}/users`, { params });
  }

  createUser(data: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    address?: string;
    role: 'user' | 'staff' | 'admin';
  }): Observable<{ success: boolean; message: string; user: AdminUser }> {
    return this.http.post<{ success: boolean; message: string; user: AdminUser }>(`${this.apiUrl}/users`, data);
  }

  updateUserRole(id: string, role: 'user' | 'staff' | 'admin'): Observable<{ success: boolean; message: string; user: AdminUser }> {
    return this.http.patch<{ success: boolean; message: string; user: AdminUser }>(`${this.apiUrl}/users/${id}/role`, { role });
  }

  updateUserStatus(id: string, isActive: boolean): Observable<{ success: boolean; message: string; user: AdminUser }> {
    return this.http.patch<{ success: boolean; message: string; user: AdminUser }>(`${this.apiUrl}/users/${id}/status`, { isActive });
  }

  deleteUser(id: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.apiUrl}/users/${id}`);
  }
  
}