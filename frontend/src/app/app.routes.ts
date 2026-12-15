import { Routes } from '@angular/router';
import { ClientLayout } from './layouts/client-layout/client-layout';
import { Home } from './features/client/home/home';
import { ProductDetail } from './features/client/product-detail/product-detail';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { ForgotPassword } from './features/auth/forgot-password/forgot-password';
import { Profile } from './features/client/profile/profile';
import { authGuard } from './core/middleware/auth.middleware';


export const routes: Routes = [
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
      { path: 'cart',loadComponent: () => import('./features/client/cart/cart').then((m) => m.CartComponent)},
    ],
  },
];
