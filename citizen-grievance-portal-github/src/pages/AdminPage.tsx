import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Filter,
  Search,
  MapPin,
  CheckCircle2,
  AlertCircle,
  LogIn,
  LogOut,
} from 'lucide-react';
import { Complaint, ComplaintStatus, IssueType, DepartmentType, ISSUE_CATEGORIES } from '../types';
import { complaintsService } from '../services/complaintsService';
import { authService, UserProfile } from '../services/authService';
import { isFirebaseConfigured } from '../services/firebase';
import { StatusBadge } from '../components/StatusBadge';
import { TransparencyMap } from '../components/TransparencyMap';
import { AdminUpdateModal } from '../components/AdminUpdateModal';
import { ComplaintDetailModal } from '../components/ComplaintDetailModal';
import { ClayCard } from '../components/clay/ClayCard';
import { ClayEmptyState } from '../components/clay/ClayEmptyState';
import { SeverityBadge } from '../components/clay/SeverityBadge';
import { getDefaultSeverityForIssue } from '../styles/clayTheme';

export const AdminPage: React.FC = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [officer, setOfficer] = useState<UserProfile | null>(authService.getOfficer());
  const [loginName, setLoginName] = useState<string>('Municipal Nodal Officer');
  const [loginEmail, setLoginEmail] = useState<string>('officer@municipal.gov.in');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [loginDept, setLoginDept] = useState<DepartmentType | 'All'>('All');

  const [selectedDept, setSelectedDept] = useState<DepartmentType | 'All'>('All');
  const [selectedType, setSelectedType] = useState<IssueType | 'All'>('All');
  const [selectedStatus, setSelectedStatus] = useState<ComplaintStatus | 'All'>('All');
  const [selectedArea, setSelectedArea] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'priority' | 'newest'>('priority');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [updatingComplaint, setUpdatingComplaint] = useState<Complaint | null>(null);
  const [detailComplaint, setDetailComplaint] = useState<Complaint | null>(null);

  useEffect(() => {
    const update = () => {
      setComplaints(complaintsService.getAll());
      setOfficer(authService.getOfficer());
    };
    update();
    const unsubComplaints = complaintsService.subscribe(update);
    const unsubAuth = authService.subscribe(update);

    return () => {
      unsubComplaints();
      unsubAuth();
    };
  }, []);

  const handleOfficerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);
    try {
      const loggedIn = await authService.loginAsAdmin(
        loginDept,
        loginEmail,
        loginName,
        loginPassword || undefined
      );
      setOfficer(loggedIn);
      setSelectedDept(loginDept);
    } catch (err: any) {
      setLoginError(err?.message || 'Officer authentication failed. Please check credentials.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleOfficerGoogleLogin = async () => {
    setLoginError(null);
    setIsLoggingIn(true);
    try {
      const loggedIn = await authService.loginAdminWithGoogle(loginDept);
      setOfficer(loggedIn);
      setSelectedDept(loginDept);
    } catch (err: any) {
      setLoginError(err?.message || 'Officer Google Sign-In failed.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  if (!officer) {
    return (
      <div className="flex-1 pb-28 px-4 pt-4 space-y-5">
        <div className="space-y-1">
          <div className="clay-badge inline-flex items-center gap-1.5 px-3 py-1 bg-white text-[11px] font-extrabold text-[#0369A1]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Official Portal · Login Required</span>
          </div>
          <h1 className="text-xl font-black text-[#173B57] pt-0.5">Department Admin Sign In</h1>
          <p className="text-xs font-semibold text-[#4F7592]">
            Authenticate as a municipal officer to manage and resolve complaints
          </p>
        </div>

        <ClayCard index={0} className="p-4">
          <form onSubmit={handleOfficerLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#173B57] block">Officer Name</label>
              <input
                type="text"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                className="clay-input w-full min-h-[48px] px-4 text-sm font-semibold"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#173B57] block">Official Email</label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="clay-input w-full min-h-[48px] px-4 text-sm font-semibold"
                required
              />
            </div>

            {isFirebaseConfigured && (
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-[#173B57] block">
                  Officer Password
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Firebase officer account password"
                  className="clay-input w-full min-h-[48px] px-4 text-sm font-semibold"
                />
              </div>
            )}

            {loginError && (
              <div className="p-3 bg-[#FCA5A5] text-[#7F1D1D] rounded-2xl text-xs font-bold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-[#173B57] block">Department</label>
              <select
                value={loginDept}
                onChange={(e) => setLoginDept(e.target.value as any)}
                className="clay-input w-full min-h-[48px] px-4 text-sm font-semibold"
              >
                <option value="All">All Departments (Super Admin)</option>
                <option value="Solid Waste Management Dept">Solid Waste Management Dept</option>
                <option value="Roads">Roads (Potholes)</option>
                <option value="Water Supply">Water Supply</option>
                <option value="Drainage">Drainage (Manholes)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="clay-button w-full min-h-[50px] text-white font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>{isLoggingIn ? 'Signing In...' : 'Sign In to Department View'}</span>
            </button>

            {isFirebaseConfigured && (
              <button
                type="button"
                onClick={handleOfficerGoogleLogin}
                disabled={isLoggingIn}
                className="clay-button-secondary w-full min-h-[48px] text-[#173B57] font-extrabold text-xs flex items-center justify-center gap-2"
              >
                <span>Sign In with Officer Google Account</span>
              </button>
            )}
          </form>
        </ClayCard>
      </div>
    );
  }

  const filtered = complaints.filter((c) => {
    if (selectedDept !== 'All' && c.department !== selectedDept) return false;
    if (selectedType !== 'All' && c.type !== selectedType) return false;
    if (selectedStatus !== 'All' && c.status !== selectedStatus) return false;
    if (selectedArea !== 'All' && !c.address.toLowerCase().includes(selectedArea.toLowerCase()))
      return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = c.id.toLowerCase().includes(q);
      const matchAddr = c.address.toLowerCase().includes(q);
      const matchType = c.type.toLowerCase().includes(q);
      const matchWaste = (c.wasteCategory || '').toLowerCase().includes(q);
      return matchId || matchAddr || matchType || matchWaste;
    }
    return true;
  });

  const priorityRank = (c: Complaint) => {
    const p = c.priority || (c.severity === 'high' ? 'high' : c.severity === 'low' ? 'low' : 'medium');
    return p === 'high' ? 3 : p === 'medium' ? 2 : 1;
  };

  const sortedFiltered = [...filtered].sort((a, b) => {
    if (sortBy === 'priority') {
      const diff = priorityRank(b) - priorityRank(a);
      if (diff !== 0) return diff;
    }
    return b.createdAt - a.createdAt;
  });

  const openComplaints = complaints.filter((c) => c.status !== 'Resolved');

  const handleStatusUpdate = (
    id: string,
    newStatus: ComplaintStatus,
    note: string,
    afterPhotoUrl?: string
  ) => {
    complaintsService.updateStatus(id, newStatus, note, afterPhotoUrl, officer.name);
  };

  return (
    <div className="flex-1 pb-28 px-4 pt-3 space-y-5">
      {/* Officer Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0369A1] uppercase tracking-wider mb-0.5">
            <ShieldCheck className="w-4 h-4 text-[#0369A1] flex-shrink-0" />
            <span className="truncate">{officer.name}</span>
          </div>
          <h1 className="text-xl font-black text-[#173B57]">Municipal Admin</h1>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {complaints.length > 0 && (
            <button
              onClick={() => {
                if (window.confirm('Reset portal? This will delete all complaints and start completely fresh.')) {
                  complaintsService.clearAll();
                }
              }}
              className="clay-badge bg-[#FCA5A5] text-[#7F1D1D] text-[10px] px-2.5 py-1 font-extrabold"
              title="Delete all complaints"
            >
              Reset
            </button>
          )}
          <span className="clay-badge bg-[#BAE6FD] text-[#0369A1] px-2.5 py-1 text-[11px] font-extrabold">
            {officer.department === 'All' ? 'Super Admin' : `${officer.department}`}
          </span>
          <button
            type="button"
            onClick={() => authService.logoutAdmin()}
            className="clay-button-secondary w-9 h-9 rounded-full flex items-center justify-center text-[#4F7592] hover:text-[#7F1D1D]"
            title="Sign out officer"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Mandatory Proof Policy Notice */}
      <div className="p-3.5 bg-[#FCD34D] text-[#78350F] rounded-[20px] text-xs flex items-start gap-2.5 shadow-clay-badge">
        <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-extrabold">Strict Resolution Protocol:</span>
          <p className="text-[11px] font-semibold mt-0.5 leading-snug">
            Marking any grievance as <strong>Resolved</strong> requires uploading an official "After" photo of the repaired site.
          </p>
        </div>
      </div>

      {/* Open Complaints Map */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#4F7592] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#0369A1]" /> Open Complaints ({openComplaints.length})
          </h2>
          <span className="text-[11px] font-bold text-[#4F7592]">Field deployment</span>
        </div>
        <TransparencyMap
          complaints={openComplaints}
          height="190px"
          onSelectComplaint={(c) => setDetailComplaint(c)}
          emptyMessage={
            complaints.length > 0
              ? 'All filed complaints are resolved — 0 open pins'
              : 'No complaints yet — pins appear once filed'
          }
        />
      </div>

      {/* Clay Dropdown Filters Bar */}
      <ClayCard index={0} className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-[#173B57] flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#0369A1]" /> Triage Filters
          </span>
          <span className="text-[11px] font-bold text-[#4F7592]">
            Showing <strong>{filtered.length}</strong> of {complaints.length}
          </span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#4F7592] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ID, keyword or street..."
            className="clay-input w-full min-h-[42px] pl-9 pr-3 text-xs font-semibold"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div>
            <label className="text-[10px] font-extrabold text-[#4F7592] block mb-1">Department</label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value as any)}
              className="clay-input w-full min-h-[42px] px-3 text-xs font-bold"
            >
              <option value="All">All Departments</option>
              <option value="Solid Waste Management Dept">Solid Waste Management</option>
              <option value="Roads">Roads (Potholes)</option>
              <option value="Sanitation">Sanitation (Legacy)</option>
              <option value="Water Supply">Water Supply</option>
              <option value="Drainage">Drainage (Manholes)</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-extrabold text-[#4F7592] block mb-1">Sort Queue</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'priority' | 'newest')}
              className="clay-input w-full min-h-[42px] px-3 text-xs font-bold"
            >
              <option value="priority">Priority (High first)</option>
              <option value="newest">Newest first</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-extrabold text-[#4F7592] block mb-1">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as any)}
              className="clay-input w-full min-h-[42px] px-3 text-xs font-bold"
            >
              <option value="All">All Statuses</option>
              <option value="Submitted">Submitted</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-extrabold text-[#4F7592] block mb-1">Issue Type</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as any)}
              className="clay-input w-full min-h-[42px] px-3 text-xs font-bold"
            >
              <option value="All">All Types</option>
              <option value="garbage_overflow">Waste / Garbage</option>
              <option value="pothole">Pothole</option>
              <option value="water_leakage">Water Leakage</option>
              <option value="manhole">Open Manhole</option>
            </select>
          </div>

          <div className="col-span-2">
            <label className="text-[10px] font-extrabold text-[#4F7592] block mb-1">Ward Area</label>
            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="clay-input w-full min-h-[42px] px-3 text-xs font-bold"
            >
              <option value="All">All Wards</option>
              <option value="Ward 12">Ward 12</option>
              <option value="Ward 8">Ward 8</option>
              <option value="Ward 3">Ward 3</option>
              <option value="Ward 15">Ward 15</option>
            </select>
          </div>
        </div>
      </ClayCard>

      {/* Queue as Clay Cards */}
      <div className="space-y-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#4F7592] px-1">
          Incoming Grievance Queue ({sortedFiltered.length})
        </h2>

        {sortedFiltered.length === 0 ? (
          <ClayEmptyState
            title="Municipal Queue is Clear"
            subtitle={
              complaints.length === 0
                ? 'No grievances registered in the portal yet. New citizen complaints will appear here immediately.'
                : 'No complaints match your active filter criteria.'
            }
          />
        ) : (
          sortedFiltered.map((c, idx) => {
            const meta = ISSUE_CATEGORIES[c.type];
            const severity = c.severity || getDefaultSeverityForIssue(c.type);
            const priority = c.priority || (severity === 'high' ? 'high' : severity === 'low' ? 'low' : 'medium');
            const title = c.wasteCategory || meta?.label || c.type;
            return (
              <ClayCard key={c.id} index={idx} interactive className="p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="clay-badge bg-[#EAF6FF] px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#0369A1]">
                      {c.id}
                    </span>
                    <span className="text-[11px] font-bold text-[#4F7592]">
                      {c.department}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {priority === 'high' && (
                      <span className="clay-badge bg-[#FCA5A5] text-[#7F1D1D] text-[10px] font-black px-2 py-0.5 uppercase">
                        High Priority
                      </span>
                    )}
                    <StatusBadge status={c.status} size="sm" />
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <img
                    src={c.photoUrl}
                    alt={title}
                    className="w-16 h-16 rounded-[16px] object-cover shadow-clay-pressed flex-shrink-0 cursor-pointer"
                    onClick={() => setDetailComplaint(c)}
                  />

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="font-extrabold text-xs text-[#173B57] truncate">
                        {title}
                      </h3>
                      <SeverityBadge severity={severity} size="sm" />
                    </div>
                    <p className="text-[11px] font-semibold text-[#4F7592] flex items-center gap-1 line-clamp-1">
                      <MapPin className="w-3 h-3 text-[#0369A1] flex-shrink-0" />
                      <span>{c.address}</span>
                    </p>
                    {c.itemsDetected && c.itemsDetected.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {c.itemsDetected.slice(0, 3).map((item, i) => (
                          <span
                            key={i}
                            className="clay-badge bg-[#EAF6FF] text-[#173B57] text-[9px] font-bold px-2 py-0.5"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-[10px] text-[#4F7592] font-mono font-bold">
                      Reported {new Date(c.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {c.afterPhotoUrl && (
                  <div className="p-2 bg-[#86EFAC] text-[#14532D] rounded-2xl flex items-center gap-2 text-[11px] font-extrabold shadow-clay-badge">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                    <span>Resolution verified with After-Photo</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 gap-2">
                  <button
                    onClick={() => setDetailComplaint(c)}
                    className="text-xs font-extrabold text-[#0369A1] hover:underline"
                  >
                    View Details
                  </button>

                  <button
                    onClick={() => setUpdatingComplaint(c)}
                    className="clay-button min-h-[42px] px-4 text-xs font-extrabold text-white"
                  >
                    Update Status
                  </button>
                </div>
              </ClayCard>
            );
          })
        )}
      </div>

      <AdminUpdateModal
        complaint={updatingComplaint}
        onClose={() => setUpdatingComplaint(null)}
        onUpdate={handleStatusUpdate}
      />

      <ComplaintDetailModal
        complaint={detailComplaint}
        onClose={() => setDetailComplaint(null)}
      />
    </div>
  );
};
