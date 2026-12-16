import React, { useEffect, useRef, useState } from 'react';
import { Bot, RefreshCw, Send, Sparkles, User, Zap } from 'lucide-react';
import { streamChatbotPost } from '../../services/sse/sseParser';
import { chatbotService } from '../../services/api/services';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

interface UiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isStreaming?: boolean;
  statusText?: string;
  metrics?: {
    category?: string;
    durationMs?: number;
    timeToFirstTokenMs?: number;
    totalTokens?: number;
  };
}

const CATEGORY_LABELS: Record<string, string> = {
  General: 'Tổng quát',
  Shopping: 'Mua sắm',
  Order: 'Đơn hàng',
  Orders: 'Đơn hàng',
  Social: 'Mạng xã hội',
  Shipper: 'Giao hàng',
  Support: 'Hỗ trợ',
  Product: 'Sản phẩm',
  Products: 'Sản phẩm',
};

export const AssistantPage: React.FC = () => {
  const [messages, setMessages] = useState<UiMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Xin chào! Tôi là trợ lý AI thông minh của Zola.vn. Tôi có thể hỗ trợ bạn tìm kiếm sản phẩm, giải đáp quy trình mua hàng, đăng bài viết, hoặc quy trình giao vận cho Shipper và Chủ Shop. Hãy hỏi tôi bất cứ điều gì!',
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || isGenerating) return;

    const userText = inputMessage.trim();
    setInputMessage('');

    const userMsgId = `user-${Date.now()}`;
    const assistantMsgId = `assistant-${Date.now()}`;

    // Append user message and blank assistant message with thinking status
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: 'user', content: userText },
      {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        isStreaming: true,
        statusText: 'Đang suy nghĩ câu trả lời...',
      },
    ]);

    setIsGenerating(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await streamChatbotPost(
        userText,
        {
          onStatus: (state) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, statusText: state === 'thinking' ? 'Đang soạn phản hồi...' : state } : m
              )
            );
          },
          onToken: (token) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, content: m.content + token, statusText: undefined } : m
              )
            );
          },
          onDone: (metrics) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, isStreaming: false, metrics } : m
              )
            );
          },
          onError: (err) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, content: m.content ? m.content + `\n\n[Lỗi: ${err}]` : err, isStreaming: false } : m
              )
            );
          },
        },
        controller.signal
      );
    } catch {
      // Error handled in callback
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const handleClearSession = async () => {
    if (window.confirm('Bạn có muốn xóa lịch sử ngữ cảnh hội thoại hiện tại?')) {
      try {
        await chatbotService.clearSession();
        setMessages([
          {
            id: 'welcome-reset',
            role: 'assistant',
            content: 'Đã làm mới phiên trò chuyện. Tôi có thể giúp gì tiếp cho bạn?',
          },
        ]);
      } catch (err: any) {
        alert('Lỗi làm mới: ' + err.message);
      }
    }
  };

  const sampleQuestions = [
    'Làm sao tìm sản phẩm và thêm vào giỏ hàng?',
    'Quy trình giao hàng của Shipper thế nào?',
    'Làm sao để hủy đơn hàng đã đặt?',
    'Shop đăng bán sản phẩm cần những gì?',
  ];

  return (
    <div style={{ width: '100%', maxWidth: '840px', minWidth: 0, margin: '0 auto', display: 'flex', flexDirection: 'column', height: 'calc(100vh - var(--header-height) - 3rem)' }}>
      {/* Soft UI Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
          padding: '1rem 1.25rem',
          borderRadius: '18px',
          border: '1px solid var(--border-subtle, var(--color-border-strong, #DCDFD9))',
          boxShadow: 'var(--shadow-card, 0 6px 20px rgba(0,0,0,0.05))',
          marginBottom: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '14px',
              backgroundColor: 'var(--accent-primary, #141B29)',
              color: 'var(--accent-primary-text, #FFFFFF)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Bot size={20} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', margin: 0 }}>
              Trợ lý AI Zola.vn
              <span style={{ fontSize: '0.6875rem', padding: '0.15rem 0.5rem', borderRadius: '999px', backgroundColor: 'var(--bg-surface-alt, #F2F3F0)', border: '1px solid var(--border-subtle, #DCDFD9)', color: 'var(--text-primary, #111827)', fontWeight: 600 }}>
                AI Assistant
              </span>
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #6B7280)' }}>
              Phản hồi thời gian thực • Hỗ trợ mua sắm & mạng xã hội Zola.vn
            </span>
          </div>
        </div>

        <Button variant="outline" size="sm" onClick={handleClearSession} title="Làm mới hội thoại" style={{ borderRadius: '999px' }}>
          <RefreshCw size={14} /> Làm mới phiên
        </Button>
      </div>

      {/* Messages Feed */}
      <Card
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
          backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
          borderRadius: '18px',
          border: '1px solid var(--border-subtle, #DCDFD9)',
          boxShadow: 'var(--shadow-card, 0 6px 20px rgba(0,0,0,0.05))',
        }}
      >
        {messages.map((msg) => {
          const isAssistant = msg.role === 'assistant';

          return (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                gap: '0.75rem',
                alignItems: 'flex-start',
                flexDirection: isAssistant ? 'row' : 'row-reverse',
              }}
            >
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: isAssistant ? 'var(--bg-surface-alt, #F2F3F0)' : 'var(--accent-primary, #141B29)',
                  color: isAssistant ? 'var(--text-primary, #111827)' : 'var(--accent-primary-text, #FFFFFF)',
                  border: isAssistant ? '1px solid var(--border-subtle, #DCDFD9)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {isAssistant ? <Bot size={16} /> : <User size={16} />}
              </div>

              <div style={{ maxWidth: '80%', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <div
                  style={{
                    padding: '0.875rem 1.125rem',
                    borderRadius: isAssistant
                      ? '18px 18px 18px 6px'
                      : '18px 18px 6px 18px',
                    backgroundColor: isAssistant ? 'var(--bg-surface-alt, #F2F3F0)' : 'var(--accent-primary, #141B29)',
                    color: isAssistant ? 'var(--text-primary, #111827)' : 'var(--accent-primary-text, #FFFFFF)',
                    border: isAssistant ? '1px solid var(--border-subtle, #DCDFD9)' : 'none',
                    fontSize: '0.9375rem',
                    lineHeight: 1.55,
                    whiteSpace: 'pre-line',
                    wordBreak: 'break-word',
                  }}
                >
                  {msg.statusText && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted, #6B7280)', fontSize: '0.875rem' }}>
                      <Sparkles size={16} className="animate-spin" />
                      <span>{msg.statusText}</span>
                    </div>
                  )}
                  {msg.content}
                </div>

                {/* Metrics footer when done */}
                {msg.metrics && (
                  <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted, #6B7280)', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', padding: '0 0.5rem' }}>
                    {msg.metrics.category && (
                      <span>
                        Phân loại: <strong>{CATEGORY_LABELS[msg.metrics.category] || msg.metrics.category}</strong>
                      </span>
                    )}
                    {msg.metrics.timeToFirstTokenMs != null && (
                      <span style={{ color: '#16A34A', display: 'inline-flex', alignItems: 'center', gap: '0.125rem' }}>
                        <Zap size={10} /> Phản hồi đầu: {msg.metrics.timeToFirstTokenMs}ms
                      </span>
                    )}
                    {msg.metrics.durationMs != null && <span>Tổng: {msg.metrics.durationMs}ms</span>}
                    {msg.metrics.totalTokens != null && <span>{msg.metrics.totalTokens} từ</span>}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </Card>

      {/* Suggested Quick Prompts */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', padding: '0.65rem 0', width: '100%' }}>
        {sampleQuestions.map((q, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setInputMessage(q)}
            style={{
              padding: '0.4rem 0.85rem',
              borderRadius: '999px',
              backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
              border: '1px solid var(--border-subtle, #DCDFD9)',
              color: 'var(--text-muted, #6B7280)',
              fontSize: '0.75rem',
              fontWeight: 500,
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 180ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Composer */}
      <form
        onSubmit={handleSendMessage}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          width: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
          backgroundColor: 'var(--bg-card, var(--color-surface, #FFFFFF))',
          padding: '0.5rem 0.65rem 0.5rem 1rem',
          borderRadius: '999px',
          border: '1px solid var(--border-subtle, #DCDFD9)',
          boxShadow: 'var(--shadow-card, 0 6px 20px rgba(0,0,0,0.05))',
        }}
      >
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Nhập câu hỏi bằng tiếng Việt (Ví dụ: Làm sao đặt hàng?)..."
          disabled={isGenerating}
          style={{
            flex: 1,
            minWidth: 0,
            padding: '0.5rem 0.75rem',
            border: 'none',
            outline: 'none',
            fontSize: '0.9375rem',
            backgroundColor: 'transparent',
          }}
        />
        <Button
          type="submit"
          variant="primary"
          disabled={!inputMessage.trim() || isGenerating}
          aria-label="Gửi câu hỏi"
          title="Gửi câu hỏi"
          style={{ borderRadius: 'var(--radius-full)', width: '40px', height: '40px', padding: 0, flexShrink: 0 }}
        >
          <Send size={18} />
        </Button>
      </form>
    </div>
  );
};
