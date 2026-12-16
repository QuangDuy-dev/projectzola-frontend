import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
  ChevronLeft,
  ChevronRight,
  FileText,
  Flame,
  Home,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  Sun,
  Truck,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useNotifications } from '../../hooks/useNotifications';
import { useUiStore } from '../../stores/uiStore';
import { searchService } from '../../services/api/services';
import { formatCurrencyVnd } from '../../utils/formatters';
import type { SearchSuggestionsResponse } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { SafeImage } from '../../components/common/SafeImage';
import { UserAvatar } from '../../components/common/UserAvatar';

type ThemeMode = 'light' | 'dark';

function getInitialTheme(): ThemeMode {
  try {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') return attr;
    const saved = localStorage.getItem('zola-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function applyThemeToDocument(mode: ThemeMode, persist: boolean) {
  document.documentElement.setAttribute('data-theme', mode);
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', mode);
  }
  if (persist) {
    try {
      localStorage.setItem('zola-theme', mode);
    } catch {
      // ignore storage errors
    }
  }
}

interface NavItemDef {
  to: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number | null;
}

export const MainLayout: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { itemCount } = useCart();
  const { unreadCount } = useNotifications();
  const { sidebarOpen, toggleSidebar, setSidebarOpen } = useUiStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [isSecondaryOpen, setIsSecondaryOpen] = useState(true);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  // Global Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestionsResponse | null>(null);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const toggleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyThemeToDocument(next, true);
  };

  // Sync theme with system changes (when no manual override) & cross-tab storage
  useEffect(() => {
    const mql = window.matchMedia?.('(prefers-color-scheme: dark)');
    const handleSystemChange = (e: MediaQueryListEvent) => {
      try {
        const saved = localStorage.getItem('zola-theme');
        if (!saved) {
          const next: ThemeMode = e.matches ? 'dark' : 'light';
          setTheme(next);
          applyThemeToDocument(next, false);
        }
      } catch {
        // ignore
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'zola-theme' && (e.newValue === 'light' || e.newValue === 'dark')) {
        setTheme(e.newValue);
        applyThemeToDocument(e.newValue, false);
      }
    };

    mql?.addEventListener('change', handleSystemChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      mql?.removeEventListener('change', handleSystemChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isMobile) {
          navigate('/search');
        } else {
          searchInputRef.current?.focus();
          setIsSearchOpen(true);
        }
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobile, navigate]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSuggestions(null);
      setIsLoadingSuggestions(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      setIsLoadingSuggestions(true);
      try {
        const res = await searchService.getSuggestions(trimmed);
        setSuggestions(res);
      } catch {
        setSuggestions(null);
      } finally {
        setIsLoadingSuggestions(false);
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setIsSearchOpen(false);
      navigate('/search');
      return;
    }
    setIsSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
      if (window.innerWidth > 768) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [setSidebarOpen]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname, setSidebarOpen]);

  const role = user?.role;

  const navItems: NavItemDef[] = useMemo(
    () => [
      { to: '/feed', label: 'Bảng tin', icon: <Home size={18} /> },
      { to: '/shorts', label: 'Video ngắn', icon: <Flame size={18} />, badge: 'HOT' },
      { to: '/shop', label: 'Cửa hàng', icon: <ShoppingBag size={18} /> },
      {
        to: '/cart',
        label: 'Giỏ hàng',
        icon: <ShoppingCart size={18} />,
        badge: itemCount > 0 ? itemCount : null,
      },
      { to: '/orders', label: 'Đơn hàng', icon: <Package size={18} /> },
      { to: '/chat', label: 'Trò chuyện', icon: <MessageSquare size={18} /> },
      {
        to: '/notifications',
        label: 'Thông báo',
        icon: <Bell size={18} />,
        badge: unreadCount > 0 ? unreadCount : null,
      },
      { to: '/assistant', label: 'Trợ lý AI', icon: <Bot size={18} /> },
      { to: '/profile', label: 'Tài khoản', icon: <UserIcon size={18} /> },
    ],
    [itemCount, unreadCount]
  );

  // Far-left Floating Icon Rail Items
  const railItems = useMemo(() => {
    const items: Array<{ to: string; label: string; icon: React.ReactNode; matchPrefix: string[]; badge?: number }> = [
      { to: '/shop', label: 'Mua sắm', icon: <ShoppingBag size={19} />, matchPrefix: ['/shop', '/products', '/shops', '/cart', '/search'] },
      { to: '/orders', label: 'Đơn hàng', icon: <Package size={19} />, matchPrefix: ['/orders'] },
      { to: '/feed', label: 'Bảng tin', icon: <Home size={19} />, matchPrefix: ['/feed'] },
      { to: '/shorts', label: 'Shorts', icon: <Flame size={19} />, matchPrefix: ['/shorts'] },
      { to: '/chat', label: 'Trò chuyện', icon: <MessageSquare size={19} />, matchPrefix: ['/chat'] },
      { to: '/assistant', label: 'Trợ lý AI', icon: <Bot size={19} />, matchPrefix: ['/assistant'] },
    ];

    if (role === 'ShopOwner') {
      items.push({ to: '/shop-owner', label: 'Kênh Chủ Shop', icon: <Store size={19} />, matchPrefix: ['/shop-owner'] });
    } else if (role === 'Shipper') {
      items.push({ to: '/shipper', label: 'Kênh Shipper', icon: <Truck size={19} />, matchPrefix: ['/shipper'] });
    } else if (role === 'Admin') {
      items.push({ to: '/admin', label: 'Quản trị', icon: <ShieldCheck size={19} />, matchPrefix: ['/admin'] });
    }

    items.push({
      to: '/notifications',
      label: 'Thông báo',
      icon: <Bell size={19} />,
      matchPrefix: ['/notifications'],
      badge: unreadCount > 0 ? unreadCount : undefined,
    });

    return items;
  }, [role, unreadCount]);

  // Contextual Secondary Sidebar & Breadcrumb Title
  const pageContext = useMemo(() => {
    const p = location.pathname;
    if (p.startsWith('/shop-owner')) {
      return {
        sectionTitle: 'Kênh Chủ Shop',
        pageTitle: 'Quản lý cửa hàng',
        primaryLinks: [
          { to: '/shop-owner', label: 'Tổng quan Shop', icon: <Store size={17} /> },
          { to: '/shop', label: 'Xem gian hàng', icon: <ShoppingBag size={17} /> },
          { to: '/notifications', label: 'Thông báo đơn', icon: <Bell size={17} />, badge: unreadCount > 0 ? unreadCount : null },
        ],
      };
    }
    if (p.startsWith('/shipper')) {
      return {
        sectionTitle: 'Kênh Giao Vận',
        pageTitle: 'Điều phối Shipper',
        primaryLinks: [
          { to: '/shipper', label: 'Đơn cần giao', icon: <Truck size={17} /> },
          { to: '/notifications', label: 'Cập nhật giao vận', icon: <Bell size={17} />, badge: unreadCount > 0 ? unreadCount : null },
        ],
      };
    }
    if (p.startsWith('/admin')) {
      return {
        sectionTitle: 'Quản Trị Hệ Thống',
        pageTitle: 'Admin Dashboard',
        primaryLinks: [
          { to: '/admin', label: 'Tổng quan hệ thống', icon: <ShieldCheck size={17} /> },
          { to: '/shop', label: 'Sàn thương mại', icon: <ShoppingBag size={17} /> },
          { to: '/feed', label: 'Kiểm duyệt bảng tin', icon: <Home size={17} /> },
        ],
      };
    }
    if (p.startsWith('/shop') || p.startsWith('/products') || p.startsWith('/shops') || p.startsWith('/cart') || p.startsWith('/orders') || p.startsWith('/search')) {
      const pageTitle = p.startsWith('/cart')
        ? 'Giỏ hàng'
        : p.startsWith('/orders')
        ? 'Đơn hàng của tôi'
        : p.startsWith('/search')
        ? 'Tìm kiếm'
        : p.startsWith('/products')
        ? 'Chi tiết sản phẩm'
        : p.startsWith('/shops')
        ? 'Gian hàng'
        : 'Cửa hàng Zola';
      return {
        sectionTitle: 'Mua sắm',
        pageTitle,
        primaryLinks: [
          { to: '/shop', label: 'Khám phá sản phẩm', icon: <ShoppingBag size={17} /> },
          { to: '/cart', label: 'Giỏ hàng', icon: <ShoppingCart size={17} />, badge: itemCount > 0 ? itemCount : null },
          { to: '/orders', label: 'Đơn hàng của tôi', icon: <Package size={17} /> },
          { to: '/search', label: 'Tìm kiếm nâng cao', icon: <Search size={17} /> },
        ],
      };
    }
    if (p.startsWith('/chat') || p.startsWith('/assistant')) {
      return {
        sectionTitle: 'Giao tiếp & AI',
        pageTitle: p.startsWith('/assistant') ? 'Trợ lý AI' : 'Trò chuyện',
        primaryLinks: [
          { to: '/chat', label: 'Tin nhắn & Nhóm', icon: <MessageSquare size={17} /> },
          { to: '/assistant', label: 'Trợ lý AI Zola', icon: <Bot size={17} /> },
          { to: '/notifications', label: 'Thông báo', icon: <Bell size={17} />, badge: unreadCount > 0 ? unreadCount : null },
        ],
      };
    }
    if (p.startsWith('/profile') || p.startsWith('/users') || p.startsWith('/notifications')) {
      return {
        sectionTitle: 'Cá nhân',
        pageTitle: p.startsWith('/notifications') ? 'Thông báo' : 'Hồ sơ tài khoản',
        primaryLinks: [
          { to: '/profile', label: 'Trang cá nhân', icon: <UserIcon size={17} /> },
          { to: '/notifications', label: 'Thông báo', icon: <Bell size={17} />, badge: unreadCount > 0 ? unreadCount : null },
          { to: '/orders', label: 'Đơn hàng của tôi', icon: <Package size={17} /> },
        ],
      };
    }
    return {
      sectionTitle: 'Cộng đồng',
      pageTitle: p.startsWith('/shorts') ? 'Video ngắn' : 'Bảng tin',
      primaryLinks: [
        { to: '/feed', label: 'Bảng tin', icon: <Home size={17} /> },
        { to: '/shorts', label: 'Video ngắn', icon: <Flame size={17} />, badge: 'HOT' },
        { to: '/chat', label: 'Trò chuyện', icon: <MessageSquare size={17} /> },
        { to: '/shop', label: 'Cửa hàng', icon: <ShoppingBag size={17} /> },
      ],
    };
  }, [location.pathname, itemCount, unreadCount]);

  // Mobile Bottom Navigation Tabs (5 core tabs)
  const mobileBottomTabs = [
    { to: '/feed', label: 'Bảng tin', icon: <Home size={20} /> },
    { to: '/shorts', label: 'Shorts', icon: <Flame size={20} /> },
    { to: '/shop', label: 'Mua sắm', icon: <ShoppingBag size={20} /> },
    { to: '/chat', label: 'Tin nhắn', icon: <MessageSquare size={20} /> },
    { to: '/profile', label: 'Cá nhân', icon: <UserIcon size={20} /> },
  ];

  const renderSearchAutocomplete = () => {
    if (!isSearchOpen || searchQuery.trim().length === 0) return null;
    return (
      <div
        className="modal-spring-enter"
        style={{
          position: 'absolute',
          top: 'calc(100% + 10px)',
          left: 0,
          right: 0,
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-popover)',
          zIndex: 300,
          maxHeight: '440px',
          overflowY: 'auto',
          padding: '0.5rem',
        }}
      >
        {isLoadingSuggestions ? (
          <div style={{ padding: '0.9rem', textAlign: 'center', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
            Đang tìm gợi ý...
          </div>
        ) : (
          <>
            {suggestions?.users && suggestions.users.length > 0 && (
              <div style={{ marginBottom: '0.5rem' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', padding: '0.25rem 0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Users size={12} /> Mọi người
                </div>
                {suggestions.users.map((u) => (
                  <div
                    key={u.id}
                    onClick={() => {
                      setIsSearchOpen(false);
                      navigate(`/profile/${u.id}`);
                    }}
                    className="spring-transition"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.45rem 0.6rem',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-item-hover)')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <div style={{ width: '30px', height: '30px', borderRadius: '50%', overflow: 'hidden', flexShrink: 0, backgroundColor: 'var(--bg-surface-alt)' }}>
                      <SafeImage src={u.avatarUrl} alt={u.displayName} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {u.displayName}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>@{u.username}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {suggestions?.products && suggestions.products.length > 0 && (
              <div style={{ marginBottom: '0.5rem' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', padding: '0.25rem 0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <ShoppingBag size={12} /> Sản phẩm
                </div>
                {suggestions.products.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => {
                      setIsSearchOpen(false);
                      navigate(`/products/${p.id}`);
                    }}
                    className="spring-transition"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.45rem 0.6rem',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-item-hover)')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <div style={{ width: '32px', height: '32px', borderRadius: 'var(--radius-sm)', overflow: 'hidden', flexShrink: 0, backgroundColor: 'var(--bg-surface-alt)' }}>
                      <SafeImage src={p.thumbnailUrl} alt={p.name} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {p.name}
                      </div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-green)' }}>
                        {formatCurrencyVnd(p.price)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {suggestions?.shops && suggestions.shops.length > 0 && (
              <div style={{ marginBottom: '0.5rem' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', padding: '0.25rem 0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Store size={12} /> Cửa hàng
                </div>
                {suggestions.shops.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => {
                      setIsSearchOpen(false);
                      navigate(`/shops/${s.id}`);
                    }}
                    className="spring-transition"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      padding: '0.45rem 0.6rem',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-item-hover)')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <div style={{ width: '30px', height: '30px', borderRadius: 'var(--radius-sm)', overflow: 'hidden', flexShrink: 0, backgroundColor: 'var(--bg-surface-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {s.logoUrl ? <SafeImage src={s.logoUrl} alt={s.name} /> : <Store size={15} color="var(--text-primary)" />}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {s.name}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{s.productCount} sản phẩm</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {suggestions?.posts && suggestions.posts.length > 0 && (
              <div style={{ marginBottom: '0.5rem' }}>
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', padding: '0.25rem 0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <FileText size={12} /> Bài viết
                </div>
                {suggestions.posts.map((post) => (
                  <div
                    key={post.id}
                    onClick={() => {
                      setIsSearchOpen(false);
                      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}&type=posts`);
                    }}
                    className="spring-transition"
                    style={{
                      padding: '0.45rem 0.6rem',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-item-hover)')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {post.displayName || post.username}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {post.content}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const trimmed = searchQuery.trim();
                if (!trimmed) return;
                setIsSearchOpen(false);
                navigate(`/search?q=${encodeURIComponent(trimmed)}`);
              }}
              className="press-scale"
              style={{
                width: '100%',
                padding: '0.6rem 0.75rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-text)',
                fontWeight: 600,
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                marginTop: '0.25rem',
              }}
            >
              <Search size={14} />
              <span>Xem tất cả kết quả cho &ldquo;{searchQuery.trim()}&rdquo;</span>
            </button>
          </>
        )}
      </div>
    );
  };

  // =========================================================
  // DESKTOP 3-ZONE SOFT UI SHELL (> 768px)
  // =========================================================
  if (!isMobile) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: 'var(--bg-canvas)',
          padding: '20px',
          display: 'flex',
          gap: '16px',
          alignItems: 'flex-start',
          maxWidth: '100vw',
        }}
      >
        {/* ZONE 1: Far-left Floating Icon Rail */}
        <aside
          aria-label="Thanh điều hướng nhanh"
          style={{
            width: 'var(--rail-width)',
            height: 'calc(100vh - 40px)',
            position: 'sticky',
            top: '20px',
            flexShrink: 0,
            borderRadius: '28px',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-soft)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 0',
            zIndex: 110,
          }}
        >
          {/* Collapse / Expand Chevron Handle on right edge */}
          <button
            type="button"
            onClick={() => setIsSecondaryOpen((prev) => !prev)}
            title={isSecondaryOpen ? 'Thu gọn thanh phụ' : 'Mở rộng thanh phụ'}
            aria-label={isSecondaryOpen ? 'Thu gọn thanh phụ' : 'Mở rộng thanh phụ'}
            className="spring-transition press-scale"
            style={{
              position: 'absolute',
              right: '-12px',
              top: '26px',
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-sm)',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 120,
            }}
          >
            {isSecondaryOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
          </button>

          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => navigate('/feed')}
            title="Zola.vn"
            className="press-scale"
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '14px',
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
              fontWeight: 700,
              fontSize: '1.15rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            Z
          </button>

          {/* Main Section Icons */}
          <nav style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', width: '100%', padding: '0 8px' }}>
            {(() => {
              const activeRailIndex = railItems.findIndex((item) =>
                item.matchPrefix.some((prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`))
              );
              return activeRailIndex >= 0 ? (
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: '50%',
                    width: '42px',
                    height: '42px',
                    borderRadius: '14px',
                    backgroundColor: 'var(--accent-primary)',
                    boxShadow: 'var(--shadow-sm)',
                    transform: `translate(-50%, ${activeRailIndex * 48}px)`,
                    transition: 'transform 280ms var(--ease-spring-apple)',
                    pointerEvents: 'none',
                    zIndex: 0,
                  }}
                />
              ) : null;
            })()}
            {railItems.map((item) => {
              const isActive = item.matchPrefix.some(
                (prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`)
              );
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={item.label}
                  aria-label={item.label}
                  className="spring-transition press-scale"
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    width: '42px',
                    height: '42px',
                    borderRadius: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'transparent',
                    color: isActive ? 'var(--accent-primary-text)' : 'var(--text-muted)',
                  }}
                >
                  {item.icon}
                  {item.badge != null && item.badge > 0 && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '4px',
                        right: '4px',
                        minWidth: '16px',
                        height: '16px',
                        padding: '0 4px',
                        borderRadius: '999px',
                        backgroundColor: isActive ? 'var(--accent-green)' : 'var(--accent-red)',
                        color: '#FFFFFF',
                        fontSize: '0.625rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1.5px solid var(--bg-card)',
                      }}
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Bottom Profile Icon */}
          <NavLink
            to="/profile"
            title="Hồ sơ tài khoản"
            aria-label="Hồ sơ tài khoản"
            className="spring-transition press-scale"
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: location.pathname.startsWith('/profile')
                ? '2px solid var(--accent-primary)'
                : '1px solid var(--border-subtle)',
              overflow: 'hidden',
            }}
          >
            <UserAvatar
              avatarUrl={user?.avatarUrl}
              displayName={user?.displayName || user?.username || 'Zola'}
              size={36}
              clickable={false}
            />
          </NavLink>
        </aside>

        {/* ZONE 2: Contextual Secondary Sidebar */}
        <aside
          aria-label="Điều hướng ngữ cảnh"
          style={{
            width: isSecondaryOpen ? 'var(--sidebar-width)' : '0px',
            opacity: isSecondaryOpen ? 1 : 0,
            marginRight: isSecondaryOpen ? '0px' : '-16px',
            height: 'calc(100vh - 40px)',
            position: 'sticky',
            top: '20px',
            flexShrink: 0,
            borderRadius: '18px',
            backgroundColor: 'var(--bg-card)',
            border: isSecondaryOpen ? '1px solid var(--border-subtle)' : '1px solid transparent',
            boxShadow: isSecondaryOpen ? 'var(--shadow-soft)' : 'none',
            overflow: 'hidden',
            pointerEvents: isSecondaryOpen ? 'auto' : 'none',
            transition:
              'width 280ms var(--ease-spring-apple), opacity 220ms ease, margin-right 280ms var(--ease-spring-apple)',
            zIndex: 100,
          }}
        >
          <div
            style={{
              width: '224px',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '18px 12px',
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Active Section Header */}
              <div style={{ padding: '0 8px' }}>
                <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Khu vực
                </div>
                <div style={{ fontSize: '1.0625rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px', letterSpacing: '-0.01em' }}>
                  {pageContext.sectionTitle}
                </div>
              </div>

              {/* Contextual Primary Links */}
              <nav style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {(() => {
                  const activeSideIndex = pageContext.primaryLinks.findIndex(
                    (link) => location.pathname === link.to || location.pathname.startsWith(`${link.to}/`)
                  );
                  return activeSideIndex >= 0 ? (
                    <div
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: '39px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--accent-primary)',
                        boxShadow: 'var(--shadow-sm)',
                        transform: `translateY(${activeSideIndex * 43}px)`,
                        transition: 'transform 280ms var(--ease-spring-apple)',
                        pointerEvents: 'none',
                        zIndex: 0,
                      }}
                    />
                  ) : null;
                })()}
                {pageContext.primaryLinks.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    className="spring-transition press-scale"
                    style={({ isActive }) => ({
                      position: 'relative',
                      zIndex: 1,
                      minHeight: '39px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0.5rem 0.85rem',
                      borderRadius: '12px',
                      fontSize: '0.84rem',
                      whiteSpace: 'nowrap',
                      fontWeight: isActive ? 600 : 500,
                      backgroundColor: 'transparent',
                      color: isActive ? 'var(--accent-primary-text)' : 'var(--text-secondary)',
                    })}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      {link.icon}
                      <span>{link.label}</span>
                    </span>
                    {link.badge != null && (
                      <Badge variant={link.badge === 'HOT' ? 'danger' : 'default'}>{link.badge}</Badge>
                    )}
                  </NavLink>
                ))}
              </nav>
            </div>

            {/* Bottom Account Pill */}
            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={logout}
                  className="spring-transition press-scale"
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '12px',
                    backgroundColor: 'var(--bg-surface-alt)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-secondary)',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                  }}
                >
                  <LogOut size={15} />
                  <span>Đăng xuất</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="spring-transition press-scale"
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '12px',
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-text)',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                  }}
                >
                  Đăng nhập
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* ZONE 3: Top Header Bar + Main Content Area */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <header
            style={{
              position: 'sticky',
              top: '20px',
              zIndex: 90,
              borderRadius: '18px',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-soft)',
              padding: '10px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            {/* Left: Breadcrumb / Page Context */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                Zola.vn
              </span>
              <span style={{ fontSize: '0.8125rem', color: 'var(--text-subtle)' }}>/</span>
              <span
                style={{
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {pageContext.pageTitle}
              </span>
            </div>

            {/* Center: Pill-shaped Global Search (⌘K) */}
            <div ref={searchContainerRef} style={{ position: 'relative', flex: '0 1 380px', width: '100%' }}>
              <form
                onSubmit={handleSearchSubmit}
                className="spring-transition"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.42rem 0.9rem',
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderRadius: '999px',
                  border: `1px solid ${isSearchOpen ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                  boxShadow: isSearchOpen ? '0 0 0 3px var(--accent-primary-soft)' : 'none',
                }}
              >
                <Search size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setIsSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsSearchOpen(true);
                  }}
                  placeholder="Tìm sản phẩm, cửa hàng, mọi người..."
                  style={{
                    flex: 1,
                    border: 'none',
                    outline: 'none',
                    backgroundColor: 'transparent',
                    color: 'var(--text-primary)',
                    fontSize: '0.83rem',
                    minWidth: 0,
                  }}
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSuggestions(null);
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Xóa từ khóa"
                    style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)', padding: '2px' }}
                  >
                    <X size={14} />
                  </button>
                ) : (
                  <kbd
                    onClick={() => navigate('/search')}
                    title="Mở trang tìm kiếm"
                    style={{
                      fontSize: '0.6875rem',
                      fontWeight: 600,
                      padding: '0.1rem 0.42rem',
                      borderRadius: '999px',
                      backgroundColor: 'var(--bg-card)',
                      color: 'var(--text-muted)',
                      border: '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                    }}
                  >
                    ⌘K
                  </kbd>
                )}
              </form>
              {renderSearchAutocomplete()}
            </div>

            {/* Right: Theme Toggle + Cart Badge + User Profile Pill */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
                title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
                className="spring-transition press-scale"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-alt)',
                  color: 'var(--text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
              </button>

              <button
                type="button"
                onClick={() => navigate('/cart')}
                title="Giỏ hàng"
                aria-label="Giỏ hàng"
                className="spring-transition press-scale"
                style={{
                  position: 'relative',
                  width: '36px',
                  height: '36px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-alt)',
                  color: 'var(--text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ShoppingCart size={17} />
                {itemCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-4px',
                      right: '-4px',
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-text)',
                      fontSize: '0.625rem',
                      fontWeight: 700,
                      padding: '1px 5px',
                      borderRadius: '999px',
                      border: '2px solid var(--bg-card)',
                    }}
                  >
                    {itemCount}
                  </span>
                )}
              </button>

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  className="spring-transition press-scale"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '4px 12px 4px 4px',
                    borderRadius: '999px',
                    backgroundColor: 'var(--bg-surface-alt)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <UserAvatar
                    avatarUrl={user?.avatarUrl}
                    displayName={user?.displayName || user?.username || 'User'}
                    size={28}
                    clickable={false}
                  />
                  <span
                    style={{
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      maxWidth: '120px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {user?.displayName || user?.username}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="spring-transition press-scale"
                  style={{
                    padding: '0.45rem 1rem',
                    borderRadius: '999px',
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-text)',
                    fontWeight: 600,
                    fontSize: '0.8125rem',
                  }}
                >
                  Đăng nhập
                </button>
              )}
            </div>
          </header>

          {/* Content Outlet */}
          <main style={{ flex: 1, minWidth: 0, width: '100%' }}>
            <div key={location.pathname} className="page-spring-enter">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    );
  }

  // =========================================================
  // MOBILE / COMPACT SHELL (<= 768px)
  // =========================================================
  return (
    <div style={{ minHeight: '100vh', maxWidth: '100vw', overflowX: 'hidden', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-canvas)' }}>
      {/* Mobile Header */}
      <header
        className="glass-header"
        style={{
          height: 'var(--header-height)',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 0.85rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <button
            type="button"
            onClick={toggleSidebar}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-primary)',
              padding: '0.4rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-card)',
            }}
            aria-label="Toggle menu"
          >
            {sidebarOpen ? <X size={19} /> : <Menu size={19} />}
          </button>

          <div
            onClick={() => navigate('/feed')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '10px',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '1.05rem',
              }}
            >
              Z
            </div>
            <span style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              Zola.vn
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <button
            type="button"
            onClick={() => navigate('/search')}
            aria-label="Tìm kiếm"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '999px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Search size={16} />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '999px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <button
            type="button"
            onClick={() => navigate('/cart')}
            aria-label="Giỏ hàng"
            style={{
              position: 'relative',
              width: '34px',
              height: '34px',
              borderRadius: '999px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ShoppingCart size={16} />
            {itemCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-text)',
                  fontSize: '0.625rem',
                  fontWeight: 700,
                  padding: '1px 4px',
                  borderRadius: '999px',
                  border: '1.5px solid var(--bg-card)',
                }}
              >
                {itemCount}
              </span>
            )}
          </button>

          {isAuthenticated ? (
            <button type="button" onClick={() => navigate('/profile')} aria-label="Tài khoản">
              <UserAvatar
                avatarUrl={user?.avatarUrl}
                displayName={user?.displayName || user?.username || 'User'}
                size={32}
                clickable={false}
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/login')}
              style={{
                padding: '0.35rem 0.75rem',
                borderRadius: '999px',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-text)',
                fontWeight: 600,
                fontSize: '0.78rem',
              }}
            >
              Đăng nhập
            </button>
          )}
        </div>
      </header>

      {/* Mobile Slide-in Drawer */}
      <div
        onClick={() => setSidebarOpen(false)}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(17, 24, 39, 0.45)',
          backdropFilter: 'blur(4px)',
          zIndex: 190,
          opacity: sidebarOpen ? 1 : 0,
          pointerEvents: sidebarOpen ? 'auto' : 'none',
          transition: 'opacity 260ms var(--ease-spring-apple)',
        }}
      />
      <aside
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: '276px',
          maxWidth: '82%',
          backgroundColor: 'var(--bg-card)',
          boxShadow: 'var(--shadow-modal)',
          zIndex: 200,
          padding: '1.25rem 1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
          overflowY: 'auto',
          transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 300ms var(--ease-spring-apple)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-subtle)', marginBottom: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '10px',
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
              }}
            >
              Z
            </div>
            <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)' }}>Zola.vn</span>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} style={{ padding: '0.25rem', color: 'var(--text-muted)' }}>
            <X size={20} />
          </button>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.625rem 0.8rem',
                borderRadius: '12px',
                fontSize: '0.875rem',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? 'var(--accent-primary-text)' : 'var(--text-primary)',
                backgroundColor: isActive ? 'var(--accent-primary)' : 'transparent',
              })}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {item.icon}
                <span>{item.label}</span>
              </div>
              {item.badge != null && (
                <Badge variant={item.badge === 'HOT' ? 'danger' : 'primary'}>{item.badge}</Badge>
              )}
            </NavLink>
          ))}

          {role === 'ShopOwner' && (
            <NavLink
              to="/shop-owner"
              onClick={() => setSidebarOpen(false)}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.625rem 0.8rem',
                borderRadius: '12px',
                fontSize: '0.875rem',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? 'var(--accent-primary-text)' : 'var(--text-primary)',
                backgroundColor: isActive ? 'var(--accent-primary)' : 'transparent',
              })}
            >
              <Store size={18} />
              <span>Kênh Chủ Shop</span>
            </NavLink>
          )}

          {role === 'Shipper' && (
            <NavLink
              to="/shipper"
              onClick={() => setSidebarOpen(false)}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.625rem 0.8rem',
                borderRadius: '12px',
                fontSize: '0.875rem',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? 'var(--accent-primary-text)' : 'var(--text-primary)',
                backgroundColor: isActive ? 'var(--accent-primary)' : 'transparent',
              })}
            >
              <Truck size={18} />
              <span>Bảng Tin Shipper</span>
            </NavLink>
          )}

          {role === 'Admin' && (
            <NavLink
              to="/admin"
              onClick={() => setSidebarOpen(false)}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.625rem 0.8rem',
                borderRadius: '12px',
                fontSize: '0.875rem',
                fontWeight: isActive ? 600 : 500,
                color: isActive ? 'var(--accent-primary-text)' : 'var(--text-primary)',
                backgroundColor: isActive ? 'var(--accent-primary)' : 'transparent',
              })}
            >
              <ShieldCheck size={18} />
              <span>Admin Dashboard</span>
            </NavLink>
          )}

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => {
                logout();
                setSidebarOpen(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.625rem 0.8rem',
                borderRadius: '12px',
                fontSize: '0.875rem',
                color: 'var(--color-danger)',
                marginTop: '0.5rem',
                textAlign: 'left',
              }}
            >
              <LogOut size={18} />
              <span>Đăng xuất</span>
            </button>
          )}
        </nav>
      </aside>

      {/* Mobile Content Outlet */}
      <main
        style={{
          flex: 1,
          minWidth: 0,
          padding: '1rem 0.85rem calc(var(--bottom-nav-height) + 1.25rem)',
          width: '100%',
          margin: '0 auto',
        }}
      >
        <div key={location.pathname} className="page-spring-enter">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="glass-dock"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: 'var(--bottom-nav-height)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          padding: '0 0.5rem',
        }}
      >
        {mobileBottomTabs.map((tab) => {
          const isActive = location.pathname.startsWith(tab.to);
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
                color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                fontSize: '0.6875rem',
                fontWeight: isActive ? 700 : 500,
                padding: '6px 10px',
                transition: 'color 180ms ease, transform 200ms var(--ease-spring-apple)',
                transform: isActive ? 'scale(1.04)' : 'none',
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
