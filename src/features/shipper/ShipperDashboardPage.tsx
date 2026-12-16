import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, CheckCircle2, Clock, DollarSign, MapPin, PackageCheck, RefreshCw, Truck, User } from 'lucide-react';
import { shipperService } from '../../services/api/services';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { OrderStatusBadge } from '../../components/common/OrderStatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { formatCurrencyVnd, formatDateTime } from '../../utils/formatters';

const softCardStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
  border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
  borderRadius: '18px',
  boxShadow: 'var(--shadow-card, 0 6px 20px rgba(0, 0, 0, 0.05), 0 1px 4px rgba(0, 0, 0, 0.03))',
  transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms cubic-bezier(0.22, 1, 0.36, 1)',
};

export const ShipperDashboardPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'available' | 'my-deliveries' | 'profile' | 'revenue'>('available');

  // Revenue date filters
  const [revenueFrom, setRevenueFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [revenueTo, setRevenueTo] = useState(() => new Date().toISOString().slice(0, 10));

  // Queries
  const { data: availableOrders, isLoading: isAvailableLoading, refetch: refetchAvailable } = useQuery({
    queryKey: ['shipper', 'available-orders'],
    queryFn: () => shipperService.getAvailableOrders({ page: 1, pageSize: 30 }),
  });

  const { data: myOrders, isLoading: isMyOrdersLoading } = useQuery({
    queryKey: ['shipper', 'my-orders'],
    queryFn: () => shipperService.getMyOrders(undefined, { page: 1, pageSize: 30 }),
  });

  const { data: profile, refetch: refetchProfile } = useQuery({
    queryKey: ['shipper', 'profile'],
    queryFn: shipperService.getProfile,
  });

  const { data: revenueData, isLoading: isRevenueLoading, refetch: refetchRevenue } = useQuery({
    queryKey: ['shipper', 'revenue', revenueFrom, revenueTo],
    queryFn: () => shipperService.getShipperRevenue(new Date(revenueFrom).toISOString(), new Date(revenueTo).toISOString()),
    enabled: activeTab === 'revenue',
  });

  // Claim Mutation with Concurrency conflict handling
  const claimMutation = useMutation({
    mutationFn: (id: string) => shipperService.claimOrder(id),
    onSuccess: () => {
      alert('Nhận giao đơn hàng thành công!');
      queryClient.invalidateQueries({ queryKey: ['shipper', 'available-orders'] });
      queryClient.invalidateQueries({ queryKey: ['shipper', 'my-orders'] });
    },
    onError: (err: any) => {
      // 409 Conflict handling
      if (err.statusCode === 409 || err.message?.includes('đã có người nhận')) {
        alert('Rất tiếc! Đơn hàng này vừa được một shipper khác nhận trước đó.');
      } else {
        alert(err.message || 'Lỗi nhận đơn hàng.');
      }
      queryClient.invalidateQueries({ queryKey: ['shipper', 'available-orders'] });
    },
  });

  // Pickup mutation
  const pickupMutation = useMutation({
    mutationFn: (id: string) => shipperService.pickupOrder(id),
    onSuccess: () => {
      alert('Đã xác nhận lấy hàng từ shop. Bắt đầu giao hàng!');
      queryClient.invalidateQueries({ queryKey: ['shipper', 'my-orders'] });
    },
    onError: (err: any) => alert(err.message || 'Lỗi nhận hàng.'),
  });

  // Deliver mutation
  const deliverMutation = useMutation({
    mutationFn: (id: string) => shipperService.deliverOrder(id),
    onSuccess: () => {
      alert('Đã xác nhận giao hàng thành công đến người nhận! Phí vận chuyển đã được ghi nhận.');
      queryClient.invalidateQueries({ queryKey: ['shipper', 'my-orders'] });
      queryClient.invalidateQueries({ queryKey: ['shipper', 'revenue'] });
    },
    onError: (err: any) => alert(err.message || 'Lỗi xác nhận giao hàng.'),
  });

  // Profile Form state
  const [phone, setPhone] = useState('');
  const [vehicleType, setVehicleType] = useState('Xe máy');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  React.useEffect(() => {
    if (profile) {
      setPhone(profile.phone || '');
      setVehicleType(profile.vehicleType || 'Xe máy');
      setVehiclePlate(profile.vehiclePlate || '');
    }
  }, [profile]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    try {
      await shipperService.updateProfile({ phone, vehicleType, vehiclePlate });
      alert('Cập nhật hồ sơ Shipper thành công!');
      refetchProfile();
    } catch (err: any) {
      alert(err.message || 'Lỗi cập nhật hồ sơ.');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const myActiveDeliveries = (myOrders?.items ?? []).filter(
    (o) => o.status === 'WaitingForPickup' || o.status === 'Shipping'
  ).length;
  const myDeliveredOrders = (myOrders?.items ?? []).filter((o) => o.status === 'Delivered');
  const estimatedEarnings =
    revenueData?.totalRevenue ??
    myDeliveredOrders.reduce((sum, o) => sum + (o.shippingFee || 0), 0);

  return (
    <div style={{ maxWidth: '1120px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>
      {/* Soft UI Header */}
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
            <Truck size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.375rem', fontWeight: 700, letterSpacing: '-0.02em', margin: 0, color: 'var(--text-primary, #111827)' }}>
              Bảng Điều Khiển Shipper
            </h2>
            <p style={{ color: 'var(--text-muted, #6B7280)', fontSize: '0.8125rem', margin: '0.15rem 0 0' }}>
              Nhận đơn sẵn sàng giao, cập nhật lộ trình vận chuyển & theo dõi thu nhập
            </p>
          </div>
        </div>

        {/* Pill Tab Switcher */}
        <div
          style={{
            display: 'inline-flex',
            padding: '0.25rem',
            borderRadius: '999px',
            backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
            border: '1px solid var(--border-subtle, #DCDFD9)',
            gap: '0.25rem',
            flexWrap: 'wrap',
          }}
        >
          {[
            { id: 'available' as const, label: `Đơn chờ nhận (${availableOrders?.items.length ?? 0})`, icon: <PackageCheck size={15} /> },
            { id: 'my-deliveries' as const, label: `Đơn của tôi (${myOrders?.items.length ?? 0})`, icon: <Truck size={15} /> },
            { id: 'revenue' as const, label: 'Thu nhập', icon: <DollarSign size={15} /> },
            { id: 'profile' as const, label: 'Phương tiện', icon: <User size={15} /> },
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
                  gap: '0.35rem',
                  padding: '0.45rem 0.9rem',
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
      </div>

      {/* 4-Column KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem' }}>
        <div style={{ ...softCardStyle, padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)', fontWeight: 500 }}>Đơn sẵn sàng nhận</span>
            <span style={{ width: '32px', height: '32px', borderRadius: '10px', backgroundColor: 'var(--bg-surface-alt, #F2F3F0)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <PackageCheck size={16} />
            </span>
          </div>
          <div style={{ fontSize: '1.625rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
            {availableOrders?.items.length ?? 0}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)', marginTop: '0.35rem' }}>Chờ tài xế nhận lấy hàng</div>
        </div>

        <div style={{ ...softCardStyle, padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)', fontWeight: 500 }}>Đang thực hiện</span>
            <span style={{ width: '32px', height: '32px', borderRadius: '10px', backgroundColor: 'rgba(2, 132, 199, 0.12)', color: '#0284C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={16} />
            </span>
          </div>
          <div style={{ fontSize: '1.625rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{myActiveDeliveries}</div>
          <div style={{ fontSize: '0.75rem', color: '#0284C7', fontWeight: 600, marginTop: '0.35rem' }}>Chờ lấy hoặc đang giao</div>
        </div>

        <div style={{ ...softCardStyle, padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)', fontWeight: 500 }}>Giao thành công</span>
            <span style={{ width: '32px', height: '32px', borderRadius: '10px', backgroundColor: 'rgba(22, 163, 74, 0.12)', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle2 size={16} />
            </span>
          </div>
          <div style={{ fontSize: '1.625rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{myDeliveredOrders.length}</div>
          <div style={{ fontSize: '0.75rem', color: '#16A34A', fontWeight: 600, marginTop: '0.35rem' }}>Hoàn tất giao tận tay</div>
        </div>

        <div style={{ ...softCardStyle, padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)', fontWeight: 500 }}>Thu nhập phí ship</span>
            <span style={{ width: '32px', height: '32px', borderRadius: '10px', backgroundColor: 'rgba(22, 163, 74, 0.12)', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DollarSign size={16} />
            </span>
          </div>
          <div style={{ fontSize: '1.625rem', fontWeight: 700, color: '#16A34A', fontVariantNumeric: 'tabular-nums' }}>
            {formatCurrencyVnd(estimatedEarnings)}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)', marginTop: '0.35rem' }}>
            {profile?.vehiclePlate ? `Xe ${profile.vehiclePlate}` : 'Đã ghi nhận'}
          </div>
        </div>
      </div>

      {/* TAB 1: AVAILABLE ORDERS */}
      {activeTab === 'available' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, margin: 0 }}>Đơn hàng đang chờ lấy</h3>
            <Button variant="outline" size="sm" onClick={() => refetchAvailable()} style={{ borderRadius: '999px' }}>
              <RefreshCw size={14} /> Làm mới
            </Button>
          </div>

          {isAvailableLoading && <LoadingState message="Đang tìm đơn chờ giao..." />}

          {!isAvailableLoading && availableOrders?.items.length === 0 && (
            <EmptyState title="Không có đơn hàng nào đang chờ lấy" message="Khi các shop chuẩn bị xong đơn hàng, đơn sẽ xuất hiện tại đây để bạn nhận." />
          )}

          {!isAvailableLoading &&
            availableOrders?.items.map((order) => (
              <div key={order.id} style={{ ...softCardStyle, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted, #6B7280)' }}>
                      Mã đơn #{order.id.slice(0, 8)}
                    </span>
                    <h4 style={{ fontSize: '1.0625rem', fontWeight: 700, margin: 0 }}>Lấy từ: {order.shopName}</h4>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <MapPin size={14} /> Giao đến: <strong style={{ color: 'var(--text-primary, #111827)' }}>{order.shippingAddress}</strong> (Khách: {order.buyerName})
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#16A34A', fontVariantNumeric: 'tabular-nums' }}>
                      + {formatCurrencyVnd(order.shippingFee)}
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)' }}>Phí giao nhận</span>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border-subtle, #DCDFD9)', paddingTop: '0.875rem' }}>
                  <Button
                    variant="primary"
                    size="sm"
                    isLoading={claimMutation.isPending}
                    onClick={() => claimMutation.mutate(order.id)}
                    style={{ borderRadius: '999px' }}
                  >
                    <PackageCheck size={16} /> Nhận giao đơn này (Claim)
                  </Button>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* TAB 2: MY DELIVERIES */}
      {activeTab === 'my-deliveries' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {isMyOrdersLoading && <LoadingState message="Đang tải các đơn đã nhận..." />}

          {!isMyOrdersLoading && myOrders?.items.length === 0 && (
            <EmptyState title="Bạn chưa nhận đơn giao nào" message="Chuyển sang tab 'Đơn chờ nhận' để nhận đơn giao mới!" />
          )}

          {!isMyOrdersLoading &&
            myOrders?.items.map((order) => (
              <div key={order.id} style={{ ...softCardStyle, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)', fontWeight: 600 }}>Mã đơn: #{order.id.slice(0, 8)}</span>
                    <h4 style={{ fontSize: '1.0625rem', fontWeight: 700, margin: 0 }}>Lấy tại: {order.shopName}</h4>
                    <p style={{ fontSize: '0.8125rem', margin: 0, color: 'var(--text-muted, #6B7280)' }}>
                      Giao đến: <strong style={{ color: 'var(--text-primary, #111827)' }}>{order.shippingAddress}</strong>
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>

                {/* Transition Action Buttons */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', borderTop: '1px solid var(--border-subtle, #DCDFD9)', paddingTop: '0.875rem' }}>
                  {order.status === 'WaitingForPickup' && (
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={pickupMutation.isPending}
                      onClick={() => pickupMutation.mutate(order.id)}
                      style={{ borderRadius: '999px' }}
                    >
                      <Check size={14} /> Đã lấy hàng từ Shop (Bắt đầu giao)
                    </Button>
                  )}

                  {order.status === 'Shipping' && (
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={deliverMutation.isPending}
                      onClick={() => deliverMutation.mutate(order.id)}
                      style={{ borderRadius: '999px' }}
                    >
                      <CheckCircle2 size={14} /> Đã giao đến tay khách (Hoàn tất)
                    </Button>
                  )}

                  {order.status === 'Delivered' && (
                    <span style={{ fontSize: '0.8125rem', color: '#16A34A', fontWeight: 600 }}>
                      Giao thành công lúc {formatDateTime(order.deliveredAt)} • +{formatCurrencyVnd(order.shippingFee)}
                    </span>
                  )}
                </div>
              </div>
            ))}
        </div>
      )}

      {/* TAB 3: SHIPPER REVENUE */}
      {activeTab === 'revenue' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ ...softCardStyle, padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>Khoảng thời gian:</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="date"
                value={revenueFrom}
                onChange={(e) => setRevenueFrom(e.target.value)}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: '12px',
                  border: '1px solid var(--border-subtle, #DCDFD9)',
                  backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                  color: 'var(--text-primary, #111827)',
                }}
              />
              <span>đến</span>
              <input
                type="date"
                value={revenueTo}
                onChange={(e) => setRevenueTo(e.target.value)}
                style={{
                  padding: '0.45rem 0.75rem',
                  borderRadius: '12px',
                  border: '1px solid var(--border-subtle, #DCDFD9)',
                  backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                  color: 'var(--text-primary, #111827)',
                }}
              />
            </div>
            <Button variant="outline" size="sm" onClick={() => refetchRevenue()} style={{ borderRadius: '999px' }}>
              <RefreshCw size={14} /> Cập nhật
            </Button>
          </div>

          {isRevenueLoading && <LoadingState message="Đang tính thu nhập..." />}

          {!isRevenueLoading && revenueData && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1rem' }}>
              <div style={{ ...softCardStyle, padding: '1.5rem', textAlign: 'center' }}>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)' }}>Tổng phí giao hàng kiếm được</span>
                <div style={{ fontSize: '1.875rem', fontWeight: 800, color: '#16A34A', marginTop: '0.35rem', fontVariantNumeric: 'tabular-nums' }}>
                  {formatCurrencyVnd(revenueData.totalRevenue)}
                </div>
              </div>

              <div style={{ ...softCardStyle, padding: '1.5rem', textAlign: 'center' }}>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)' }}>Số đơn giao thành công</span>
                <div style={{ fontSize: '1.875rem', fontWeight: 800, color: 'var(--text-primary, #111827)', marginTop: '0.35rem', fontVariantNumeric: 'tabular-nums' }}>
                  {revenueData.totalOrders} đơn
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SHIPPER PROFILE */}
      {activeTab === 'profile' && (
        <div style={{ ...softCardStyle, maxWidth: '540px', padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem', marginTop: 0 }}>Hồ sơ phương tiện vận chuyển</h3>
          <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <Input label="Số điện thoại" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="090..." required />
            <Input label="Loại phương tiện" value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} placeholder="Xe máy, Xe tải..." required />
            <Input label="Biển số xe" value={vehiclePlate} onChange={(e) => setVehiclePlate(e.target.value)} placeholder="59-X1 12345" required />

            <Button type="submit" variant="primary" isLoading={isUpdatingProfile} style={{ marginTop: '0.5rem', borderRadius: '999px' }}>
              Lưu thông tin hồ sơ
            </Button>
          </form>
        </div>
      )}
    </div>
  );
};
