import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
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
  const [desktopDrawerOpen, setDesktopDrawerOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Global Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestionsResponse | null>(null);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const avatarMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarMenuOpen(false);
    setDesktopDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!desktopDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDesktopDrawerOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [desktopDrawerOpen]);

  useEffect(() => {
    if (!avatarMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(e.target as Node)) {
        setAvatarMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAvatarMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [avatarMenuOpen]);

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

  // Contextual Page Title & Secondary Links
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
          padding: '0 20px 20px',
          display: 'flex',
          gap: '16px',
          alignItems: 'flex-start',
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        {/* ZONE 3: Top Header Bar + Main Content Area */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <header
            style={{
              position: 'sticky',
              top: 0,
              zIndex: 90,
              width: '100%',
              boxSizing: 'border-box',
              marginTop: isScrolled ? '0px' : '14px',
              borderRadius: isScrolled ? '0 0 18px 18px' : '18px',
              backgroundColor: isScrolled
                ? 'color-mix(in srgb, var(--bg-card) 86%, transparent)'
                : 'var(--bg-card)',
              backdropFilter: isScrolled ? 'blur(16px) saturate(160%)' : 'none',
              WebkitBackdropFilter: isScrolled ? 'blur(16px) saturate(160%)' : 'none',
              border: '1px solid var(--border-subtle)',
              boxShadow: isScrolled ? '0 10px 30px rgba(0, 0, 0, 0.08)' : 'var(--shadow-soft)',
              padding: '10px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              transition:
                'margin-top 260ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 260ms cubic-bezier(0.22, 1, 0.36, 1), background-color 240ms ease, box-shadow 260ms ease',
            }}
          >
            {/* Left: Hamburger + Brand + Breadcrumb */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <button
                type="button"
                onClick={() => setDesktopDrawerOpen(true)}
                aria-label="Mở menu điều hướng"
                aria-expanded={desktopDrawerOpen}
                title="Mở menu"
                className="spring-transition press-scale"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-alt)',
                  color: 'var(--text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  cursor: 'pointer',
                }}
              >
                <Menu size={18} />
              </button>
              <button
                type="button"
                onClick={() => navigate('/feed')}
                title="Zola.vn"
                className="press-scale"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-text)',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  cursor: 'pointer',
                }}
              >
                Z
              </button>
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

              <button
                type="button"
                onClick={() => navigate('/notifications')}
                title="Thông báo"
                aria-label="Thông báo"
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
                <Bell size={17} />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-4px',
                      right: '-4px',
                      backgroundColor: 'var(--danger, #e53935)',
                      color: '#ffffff',
                      fontSize: '0.625rem',
                      fontWeight: 700,
                      padding: '1px 5px',
                      borderRadius: '999px',
                      border: '2px solid var(--bg-card)',
                      lineHeight: 1.2,
                    }}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {isAuthenticated ? (
                <div ref={avatarMenuRef} style={{ position: 'relative' }}>
                  <button
                    type="button"
                    onClick={() => setAvatarMenuOpen((prev) => !prev)}
                    aria-expanded={avatarMenuOpen}
                    aria-haspopup="menu"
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

                  {avatarMenuOpen && (
                    <div
                      role="menu"
                      aria-label="Menu tài khoản"
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 10px)',
                        right: 0,
                        width: '280px',
                        zIndex: 1200,
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '18px',
                        boxShadow: '0 18px 40px rgba(0, 0, 0, 0.16)',
                        padding: '8px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                      }}
                    >
                      {/* Header */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '10px 10px 12px',
                        }}
                      >
                        <UserAvatar
                          avatarUrl={user?.avatarUrl}
                          displayName={user?.displayName || user?.username || 'User'}
                          size={40}
                          clickable={false}
                        />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontSize: '0.9375rem',
                              fontWeight: 700,
                              color: 'var(--text-primary)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {user?.displayName || user?.username}
                          </div>
                          {user?.username && (
                            <div
                              style={{
                                fontSize: '0.75rem',
                                color: 'var(--text-muted)',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              @{user.username}
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setAvatarMenuOpen(false);
                              navigate('/profile');
                            }}
                            style={{
                              marginTop: '4px',
                              padding: 0,
                              border: 'none',
                              background: 'none',
                              color: 'var(--accent-primary)',
                              fontSize: '0.75rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Xem trang cá nhân
                          </button>
                        </div>
                      </div>

                      <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)', margin: '4px 6px' }} />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAvatarMenuOpen(false);
                          navigate('/orders');
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          width: '100%',
                          padding: '9px 10px',
                          borderRadius: '10px',
                          border: 'none',
                          backgroundColor: 'transparent',
                          color: 'var(--text-primary)',
                          fontSize: '0.875rem',
                          fontWeight: 500,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <Package size={17} />
                        <span style={{ flex: 1 }}>Đơn hàng của tôi</span>
                        <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} />
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAvatarMenuOpen(false);
                          navigate('/cart');
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          width: '100%',
                          padding: '9px 10px',
                          borderRadius: '10px',
                          border: 'none',
                          backgroundColor: 'transparent',
                          color: 'var(--text-primary)',
                          fontSize: '0.875rem',
                          fontWeight: 500,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <ShoppingCart size={17} />
                        <span style={{ flex: 1 }}>Giỏ hàng</span>
                        {itemCount > 0 && (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                            {itemCount}
                          </span>
                        )}
                      </button>

                      {role === 'ShopOwner' && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setAvatarMenuOpen(false);
                            navigate('/shop-owner');
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            width: '100%',
                            padding: '9px 10px',
                            borderRadius: '10px',
                            border: 'none',
                            backgroundColor: 'transparent',
                            color: 'var(--text-primary)',
                            fontSize: '0.875rem',
                            fontWeight: 500,
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <Store size={17} />
                          <span style={{ flex: 1 }}>Kênh Chủ Shop</span>
                          <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} />
                        </button>
                      )}

                      {role === 'Shipper' && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setAvatarMenuOpen(false);
                            navigate('/shipper');
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            width: '100%',
                            padding: '9px 10px',
                            borderRadius: '10px',
                            border: 'none',
                            backgroundColor: 'transparent',
                            color: 'var(--text-primary)',
                            fontSize: '0.875rem',
                            fontWeight: 500,
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <Truck size={17} />
                          <span style={{ flex: 1 }}>Kênh Shipper</span>
                          <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} />
                        </button>
                      )}

                      {role === 'Admin' && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setAvatarMenuOpen(false);
                            navigate('/admin');
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            width: '100%',
                            padding: '9px 10px',
                            borderRadius: '10px',
                            border: 'none',
                            backgroundColor: 'transparent',
                            color: 'var(--text-primary)',
                            fontSize: '0.875rem',
                            fontWeight: 500,
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <ShieldCheck size={17} />
                          <span style={{ flex: 1 }}>Quản trị hệ thống</span>
                          <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} />
                        </button>
                      )}

                      <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)', margin: '4px 6px' }} />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={toggleTheme}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          width: '100%',
                          padding: '9px 10px',
                          borderRadius: '10px',
                          border: 'none',
                          backgroundColor: 'transparent',
                          color: 'var(--text-primary)',
                          fontSize: '0.875rem',
                          fontWeight: 500,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        {theme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}
                        <span style={{ flex: 1 }}>
                          Giao diện: {theme === 'dark' ? 'Tối' : 'Sáng'}
                        </span>
                        <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} />
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAvatarMenuOpen(false);
                          navigate('/notifications');
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          width: '100%',
                          padding: '9px 10px',
                          borderRadius: '10px',
                          border: 'none',
                          backgroundColor: 'transparent',
                          color: 'var(--text-primary)',
                          fontSize: '0.875rem',
                          fontWeight: 500,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <Bell size={17} />
                        <span style={{ flex: 1 }}>Thông báo</span>
                        {unreadCount > 0 && (
                          <span
                            style={{
                              fontSize: '0.6875rem',
                              fontWeight: 700,
                              padding: '1px 6px',
                              borderRadius: '999px',
                              backgroundColor: 'var(--danger, #e53935)',
                              color: '#ffffff',
                            }}
                          >
                            {unreadCount > 9 ? '9+' : unreadCount}
                          </span>
                        )}
                      </button>

                      <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)', margin: '4px 6px' }} />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAvatarMenuOpen(false);
                          logout();
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          width: '100%',
                          padding: '9px 10px',
                          borderRadius: '10px',
                          border: 'none',
                          backgroundColor: 'transparent',
                          color: 'var(--danger, #e53935)',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <LogOut size={17} />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  )}
                </div>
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

        {/* GitHub-style Slide-Out Navigation Drawer */}
        <div
          onClick={() => setDesktopDrawerOpen(false)}
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.42)',
            zIndex: 1250,
            opacity: desktopDrawerOpen ? 1 : 0,
            pointerEvents: desktopDrawerOpen ? 'auto' : 'none',
            transition: 'opacity 260ms ease',
          }}
        />
        <aside
          aria-label="Menu điều hướng chính"
          aria-hidden={!desktopDrawerOpen}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            bottom: 0,
            width: '300px',
            maxWidth: '85vw',
            zIndex: 1300,
            backgroundColor: 'var(--bg-card)',
            borderRight: '1px solid var(--border-subtle)',
            borderRadius: '0 20px 20px 0',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.22)',
            display: 'flex',
            flexDirection: 'column',
            padding: '16px 12px',
            transform: desktopDrawerOpen ? 'translateX(0)' : 'translateX(-105%)',
            pointerEvents: desktopDrawerOpen ? 'auto' : 'none',
            transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
              {/* Drawer Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '4px 6px 14px',
                  borderBottom: '1px solid var(--border-subtle)',
                  marginBottom: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '11px',
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-text)',
                      fontWeight: 700,
                      fontSize: '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    Z
                  </div>
                  <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    Zola.vn
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDesktopDrawerOpen(false)}
                  aria-label="Đóng menu"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface-alt)',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Scrollable Navigation Groups */}
              <nav
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <div style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', padding: '4px 10px' }}>
                  Cộng đồng
                </div>
                {[
                  { to: '/feed', label: 'Bảng tin', icon: <Home size={18} /> },
                  { to: '/shorts', label: 'Video ngắn', icon: <Flame size={18} />, badge: 'HOT' },
                  { to: '/chat', label: 'Trò chuyện', icon: <MessageSquare size={18} /> },
                  { to: '/assistant', label: 'Trợ lý AI', icon: <Bot size={18} /> },
                ].map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setDesktopDrawerOpen(false)}
                    style={({ isActive }) => ({
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      fontSize: '0.875rem',
                      fontWeight: isActive ? 600 : 500,
                      backgroundColor: isActive ? 'var(--bg-surface-alt)' : 'transparent',
                      color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                      textDecoration: 'none',
                    })}
                  >
                    {item.icon}
                    <span style={{ flex: 1 }}>{item.label}</span>
                    {item.badge && (
                      <Badge variant="danger" style={{ fontSize: '0.625rem', padding: '1px 6px' }}>
                        {item.badge}
                      </Badge>
                    )}
                  </NavLink>
                ))}

                <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)', margin: '8px 6px' }} />

                <div style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', padding: '4px 10px' }}>
                  Mua sắm
                </div>
                {[
                  { to: '/shop', label: 'Cửa hàng', icon: <ShoppingBag size={18} /> },
                  { to: '/cart', label: 'Giỏ hàng', icon: <ShoppingCart size={18} />, badge: itemCount > 0 ? String(itemCount) : undefined },
                  { to: '/orders', label: 'Đơn hàng của tôi', icon: <Package size={18} /> },
                  { to: '/search', label: 'Tìm kiếm nâng cao', icon: <Search size={18} /> },
                ].map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setDesktopDrawerOpen(false)}
                    style={({ isActive }) => ({
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      fontSize: '0.875rem',
                      fontWeight: isActive ? 600 : 500,
                      backgroundColor: isActive ? 'var(--bg-surface-alt)' : 'transparent',
                      color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                      textDecoration: 'none',
                    })}
                  >
                    {item.icon}
                    <span style={{ flex: 1 }}>{item.label}</span>
                    {item.badge && (
                      <Badge variant="default" style={{ fontSize: '0.6875rem', padding: '1px 7px' }}>
                        {item.badge}
                      </Badge>
                    )}
                  </NavLink>
                ))}

                {(role === 'ShopOwner' || role === 'Shipper' || role === 'Admin') && (
                  <>
                    <div style={{ height: '1px', backgroundColor: 'var(--border-subtle)', margin: '8px 6px' }} />
                    <div style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', padding: '4px 10px' }}>
                      Quản lý
                    </div>
                    {role === 'ShopOwner' && (
                      <NavLink
                        to="/shop-owner"
                        onClick={() => setDesktopDrawerOpen(false)}
                        style={({ isActive }) => ({
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '9px 12px',
                          borderRadius: '10px',
                          fontSize: '0.875rem',
                          fontWeight: isActive ? 600 : 500,
                          backgroundColor: isActive ? 'var(--bg-surface-alt)' : 'transparent',
                          color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                          textDecoration: 'none',
                        })}
                      >
                        <Store size={18} />
                        <span>Kênh Chủ Shop</span>
                      </NavLink>
                    )}
                    {role === 'Shipper' && (
                      <NavLink
                        to="/shipper"
                        onClick={() => setDesktopDrawerOpen(false)}
                        style={({ isActive }) => ({
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '9px 12px',
                          borderRadius: '10px',
                          fontSize: '0.875rem',
                          fontWeight: isActive ? 600 : 500,
                          backgroundColor: isActive ? 'var(--bg-surface-alt)' : 'transparent',
                          color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                          textDecoration: 'none',
                        })}
                      >
                        <Truck size={18} />
                        <span>Kênh Shipper</span>
                      </NavLink>
                    )}
                    {role === 'Admin' && (
                      <NavLink
                        to="/admin"
                        onClick={() => setDesktopDrawerOpen(false)}
                        style={({ isActive }) => ({
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '9px 12px',
                          borderRadius: '10px',
                          fontSize: '0.875rem',
                          fontWeight: isActive ? 600 : 500,
                          backgroundColor: isActive ? 'var(--bg-surface-alt)' : 'transparent',
                          color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                          textDecoration: 'none',
                        })}
                      >
                        <ShieldCheck size={18} />
                        <span>Quản trị hệ thống</span>
                      </NavLink>
                    )}
                  </>
                )}
              </nav>

              {/* Drawer Footer */}
              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px', marginTop: '8px' }}>
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDesktopDrawerOpen(false);
                      logout();
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: 'transparent',
                      color: 'var(--danger, #e53935)',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <LogOut size={18} />
                    <span>Đăng xuất</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setDesktopDrawerOpen(false);
                      navigate('/login');
                    }}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-text)',
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Đăng nhập
                  </button>
                )}
              </div>
            </aside>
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
