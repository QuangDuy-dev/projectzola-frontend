import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, Sparkles, Store } from 'lucide-react';
import { useCategories, useProductSearch, useShopSearch } from '../../hooks/useShopping';
import { useCart } from '../../hooks/useCart';
import { useDebounce } from '../../hooks/useDebounce';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { SafeImage } from '../../components/common/SafeImage';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { formatCurrencyVnd } from '../../utils/formatters';

const softCardStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
  border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
  borderRadius: '18px',
  boxShadow: 'var(--shadow-soft, var(--shadow-card, 0 6px 20px rgba(0, 0, 0, 0.05), 0 1px 4px rgba(0, 0, 0, 0.03)))',
};

export const ShoppingHomePage: React.FC = () => {
  const navigate = useNavigate();
  const { addItem, isAddingItem } = useCart();

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [activeTab, setActiveTab] = useState<'products' | 'shops'>('products');
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
  const [sortOption, setSortOption] = useState('newest');
  const [page, setPage] = useState(1);

  // Queries
  const { data: categories } = useCategories();
  const { data: productsData, isLoading: isProductsLoading } = useProductSearch({
    q: debouncedSearch || undefined,
    categoryId: selectedCategory,
    sort: sortOption,
    page,
    pageSize: 20,
  });

  const { data: shopsData, isLoading: isShopsLoading } = useShopSearch(
    debouncedSearch || undefined,
    page,
    20
  );

  const handleAddToCart = async (e: React.MouseEvent, productId: string) => {
    e.stopPropagation();
    try {
      await addItem({ productId, quantity: 1 });
      alert('Đã thêm sản phẩm vào giỏ hàng!');
    } catch (err: any) {
      alert(err.message || 'Lỗi thêm vào giỏ.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Soft UI Minimalist Hero Card */}
      <div
        style={{
          ...softCardStyle,
          padding: '1.75rem',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '-60px',
            right: '-40px',
            width: '240px',
            height: '240px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(20, 27, 41, 0.06) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    backgroundColor: 'var(--accent-primary, #141B29)',
                    color: 'var(--accent-primary-text, #FFFFFF)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '0.28rem 0.75rem',
                    borderRadius: '9999px',
                    letterSpacing: '0.03em',
                  }}
                >
                  <Sparkles size={12} /> ZOLA.VN MALL
                </span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, var(--color-text-muted, #6B7280))', fontWeight: 500 }}>
                  • Gian hàng chính hãng chọn lọc
                </span>
              </div>
              <h1
                style={{
                  fontSize: '1.65rem',
                  fontWeight: 700,
                  letterSpacing: '-0.025em',
                  margin: 0,
                  lineHeight: 1.25,
                  color: 'var(--text-primary, var(--color-text, #111827))',
                }}
              >
                Khám phá sản phẩm & cửa hàng nổi bật
              </h1>
              <p style={{ color: 'var(--text-muted, var(--color-text-muted, #6B7280))', fontSize: '0.875rem', marginTop: '0.35rem' }}>
                Freeship toàn quốc • Đổi trả trong 7 ngày • Thanh toán an toàn
              </p>
            </div>

            {/* Segmented Tab Switcher */}
            <div
              style={{
                display: 'inline-flex',
                padding: '0.25rem',
                borderRadius: '9999px',
                backgroundColor: 'var(--bg-surface-alt, var(--color-surface-hover, #F2F3F0))',
                border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
                gap: '0.25rem',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveTab('products');
                  setPage(1);
                }}
                style={{
                  padding: '0.45rem 1rem',
                  borderRadius: '9999px',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  backgroundColor: activeTab === 'products' ? 'var(--accent-primary, #141B29)' : 'transparent',
                  color: activeTab === 'products' ? 'var(--accent-primary-text, #FFFFFF)' : 'var(--text-muted, var(--color-text-muted, #6B7280))',
                  transition: 'all 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                Sản phẩm Mall
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('shops');
                  setPage(1);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.45rem 1rem',
                  borderRadius: '9999px',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  backgroundColor: activeTab === 'shops' ? 'var(--accent-primary, #141B29)' : 'transparent',
                  color: activeTab === 'shops' ? 'var(--accent-primary-text, #FFFFFF)' : 'var(--text-muted, var(--color-text-muted, #6B7280))',
                  transition: 'all 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <Store size={14} /> Gian hàng Shop
              </button>
            </div>
          </div>

          {/* Pill Search Input with 300ms debounce */}
          <div style={{ position: 'relative' }}>
            <Search
              size={17}
              style={{
                position: 'absolute',
                left: '1.1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted, var(--color-text-muted, #6B7280))',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder={
                activeTab === 'products'
                  ? 'Tìm kiếm tên sản phẩm, mã SKU, thương hiệu uy tín...'
                  : 'Tìm theo tên gian hàng, nhà bán hàng...'
              }
              style={{
                width: '100%',
                height: '44px',
                padding: '0 1.25rem 0 2.75rem',
                borderRadius: '9999px',
                backgroundColor: 'var(--bg-surface-alt, var(--color-surface-hover, #F2F3F0))',
                border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
                color: 'var(--text-primary, var(--color-text, #111827))',
                fontSize: '0.875rem',
                outline: 'none',
                transition: 'border-color 180ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Filter and Categories Bar */}
      {activeTab === 'products' && (
        <div
          style={{
            ...softCardStyle,
            borderRadius: '16px',
            padding: '0.9rem 1.15rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          {/* Category Filter Pills */}
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory(undefined);
                setPage(1);
              }}
              style={{
                padding: '0.4rem 0.9rem',
                borderRadius: '9999px',
                fontSize: '0.8rem',
                fontWeight: 600,
                backgroundColor: !selectedCategory
                  ? 'var(--accent-primary, #141B29)'
                  : 'var(--bg-surface-alt, var(--color-surface-hover, #F2F3F0))',
                color: !selectedCategory
                  ? 'var(--accent-primary-text, #FFFFFF)'
                  : 'var(--text-primary, var(--color-text, #111827))',
                border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
                transition: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              Tất cả danh mục
            </button>

            {categories?.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setPage(1);
                  }}
                  style={{
                    padding: '0.4rem 0.9rem',
                    borderRadius: '9999px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    backgroundColor: isSelected
                      ? 'var(--accent-primary, #141B29)'
                      : 'var(--bg-surface-alt, var(--color-surface-hover, #F2F3F0))',
                    color: isSelected
                      ? 'var(--accent-primary-text, #FFFFFF)'
                      : 'var(--text-primary, var(--color-text, #111827))',
                    border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
                    transition: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* Sort Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, var(--color-text-muted, #6B7280))', fontWeight: 500 }}>
              Sắp xếp:
            </span>
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value)}
              style={{
                padding: '0.4rem 0.85rem',
                borderRadius: '9999px',
                border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
                backgroundColor: 'var(--bg-surface-alt, var(--color-surface-hover, #F2F3F0))',
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: 'var(--text-primary, var(--color-text, #111827))',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="newest">Mới nhất</option>
              <option value="price_asc">Giá: Thấp đến Cao</option>
              <option value="price_desc">Giá: Cao đến Thấp</option>
              <option value="name_asc">Tên: A-Z</option>
            </select>
          </div>
        </div>
      )}

      {/* Main Grid: Products Tab */}
      {activeTab === 'products' && (
        <>
          {isProductsLoading && <LoadingState message="Đang tìm kiếm sản phẩm..." />}

          {!isProductsLoading && productsData?.items.length === 0 && (
            <EmptyState title="Không tìm thấy sản phẩm nào" message="Hãy thử tìm kiếm với từ khóa khác hoặc bỏ chọn danh mục." />
          )}

          {!isProductsLoading && productsData && productsData.items.length > 0 && (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                  gap: '1rem',
                }}
              >
                {productsData.items.map((product) => (
                  <Card
                    key={product.id}
                    hoverable
                    className="card-hover-lift"
                    onClick={() => navigate(`/products/${product.id}`)}
                    style={{
                      ...softCardStyle,
                      borderRadius: '16px',
                      cursor: 'pointer',
                      padding: 0,
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    <div
                      style={{
                        height: '196px',
                        width: '100%',
                        backgroundColor: 'var(--bg-surface-alt, var(--color-surface-hover, #F2F3F0))',
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      <SafeImage
                        src={product.thumbnailUrl}
                        alt={product.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          top: '10px',
                          left: '10px',
                          backgroundColor: 'var(--accent-primary, #141B29)',
                          color: 'var(--accent-primary-text, #FFFFFF)',
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          padding: '0.2rem 0.6rem',
                          borderRadius: '9999px',
                          letterSpacing: '0.04em',
                        }}
                      >
                        MALL
                      </span>
                    </div>

                    <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', flex: 1, gap: '0.45rem' }}>
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/shops/${product.shop.id}`);
                        }}
                        style={{
                          fontSize: '0.75rem',
                          color: 'var(--text-muted, var(--color-text-muted, #6B7280))',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          fontWeight: 500,
                        }}
                      >
                        <Store size={13} /> {product.shop.name}
                      </span>

                      <h4
                        style={{
                          fontSize: '0.925rem',
                          fontWeight: 600,
                          color: 'var(--text-primary, var(--color-text, #111827))',
                          lineClamp: 2,
                          display: '-webkit-box',
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          lineHeight: 1.4,
                        }}
                      >
                        {product.name}
                      </h4>

                      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.65rem' }}>
                        <div>
                          <div
                            style={{
                              fontSize: '1.08rem',
                              fontWeight: 700,
                              color: 'var(--text-primary, var(--color-text, #111827))',
                              letterSpacing: '-0.02em',
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {formatCurrencyVnd(product.price)}
                          </div>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 600,
                              color: product.stock > 0 ? 'var(--color-success, #16A34A)' : 'var(--color-danger, #DC2626)',
                            }}
                          >
                            {product.stock > 0 ? `Còn ${product.stock} sp` : 'Hết hàng'}
                          </span>
                        </div>

                        <Button
                          variant="primary"
                          size="sm"
                          disabled={product.stock <= 0 || isAddingItem}
                          onClick={(e) => handleAddToCart(e, product.id)}
                          style={{
                            borderRadius: '9999px',
                            width: '38px',
                            height: '38px',
                            padding: 0,
                            background: 'var(--accent-primary, #141B29)',
                            color: 'var(--accent-primary-text, #FFFFFF)',
                            boxShadow: 'none',
                          }}
                          title="Thêm vào giỏ"
                        >
                          <ShoppingCart size={16} />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              <Pagination
                currentPage={productsData.page}
                totalPages={productsData.totalPages}
                onPageChange={(p) => setPage(p)}
              />
            </>
          )}
        </>
      )}

      {/* Main Grid: Shops Tab */}
      {activeTab === 'shops' && (
        <>
          {isShopsLoading && <LoadingState message="Đang tìm kiếm cửa hàng..." />}

          {!isShopsLoading && shopsData?.items.length === 0 && (
            <EmptyState title="Không tìm thấy cửa hàng nào" message="Thử tìm kiếm với tên cửa hàng khác." />
          )}

          {!isShopsLoading && shopsData && shopsData.items.length > 0 && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                {shopsData.items.map((shop) => (
                  <Card
                    key={shop.id}
                    hoverable
                    className="card-hover-lift"
                    onClick={() => navigate(`/shops/${shop.id}`)}
                    style={{
                      ...softCardStyle,
                      borderRadius: '16px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem',
                      padding: '1.25rem',
                    }}
                  >
                    <div
                      style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '50%',
                        overflow: 'hidden',
                        backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                        flexShrink: 0,
                        border: '1px solid var(--border-subtle, #DCDFD9)',
                      }}
                    >
                      <SafeImage src={shop.logoUrl || (shop as any).avatarUrl} alt={shop.name} />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', minWidth: 0 }}>
                      <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary, var(--color-text, #111827))' }}>
                        {shop.name}
                      </h4>
                      <p
                        style={{
                          fontSize: '0.8125rem',
                          color: 'var(--text-muted, var(--color-text-muted, #6B7280))',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {shop.description || 'Cửa hàng chính hãng trên Zola.vn'}
                      </p>
                      <span
                        style={{
                          display: 'inline-block',
                          alignSelf: 'flex-start',
                          marginTop: '0.15rem',
                          fontSize: '0.72rem',
                          color: 'var(--text-primary, var(--color-text, #111827))',
                          backgroundColor: 'var(--bg-surface-alt, #F2F3F0)',
                          padding: '0.18rem 0.6rem',
                          borderRadius: '9999px',
                          fontWeight: 600,
                        }}
                      >
                        {shop.productCount} sản phẩm
                      </span>
                    </div>
                  </Card>
                ))}
              </div>

              <Pagination
                currentPage={shopsData.page}
                totalPages={shopsData.totalPages}
                onPageChange={(p) => setPage(p)}
              />
            </>
          )}
        </>
      )}
    </div>
  );
};
