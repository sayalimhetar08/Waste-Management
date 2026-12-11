import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Camera,
  CheckCircle2,
  AlertCircle,
  Upload,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { Complaint, ComplaintStatus } from '../types';
import { StatusBadge } from './StatusBadge';
import {
  compressImageToUnder300KB,
  uploadPhotoToCloudinary,
} from '../services/imageUploadService';

interface AdminUpdateModalProps {
  complaint: Complaint | null;
  onClose: () => void;
  onUpdate: (
    id: string,
    newStatus: ComplaintStatus,
    note: string,
    afterPhotoUrl?: string
  ) => void;
}

export const AdminUpdateModal: React.FC<AdminUpdateModalProps> = ({
  complaint,
  onClose,
  onUpdate,
}) => {
  const [status, setStatus] = useState<ComplaintStatus>(complaint?.status || 'Assigned');
  const [note, setNote] = useState<string>('');
  const [afterPhoto, setAfterPhoto] = useState<string | null>(complaint?.afterPhotoUrl || null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (complaint) {
      setStatus(complaint.status);
      setNote('');
      setAfterPhoto(complaint.afterPhotoUrl || null);
      setErrorMessage(null);
      setIsSubmitting(false);
    }
  }, [complaint]);

  if (!complaint) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    try {
      const compressed = await compressImageToUnder300KB(file);
      setAfterPhoto(compressed);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not process the selected verification photo.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (status === 'Resolved' && !afterPhoto) {
      setErrorMessage(
        'Resolution Proof Required: Municipal policy strictly mandates uploading an official "After" photo before marking a complaint as Resolved.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      let resolvedAfterPhotoUrl: string | undefined = afterPhoto || undefined;
      if (afterPhoto) {
        const uploaded = await uploadPhotoToCloudinary(
          afterPhoto,
          'citizen-grievance-portal/after'
        );
        resolvedAfterPhotoUrl = uploaded.url;
      }

      const defaultNote =
        note.trim() ||
        (status === 'Resolved'
          ? 'Civic hazard rectified and verified with after-photo.'
          : status === 'In Progress'
          ? 'Field crew dispatched to site for repair work.'
          : 'Complaint acknowledged by department.');

      onUpdate(complaint.id, status, defaultNote, resolvedAfterPhotoUrl);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[1100] bg-[#173B57]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-md clay-card max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white/95 backdrop-blur-md px-5 py-3.5 flex items-center justify-between z-10 rounded-t-[24px]">
          <div className="flex items-center gap-2">
            <span className="clay-badge bg-[#EAF6FF] font-mono font-extrabold text-xs text-[#0369A1] px-2.5 py-1">
              {complaint.id}
            </span>
            <span className="text-xs text-[#173B57] font-extrabold">Triage &amp; Status Update</span>
          </div>
          <button
            onClick={onClose}
            className="clay-button-secondary w-9 h-9 rounded-full text-[#173B57] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="px-5 pb-5 pt-2 space-y-4 text-xs">
          {/* Complaint Snapshot */}
          <div className="clay-pressed p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-sm text-[#173B57]">
                {(complaint.wasteCategory || complaint.type.replace('_', ' ')).toUpperCase()}
              </span>
              <StatusBadge status={complaint.status} size="sm" />
            </div>
            <p className="text-[#4F7592] font-semibold leading-snug">{complaint.address}</p>
          </div>

          {errorMessage && (
            <div className="p-3 bg-[#FCA5A5] text-[#7F1D1D] rounded-2xl text-xs font-bold flex items-start gap-2 shadow-clay-badge">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Status Selection */}
          <div className="space-y-2">
            <label className="font-extrabold uppercase tracking-wider text-[#4F7592] block">
              1. Update Status
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Assigned', 'In Progress', 'Resolved'] as ComplaintStatus[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setStatus(s);
                    setErrorMessage(null);
                  }}
                  className={`min-h-[44px] px-2 rounded-2xl text-center font-extrabold text-xs transition-all ${
                    status === s
                      ? s === 'Resolved'
                        ? 'clay-badge bg-[#86EFAC] text-[#14532D] scale-[1.02]'
                        : s === 'In Progress'
                        ? 'clay-badge bg-[#7DD3FC] text-[#0C4A6E] scale-[1.02]'
                        : 'clay-badge bg-[#FCD34D] text-[#78350F] scale-[1.02]'
                      : 'clay-pressed text-[#4F7592]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Mandatory "After" Photo Upload Gate for Resolved Status */}
          {status === 'Resolved' && (
            <div className="space-y-2.5 p-3.5 clay-pressed rounded-[20px]">
              <div className="flex items-center justify-between">
                <label className="font-extrabold text-[#14532D] flex items-center gap-1.5">
                  <Camera className="w-4 h-4" />
                  <span>Mandatory "After" Photo</span>
                </label>
                <span className="clay-badge bg-[#86EFAC] text-[#14532D] text-[10px] font-extrabold px-2 py-0.5">
                  Required
                </span>
              </div>
              <p className="text-[11px] font-semibold text-[#4F7592]">
                Photograph the cleared or repaired site as official resolution proof.
              </p>

              <input
                type="file"
                accept="image/*"
                capture="environment"
                ref={fileInputRef}
                onChange={handlePhotoUpload}
                className="hidden"
              />

              {!afterPhoto ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="clay-button-secondary w-full min-h-[48px] text-[#0369A1] font-extrabold flex items-center justify-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload / Snap "After" Photo</span>
                </button>
              ) : (
                <div className="relative rounded-[16px] overflow-hidden shadow-clay-card bg-slate-900">
                  <img
                    src={afterPhoto}
                    alt="Resolved after"
                    className="w-full h-36 object-cover"
                  />
                  <div className="absolute top-2 right-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="clay-badge px-2.5 py-1 bg-white/90 text-[#173B57] text-[10px] font-extrabold flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Retake</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAfterPhoto(null)}
                      className="clay-badge w-7 h-7 bg-[#FCA5A5] text-[#7F1D1D] flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="clay-badge absolute bottom-2 left-2 bg-[#86EFAC] text-[#14532D] text-[10px] font-extrabold px-2 py-0.5">
                    ✓ Verified Proof
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Department Officer Note */}
          <div className="space-y-1.5">
            <label className="font-extrabold uppercase tracking-wider text-[#4F7592] block">
              2. Action Log Note
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="e.g. Dispatched Ward 12 crew; asphalt patch completed..."
              className="clay-input w-full p-3 text-xs text-[#173B57] resize-none"
            />
          </div>

          {/* Buttons */}
          <div className="pt-2 flex gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="clay-button-secondary flex-1 min-h-[48px] text-[#4F7592] font-extrabold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="clay-button flex-1 min-h-[48px] font-extrabold flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>Save Status</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
