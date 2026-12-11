import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  MapPin,
  Calendar,
  ChevronRight,
  User,
  LogIn,
  LogOut,
  Edit2,
  Camera,
} from 'lucide-react';
import { Complaint, ISSUE_CATEGORIES } from '../types';
import { complaintsService } from '../services/complaintsService';
import { authService, UserProfile } from '../services/authService';
import { StatusBadge } from '../components/StatusBadge';
import { ComplaintDetailModal } from '../components/ComplaintDetailModal';
import { CitizenSignInModal } from '../components/CitizenSignInModal';
import { ClayCard } from '../components/clay/ClayCard';
import { ClayEmptyState } from '../components/clay/ClayEmptyState';
import { SeverityBadge } from '../components/clay/SeverityBadge';
import { getDefaultSeverityForIssue } from '../styles/clayTheme';

export const ComplaintsPage: React.FC = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [user, setUser] = useState<UserProfile>(authService.getUser());
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'resolved'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [isSignInOpen, setIsSignInOpen] = useState<boolean>(false);

  useEffect(() => {
    const update = () => {
      const current = authService.getUser();
      setUser(current);
      setComplaints(complaintsService.getByUserId(current.uid));
    };
    update();
    const unsubComplaints = complaintsService.subscribe(update);
    const unsubAuth = authService.subscribe(update);

    return () => {
      unsubComplaints();
      unsubAuth();
    };
  }, []);

  const filteredComplaints = complaints.filter((c) => {
    if (activeTab === 'active' && c.status === 'Resolved') return false;
    if (activeTab === 'resolved' && c.status !== 'Resolved') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = c.id.toLowerCase().includes(q);
      const matchType = c.type.toLowerCase().includes(q);
      const matchLabel = (ISSUE_CATEGORIES[c.type]?.label || '').toLowerCase().includes(q);
      const matchAddr = c.address.toLowerCase().includes(q);
      const matchDept = c.department.toLowerCase().includes(q);
      return matchId || matchType || matchLabel || matchAddr || matchDept;
    }

    return true;
  });

  const activeCount = complaints.filter((c) => c.status !== 'Resolved').length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;

  return (
    <div className="flex-1 pb-28 px-4 pt-3 space-y-4">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-[#173B57]">My Complaints</h1>
          <p className="text-xs font-semibold text-[#4F7592] mt-0.5">
            Track resolution progress &amp; updates
          </p>
        </div>
        <Link
          to="/report"
          className="clay-button flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-extrabold text-white"
        >
          <Plus className="w-4 h-4" />
          <span>New</span>
        </Link>
      </div>

      {/* Citizen Identity Clay Card */}
      <ClayCard index={0} className="p-3.5 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="clay-icon-blob w-10 h-10 rounded-[14px] bg-[#BAE6FD] text-[#0369A1]">
            <User className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="font-extrabold text-[#173B57] block truncate">
              {user.isSignedIn ? user.name : 'Guest Citizen'}
            </span>
            <span className="text-[11px] font-semibold text-[#4F7592] block truncate">
              {user.isSignedIn
                ? user.phone || user.email
                : 'Sign in to link your complaints'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {user.isSignedIn ? (
            <>
              <button
                type="button"
                onClick={() => setIsSignInOpen(true)}
                className="clay-button-secondary px-3 py-2 text-[#0369A1] font-extrabold text-[11px] flex items-center gap-1"
                title="Edit or switch citizen account"
              >
                <Edit2 className="w-3 h-3" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => authService.logoutCitizen()}
                className="clay-button-secondary px-2.5 py-2 text-[#4F7592] hover:text-[#7F1D1D] flex items-center"
                title="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setIsSignInOpen(true)}
              className="clay-button px-3.5 py-2 text-white font-extrabold text-xs flex items-center gap-1.5"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </ClayCard>

      {/* Clay Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#4F7592] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by ID (e.g. CMP-0001) or street..."
          className="clay-input w-full min-h-[48px] pl-10 pr-14 text-xs font-semibold placeholder:text-[#4F7592]/70"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="text-xs font-extrabold text-[#0369A1] absolute right-4 top-1/2 -translate-y-1/2"
          >
            Clear
          </button>
        )}
      </div>

      {/* Filter Tabs as Clay Segmented Control (selected tab raised) */}
      <div className="clay-pressed p-1.5 rounded-[22px] grid grid-cols-3 gap-1.5 text-xs font-extrabold">
        <button
          onClick={() => setActiveTab('all')}
          className={`min-h-[42px] rounded-[16px] transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'all'
              ? 'clay-card text-[#0369A1]'
              : 'text-[#4F7592] hover:text-[#173B57]'
          }`}
        >
          <span>All</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#EAF6FF] text-[#173B57]">
            {complaints.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('active')}
          className={`min-h-[42px] rounded-[16px] transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'active'
              ? 'clay-card text-[#0369A1]'
              : 'text-[#4F7592] hover:text-[#173B57]'
          }`}
        >
          <span>Active</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#EAF6FF] text-[#173B57]">
            {activeCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('resolved')}
          className={`min-h-[42px] rounded-[16px] transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'resolved'
              ? 'clay-card text-[#0369A1]'
              : 'text-[#4F7592] hover:text-[#173B57]'
          }`}
        >
          <span>Resolved</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#EAF6FF] text-[#173B57]">
            {resolvedCount}
          </span>
        </button>
      </div>

      {/* Complaints List */}
      <div className="space-y-3">
        {filteredComplaints.length === 0 ? (
          <ClayEmptyState
            title="No Grievances Found"
            subtitle={
              searchQuery
                ? 'No matching complaints found for your search query.'
                : 'You have not registered any grievances here yet. Snap a photo to report an issue!'
            }
            action={
              <Link
                to="/report"
                className="clay-button inline-flex items-center gap-2 px-4 py-2.5 text-xs font-extrabold text-white"
              >
                <Camera className="w-4 h-4" />
                <span>Register a Complaint</span>
              </Link>
            }
          />
        ) : (
          filteredComplaints.map((c, idx) => {
            const meta = ISSUE_CATEGORIES[c.type];
            const severity = c.severity || getDefaultSeverityForIssue(c.type);
            const title = c.wasteCategory || meta?.label || c.type;
            return (
              <ClayCard
                key={c.id}
                index={idx}
                interactive
                tilt
                onClick={() => setSelectedComplaint(c)}
                className="w-full p-4 flex flex-col gap-3 text-left"
              >
                {/* Header: ID, Department & Status */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="clay-badge bg-[#EAF6FF] px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#0369A1]">
                      {c.id}
                    </span>
                    <span className="text-[11px] font-bold text-[#4F7592]">
                      {c.department.endsWith('Dept') || c.department.endsWith('Department')
                        ? c.department
                        : `${c.department} Dept`}
                    </span>
                  </div>
                  <StatusBadge status={c.status} size="sm" />
                </div>

                {/* Main Content Area with Rounded Thumbnail */}
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-[18px] overflow-hidden shadow-clay-pressed bg-[#EAF6FF] flex-shrink-0 relative">
                    <img
                      src={c.photoUrl}
                      alt={title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    {c.afterPhotoUrl && (
                      <span className="absolute bottom-0 right-0 bg-[#86EFAC] text-[#14532D] text-[8px] font-black px-1.5 py-0.5 rounded-tl-lg">
                        Done
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <h3 className="font-extrabold text-sm text-[#173B57] leading-snug truncate">
                        {title}
                      </h3>
                      <SeverityBadge severity={severity} size="sm" />
                    </div>
                    <p className="text-xs font-semibold text-[#4F7592] flex items-start gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#0369A1] flex-shrink-0 mt-0.5" />
                      <span className="line-clamp-1">{c.address}</span>
                    </p>
                    {c.description && (
                      <p className="text-[11px] font-medium text-[#4F7592] line-clamp-1 italic">
                        "{c.description}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-1 text-[11px] text-[#4F7592]">
                  <span className="flex items-center gap-1 font-mono font-bold">
                    <Calendar className="w-3 h-3 text-[#0369A1]" />
                    {new Date(c.createdAt).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  <span className="font-extrabold text-[#0369A1] flex items-center gap-1">
                    View Timeline <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </ClayCard>
            );
          })
        )}
      </div>

      <ComplaintDetailModal
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
      />

      <CitizenSignInModal
        isOpen={isSignInOpen}
        onClose={() => setIsSignInOpen(false)}
      />
    </div>
  );
};
