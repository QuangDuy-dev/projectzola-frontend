import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { LoadingState } from '../../components/common/LoadingState';

// Feature Pages (Eager core routes)
import { LoginPage } from '../../features/auth/LoginPage';
import { RegisterPage } from '../../features/auth/RegisterPage';
import { SocialFeedPage } from '../../features/feed/SocialFeedPage';
import { ShoppingHomePage } from '../../features/shopping/ShoppingHomePage';
import { ProductDetailPage } from '../../features/shopping/ProductDetailPage';
import { ShopDetailPage } from '../../features/shopping/ShopDetailPage';
import { CartPage } from '../../features/cart/CartPage';
import { BuyerOrdersPage } from '../../features/orders/BuyerOrdersPage';
import { JoinByInvitePage } from '../../features/chat/JoinByInvitePage';
import { NotificationsPage } from '../../features/notifications/NotificationsPage';

// Lazy-loaded heavy routes
const ShortsFeedPage = lazy(() => import('../../features/shorts/ShortsFeedPage').then((m) => ({ default: m.ShortsFeedPage })));
const ChatPage = lazy(() => import('../../features/chat/ChatPage').then((m) => ({ default: m.ChatPage })));
const AssistantPage = lazy(() => import('../../features/chatbot/AssistantPage').then((m) => ({ default: m.AssistantPage })));
const ProfilePage = lazy(() => import('../../features/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const ShopOwnerDashboardPage = lazy(() => import('../../features/shop-owner/ShopOwnerDashboardPage').then((m) => ({ default: m.ShopOwnerDashboardPage })));
const ShipperDashboardPage = lazy(() => import('../../features/shipper/ShipperDashboardPage').then((m) => ({ default: m.ShipperDashboardPage })));
const AdminDashboardPage = lazy(() => import('../../features/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const SearchPage = lazy(() => import('../../features/search/SearchPage').then((m) => ({ default: m.SearchPage })));

export const AppRouter: React.FC = () => {
  return (
    <Suspense fallback={<LoadingState />}>
      <Routes>
      {/* Public Auth Routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Protected Routes inside Main Layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Navigate to="/feed" replace />} />
          <Route path="/feed" element={<SocialFeedPage />} />
          <Route path="/shorts" element={<ShortsFeedPage />} />
          <Route path="/shop" element={<ShoppingHomePage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/shops/:id" element={<ShopDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<BuyerOrdersPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/chat/invite/:code" element={<JoinByInvitePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/profile/:userId" element={<ProfilePage />} />
          <Route path="/users/:userId" element={<ProfilePage />} />
          <Route path="/search" element={<SearchPage />} />

          {/* Role-Protected Routes */}
          <Route element={<RoleRoute allowedRoles={['ShopOwner', 'Admin']} />}>
            <Route path="/shop-owner" element={<ShopOwnerDashboardPage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={['Shipper']} />}>
            <Route path="/shipper" element={<ShipperDashboardPage />} />
          </Route>

          <Route element={<RoleRoute allowedRoles={['Admin']} />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Route>
      </Route>

      {/* Catch-all route */}
      <Route path="*" element={<Navigate to="/feed" replace />} />
    </Routes>
    </Suspense>
  );
};
