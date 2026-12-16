/**
 * Format number into Vietnamese Dong currency string (e.g. "120.000 đ")
 */
export function formatCurrencyVnd(amount?: number | null): string {
  if (amount == null || isNaN(amount)) {
    return '0 đ';
  }

  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format ISO datetime string into readable Vietnamese date (e.g. "22/09/2026")
 */
export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

/**
 * Format ISO datetime string into readable Vietnamese format (e.g. "14:30 22/09/2026")
 */
export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

/**
 * Format ISO datetime into relative humanized string (e.g. "5 phút trước", "2 giờ trước")
 */
export function formatRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';

  const now = Date.now();
  const diffSec = Math.floor((now - date.getTime()) / 1000);

  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} ngày trước`;

  return formatDateTime(dateStr);
}

/**
 * Parse raw User-Agent strings into clean Vietnamese device names (e.g. "Chrome trên Windows").
 * Preserves already-friendly short labels.
 */
export function formatDeviceInfo(raw?: string | null): string {
  if (!raw || !raw.trim()) return 'Thiết bị không xác định';
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();

  // If it doesn't look like a raw User-Agent string, keep it as-is
  const looksLikeRawUa =
    lower.startsWith('mozilla/') ||
    lower.includes('applewebkit/') ||
    lower.includes('gecko/') ||
    trimmed.length > 55;

  if (!looksLikeRawUa) {
    return trimmed;
  }

  let browser = 'Trình duyệt';
  if (lower.includes('coc_coc_browser')) browser = 'Cốc Cốc';
  else if (lower.includes('edg/')) browser = 'Edge';
  else if (lower.includes('opr/') || lower.includes('opera')) browser = 'Opera';
  else if (lower.includes('chrome/') && !lower.includes('edg/')) browser = 'Chrome';
  else if (lower.includes('firefox/')) browser = 'Firefox';
  else if (lower.includes('safari/') && !lower.includes('chrome/')) browser = 'Safari';

  let os = '';
  if (lower.includes('iphone')) os = 'iPhone';
  else if (lower.includes('ipad')) os = 'iPad';
  else if (lower.includes('android')) os = 'Android';
  else if (lower.includes('windows')) os = 'Windows';
  else if (lower.includes('mac os x') || lower.includes('macintosh')) os = 'macOS';
  else if (lower.includes('linux')) os = 'Linux';

  return os ? `${browser} trên ${os}` : browser;
}
