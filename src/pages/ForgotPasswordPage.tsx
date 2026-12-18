import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const ForgotPasswordPage: React.FC = () => {
  const { requestPasswordReset } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
      showToast('Đã gửi hướng dẫn khôi phục mật khẩu tới email của bạn.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể gửi yêu cầu.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] pt-24 pb-16 flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-[#121215] p-7 shadow-2xl space-y-6">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại đăng nhập
        </Link>

        {sent ? (
          <div className="space-y-4 text-center py-4">
            <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto" />
            <h1 className="font-display text-3xl text-white">Đã Gửi Email Khôi Phục</h1>
            <p className="text-sm text-zinc-400">
              Vui lòng kiểm tra hộp thư <strong className="text-white">{email}</strong> và làm
              theo liên kết đặt lại mật khẩu.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <h1 className="font-display text-3xl text-white">Quên Mật Khẩu</h1>
              <p className="text-xs text-zinc-400">
                Nhập địa chỉ email đã đăng ký để nhận liên kết đặt lại mật khẩu.
              </p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Email tài khoản
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ban@example.com"
                    className="w-full rounded-md border border-zinc-800 bg-[#080808] pl-10 pr-3.5 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-md bg-[#E50914] hover:bg-[#f6121d] py-3 text-sm font-bold uppercase tracking-wider text-white"
              >
                {submitting ? 'Đang gửi...' : 'Gửi liên kết đặt lại'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
