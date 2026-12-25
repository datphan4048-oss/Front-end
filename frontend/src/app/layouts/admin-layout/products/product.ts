import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminProduct, AdminService } from '../../../core/services/admin.service';
import { AuthService } from '../../../core/services/auth.service';
@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './product.html'
})
export class AdminProducts implements OnInit {
  private adminService = inject(AdminService);
  private cdr = inject(ChangeDetectorRef);
  private authService = inject(AuthService);
  get isAdmin(): boolean {
  return this.authService.hasRole(['admin']);
}
  loading = true;
  errorMessage = '';
  products: AdminProduct[] = [];

  categories: string[] = [];
  brands: string[] = [];

  // Bộ lọc & phân trang
  search = '';
  selectedCategory = '';
  selectedBrand = '';
  stockStatus = 'all';
  page = 1;
  limit = 8;
  total = 0;
  totalPages = 1;

  // Form Thêm / Sửa
  showForm = false;
  editingId: string | null = null;
  uploadingImage = false;
  form: AdminProduct = this.createEmptyForm();

  ngOnInit(): void {
    this.loadProducts();
  }

  createEmptyForm(): AdminProduct {
    return {
      name: '',
      sku: '',
      price: 0,
      salePrice: 0,
      image: '',
      category: '',
      brand: '',
      stock: 0,
      description: '',
      specs: {
        capacityL: 20,
        laptopSize: '15.6 inch',
        material: 'Polyester chống thấm',
        waterproof: true,
        usbPort: false
      }
    };
  }

  loadProducts(): void {
    this.loading = true;
    this.errorMessage = '';

    this.adminService
      .getProducts({
        search: this.search,
        category: this.selectedCategory,
        brand: this.selectedBrand,
        stockStatus: this.stockStatus,
        page: this.page,
        limit: this.limit
      })
      .subscribe({
        next: (res) => {
          this.products = res.products || [];
          this.total = res.pagination?.total || 0;
          this.totalPages = res.pagination?.totalPages || 1;
          this.categories = res.filters?.categories || [];
          this.brands = res.filters?.brands || [];
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.errorMessage = err?.error?.message || 'Không thể tải danh sách sản phẩm!';
          this.loading = false;
          this.cdr.detectChanges();
        }
      });
  }

  onFilterChange(): void {
    this.page = 1;
    this.loadProducts();
  }

  changePage(newPage: number): void {
    if (newPage < 1 || newPage > this.totalPages) return;
    this.page = newPage;
    this.loadProducts();
  }
  previewUrl: string | null = null;

  openCreateForm(): void {
    this.editingId = null;
    this.previewUrl = null;
    this.form = this.createEmptyForm();
    this.showForm = true;
  }

  openEditForm(p: AdminProduct): void {
    this.editingId = p._id || null;
    this.previewUrl = null;
    this.form = {
      ...p,
      category: typeof p.category === 'object' ? (p.category as any)?.name || '' : p.category || '',
      image: p.images?.[0] || p.image || '',
      specs: {
        capacityL: p.specs?.capacityL ?? 20,
        laptopSize: p.specs?.laptopSize ?? '',
        material: p.specs?.material ?? '',
        waterproof: p.specs?.waterproof ?? false,
        usbPort: p.specs?.usbPort ?? false
      }
    };
    this.showForm = true;
  }

  cancelForm(): void {
    this.showForm = false;
    this.editingId = null;
    this.previewUrl = null;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    // Hiển thị ảnh xem trước ngay lập tức từ máy tính
    this.previewUrl = URL.createObjectURL(file);
    this.uploadingImage = true;
    this.cdr.detectChanges();

    this.adminService.uploadImage(file).subscribe({
      next: (res) => {
        this.form.image = res.imageUrl;
        this.uploadingImage = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        alert(err?.error?.message || 'Lỗi upload ảnh!');
        this.uploadingImage = false;
        this.previewUrl = null;
        this.cdr.detectChanges();
      }
    });
  }

    saveProduct(): void {
    if (!this.form.name.trim()) {
      alert('Vui lòng nhập tên sản phẩm!');
      return;
    }

    const payload: AdminProduct = {
      ...this.form,
      images: this.form.image?.trim() ? [this.form.image.trim()] : (this.form.images || [])
    };

    const req$ = this.editingId
      ? this.adminService.updateProduct(this.editingId, payload)
      : this.adminService.createProduct(payload);

    req$.subscribe({
      next: () => {
        this.showForm = false;
        this.editingId = null;
        this.loadProducts();
      },
      error: (err) => {
        alert(err?.error?.message || 'Lỗi lưu sản phẩm!');
      }
    });
  }

  deleteProduct(p: AdminProduct): void {
    if (!p._id) return;
    if (!confirm(`Bạn có chắc muốn xóa "${p.name}"?`)) return;

    this.adminService.deleteProduct(p._id).subscribe({
      next: () => this.loadProducts(),
      error: (err) => alert(err?.error?.message || 'Lỗi xóa sản phẩm!')
    });
  }

  // Hỗ trợ hiển thị category/brand nếu DB cũ lưu string hoặc object { name }
  getLabel(val: any): string {
    if (!val) return '-';
    return typeof val === 'object' ? val.name || '-' : String(val);
  }
}