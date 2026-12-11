import React, { useState, useEffect } from 'react';
import { X, User, Phone, Mail, CheckCircle2, AlertCircle } from 'lucide-react';
import { authService, UserProfile } from '../services/authService';
import { isFirebaseConfigured } from '../services/firebase';
import { GoogleSignInButton } from './GoogleSignInButton';
import { GooglePreviewModal } from './GooglePreviewModal';

interface CitizenSignInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: UserProfile) => void;
}

export const CitizenSignInModal: React.FC<CitizenSignInModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const currentUser = authService.getUser();
  const [name, setName] = useState<string>(currentUser.isSignedIn ? currentUser.name : '');
  const [contact, setContact] = useState<string>(
    currentUser.phone || currentUser.email || ''
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [showGooglePreview, setShowGooglePreview] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      const user = authService.getUser();
      setName(user.isSignedIn ? user.name : '');
      setContact(user.phone || user.email || '');
      setError(null);
      setShowGooglePreview(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  if (showGooglePreview) {
    return (
      <GooglePreviewModal
        isOpen={true}
        onClose={() => setShowGooglePreview(false)}
        onSuccess={(user) => {
          onSuccess?.(user);
          onClose();
        }}
      />
    );
  }

  const handleGoogleClick = async () => {
    setError(null);
    if (!isFirebaseConfigured) {
      setShowGooglePreview(true);
      return;
    }

    setIsSaving(true);
    try {
      const user = await authService.loginWithGoogle();
      onSuccess?.(user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Google sign-in failed.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedContact = contact.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    const isEmail = trimmedContact.includes('@');
    const digits = trimmedContact.replace(/\D/g, '');
    if (isEmail) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedContact)) {
        setError('Please enter a valid email address.');
        return;
      }
    } else if (digits.length < 10) {
      setError('Please enter a valid 10-digit mobile number or an email address.');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await authService.loginAsCitizen(trimmedName, trimmedContact);
      onSuccess?.(updated);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Could not save citizen profile.');
    } finally {
      setIsSaving(false);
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
            <h3 className="font-extrabold text-base text-[#173B57]">Citizen Sign In</h3>
            <p className="text-[11px] font-semibold text-[#4F7592]">
              Link your mobile or email to track your grievances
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
          <GoogleSignInButton onClick={handleGoogleClick} disabled={isSaving} />

          <div className="relative flex items-center py-0.5">
            <div className="flex-grow h-0.5 bg-[#EAF6FF]" />
            <span className="flex-shrink mx-3 text-[10px] uppercase tracking-wider font-extrabold text-[#4F7592]">
              or
            </span>
            <div className="flex-grow h-0.5 bg-[#EAF6FF]" />
          </div>

          {error && (
            <div className="p-3 bg-[#FCA5A5] text-[#7F1D1D] rounded-2xl text-xs font-bold flex items-start gap-2 shadow-clay-badge">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#173B57] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#0369A1]" />
              <span>Full Name</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="clay-input w-full min-h-[48px] px-4 text-sm"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#173B57] flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#0369A1]" />
              <span>Mobile Number or Email</span>
            </label>
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="e.g. +91 9876543210 or name@email.com"
              className="clay-input w-full min-h-[48px] px-4 text-sm"
              required
            />
            <p className="text-[11px] text-[#4F7592] flex items-center gap-1 font-medium">
              <Mail className="w-3 h-3 text-[#0369A1]" />
              <span>Used to link complaints to your My Complaints list.</span>
            </p>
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
              disabled={isSaving}
              className="clay-button flex-1 min-h-[48px] font-extrabold text-sm flex items-center justify-center gap-1.5 disabled:opacity-70"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Continue'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
