import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  DollarSign,
  Edit3,
  Image as ImageIcon,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { getProductImageSrc, shopOwnerApi } from './shopOwnerApi';
import { useAuth } from '../../hooks/useAuth';
import type { OrderStatus, ProductDto, ProductImageDto } from '../../types';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { formatCurrencyVnd, formatDateTime } from '../../utils/formatters';

type StockFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';
type OrderFilter = 'all' | OrderStatus;

const ORDER_STATUS_PILLS: { value: OrderFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'Pending', label: 'Chờ xác nhận' },
  { value: 'Confirmed', label: 'Đã xác nhận' },
  { value: 'Preparing', label: 'Đang chuẩn bị' },
  { value: 'WaitingForPickup', label: 'Chờ lấy hàng' },
  { value: 'Shipping', label: 'Đang giao' },
  { value: 'Delivered', label: 'Đã giao' },
  { value: 'Cancelled', label: 'Đã hủy' },
];

const selectStyle: React.CSSProperties = {
  padding: '0.55rem 0.875rem',
  borderRadius: '12px',
  border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
  backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
  color: 'var(--text-primary, var(--color-text, #111827))',
  fontSize: '0.875rem',
  outline: 'none',
  transition: 'border-color 180ms cubic-bezier(0.22, 1, 0.36, 1)',
};

const softCardStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
  border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
  borderRadius: '18px',
  boxShadow: 'var(--shadow-card, 0 6px 20px rgba(0, 0, 0, 0.05), 0 1px 4px rgba(0, 0, 0, 0.03))',
  transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms cubic-bezier(0.22, 1, 0.36, 1)',
};

const softInputStyle: React.CSSProperties = {
  width: '100%',
  padding: '0.55rem 0.875rem 0.55rem 2.35rem',
  borderRadius: '12px',
  border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
  backgroundColor: 'var(--bg-surface-alt, var(--color-surface-hover, #F2F3F0))',
  color: 'var(--text-primary, var(--color-text, #111827))',
  fontSize: '0.875rem',
  outline: 'none',
};

export const ShopOwnerDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'revenue'>('orders');

  // Create shop modal state (when ShopOwner has no shop yet)
  const [isCreateShopOpen, setIsCreateShopOpen] = useState(false);
  const [newShopName, setNewShopName] = useState('');
  const [newShopDescription, setNewShopDescription] = useState('');
  const [createShopError, setCreateShopError] = useState<string | null>(null);

  const createShopMutation = useMutation({
    mutationFn: shopOwnerApi.createShop,
    onSuccess: () => {
      setIsCreateShopOpen(false);
      setNewShopName('');
      setNewShopDescription('');
      setCreateShopError(null);
      queryClient.invalidateQueries({ queryKey: ['shops', 'all'] });
      showFeedback('success', 'Đã tạo cửa hàng mới thành công!');
    },
    onError: (err: Error) => {
      setCreateShopError(err.message || 'Không thể tạo cửa hàng. Vui lòng thử lại.');
    },
  });

  const handleCreateShopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newShopName.trim();
    if (!cleanName) {
      setCreateShopError('Vui lòng nhập tên cửa hàng.');
      return;
    }
    setCreateShopError(null);
    createShopMutation.mutate({
      name: cleanName,
      description: newShopDescription.trim() || undefined,
    });
  };

  // Feedback banner
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  // Orders search & filter
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderFilter>('all');

  // Products search & filters
  const [productSearch, setProductSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');

  // Revenue date filters (default last 30 days)
  const [revenueFrom, setRevenueFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [revenueTo, setRevenueTo] = useState(() => new Date().toISOString().slice(0, 10));

  // Queries
  const { data: shopsData, isLoading: isShopsLoading } = useQuery({
    queryKey: ['shops', 'all'],
    queryFn: () => shopOwnerApi.getAllShops({ page: 1, pageSize: 50 }),
  });

  const myShop = shopsData?.items.find((s) => s.ownerId === user?.id);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: shopOwnerApi.getCategories,
  });

  const { data: shopOrders, isLoading: isOrdersLoading } = useQuery({
    queryKey: ['shop', 'orders'],
    queryFn: () => shopOwnerApi.getShopOrders(undefined, { page: 1, pageSize: 100 }),
  });

  const { data: shopProducts, isLoading: isProductsLoading, refetch: refetchProducts } = useQuery({
    queryKey: ['shop', myShop?.id, 'products'],
    queryFn: () => (myShop ? shopOwnerApi.getShopProducts(myShop.id, { page: 1, pageSize: 100 }) : Promise.reject('No shop')),
    enabled: !!myShop,
  });

  const { data: revenueData, isLoading: isRevenueLoading, refetch: refetchRevenue } = useQuery({
    queryKey: ['shop', 'revenue', revenueFrom, revenueTo],
    queryFn: () => shopOwnerApi.getShopRevenue(new Date(revenueFrom).toISOString(), new Date(revenueTo).toISOString()),
    enabled: activeTab === 'revenue',
  });

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    const items = shopOrders?.items ?? [];
    const q = orderSearch.trim().toLowerCase();
    return items.filter((order) => {
      if (orderStatusFilter !== 'all' && order.status !== orderStatusFilter) return false;
      if (!q) return true;
      const code = order.id.toLowerCase();
      const shortCode = order.id.slice(0, 8).toLowerCase();
      const buyer = (order.buyerName || '').toLowerCase();
      return code.includes(q) || shortCode.includes(q) || buyer.includes(q);
    });
  }, [shopOrders, orderSearch, orderStatusFilter]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    const items = shopProducts?.items ?? [];
    const q = productSearch.trim().toLowerCase();
    return items.filter((prod) => {
      if (q) {
        const nameMatch = prod.name.toLowerCase().includes(q);
        const skuMatch = (prod.sku || '').toLowerCase().includes(q);
        if (!nameMatch && !skuMatch) return false;
      }
      if (categoryFilter !== 'all' && prod.categoryId !== categoryFilter) {
        return false;
      }
      if (stockFilter === 'in_stock' && prod.stock <= 10) return false;
      if (stockFilter === 'low_stock' && (prod.stock <= 0 || prod.stock > 10)) return false;
      if (stockFilter === 'out_of_stock' && prod.stock > 0) return false;
      return true;
    });
  }, [shopProducts, productSearch, categoryFilter, stockFilter]);

  // Order State Transition Mutations
  const confirmMutation = useMutation({
    mutationFn: (id: string) => shopOwnerApi.confirmOrder(id),
    onSuccess: () => {
      showFeedback('success', 'Đã xác nhận đơn hàng.');
      queryClient.invalidateQueries({ queryKey: ['shop', 'orders'] });
    },
    onError: (err: Error) => showFeedback('error', err.message || 'Lỗi xác nhận đơn hàng.'),
  });

  const prepareMutation = useMutation({
    mutationFn: (id: string) => shopOwnerApi.prepareOrder(id),
    onSuccess: () => {
      showFeedback('success', 'Đã chuyển đơn hàng sang trạng thái Đang chuẩn bị.');
      queryClient.invalidateQueries({ queryKey: ['shop', 'orders'] });
    },
    onError: (err: Error) => showFeedback('error', err.message || 'Lỗi cập nhật trạng thái đơn.'),
  });

  const readyMutation = useMutation({
    mutationFn: (id: string) => shopOwnerApi.readyOrder(id),
    onSuccess: () => {
      showFeedback('success', 'Đơn hàng đã sẵn sàng chờ Shipper lấy.');
      queryClient.invalidateQueries({ queryKey: ['shop', 'orders'] });
    },
    onError: (err: Error) => showFeedback('error', err.message || 'Lỗi cập nhật trạng thái đơn.'),
  });

  // Create Product Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [newProductName, setNewProductName] = useState('');
  const [newProductDesc, setNewProductDesc] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('50000');
  const [newProductStock, setNewProductStock] = useState('20');
  const [newProductSku, setNewProductSku] = useState('');
  const [newProductCategoryId, setNewProductCategoryId] = useState('');
  const [isCreatingProduct, setIsCreatingProduct] = useState(false);

  // Edit Product Modal State
  const [editingProduct, setEditingProduct] = useState<ProductDto | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');
  const [editSku, setEditSku] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);
  const [editImages, setEditImages] = useState<ProductImageDto[]>([]);
  const [editNewImageFile, setEditNewImageFile] = useState<File | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isUploadingEditImage, setIsUploadingEditImage] = useState(false);
  const [deletingImageId, setDeletingImageId] = useState<string | null>(null);

  // Delete Product Confirmation Modal State
  const [deletingProduct, setDeletingProduct] = useState<ProductDto | null>(null);
  const [isDeletingProduct, setIsDeletingProduct] = useState(false);

  // Quick Add Product Image Modal State
  const [selectedProductForImage, setSelectedProductForImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const openEditModal = (prod: ProductDto) => {
    setEditingProduct(prod);
    setEditName(prod.name);
    setEditDesc(prod.description || '');
    setEditPrice(String(prod.price));
    setEditStock(String(prod.stock));
    setEditSku(prod.sku || '');
    setEditCategoryId(prod.categoryId || '');
    setEditIsActive(prod.isActive ?? true);
    setEditImages(prod.images || []);
    setEditNewImageFile(null);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myShop) {
      showFeedback('error', 'Không tìm thấy cửa hàng để thêm sản phẩm.');
      return;
    }

    setIsCreatingProduct(true);
    try {
      await shopOwnerApi.createProduct(myShop.id, {
        name: newProductName.trim(),
        description: newProductDesc.trim() || undefined,
        price: parseFloat(newProductPrice),
        stock: parseInt(newProductStock, 10),
        sku: newProductSku.trim() || undefined,
        categoryId: newProductCategoryId || undefined,
      });
      showFeedback('success', 'Tạo sản phẩm mới thành công!');
      setIsProductModalOpen(false);
      setNewProductName('');
      setNewProductDesc('');
      setNewProductPrice('50000');
      setNewProductStock('20');
      setNewProductSku('');
      setNewProductCategoryId('');
      refetchProducts();
    } catch (err: any) {
      showFeedback('error', err.message || 'Lỗi tạo sản phẩm.');
    } finally {
      setIsCreatingProduct(false);
    }
  };

  const handleSaveEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    setIsSavingEdit(true);
    try {
      await shopOwnerApi.updateProduct(editingProduct.id, {
        name: editName.trim(),
        description: editDesc.trim(),
        price: parseFloat(editPrice),
        stock: parseInt(editStock, 10),
        sku: editSku.trim() || undefined,
        categoryId: editCategoryId || null,
        isActive: editIsActive,
      });
      showFeedback('success', `Đã cập nhật sản phẩm "${editName.trim()}".`);
      setEditingProduct(null);
      refetchProducts();
    } catch (err: any) {
      showFeedback('error', err.message || 'Lỗi cập nhật sản phẩm.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteExistingImage = async (imageId: string) => {
    if (!editingProduct) return;
    setDeletingImageId(imageId);
    try {
      await shopOwnerApi.deleteProductImage(editingProduct.id, imageId);
      setEditImages((prev) => prev.filter((img) => img.id !== imageId));
      showFeedback('success', 'Đã xóa ảnh sản phẩm.');
      refetchProducts();
    } catch (err: any) {
      showFeedback('error', err.message || 'Không thể xóa ảnh sản phẩm.');
    } finally {
      setDeletingImageId(null);
    }
  };

  const handleUploadImageInEdit = async () => {
    if (!editingProduct || !editNewImageFile) return;
    setIsUploadingEditImage(true);
    try {
      const uploaded = await shopOwnerApi.addProductImage(editingProduct.id, editNewImageFile);
      setEditImages((prev) => [...prev, uploaded]);
      setEditNewImageFile(null);
      showFeedback('success', 'Đã tải thêm ảnh mới cho sản phẩm.');
      refetchProducts();
    } catch (err: any) {
      showFeedback('error', err.message || 'Lỗi tải ảnh sản phẩm.');
    } finally {
      setIsUploadingEditImage(false);
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!deletingProduct) return;
    setIsDeletingProduct(true);
    try {
      await shopOwnerApi.deleteProduct(deletingProduct.id);
      showFeedback('success', `Đã xóa sản phẩm "${deletingProduct.name}".`);
      setDeletingProduct(null);
      refetchProducts();
    } catch (err: any) {
      showFeedback('error', err.message || 'Lỗi xóa sản phẩm.');
    } finally {
      setIsDeletingProduct(false);
    }
  };

  const handleUploadImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductForImage || !imageFile) return;

    setIsUploadingImage(true);
    try {
      await shopOwnerApi.addProductImage(selectedProductForImage, imageFile);
      showFeedback('success', 'Tải ảnh sản phẩm thành công!');
      setSelectedProductForImage(null);
      setImageFile(null);
      refetchProducts();
    } catch (err: any) {
      showFeedback('error', err.message || 'Lỗi tải ảnh.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const renderStockBadge = (stock: number) => {
    if (stock <= 0) return <Badge variant="danger">Hết hàng (0)</Badge>;
    if (stock <= 10) return <Badge variant="warning">Sắp hết ({stock})</Badge>;
    return <Badge variant="success">Còn hàng ({stock})</Badge>;
  };

  // Soft UI KPI & Chart Metrics derived from real shopOrders & shopProducts
  const dashboardMetrics = useMemo(() => {
    const orders = shopOrders?.items ?? [];
    const products = shopProducts?.items ?? [];

    const deliveredOrders = orders.filter((o) => o.status === 'Delivered');
    const pendingActionOrders = orders.filter((o) =>
      ['Pending', 'Confirmed', 'Preparing'].includes(o.status)
    );
    const shippingOrders = orders.filter((o) =>
      ['WaitingForPickup', 'Shipping'].includes(o.status)
    );
    const cancelledOrders = orders.filter((o) => o.status === 'Cancelled');

    const totalRevenueFromOrders = deliveredOrders.reduce((acc, o) => acc + (o.totalPrice || 0), 0);
    const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 10).length;
    const outOfStockCount = products.filter((p) => p.stock <= 0).length;
    const activeProductsCount = products.filter((p) => p.isActive !== false).length;

    // Group last 7 days revenue/orders for visual Bar/Area chart
    const dayMap = new Map<string, { label: string; revenue: number; count: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = `${d.getDate()}/${d.getMonth() + 1}`;
      dayMap.set(key, { label, revenue: 0, count: 0 });
    }
    orders.forEach((o) => {
      if (o.status === 'Cancelled') return;
      const key = (o.createdAt || '').slice(0, 10);
      const entry = dayMap.get(key);
      if (entry) {
        entry.revenue += o.totalPrice || 0;
        entry.count += 1;
      }
    });
    const chartSeries = Array.from(dayMap.values());
    const maxChartRev = Math.max(...chartSeries.map((c) => c.revenue), 1);

    const totalCount = Math.max(orders.length, 1);
    const statusMix = [
      {
        label: 'Hoàn thành',
        count: deliveredOrders.length,
        pct: Math.round((deliveredOrders.length / totalCount) * 100),
        color: '#16A34A',
      },
      {
        label: 'Đang xử lý',
        count: pendingActionOrders.length,
        pct: Math.round((pendingActionOrders.length / totalCount) * 100),
        color: '#141B29',
      },
      {
        label: 'Đang giao',
        count: shippingOrders.length,
        pct: Math.round((shippingOrders.length / totalCount) * 100),
        color: '#0284C7',
      },
      {
        label: 'Đã hủy',
        count: cancelledOrders.length,
        pct: Math.round((cancelledOrders.length / totalCount) * 100),
        color: '#DC2626',
      },
    ];

    return {
      totalOrders: orders.length,
      deliveredCount: deliveredOrders.length,
      pendingActionCount: pendingActionOrders.length,
      totalRevenueFromOrders,
      totalProducts: products.length,
      activeProductsCount,
      lowStockCount,
      outOfStockCount,
      chartSeries,
      maxChartRev,
      statusMix,
    };
  }, [shopOrders, shopProducts]);

  if (isShopsLoading) {
    return <LoadingState message="Đang tải thông tin cửa hàng..." />;
  }

  if (!myShop) {
    const isAdmin = user?.role === 'Admin';
    return (
      <div style={{ maxWidth: '720px', margin: '2rem auto' }}>
        <EmptyState
          icon={<Store size={48} />}
          title={isAdmin ? 'Tài khoản Admin không sở hữu cửa hàng riêng' : 'Bạn chưa có cửa hàng nào'}
          description={
            isAdmin
              ? 'Để quản lý tất cả cửa hàng, đơn hàng, sản phẩm và doanh thu toàn sàn, vui lòng truy cập Admin Dashboard.'
              : 'Hãy tạo cửa hàng đầu tiên của bạn để bắt đầu đăng sản phẩm và quản lý đơn hàng.'
          }
          action={
            isAdmin ? (
              <Button variant="primary" onClick={() => navigate('/admin')}>
                Đi tới Admin Dashboard
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => {
                  setNewShopName(user?.displayName ? `Shop của ${user.displayName}` : '');
                  setCreateShopError(null);
                  setIsCreateShopOpen(true);
                }}
              >
                <Plus size={16} /> Tạo cửa hàng mới
              </Button>
            )
          }
        />

        <Modal
          isOpen={isCreateShopOpen}
          onClose={() => setIsCreateShopOpen(false)}
          title="Tạo cửa hàng mới"
        >
          <form onSubmit={handleCreateShopSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {createShopError && (
              <div
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--color-danger-bg)',
                  color: 'var(--color-danger)',
                  fontSize: '0.875rem',
                }}
              >
                {createShopError}
              </div>
            )}
            <Input
              label="Tên cửa hàng"
              value={newShopName}
              onChange={(e) => setNewShopName(e.target.value)}
              placeholder="Ví dụ: Cửa hàng Thời Trang"
              required
            />
            <Textarea
              label="Mô tả cửa hàng (tùy chọn)"
              value={newShopDescription}
              onChange={(e) => setNewShopDescription(e.target.value)}
              placeholder="Giới thiệu ngắn gọn về cửa hàng và sản phẩm của bạn..."
              rows={3}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
              <Button type="button" variant="outline" onClick={() => setIsCreateShopOpen(false)}>
                Hủy
              </Button>
              <Button type="submit" variant="primary" isLoading={createShopMutation.isPending}>
                <Plus size={16} /> Tạo cửa hàng
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>
      {/* Soft UI Top Header */}
      <div
        style={{
          ...softCardStyle,
          padding: '1.25rem 1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '14px',
              backgroundColor: 'var(--accent-primary, #141B29)',
              color: 'var(--accent-primary-text, #FFFFFF)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Store size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.375rem', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-primary, #111827)', margin: 0 }}>
                {myShop.name}
              </h2>
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  padding: '0.2rem 0.6rem',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(22, 163, 74, 0.12)',
                  color: '#16A34A',
                }}
              >
                Shop Owner
              </span>
            </div>
            <p style={{ color: 'var(--text-muted, #6B7280)', fontSize: '0.8125rem', margin: '0.15rem 0 0' }}>
              Quản lý đơn hàng, kho sản phẩm & theo dõi hiệu suất kinh doanh
            </p>
          </div>
        </div>

        {/* Pill Tab Switcher + Quick Add CTA */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'inline-flex',
              padding: '0.25rem',
              borderRadius: '999px',
              backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
              border: '1px solid var(--border-subtle, #DCDFD9)',
              gap: '0.25rem',
            }}
          >
            {[
              { id: 'orders' as const, label: `Đơn hàng (${shopOrders?.items.length ?? 0})`, icon: <Package size={15} /> },
              { id: 'products' as const, label: `Sản phẩm (${shopProducts?.items.length ?? 0})`, icon: <ShoppingBag size={15} /> },
              { id: 'revenue' as const, label: 'Doanh thu', icon: <BarChart3 size={15} /> },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.45rem 0.95rem',
                    borderRadius: '999px',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer',
                    backgroundColor: active ? 'var(--accent-primary, #141B29)' : 'transparent',
                    color: active ? 'var(--accent-primary-text, #FFFFFF)' : 'var(--text-muted, #6B7280)',
                    transition: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              );
            })}
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsProductModalOpen(true)}
            style={{ borderRadius: '999px', padding: '0.5rem 1rem' }}
          >
            <Plus size={16} /> Thêm sản phẩm
          </Button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          style={{
            padding: '0.875rem 1.25rem',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            backgroundColor: feedback.type === 'success' ? 'rgba(22, 163, 74, 0.1)' : 'rgba(220, 38, 38, 0.1)',
            color: feedback.type === 'success' ? '#16A34A' : '#DC2626',
            border: `1px solid ${feedback.type === 'success' ? 'rgba(22, 163, 74, 0.25)' : 'rgba(220, 38, 38, 0.25)'}`,
            fontSize: '0.875rem',
            fontWeight: 600,
          }}
        >
          <span>{feedback.message}</span>
          <button onClick={() => setFeedback(null)} style={{ color: 'inherit', display: 'flex', background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* 4-Column KPI Row (Reference Reel Style) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem' }}>
        <div style={{ ...softCardStyle, padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-muted, #6B7280)' }}>Doanh thu đã giao</span>
            <span style={{ width: '32px', height: '32px', borderRadius: '10px', backgroundColor: 'rgba(22, 163, 74, 0.12)', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DollarSign size={16} />
            </span>
          </div>
          <div style={{ fontSize: '1.625rem', fontWeight: 700, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary, #111827)' }}>
            {formatCurrencyVnd(revenueData?.totalRevenue ?? dashboardMetrics.totalRevenueFromOrders)}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.5rem', fontSize: '0.75rem', color: '#16A34A', fontWeight: 600 }}>
            <ArrowUpRight size={14} /> {dashboardMetrics.deliveredCount} đơn giao thành công
          </div>
        </div>

        <div style={{ ...softCardStyle, padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-muted, #6B7280)' }}>Tổng đơn hàng</span>
            <span style={{ width: '32px', height: '32px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-alt, #F2F3F0)', color: 'var(--text-primary, #111827)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Package size={16} />
            </span>
          </div>
          <div style={{ fontSize: '1.625rem', fontWeight: 700, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary, #111827)' }}>
            {dashboardMetrics.totalOrders}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.5rem', fontSize: '0.75rem', color: dashboardMetrics.pendingActionCount > 0 ? '#D97706' : 'var(--text-muted, #6B7280)', fontWeight: 600 }}>
            <Clock size={14} /> {dashboardMetrics.pendingActionCount} đơn cần xử lý ngay
          </div>
        </div>

        <div style={{ ...softCardStyle, padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-muted, #6B7280)' }}>Sản phẩm đang bán</span>
            <span style={{ width: '32px', height: '32px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-alt, #F2F3F0)', color: 'var(--text-primary, #111827)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShoppingBag size={16} />
            </span>
          </div>
          <div style={{ fontSize: '1.625rem', fontWeight: 700, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary, #111827)' }}>
            {dashboardMetrics.activeProductsCount}
            <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-muted, #6B7280)', marginLeft: '0.25rem' }}>
              / {dashboardMetrics.totalProducts}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.5rem', fontSize: '0.75rem', color: dashboardMetrics.outOfStockCount > 0 ? '#DC2626' : '#16A34A', fontWeight: 600 }}>
            {dashboardMetrics.outOfStockCount > 0
              ? `${dashboardMetrics.outOfStockCount} hết hàng • ${dashboardMetrics.lowStockCount} sắp hết`
              : `${dashboardMetrics.lowStockCount} sản phẩm sắp hết kho`}
          </div>
        </div>

        <div style={{ ...softCardStyle, padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-muted, #6B7280)' }}>Tỷ lệ hoàn thành</span>
            <span style={{ width: '32px', height: '32px', borderRadius: '10px', backgroundColor: 'rgba(22, 163, 74, 0.12)', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={16} />
            </span>
          </div>
          <div style={{ fontSize: '1.625rem', fontWeight: 700, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary, #111827)' }}>
            {dashboardMetrics.totalOrders > 0
              ? `${Math.round((dashboardMetrics.deliveredCount / dashboardMetrics.totalOrders) * 100)}%`
              : '0%'}
          </div>
          <div style={{ marginTop: '0.6rem', height: '6px', borderRadius: '999px', backgroundColor: 'var(--bg-surface-alt, #F2F3F0)', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${dashboardMetrics.totalOrders > 0 ? Math.round((dashboardMetrics.deliveredCount / dashboardMetrics.totalOrders) * 100) : 0}%`,
                backgroundColor: '#16A34A',
                borderRadius: '999px',
                transition: 'width 320ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </div>
        </div>
      </div>

      {/* TAB 1: ORDERS WORKFLOW */}
      {activeTab === 'orders' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Search & Status Filter Pills */}
          <div style={{ ...softCardStyle, padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={16}
                style={{
                  position: 'absolute',
                  left: '0.875rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted, #6B7280)',
                }}
              />
              <input
                type="text"
                placeholder="Tìm theo mã đơn (#...) hoặc tên người mua..."
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                style={softInputStyle}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {ORDER_STATUS_PILLS.map((pill) => {
                const isActive = orderStatusFilter === pill.value;
                return (
                  <button
                    key={pill.value}
                    type="button"
                    onClick={() => setOrderStatusFilter(pill.value)}
                    style={{
                      padding: '0.375rem 0.875rem',
                      borderRadius: '999px',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      border: isActive
                        ? '1px solid var(--accent-primary, #141B29)'
                        : '1px solid var(--border-subtle, #DCDFD9)',
                      backgroundColor: isActive
                        ? 'var(--accent-primary, #141B29)'
                        : 'var(--bg-card, #FFFFFF)',
                      color: isActive
                        ? 'var(--accent-primary-text, #FFFFFF)'
                        : 'var(--text-muted, #6B7280)',
                      cursor: 'pointer',
                      transition: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          {isOrdersLoading && <LoadingState message="Đang tải đơn hàng..." />}

          {!isOrdersLoading && filteredOrders.length === 0 && (
            <EmptyState
              title="Không tìm thấy đơn hàng phù hợp"
              message={
                shopOrders?.items.length
                  ? 'Hãy thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái.'
                  : 'Các đơn hàng mới khi khách checkout sẽ hiển thị tại đây.'
              }
            />
          )}

          {!isOrdersLoading && filteredOrders.length > 0 && (
            <div style={{ ...softCardStyle, overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: 'var(--bg-surface-alt, #F2F3F0)', borderBottom: '1px solid var(--border-subtle, #DCDFD9)' }}>
                      <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: 'var(--text-muted, #6B7280)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Mã đơn & Khách</th>
                      <th style={{ padding: '0.875rem 1rem', fontWeight: 600, color: 'var(--text-muted, #6B7280)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Sản phẩm</th>
                      <th style={{ padding: '0.875rem 1rem', fontWeight: 600, color: 'var(--text-muted, #6B7280)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Tổng tiền</th>
                      <th style={{ padding: '0.875rem 1rem', fontWeight: 600, color: 'var(--text-muted, #6B7280)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Trạng thái</th>
                      <th style={{ padding: '0.875rem 1.25rem', fontWeight: 600, color: 'var(--text-muted, #6B7280)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em', textAlign: 'right' }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        style={{
                          borderBottom: '1px solid var(--border-subtle, #DCDFD9)',
                          transition: 'background-color 160ms ease',
                        }}
                      >
                        <td style={{ padding: '1rem 1.25rem', verticalAlign: 'top', minWidth: '210px' }}>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary, #111827)', fontVariantNumeric: 'tabular-nums' }}>
                            #{order.id.slice(0, 8)}
                          </div>
                          <div style={{ fontWeight: 600, marginTop: '0.2rem' }}>{order.buyerName}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)', marginTop: '0.15rem' }}>
                            {order.shippingAddress}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)' }}>
                            {formatDateTime(order.createdAt)}
                          </div>
                        </td>
                        <td style={{ padding: '1rem', verticalAlign: 'top', minWidth: '220px' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            {order.items.map((it) => (
                              <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', fontSize: '0.8125rem' }}>
                                <span style={{ color: 'var(--text-primary, #111827)' }}>
                                  {it.productNameSnapshot} <strong style={{ color: 'var(--text-muted, #6B7280)' }}>×{it.quantity}</strong>
                                </span>
                                <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--text-muted, #6B7280)' }}>
                                  {formatCurrencyVnd(it.subtotal)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td style={{ padding: '1rem', verticalAlign: 'top', whiteSpace: 'nowrap', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary, #111827)' }}>
                          {formatCurrencyVnd(order.totalPrice)}
                        </td>
                        <td style={{ padding: '1rem', verticalAlign: 'top' }}>
                          <OrderStatusBadge status={order.status} />
                        </td>
                        <td style={{ padding: '1rem 1.25rem', verticalAlign: 'top', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {order.status === 'Pending' && (
                            <Button
                              variant="primary"
                              size="sm"
                              isLoading={confirmMutation.isPending}
                              onClick={() => confirmMutation.mutate(order.id)}
                              style={{ borderRadius: '999px' }}
                            >
                              <Check size={14} /> Xác nhận
                            </Button>
                          )}

                          {order.status === 'Confirmed' && (
                            <Button
                              variant="primary"
                              size="sm"
                              isLoading={prepareMutation.isPending}
                              onClick={() => prepareMutation.mutate(order.id)}
                              style={{ borderRadius: '999px' }}
                            >
                              <Package size={14} /> Chuẩn bị hàng
                            </Button>
                          )}

                          {order.status === 'Preparing' && (
                            <Button
                              variant="primary"
                              size="sm"
                              isLoading={readyMutation.isPending}
                              onClick={() => readyMutation.mutate(order.id)}
                              style={{ borderRadius: '999px' }}
                            >
                              <CheckCircle2 size={14} /> Sẵn sàng giao
                            </Button>
                          )}

                          {order.status === 'WaitingForPickup' && (
                            <span style={{ fontSize: '0.75rem', color: '#D97706', fontWeight: 600 }}>
                              Đợi Shipper lấy...
                            </span>
                          )}

                          {order.status === 'Shipping' && (
                            <span style={{ fontSize: '0.75rem', color: '#0284C7', fontWeight: 600 }}>
                              {order.shipperName || 'Shipper'} đang giao
                            </span>
                          )}

                          {order.status === 'Delivered' && (
                            <span style={{ fontSize: '0.75rem', color: '#16A34A', fontWeight: 600 }}>
                              Đã giao {formatDateTime(order.deliveredAt)}
                            </span>
                          )}

                          {order.status === 'Cancelled' && (
                            <span style={{ fontSize: '0.75rem', color: '#DC2626', fontWeight: 600 }}>
                              Đã hủy
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PRODUCTS MANAGEMENT */}
      {activeTab === 'products' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0 }}>Danh mục sản phẩm của Shop</h3>
            <Button variant="primary" size="sm" onClick={() => setIsProductModalOpen(true)} style={{ borderRadius: '999px' }}>
              <Plus size={16} /> Thêm sản phẩm mới
            </Button>
          </div>

          {/* Search & Filter Toolbar */}
          <div style={{ ...softCardStyle, padding: '1rem 1.25rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <Search
                size={16}
                style={{
                  position: 'absolute',
                  left: '0.875rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted, #6B7280)',
                }}
              />
              <input
                type="text"
                placeholder="Tìm theo tên sản phẩm hoặc mã SKU..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                style={softInputStyle}
              />
            </div>

            <select
              aria-label="Lọc theo danh mục"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={selectStyle}
            >
              <option value="all">Tất cả danh mục</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo tồn kho"
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as StockFilter)}
              style={selectStyle}
            >
              <option value="all">Tất cả tồn kho</option>
              <option value="in_stock">Còn hàng (&gt; 10)</option>
              <option value="low_stock">Sắp hết (&le; 10)</option>
              <option value="out_of_stock">Hết hàng (0)</option>
            </select>
          </div>

          {isProductsLoading && <LoadingState message="Đang tải sản phẩm..." />}

          {!isProductsLoading && filteredProducts.length === 0 && (
            <EmptyState
              title="Không có sản phẩm nào"
              message={
                shopProducts?.items.length
                  ? 'Không tìm thấy sản phẩm khớp với bộ lọc hiện tại.'
                  : "Bấm vào 'Thêm sản phẩm mới' để bắt đầu bán hàng!"
              }
            />
          )}

          {!isProductsLoading &&
            filteredProducts.map((prod) => {
              const firstImg = prod.images?.[0] ? getProductImageSrc(prod.images[0]) : null;
              return (
                <div
                  key={prod.id}
                  style={{
                    ...softCardStyle,
                    padding: '1rem 1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: '1 1 320px' }}>
                    {firstImg ? (
                      <img
                        src={firstImg}
                        alt={prod.name}
                        style={{
                          width: '68px',
                          height: '68px',
                          objectFit: 'cover',
                          borderRadius: '14px',
                          border: '1px solid var(--border-subtle, #DCDFD9)',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '68px',
                          height: '68px',
                          borderRadius: '14px',
                          backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--text-muted, #6B7280)',
                        }}
                      >
                        <ImageIcon size={24} />
                      </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <h4 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>{prod.name}</h4>
                        <Badge variant={prod.isActive ? 'primary' : 'default'}>
                          {prod.isActive ? 'Đang bán' : 'Tạm ẩn'}
                        </Badge>
                        {prod.categoryName && <Badge variant="info">{prod.categoryName}</Badge>}
                        {renderStockBadge(prod.stock)}
                      </div>

                      <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)' }}>
                        SKU: <strong>{prod.sku || 'N/A'}</strong> • Giá:{' '}
                        <strong style={{ color: 'var(--text-primary, #111827)', fontVariantNumeric: 'tabular-nums' }}>
                          {formatCurrencyVnd(prod.price)}
                        </strong>{' '}
                        • {prod.images?.length ?? 0} ảnh
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <Button variant="outline" size="sm" onClick={() => setSelectedProductForImage(prod.id)} style={{ borderRadius: '999px' }}>
                      <ImageIcon size={14} /> Thêm ảnh
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => openEditModal(prod)} style={{ borderRadius: '999px' }}>
                      <Edit3 size={14} /> Chỉnh sửa
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => setDeletingProduct(prod)} style={{ borderRadius: '999px' }}>
                      <Trash2 size={14} /> Xóa
                    </Button>
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* TAB 3: REVENUE & ANALYTICS (Reference Reel Charts + Channel Mix) */}
      {activeTab === 'revenue' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ ...softCardStyle, padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>Khoảng thời gian hoàn tất:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <input
                type="date"
                value={revenueFrom}
                onChange={(e) => setRevenueFrom(e.target.value)}
                style={selectStyle}
              />
              <span style={{ color: 'var(--text-muted, #6B7280)', fontSize: '0.875rem' }}>đến</span>
              <input
                type="date"
                value={revenueTo}
                onChange={(e) => setRevenueTo(e.target.value)}
                style={selectStyle}
              />
            </div>
            <Button variant="outline" size="sm" onClick={() => refetchRevenue()} style={{ borderRadius: '999px' }}>
              <RefreshCw size={14} /> Cập nhật
            </Button>
          </div>

          {isRevenueLoading && <LoadingState message="Đang tính toán doanh thu..." />}

          {!isRevenueLoading && revenueData && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
              <div style={{ ...softCardStyle, padding: '1.25rem' }}>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)', fontWeight: 500 }}>Tổng doanh thu (Delivered)</span>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#16A34A', marginTop: '0.35rem', fontVariantNumeric: 'tabular-nums' }}>
                  {formatCurrencyVnd(revenueData.totalRevenue)}
                </div>
              </div>

              <div style={{ ...softCardStyle, padding: '1.25rem' }}>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)', fontWeight: 500 }}>Số đơn giao thành công</span>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary, #111827)', marginTop: '0.35rem', fontVariantNumeric: 'tabular-nums' }}>
                  {revenueData.totalOrders} đơn
                </div>
              </div>

              <div style={{ ...softCardStyle, padding: '1.25rem' }}>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)', fontWeight: 500 }}>Số sản phẩm đã bán</span>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary, #111827)', marginTop: '0.35rem', fontVariantNumeric: 'tabular-nums' }}>
                  {revenueData.totalItemsSold} cái
                </div>
              </div>
            </div>
          )}

          {/* Visual 7-Day Revenue Bar Chart + Order Status Mix Progress Bars */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem' }}>
            <div style={{ ...softCardStyle, padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Biểu đồ doanh thu 7 ngày gần nhất</h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)' }}>Tổng giá trị đơn hàng hợp lệ theo ngày</span>
                </div>
                <Badge variant="info">7 ngày</Badge>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.75rem', height: '180px', paddingTop: '1rem' }}>
                {dashboardMetrics.chartSeries.map((day) => {
                  const heightPct = Math.max(8, Math.round((day.revenue / dashboardMetrics.maxChartRev) * 100));
                  return (
                    <div key={day.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem', height: '100%', justifyContent: 'flex-end' }}>
                      <span style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--text-muted, #6B7280)', fontVariantNumeric: 'tabular-nums' }}>
                        {day.count > 0 ? `${day.count}đ` : ''}
                      </span>
                      <div
                        title={`${day.label}: ${formatCurrencyVnd(day.revenue)} (${day.count} đơn)`}
                        style={{
                          width: '100%',
                          maxWidth: '36px',
                          height: `${heightPct}%`,
                          borderRadius: '10px 10px 4px 4px',
                          backgroundColor: day.revenue > 0 ? 'var(--accent-primary, #141B29)' : 'var(--bg-surface-alt, #F2F3F0)',
                          transition: 'height 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      />
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)', fontVariantNumeric: 'tabular-nums' }}>
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ ...softCardStyle, padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <h4 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Phân bổ trạng thái đơn hàng</h4>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)' }}>Tỷ trọng theo {dashboardMetrics.totalOrders} đơn gần nhất</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', marginTop: '0.25rem' }}>
                {dashboardMetrics.statusMix.map((item) => (
                  <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', fontWeight: 600 }}>
                      <span>{item.label}</span>
                      <span style={{ color: 'var(--text-muted, #6B7280)', fontVariantNumeric: 'tabular-nums' }}>
                        {item.count} ({item.pct}%)
                      </span>
                    </div>
                    <div style={{ height: '8px', borderRadius: '999px', backgroundColor: 'var(--bg-surface-alt, #F2F3F0)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${item.pct}%`,
                          height: '100%',
                          backgroundColor: item.color,
                          borderRadius: '999px',
                          transition: 'width 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Product Modal */}
      <Modal isOpen={isProductModalOpen} onClose={() => setIsProductModalOpen(false)} title="Thêm sản phẩm mới" maxWidth="520px">
        <form onSubmit={handleCreateProduct} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Input label="Tên sản phẩm" value={newProductName} onChange={(e) => setNewProductName(e.target.value)} required />
          <Textarea label="Mô tả sản phẩm" value={newProductDesc} onChange={(e) => setNewProductDesc(e.target.value)} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <Input label="Giá bán (VND)" type="number" min="0" value={newProductPrice} onChange={(e) => setNewProductPrice(e.target.value)} required />
            <Input label="Số lượng tồn kho" type="number" min="0" value={newProductStock} onChange={(e) => setNewProductStock(e.target.value)} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <Input label="Mã SKU" value={newProductSku} onChange={(e) => setNewProductSku(e.target.value)} placeholder="VD: SKU-001" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 500 }}>Danh mục</label>
              <select value={newProductCategoryId} onChange={(e) => setNewProductCategoryId(e.target.value)} style={selectStyle}>
                <option value="">-- Chọn danh mục --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
            <Button type="button" variant="outline" onClick={() => setIsProductModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" isLoading={isCreatingProduct}>
              Tạo sản phẩm
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Product Modal */}
      <Modal
        isOpen={!!editingProduct}
        onClose={() => setEditingProduct(null)}
        title={`Chỉnh sửa sản phẩm${editingProduct ? `: ${editingProduct.name}` : ''}`}
        maxWidth="620px"
      >
        <form onSubmit={handleSaveEditProduct} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Input label="Tên sản phẩm" value={editName} onChange={(e) => setEditName(e.target.value)} required />
          <Textarea label="Mô tả sản phẩm" value={editDesc} onChange={(e) => setEditDesc(e.target.value)} />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <Input label="Giá bán (VND)" type="number" min="0" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} required />
            <Input label="Số lượng tồn kho" type="number" min="0" value={editStock} onChange={(e) => setEditStock(e.target.value)} required />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <Input label="Mã SKU" value={editSku} onChange={(e) => setEditSku(e.target.value)} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 500 }}>Danh mục</label>
              <select value={editCategoryId} onChange={(e) => setEditCategoryId(e.target.value)} style={selectStyle}>
                <option value="">-- Không chọn danh mục --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 500, cursor: 'pointer' }}>
            <input type="checkbox" checked={editIsActive} onChange={(e) => setEditIsActive(e.target.checked)} />
            Hiển thị sản phẩm đang bán (Active)
          </label>

          {/* Product Images Management */}
          <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>Hình ảnh sản phẩm ({editImages.length})</div>

            {editImages.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: '0.75rem' }}>
                {editImages.map((img) => {
                  const src = getProductImageSrc(img);
                  return (
                    <div
                      key={img.id}
                      style={{
                        position: 'relative',
                        borderRadius: 'var(--radius-md)',
                        overflow: 'hidden',
                        border: '1px solid var(--color-border)',
                        aspectRatio: '1',
                        backgroundColor: 'var(--color-surface-hover)',
                      }}
                    >
                      {src && <img src={src} alt="Product" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                      <button
                        type="button"
                        title="Xóa ảnh này"
                        disabled={deletingImageId === img.id}
                        onClick={() => handleDeleteExistingImage(img.id)}
                        style={{
                          position: 'absolute',
                          top: '4px',
                          right: '4px',
                          backgroundColor: 'rgba(239, 68, 68, 0.9)',
                          color: '#fff',
                          borderRadius: 'var(--radius-full)',
                          width: '24px',
                          height: '24px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Chưa có ảnh nào cho sản phẩm này.</p>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setEditNewImageFile(e.target.files?.[0] || null)}
                style={{ fontSize: '0.8125rem' }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!editNewImageFile}
                isLoading={isUploadingEditImage}
                onClick={handleUploadImageInEdit}
              >
                <Upload size={14} /> Tải ảnh lên
              </Button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
            <Button type="button" variant="outline" onClick={() => setEditingProduct(null)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" isLoading={isSavingEdit}>
              Lưu thay đổi
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Product Confirmation Modal */}
      <Modal
        isOpen={!!deletingProduct}
        onClose={() => setDeletingProduct(null)}
        title="Xác nhận xóa sản phẩm"
        maxWidth="440px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', color: 'var(--color-danger)' }}>
            <AlertTriangle size={24} style={{ flexShrink: 0, marginTop: '2px' }} />
            <p style={{ fontSize: '0.9375rem', color: 'var(--color-text)' }}>
              Bạn có chắc chắn muốn xóa sản phẩm <strong>{deletingProduct?.name}</strong>? Hành động này không thể hoàn tác.
            </p>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button type="button" variant="outline" onClick={() => setDeletingProduct(null)}>
              Hủy
            </Button>
            <Button type="button" variant="danger" isLoading={isDeletingProduct} onClick={handleConfirmDeleteProduct}>
              <Trash2 size={14} /> Xác nhận xóa
            </Button>
          </div>
        </div>
      </Modal>

      {/* Quick Upload Product Image Modal */}
      <Modal isOpen={!!selectedProductForImage} onClose={() => setSelectedProductForImage(null)} title="Tải ảnh cho sản phẩm">
        <form onSubmit={handleUploadImage} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} required />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
            <Button type="button" variant="outline" onClick={() => setSelectedProductForImage(null)}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" isLoading={isUploadingImage}>
              Tải lên
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
