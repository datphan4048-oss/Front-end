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
}