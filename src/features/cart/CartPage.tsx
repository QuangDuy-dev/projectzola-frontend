import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Trash2, ShoppingBag, ArrowRight, Store, CheckCircle } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { SafeImage } from '../../components/common/SafeImage';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { formatCurrencyVnd } from '../../utils/formatters';
import type { OrderDto } from '../../types';

const softCardStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
  border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
  borderRadius: '18px',
  boxShadow: 'var(--shadow-soft, var(--shadow-card, 0 6px 20px rgba(0, 0, 0, 0.05), 0 1px 4px rgba(0, 0, 0, 0.03)))',
};

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    cart,
    itemCount,
    isLoading,
    updateItem,
    isUpdatingItem,
    removeItem,
    clearCart,
    checkout,
    isCheckingOut,
    checkoutError,
  } = useCart();

  const [shippingAddress, setShippingAddress] = useState('Số 123 Đường Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh');
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [createdOrders, setCreatedOrders] = useState<OrderDto[] | null>(null);

  if (isLoading) return <LoadingState message="Đang tải giỏ hàng..." />;

  if (!cart || cart.items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag size={32} />}
        title="Giỏ hàng của bạn đang trống"
        message="Hãy dạo quanh cửa hàng để tìm các sản phẩm bạn yêu thích!"
        action={
          <Button
            variant="primary"
            onClick={() => navigate('/shop')}
            style={{
              borderRadius: '9999px',
              background: 'var(--accent-primary, #141B29)',
              color: 'var(--accent-primary-text, #FFFFFF)',
              boxShadow: 'none',
            }}
          >
            Tiếp tục mua sắm
          </Button>
        }
      />
    );
  }

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shippingAddress.trim()) return;

    try {
      const orders = await checkout(shippingAddress.trim());
      setCreatedOrders(orders);
    } catch {
      // Error handled via checkoutError
    }
  };

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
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
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 700, color: 'var(--text-primary, #111827)', letterSpacing: '-0.02em' }}>
            Giỏ hàng ({itemCount} món)
          </h2>
          <p style={{ color: 'var(--text-muted, #6B7280)', fontSize: '0.875rem', marginTop: '0.2rem' }}>
            Sản phẩm được tự động phân nhóm theo từng cửa hàng để tạo đơn hàng tương ứng
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => clearCart()}
          style={{
            borderRadius: '9999px',
            backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
            borderColor: 'var(--border-subtle, #DCDFD9)',
            color: 'var(--text-primary, #111827)',
          }}
        >
          <Trash2 size={14} /> Xóa toàn bộ giỏ
        </Button>
      </div>

      {/* Shop Groups */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {cart.shopGroups.map((group) => (
          <Card key={group.shopId} style={{ ...softCardStyle, padding: '1.25rem 1.5rem' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                borderBottom: '1px solid var(--border-subtle, #DCDFD9)',
                paddingBottom: '0.85rem',
                marginBottom: '0.9rem',
              }}
            >
              <Store size={17} style={{ color: 'var(--text-primary, #111827)' }} />
              <Link
                to={`/shops/${group.shopId}`}
                style={{ fontWeight: 700, fontSize: '0.975rem', color: 'var(--text-primary, #111827)' }}
              >
                {group.shopName}
              </Link>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {group.items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    flexWrap: 'wrap',
                    padding: '0.75rem',
                    borderRadius: '14px',
                    backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                    border: '1px solid var(--border-subtle, #DCDFD9)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem', minWidth: '240px', flex: 1 }}>
                    <div
                      style={{
                        width: '64px',
                        height: '64px',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        backgroundColor: 'var(--bg-card, #FFFFFF)',
                        border: '1px solid var(--border-subtle, #DCDFD9)',
                        flexShrink: 0,
                      }}
                    >
                      <SafeImage src={item.productImageUrl} alt={item.productName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <h4 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text-primary, #111827)' }}>
                        {item.productName}
                      </h4>
                      <span
                        style={{
                          fontSize: '0.8125rem',
                          color: 'var(--text-muted, #6B7280)',
                          fontWeight: 600,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {formatCurrencyVnd(item.productPrice)}
                      </span>
                    </div>
                  </div>

                  {/* Quantity controls */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        border: '1px solid var(--border-subtle, #DCDFD9)',
                        backgroundColor: 'var(--bg-card, #FFFFFF)',
                        borderRadius: '9999px',
                        padding: '0.1rem',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => updateItem({ cartItemId: item.id, quantity: item.quantity - 1 })}
                        disabled={item.quantity <= 1 || isUpdatingItem}
                        style={{ width: '28px', height: '28px', borderRadius: '9999px', fontWeight: 600, color: 'var(--text-primary, #111827)' }}
                      >
                        -
                      </button>
                      <span style={{ minWidth: '30px', textAlign: 'center', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary, #111827)' }}>
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateItem({ cartItemId: item.id, quantity: item.quantity + 1 })}
                        disabled={isUpdatingItem}
                        style={{ width: '28px', height: '28px', borderRadius: '9999px', fontWeight: 600, color: 'var(--text-primary, #111827)' }}
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      title="Xóa món này"
                      style={{
                        color: 'var(--color-danger, #DC2626)',
                        padding: '0.45rem',
                        borderRadius: '9999px',
                        backgroundColor: 'var(--bg-card, #FFFFFF)',
                        border: '1px solid var(--border-subtle, #DCDFD9)',
                        display: 'inline-flex',
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  {/* Subtotal */}
                  <div
                    style={{
                      minWidth: '115px',
                      textAlign: 'right',
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      color: 'var(--text-primary, #111827)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formatCurrencyVnd(item.subtotal)}
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: '0.5rem',
                borderTop: '1px solid var(--border-subtle, #DCDFD9)',
                marginTop: '1rem',
                paddingTop: '0.85rem',
                fontSize: '0.875rem',
              }}
            >
              <span style={{ color: 'var(--text-muted, #6B7280)' }}>Tổng tiền shop:</span>
              <strong style={{ color: 'var(--text-primary, #111827)', fontSize: '1.05rem', fontVariantNumeric: 'tabular-nums' }}>
                {formatCurrencyVnd(group.shopTotal)}
              </strong>
            </div>
          </Card>
        ))}
      </div>

      {/* Cart Summary & Checkout bar */}
      <Card
        style={{
          ...softCardStyle,
          padding: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <span style={{ fontSize: '0.875rem', color: 'var(--text-muted, #6B7280)' }}>Tổng thanh toán tất cả các shop:</span>
          <div
            style={{
              fontSize: '1.75rem',
              fontWeight: 700,
              color: 'var(--text-primary, #111827)',
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.02em',
            }}
          >
            {formatCurrencyVnd(cart.totalPrice)}
          </div>
        </div>

        <Button
          variant="primary"
          size="lg"
          onClick={() => setIsCheckoutModalOpen(true)}
          style={{
            borderRadius: '9999px',
            background: 'var(--accent-primary, #141B29)',
            color: 'var(--accent-primary-text, #FFFFFF)',
            boxShadow: 'none',
          }}
        >
          Tiến hành đặt hàng
          <ArrowRight size={18} />
        </Button>
      </Card>

      {/* Checkout Modal */}
      <Modal
        isOpen={isCheckoutModalOpen}
        onClose={() => {
          setIsCheckoutModalOpen(false);
          if (createdOrders) {
            navigate('/orders');
          }
        }}
        title={createdOrders ? 'Đặt hàng thành công!' : 'Xác nhận thông tin giao hàng'}
        maxWidth="520px"
      >
        {!createdOrders ? (
          <form onSubmit={handleCheckoutSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted, #6B7280)' }}>
              Đơn hàng sẽ được tách riêng theo từng cửa hàng ({cart.shopGroups.length} đơn). Tồn kho sẽ được trừ tự động và nguyên tử.
            </p>

            <Input
              label="Địa chỉ giao hàng (Bắt buộc)"
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="Nhập địa chỉ nhận hàng chi tiết..."
              required
            />

            {checkoutError && (
              <div
                style={{
                  padding: '0.75rem',
                  backgroundColor: 'var(--color-danger-bg, #FEF2F2)',
                  color: 'var(--color-danger, #DC2626)',
                  borderRadius: '12px',
                  fontSize: '0.875rem',
                }}
              >
                {checkoutError.message}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCheckoutModalOpen(false)}
                style={{ borderRadius: '9999px' }}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={isCheckingOut}
                style={{
                  borderRadius: '9999px',
                  background: 'var(--accent-primary, #141B29)',
                  color: 'var(--accent-primary-text, #FFFFFF)',
                  boxShadow: 'none',
                }}
              >
                Xác nhận đặt hàng
              </Button>
            </div>
          </form>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', textAlign: 'center', padding: '1rem 0' }}>
            <div style={{ color: 'var(--color-success, #16A34A)', display: 'flex', justifyContent: 'center' }}>
              <CheckCircle size={48} />
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary, #111827)' }}>
              Đã tạo {createdOrders.length} đơn hàng!
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted, #6B7280)' }}>
              Giỏ hàng của bạn đã được dọn sạch. Bạn có thể theo dõi tiến độ xử lý và giao hàng của từng đơn ngay bây giờ.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
              {createdOrders.map((ord) => (
                <div
                  key={ord.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '0.75rem 1rem',
                    backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                    border: '1px solid var(--border-subtle, #DCDFD9)',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                  }}
                >
                  <span>
                    Cửa hàng: <strong>{ord.shopName}</strong>
                  </span>
                  <span style={{ color: 'var(--text-primary, #111827)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                    {formatCurrencyVnd(ord.totalPrice)}
                  </span>
                </div>
              ))}
            </div>

            <Button
              variant="primary"
              size="md"
              style={{
                marginTop: '1rem',
                borderRadius: '9999px',
                background: 'var(--accent-primary, #141B29)',
                color: 'var(--accent-primary-text, #FFFFFF)',
                boxShadow: 'none',
              }}
              onClick={() => {
                setIsCheckoutModalOpen(false);
                navigate('/orders');
              }}
            >
              Xem danh sách đơn hàng
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
};
