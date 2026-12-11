import React from 'react';
import { X, Check } from 'lucide-react';
import {
  SWM_WASTE_CATEGORIES,
  WasteCategory,
  IssueType,
  ISSUE_CATEGORIES,
  DEPARTMENT_ROUTING,
} from '../types';
import { ClayWasteIconBlob } from './clay/ClayWasteIconBlob';
import { ClayIconBlob } from './clay/ClayIconBlob';

interface WasteCategoryModalProps {
  isOpen: boolean;
  selectedWasteCategory: WasteCategory;
  selectedIssueType: IssueType;
  onSelectWaste: (category: WasteCategory) => void;
  onSelectCivicIssue: (type: IssueType) => void;
  onClose: () => void;
}

export const WasteCategoryModal: React.FC<WasteCategoryModalProps> = ({
  isOpen,
  selectedWasteCategory,
  selectedIssueType,
  onSelectWaste,
  onSelectCivicIssue,
  onClose,
}) => {
  if (!isOpen) return null;

  const nonWasteIssues: IssueType[] = ['pothole', 'water_leakage', 'manhole'];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[1100] bg-[#173B57]/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4"
    >
      <div
        className="w-full max-w-sm clay-card max-h-[88vh] overflow-y-auto p-4 space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-1">
          <div>
            <h3 className="font-extrabold text-base text-[#173B57]">
              Select Waste / Issue Category
            </h3>
            <p className="text-[11px] font-semibold text-[#4F7592]">
              India SWM Rules 2016 · Solid Waste Management Dept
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

        {/* 8 India SWM Rules 2016 Waste Categories */}
        <div className="space-y-2">
          {SWM_WASTE_CATEGORIES.map((category) => {
            const isSelected =
              selectedIssueType === 'garbage_overflow' && selectedWasteCategory === category;

            return (
              <button
                key={category}
                type="button"
                onClick={() => {
                  onSelectWaste(category);
                  onClose();
                }}
                className={`w-full p-2.5 rounded-[18px] flex items-center justify-between text-left transition-all active:scale-[0.97] ${
                  isSelected ? 'bg-[#EAF6FF] shadow-clay-pressed' : 'clay-card-interactive'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ClayWasteIconBlob category={category} size="sm" />
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-xs text-[#173B57] truncate">
                      {category}
                    </h4>
                    <p className="text-[10px] font-semibold text-[#4F7592]">
                      Routes to Solid Waste Management Dept
                    </p>
                  </div>
                </div>

                {isSelected && (
                  <div className="w-6 h-6 rounded-full bg-[#38BDF8] text-white flex items-center justify-center shadow-clay-button flex-shrink-0">
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Other Civic Infrastructure Issues */}
        <div className="pt-2 space-y-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4F7592] px-1 block">
            Other Civic Infrastructure
          </span>
          {nonWasteIssues.map((type) => {
            const meta = ISSUE_CATEGORIES[type];
            const isSelected = selectedIssueType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => {
                  onSelectCivicIssue(type);
                  onClose();
                }}
                className={`w-full p-2.5 rounded-[18px] flex items-center justify-between text-left transition-all active:scale-[0.97] ${
                  isSelected ? 'bg-[#EAF6FF] shadow-clay-pressed' : 'clay-card-interactive'
                }`}
              >
                <div className="flex items-center gap-3">
                  <ClayIconBlob type={type} size="sm" />
                  <div>
                    <h4 className="font-extrabold text-xs text-[#173B57]">{meta.label}</h4>
                    <p className="text-[10px] font-semibold text-[#4F7592]">
                      Routes to {DEPARTMENT_ROUTING[type]} Dept
                    </p>
                  </div>
                </div>
                {isSelected && (
                  <div className="w-6 h-6 rounded-full bg-[#38BDF8] text-white flex items-center justify-center shadow-clay-button flex-shrink-0">
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="clay-button-secondary w-full min-h-[48px] text-xs font-extrabold text-[#0369A1]"
        >
          Keep Current &amp; Continue
        </button>
      </div>
    </div>
  );
};
