import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Moon, ShieldCheck, Sun, UserPlus } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/api/services';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';

type ThemeMode = 'light' | 'dark';

function readTheme(): ThemeMode {
  try {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') return attr;
    const saved = localStorage.getItem('zola-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // ignore
  }
  return 'light';
}

export const RegisterPage: React.FC = () => {
  const { register, isRegistering, registerError } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [theme, setTheme] = useState<ThemeMode>(readTheme);

  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSuccessMsg, setOtpSuccessMsg] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const toggleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', next);
    try {
      localStorage.setItem('zola-theme', next);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleSendOtp = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setOtpError('Vui lòng nhập địa chỉ Gmail hợp lệ trước khi gửi mã OTP.');
      return;
    }

    setSendingOtp(true);
    setOtpError(null);
    setOtpSuccessMsg(null);
    try {
      const res = await authService.sendOtp({
        email: cleanEmail,
        purpose: 'Register',
      });
      setOtpSent(true);
      setResendCooldown(60);
      setDevOtpHint(res?.devOtpHint || null);
      setOtpSuccessMsg(`Mã OTP 6 chữ số đã được gửi tới ${cleanEmail}.`);
    } catch (err: any) {
      setOtpError(err?.message || 'Không thể gửi mã OTP. Vui lòng thử lại.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError(null);

    if (!username.trim() || !email.trim() || !displayName.trim() || !password) {
      return;
    }
    if (username.trim().length < 3) {
      setOtpError('Tên đăng nhập phải có ít nhất 3 ký tự.');
      return;
    }
    if (!/^[a-zA-Z0-9._-]{3,50}$/.test(username.trim())) {
      setOtpError('Tên đăng nhập chỉ được chứa chữ cái không dấu, chữ số, dấu chấm (.), gạch dưới (_) hoặc gạch ngang (-), không có khoảng trắng.');
      return;
    }
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setOtpError('Vui lòng nhập đủ 6 chữ số mã OTP xác thực Gmail.');
      return;
    }
    if (password.length < 6) {
      setOtpError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }

    try {
      await register({
        username: username.trim(),
        email: email.trim(),
        displayName: displayName.trim(),
        password,
        otpCode: otpCode.trim(),
      });
    } catch {
      // Handled by hook error state
    }
  };

  const displayError = otpError || registerError?.message;

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        backgroundColor: 'var(--bg-canvas)',
        position: 'relative',
      }}
    >
      {/* Top-right Light/Dark Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
        title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
        className="spring-transition press-scale"
        style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          width: '40px',
          height: '40px',
          borderRadius: '999px',
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-soft)',
          color: 'var(--text-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 20,
        }}
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <Card
        className="modal-spring-enter"
        style={{
          width: '100%',
          maxWidth: '520px',
          padding: '1.65rem 1.85rem',
          borderRadius: '22px',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '1.15rem' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '14px',
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '1.3rem',
              marginBottom: '0.6rem',
              boxShadow: 'var(--shadow-soft)',
            }}
          >
            Z
          </div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Tạo tài khoản mới
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.825rem', marginTop: '0.2rem' }}>
            Xác thực Gmail bằng OTP để tham gia cộng đồng Zola.vn
          </p>
        </div>

        {displayError && (
          <div
            style={{
              padding: '0.75rem 1rem',
              backgroundColor: 'var(--color-danger-bg)',
              border: '1px solid var(--color-danger-border)',
              color: 'var(--color-danger)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.875rem',
              marginBottom: '1.25rem',
            }}
          >
            {displayError}
          </div>
        )}

        {otpSuccessMsg && (
          <div
            style={{
              padding: '0.75rem 1rem',
              backgroundColor: 'var(--color-success-bg)',
              color: 'var(--color-success)',
              border: '1px solid var(--color-success-border)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.8125rem',
              marginBottom: '1rem',
            }}
          >
            {otpSuccessMsg}
          </div>
        )}

        {devOtpHint && (
          <div
            style={{
              padding: '0.65rem 0.85rem',
              backgroundColor: 'var(--color-warning-bg)',
              border: '1px solid var(--color-warning-border)',
              color: 'var(--color-warning)',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.8125rem',
              marginBottom: '1rem',
            }}
          >
            <strong>Chế độ thử nghiệm (SMTP chưa cấu hình):</strong> Mã OTP là{' '}
            <code style={{ fontWeight: 700, fontSize: '0.9rem' }}>{devOtpHint}</code>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <Input
              label="Tên đăng nhập"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ví dụ: nguyen.van_a"
              required
            />
            <Input
              label="Tên hiển thị"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Họ và tên của bạn"
              required
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <label
              htmlFor="register-email"
              style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}
            >
              Email (Gmail)
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'stretch' }}>
              <div style={{ flex: 1 }}>
                <Input
                  id="register-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (otpSent) {
                      setOtpSent(false);
                      setOtpSuccessMsg(null);
                    }
                  }}
                  placeholder="name@gmail.com"
                  required
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleSendOtp}
                isLoading={sendingOtp}
                disabled={resendCooldown > 0 || sendingOtp}
                style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
              >
                <Mail size={15} />
                {resendCooldown > 0 ? `Gửi lại (${resendCooldown}s)` : otpSent ? 'Gửi lại OTP' : 'Gửi mã OTP'}
              </Button>
            </div>
          </div>

          <Input
            label="Mã xác thực OTP (6 chữ số)"
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="Nhập 6 chữ số nhận được qua Gmail"
            inputMode="numeric"
            maxLength={6}
            required
          />

          <Input
            label="Mật khẩu"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Ít nhất 6 ký tự"
            minLength={6}
            required
          />

          <Button type="submit" variant="primary" size="lg" isLoading={isRegistering} style={{ marginTop: '0.35rem', width: '100%' }}>
            {otpSent ? <ShieldCheck size={18} /> : <UserPlus size={18} />}
            Đăng ký tài khoản
          </Button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Đã có tài khoản?{' '}
          <Link to="/login" style={{ color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: '3px' }}>
            Đăng nhập
          </Link>
        </div>
      </Card>
    </div>
  );
};
