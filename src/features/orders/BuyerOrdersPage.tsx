import React, { useState } from 'react';
import { CheckCircle2, Clock, Package, Receipt, XCircle } from 'lucide-react';
import { useMyOrders } from '../../hooks/useOrders';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { OrderStatusBadge, OrderStatusTimeline } from '../../components/common/OrderStatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { formatCurrencyVnd, formatDateTime } from '../../utils/formatters';

const softCardStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
  border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
  borderRadius: '18px',
  boxShadow: 'var(--shadow-soft, var(--shadow-card, 0 6px 20px rgba(0, 0, 0, 0.05), 0 1px 4px rgba(0, 0, 0, 0.03)))',
};

export const BuyerOrdersPage: React.FC = () => {
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [page, setPage] = useState(1);
  const { ordersData, orders, isLoading, cancelOrder, isCancelling } = useMyOrders(selectedStatus, page, 10);

  const statuses: { key: string; label: string }[] = [
    { key: '', label: 'Tất cả' },
    { key: 'Pending', label: 'Chờ duyệt' },
    { key: 'Confirmed', label: 'Đã nhận' },
    { key: 'Preparing', label: 'Đang chuẩn bị' },
    { key: 'WaitingForPickup', label: 'Chờ lấy hàng' },
    { key: 'Shipping', label: 'Đang giao' },
    { key: 'Delivered', label: 'Đã giao' },
    { key: 'Cancelled', label: 'Đã hủy' },
  ];

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn hủy đơn hàng này? Tồn kho sẽ được hoàn trả.')) return;
    try {
      await cancelOrder(orderId);
      alert('Hủy đơn hàng thành công!');
    } catch (err: any) {
      alert(err.message || 'Lỗi khi hủy đơn hàng.');
    }
  };

  const totalOrdersCount = ordersData?.totalCount ?? orders.length;
  const activeOrdersCount = orders.filter((o) =>
    ['Pending', 'Confirmed', 'Preparing', 'WaitingForPickup', 'Shipping'].includes(o.status)
  ).length;
  const deliveredOrdersCount = orders.filter((o) => o.status === 'Delivered').length;
  const totalSpent = orders.reduce((sum, o) => sum + (o.status !== 'Cancelled' ? o.totalPrice : 0), 0);

  const kpiCards = [
    {
      label: 'Tổng đơn hàng',
      value: String(totalOrdersCount),
      sub: 'Theo bộ lọc hiện tại',
      icon: <Package size={18} />,
      tint: 'var(--text-primary, #111827)',
    },
    {
      label: 'Đang xử lý',
      value: String(activeOrdersCount),
      sub: 'Chờ duyệt & đang giao',
      icon: <Clock size={18} />,
      tint: '#D97706',
    },
    {
      label: 'Giao thành công',
      value: String(deliveredOrdersCount),
      sub: 'Đơn hoàn tất',
      icon: <CheckCircle2 size={18} />,
      tint: 'var(--color-success, #16A34A)',
    },
    {
      label: 'Tổng chi tiêu',
      value: formatCurrencyVnd(totalSpent),
      sub: 'Không tính đơn đã hủy',
      icon: <Receipt size={18} />,
      tint: 'var(--text-primary, #111827)',
    },
  ];

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ ...softCardStyle, padding: '1.35rem 1.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary, #111827)', letterSpacing: '-0.02em' }}>
          Đơn hàng của tôi
        </h2>
        <p style={{ color: 'var(--text-muted, #6B7280)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
          Theo dõi trạng thái giao vận và lịch sử mua sắm của bạn
        </p>
      </div>

      {/* 4-Column Order KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        {kpiCards.map((kpi) => (
          <Card
            key={kpi.label}
            className="card-hover-lift"
            style={{
              ...softCardStyle,
              borderRadius: '16px',
              padding: '1.15rem 1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.6rem',
              transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-muted, #6B7280)' }}>
                {kpi.label}
              </span>
              <span
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                  border: '1px solid var(--border-subtle, #DCDFD9)',
                  color: kpi.tint,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {kpi.icon}
              </span>
            </div>
            <div
              style={{
                fontSize: '1.4rem',
                fontWeight: 700,
                color: kpi.tint,
                fontVariantNumeric: 'tabular-nums',
                letterSpacing: '-0.02em',
              }}
            >
              {kpi.value}
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)' }}>{kpi.sub}</span>
          </Card>
        ))}
      </div>

      {/* Pill Filter Tabs */}
      <div
        style={{
          ...softCardStyle,
          borderRadius: '16px',
          padding: '0.75rem 1rem',
          display: 'flex',
          gap: '0.45rem',
          overflowX: 'auto',
        }}
      >
        {statuses.map((st) => {
          const isActive = selectedStatus === st.key;
          return (
            <button
              key={st.key}
              type="button"
              onClick={() => {
                setSelectedStatus(st.key);
                setPage(1);
              }}
              style={{
                padding: '0.42rem 0.95rem',
                borderRadius: '9999px',
                fontSize: '0.8125rem',
                fontWeight: 600,
                backgroundColor: isActive
                  ? 'var(--accent-primary, #141B29)'
                  : 'var(--bg-surface-alt, #F2F3F0)',
                color: isActive
                  ? 'var(--accent-primary-text, #FFFFFF)'
                  : 'var(--text-primary, #111827)',
                border: '1px solid var(--border-subtle, #DCDFD9)',
                whiteSpace: 'nowrap',
                transition: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {st.label}
            </button>
          );
        })}
      </div>

      {isLoading && <LoadingState message="Đang tải danh sách đơn hàng..." />}

      {!isLoading && orders.length === 0 && (
        <EmptyState
          icon={<Package size={32} />}
          title="Không tìm thấy đơn hàng nào"
          message={selectedStatus ? `Không có đơn hàng ở trạng thái "${selectedStatus}".` : 'Bạn chưa có đơn hàng nào.'}
        />
      )}

      {/* Orders List */}
      {!isLoading &&
        orders.map((order) => (
          <Card key={order.id} style={{ ...softCardStyle, padding: '1.35rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Header: Shop & Status */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)', fontWeight: 500 }}>
                  Mã đơn: #{order.id.slice(0, 8)}
                </span>
                <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>
                  Cửa hàng: {order.shopName}
                </h4>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>

            {/* Timeline progression */}
            <OrderStatusTimeline currentStatus={order.status} />

            {/* Items List */}
            <div
              style={{
                backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                border: '1px solid var(--border-subtle, #DCDFD9)',
                borderRadius: '14px',
                padding: '0.85rem 1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
              }}
            >
              {order.items.map((it) => (
                <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', gap: '0.75rem' }}>
                  <span style={{ color: 'var(--text-primary, #111827)' }}>
                    {it.productNameSnapshot} <span style={{ color: 'var(--text-muted, #6B7280)' }}>×</span> <strong>{it.quantity}</strong>
                  </span>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary, #111827)', fontVariantNumeric: 'tabular-nums' }}>
                    {formatCurrencyVnd(it.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            {/* Timestamps & Shipper metadata */}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <div>Đặt lúc: {formatDateTime(order.createdAt)}</div>
                {order.deliveredAt && <div style={{ color: 'var(--color-success, #16A34A)' }}>Giao lúc: {formatDateTime(order.deliveredAt)}</div>}
                {order.cancelledAt && <div style={{ color: 'var(--color-danger, #DC2626)' }}>Hủy lúc: {formatDateTime(order.cancelledAt)}</div>}
              </div>

              <div style={{ textAlign: 'right' }}>
                {order.shipperName ? (
                  <span>
                    Người giao: <strong style={{ color: 'var(--text-primary, #111827)' }}>{order.shipperName}</strong>
                  </span>
                ) : (
                  <span>Chưa có người nhận giao</span>
                )}
                <div style={{ fontVariantNumeric: 'tabular-nums' }}>Phí vận chuyển: {formatCurrencyVnd(order.shippingFee)}</div>
              </div>
            </div>

            {/* Total & Action footer */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTop: '1px solid var(--border-subtle, #DCDFD9)',
                paddingTop: '0.85rem',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}
            >
              <div>
                <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #6B7280)' }}>Tổng thanh toán: </span>
                <strong
                  style={{
                    fontSize: '1.15rem',
                    color: 'var(--text-primary, #111827)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatCurrencyVnd(order.totalPrice)}
                </strong>
              </div>

              {/* Cancellation button (only when Pending) */}
              {order.status === 'Pending' && (
                <Button
                  variant="danger"
                  size="sm"
                  isLoading={isCancelling}
                  onClick={() => handleCancelOrder(order.id)}
                  style={{ borderRadius: '9999px' }}
                >
                  <XCircle size={14} />
                  Hủy đơn hàng
                </Button>
              )}
            </div>
          </Card>
        ))}

      {ordersData && (
        <Pagination
          currentPage={ordersData.page}
          totalPages={ordersData.totalPages}
          onPageChange={(p) => setPage(p)}
        />
      )}
    </div>
  );
};
