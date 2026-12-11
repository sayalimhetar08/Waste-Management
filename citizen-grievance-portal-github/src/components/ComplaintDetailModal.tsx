import React from 'react';
import { X, MapPin, Calendar, Building2, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { Complaint } from '../types';
import { StatusBadge } from './StatusBadge';
import { SeverityBadge } from './clay/SeverityBadge';
import { getDefaultSeverityForIssue } from '../styles/clayTheme';

interface ComplaintDetailModalProps {
  complaint: Complaint | null;
  onClose: () => void;
}

export const ComplaintDetailModal: React.FC<ComplaintDetailModalProps> = ({ complaint, onClose }) => {
  if (!complaint) return null;

  const timelineSteps = [
    { key: 'Submitted', label: 'Submitted', icon: Clock },
    { key: 'Assigned', label: 'Assigned to department', icon: Building2 },
    { key: 'In Progress', label: 'Work started', icon: AlertCircle },
    { key: 'Resolved', label: 'Resolved', icon: CheckCircle2 },
  ];

  const currentStepIndex =
    complaint.status === 'Submitted'
      ? 0
      : complaint.status === 'Assigned'
      ? 1
      : complaint.status === 'In Progress'
      ? 2
      : 3;

  const severity = complaint.severity || getDefaultSeverityForIssue(complaint.type);

  return (
    <div
      className="fixed inset-0 z-[1100] bg-[#173B57]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg clay-card max-h-[90vh] overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="sticky top-0 bg-white/95 backdrop-blur-md px-5 py-3.5 flex items-center justify-between z-10 rounded-t-[24px]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="clay-badge bg-[#EAF6FF] text-[#0369A1] font-mono font-extrabold text-xs px-3 py-1">
              {complaint.id}
            </span>
            <StatusBadge status={complaint.status} size="sm" />
            <SeverityBadge severity={severity} size="sm" />
          </div>
          <button
            onClick={onClose}
            className="clay-button-secondary w-9 h-9 rounded-full text-[#173B57] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="px-5 pb-5 pt-2 space-y-5">
          {/* Photos */}
          <div className="space-y-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#4F7592]">
              {complaint.afterPhotoUrl ? 'Before & After Verification' : 'Grievance Photo'}
            </h4>
            <div className={`grid ${complaint.afterPhotoUrl ? 'grid-cols-2' : 'grid-cols-1'} gap-2.5`}>
              <div className="relative rounded-[18px] overflow-hidden shadow-clay-pressed bg-[#EAF6FF]">
                <img
                  src={complaint.photoUrl}
                  alt="Original complaint"
                  className="w-full h-40 object-cover"
                />
                <span className="clay-badge absolute bottom-2 left-2 bg-[#173B57]/80 text-white text-[10px] font-bold px-2.5 py-0.5">
                  Before
                </span>
              </div>

              {complaint.afterPhotoUrl && (
                <div className="relative rounded-[18px] overflow-hidden shadow-clay-pressed bg-[#EAF6FF]">
                  <img
                    src={complaint.afterPhotoUrl}
                    alt="Resolved after"
                    className="w-full h-40 object-cover"
                  />
                  <span className="clay-badge absolute bottom-2 left-2 bg-[#86EFAC] text-[#14532D] text-[10px] font-extrabold px-2.5 py-0.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> After
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Department & AI Confidence */}
          <div className="clay-pressed p-3.5 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-[#4F7592] block">
                Designated Department
              </span>
              <span className="font-extrabold text-sm text-[#0369A1] flex items-center gap-1.5 mt-0.5">
                <Building2 className="w-4 h-4" />
                {complaint.department.endsWith('Dept') || complaint.department.endsWith('Department')
                  ? complaint.department
                  : `${complaint.department} Department`}
              </span>
            </div>
            {complaint.confidence != null && complaint.confidence > 0 && (
              <div className="text-right">
                <span className="text-[11px] font-semibold text-[#4F7592] block">AI Confidence</span>
                <span className="clay-badge bg-[#86EFAC] text-[#14532D] font-extrabold text-xs px-2.5 py-0.5 inline-block mt-0.5">
                  {complaint.confidence}%
                </span>
              </div>
            )}
          </div>

          {/* Location & Details */}
          <div className="space-y-2.5 text-xs">
            <div className="flex items-start gap-2.5 text-[#173B57]">
              <div className="w-7 h-7 rounded-xl bg-[#BAE6FD] text-[#0284C7] flex items-center justify-center shadow-clay-blob flex-shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold">{complaint.address}</span>
                <p className="text-[11px] text-[#4F7592] mt-0.5 font-mono">
                  GPS: {(complaint.latitude ?? complaint.lat).toFixed(5)}° N,{' '}
                  {(complaint.longitude ?? complaint.lng).toFixed(5)}° E
                  {complaint.accuracyMeters != null ? ` · ±${complaint.accuracyMeters} m` : ''}
                  {complaint.locationSource ? ` · ${complaint.locationSource.toUpperCase()}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-[#4F7592] font-semibold">
              <div className="w-7 h-7 rounded-xl bg-[#C7D2FE] text-[#4F46E5] flex items-center justify-center shadow-clay-blob flex-shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <span>
                Reported by <strong className="text-[#173B57]">{complaint.citizenName || 'Citizen'}</strong> on{' '}
                {new Date(complaint.createdAt).toLocaleString()}
              </span>
            </div>

            {complaint.description && (
              <div className="pt-1">
                <span className="text-[11px] font-extrabold text-[#4F7592] block mb-1.5">
                  Description &amp; AI Notes
                </span>
                <p className="clay-pressed p-3 text-xs font-medium text-[#173B57] leading-relaxed">
                  {complaint.description}
                </p>
              </div>
            )}

            {(complaint.wasteCategory || (complaint.itemsDetected && complaint.itemsDetected.length > 0)) && (
              <div className="clay-pressed p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  {complaint.wasteCategory && (
                    <span className="text-[11px] font-extrabold text-[#173B57]">
                      Category:{' '}
                      <span className="text-[#0369A1]">{complaint.wasteCategory}</span>{' '}
                    </span>
                  )}
                  {complaint.estimatedVolume && (
                    <span className="clay-badge bg-white text-[#4F7592] text-[10px] font-extrabold px-2 py-0.5">
                      {complaint.estimatedVolume}
                    </span>
                  )}
                </div>
                {complaint.itemsDetected && complaint.itemsDetected.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {complaint.itemsDetected.map((item, i) => (
                      <span
                        key={i}
                        className="clay-badge bg-white text-[#173B57] text-[10px] font-bold px-2.5 py-0.5"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 4-Step Clay Timeline: completed puffed, pending pressed in */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#4F7592] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#0369A1]" /> Resolution Progress Timeline
            </h4>

            <div className="relative pl-8 space-y-4 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-1 before:rounded-full before:bg-[#BAE6FD]">
              {timelineSteps.map((step, idx) => {
                const isPassed = idx <= currentStepIndex;
                const isCurrent = idx === currentStepIndex;
                const StepIcon = step.icon;
                const historyItem = complaint.history.find((h) => h.status === step.key);

                return (
                  <div key={step.key} className="relative">
                    {/* Puffed clay dot for completed, pressed-in clay dot for pending */}
                    <div
                      className={`absolute -left-8 top-0 w-6 h-6 rounded-full flex items-center justify-center transition-all ${
                        isPassed
                          ? 'bg-[#38BDF8] text-white shadow-clay-button scale-105'
                          : 'bg-[#EAF6FF] text-[#4F7592] shadow-clay-pressed'
                      }`}
                    >
                      <StepIcon className="w-3 h-3" />
                    </div>

                    <div
                      className={`p-3 rounded-[18px] text-left transition-all ${
                        isPassed
                          ? 'clay-card'
                          : 'clay-pressed opacity-80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs ${
                            isCurrent
                              ? 'font-extrabold text-[#0369A1]'
                              : isPassed
                              ? 'font-bold text-[#173B57]'
                              : 'font-semibold text-[#4F7592]'
                          }`}
                        >
                          {step.label}
                        </span>
                        {historyItem && (
                          <span className="text-[10px] text-[#4F7592] font-mono font-bold">
                            {new Date(historyItem.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>

                      {historyItem ? (
                        <p className="text-[11px] font-medium text-[#4F7592] mt-1 leading-snug">
                          {historyItem.note}
                          <span className="block text-[10px] text-[#0369A1] mt-0.5 font-bold">
                            By {historyItem.updatedBy}
                          </span>
                        </p>
                      ) : (
                        <p className="text-[11px] text-[#4F7592] mt-0.5 italic">Pending action</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="sticky bottom-0 bg-white/95 backdrop-blur-md p-4 rounded-b-[24px]">
          <button
            onClick={onClose}
            className="clay-button-secondary w-full min-h-[48px] text-[#173B57] font-extrabold text-sm"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};
