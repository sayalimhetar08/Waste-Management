import React from 'react';
import { X, Check } from 'lucide-react';
import { IssueType, ISSUE_CATEGORIES, DEPARTMENT_ROUTING } from '../types';
import { ClayIconBlob } from './clay/ClayIconBlob';

interface IssueCategoryModalProps {
  isOpen: boolean;
  selectedType: IssueType;
  onSelect: (type: IssueType) => void;
  onClose: () => void;
}

export const IssueCategoryModal: React.FC<IssueCategoryModalProps> = ({
  isOpen,
  selectedType,
  onSelect,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1100] bg-[#173B57]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
      <div className="w-full max-w-sm clay-card p-4 space-y-3 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-1">
          <div>
            <h3 className="font-extrabold text-base text-[#173B57]">Select Issue Category</h3>
            <p className="text-[11px] font-semibold text-[#4F7592]">
              Choose the category that matches the issue
            </p>
          </div>
          <button
            onClick={onClose}
            className="clay-button-secondary w-9 h-9 rounded-full flex items-center justify-center text-[#173B57]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clay Category Options */}
        <div className="space-y-2.5">
          {(Object.keys(ISSUE_CATEGORIES) as IssueType[]).map((type) => {
            const meta = ISSUE_CATEGORIES[type];
            const isSelected = selectedType === type;

            return (
              <button
                key={type}
                type="button"
                onClick={() => {
                  onSelect(type);
                  onClose();
                }}
                className={`w-full p-3 rounded-[20px] flex items-center justify-between text-left transition-all active:scale-[0.97] ${
                  isSelected
                    ? 'bg-[#EAF6FF] shadow-clay-pressed'
                    : 'clay-card-interactive'
                }`}
              >
                <div className="flex items-center gap-3">
                  <ClayIconBlob type={type} />
                  <div>
                    <h4 className="font-extrabold text-sm text-[#173B57]">{meta.label}</h4>
                    <p className="text-[11px] font-semibold text-[#4F7592]">
                      Routes to {DEPARTMENT_ROUTING[type]} Dept
                    </p>
                  </div>
                </div>

                {isSelected && (
                  <div className="w-7 h-7 rounded-full bg-[#38BDF8] text-white flex items-center justify-center shadow-clay-button flex-shrink-0">
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <button
          onClick={onClose}
          className="clay-button-secondary w-full min-h-[48px] text-xs font-extrabold text-[#4F7592]"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};
