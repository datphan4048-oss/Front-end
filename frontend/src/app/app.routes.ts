import { Routes } from '@angular/router';
import { ClientLayout } from './layouts/client-layout/client-layout';
import { Home } from './features/client/home/home';
import { ProductDetail } from './features/client/product-detail/product-detail';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { ForgotPassword } from './features/auth/forgot-password/forgot-password';
import { Profile } from './features/client/profile/profile';
import { authGuard, roleGuard } from './core/middleware/auth.middleware';

export const routes: Routes = [
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard(['admin', 'staff'])],
    loadComponent: () =>
      import('./layouts/admin-layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./layouts/admin-layout/dashboard/dashboard').then((m) => m.AdminDashboard),
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./layouts/admin-layout/products/product').then((m) => m.AdminProducts),
      },
      {
        path: 'orders',
        loadComponent: () =>
          import('./layouts/admin-layout/orders/orders').then((m) => m.AdminOrders),
      },
      {
        path: 'users',
        canActivate: [roleGuard(['admin'])],
        loadComponent: () =>
          import('./layouts/admin-layout/users/users').then((m) => m.AdminUsers),
      },
    ],
  },
  {
    path: '',
    component: ClientLayout,
    children: [
      { path: '', component: Home },
      { path: 'product/:id', component: ProductDetail },
      { path: 'login', component: Login },
      { path: 'register', component: Register },
      { path: 'forgot-password', component: ForgotPassword },
      { path: 'profile', component: Profile, canActivate: [authGuard] },
      {
        path: 'cart',
        loadComponent: () => import('./features/client/cart/cart').then((m) => m.CartComponent),
      },
      {
        path: 'checkout',
        loadComponent: () =>
          import('./features/client/checkout/checkout').then((m) => m.CheckoutComponent),
      },
      {
        path: 'payment-qr/:id',
        loadComponent: () =>
          import('./features/client/payment-qr/payment-qr').then((m) => m.PaymentQrComponent),
      },
      {
        path: 'orders',loadComponent: () =>import('./features/client/orders/orders').then((m) => m.OrdersComponent),canActivate: [authGuard],
      },
    ],
  },
];
