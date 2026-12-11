import React, { useState } from 'react';
import { X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { authService, UserProfile } from '../services/authService';

interface GooglePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: UserProfile) => void;
}

export const GooglePreviewModal: React.FC<GooglePreviewModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your Google account name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid Gmail or Google email address.');
      return;
    }

    setIsLoading(true);
    try {
      const user = await authService.loginWithGoogle(name.trim(), email.trim());
      onSuccess?.(user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1100] bg-[#173B57]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
      <div
        className="w-full max-w-sm clay-card p-5 space-y-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-base text-[#173B57]">Sign in with Google</h3>
            <p className="text-[11px] font-semibold text-[#4F7592]">
              Local demo mode (Firebase keys not yet in .env)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="clay-button-secondary w-9 h-9 rounded-full flex items-center justify-center text-[#173B57]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div className="p-3 bg-[#FCA5A5] text-[#7F1D1D] rounded-2xl text-xs font-bold flex items-start gap-2 shadow-clay-badge">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#173B57] block">Google Account Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="clay-input w-full min-h-[48px] px-4 text-sm"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#173B57] block">Gmail Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@gmail.com"
              className="clay-input w-full min-h-[48px] px-4 text-sm"
              required
            />
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="clay-button-secondary flex-1 min-h-[48px] font-bold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="clay-button flex-1 min-h-[48px] font-extrabold text-sm flex items-center justify-center gap-1.5 disabled:opacity-70"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isLoading ? 'Signing in...' : 'Continue'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
