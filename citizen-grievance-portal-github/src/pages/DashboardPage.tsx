import React, { useState, useEffect } from 'react';
import {
  Building2,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { Complaint, DepartmentType } from '../types';
import { complaintsService } from '../services/complaintsService';
import { TransparencyMap } from '../components/TransparencyMap';
import { AreaBarChart } from '../components/AreaBarChart';
import { ComplaintDetailModal } from '../components/ComplaintDetailModal';
import { ClayCard } from '../components/clay/ClayCard';

export const DashboardPage: React.FC = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);

  useEffect(() => {
    const update = () => {
      setComplaints(complaintsService.getAll());
    };
    update();
    const unsub = complaintsService.subscribe(update);
    return () => unsub();
  }, []);

  const total = complaints.length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;
  const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
  const pending = complaints.filter((c) => c.status === 'Submitted' || c.status === 'Assigned').length;

  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
  const resolvedWithTimestamps = complaints.filter(
    (c) => c.status === 'Resolved' && c.updatedAt > c.createdAt
  );
  const avgTimeHours =
    resolvedWithTimestamps.length > 0
      ? (
          resolvedWithTimestamps.reduce((acc, c) => acc + (c.updatedAt - c.createdAt), 0) /
          resolvedWithTimestamps.length /
          3600000
        ).toFixed(1)
      : '0.0';

  const departments: DepartmentType[] = [
    'Solid Waste Management Dept',
    'Roads',
    'Water Supply',
    'Drainage',
  ];

  return (
    <div className="flex-1 pb-28 px-4 pt-3 space-y-5">
      {/* Title */}
      <div className="space-y-1">
        <div className="clay-badge inline-flex items-center gap-1.5 px-3 py-1 bg-white text-[11px] font-extrabold text-[#0369A1]">
          <Sparkles className="w-3 h-3 text-[#38BDF8]" />
          <span>Open Governance Transparency</span>
        </div>
        <h1 className="text-xl font-black text-[#173B57] pt-0.5">Transparency Dashboard</h1>
        <p className="text-xs font-semibold text-[#4F7592]">
          Public live grievance redressal metrics &amp; ward map
        </p>
      </div>

      {/* Clay Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <ClayCard index={0} interactive tilt className="p-3.5">
          <span className="text-[11px] font-bold text-[#4F7592] block">Total Grievances</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-[#0369A1]">{total}</span>
            <span className="clay-badge bg-[#BAE6FD] text-[#0369A1] text-[10px] font-extrabold px-2 py-0.5">
              100%
            </span>
          </div>
        </ClayCard>

        <ClayCard index={1} interactive tilt className="p-3.5">
          <span className="text-[11px] font-bold text-[#4F7592] block">Resolved Action</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-[#14532D]">{resolved}</span>
            <span className="clay-badge bg-[#86EFAC] text-[#14532D] text-[10px] font-extrabold px-2 py-0.5">
              {resolutionRate}%
            </span>
          </div>
        </ClayCard>

        <ClayCard index={2} interactive tilt className="p-3.5">
          <span className="text-[11px] font-bold text-[#4F7592] block">Pending / Active</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-[#78350F]">{pending + inProgress}</span>
            <span className="clay-badge bg-[#FCD34D] text-[#78350F] text-[10px] font-extrabold px-2 py-0.5">
              {total - resolved} Open
            </span>
          </div>
        </ClayCard>

        <ClayCard index={3} interactive tilt className="p-3.5">
          <span className="text-[11px] font-bold text-[#4F7592] block">Avg Resolution</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-[#173B57]">{avgTimeHours}</span>
            <span className="text-[11px] font-extrabold text-[#4F7592]">hours</span>
          </div>
        </ClayCard>
      </div>

      {/* Interactive Map inside Clay Card */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#4F7592] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#0369A1]" /> City Grievance Map
          </h2>
          <span className="text-[11px] font-bold text-[#4F7592]">Tap pin to inspect</span>
        </div>
        <TransparencyMap
          complaints={complaints}
          height="220px"
          onSelectComplaint={(c) => setSelectedComplaint(c)}
        />
      </div>

      {/* Bar Chart of Complaints Per Area / Ward */}
      <AreaBarChart complaints={complaints} />

      {/* Department Performance as Clay Progress Bars */}
      <ClayCard index={4} className="p-4 space-y-3.5">
        <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#4F7592] flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-[#0369A1]" /> Department Performance
        </h3>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          {departments.map((dept) => {
            const deptComplaints = complaints.filter((c) => c.department === dept);
            const deptResolved = deptComplaints.filter((c) => c.status === 'Resolved').length;
            const rate =
              deptComplaints.length > 0
                ? Math.round((deptResolved / deptComplaints.length) * 100)
                : 0;

            return (
              <div key={dept} className="clay-pressed p-3 space-y-1.5">
                <span className="font-extrabold text-[#173B57] block truncate">{dept}</span>
                <div className="flex items-center justify-between text-[11px] font-bold text-[#4F7592]">
                  <span>
                    {deptResolved}/{deptComplaints.length} Done
                  </span>
                  <span className="font-extrabold text-[#0369A1]">{rate}%</span>
                </div>
                <div className="w-full h-3 bg-white rounded-full overflow-hidden p-0.5 shadow-clay-pressed">
                  <div
                    style={{ width: `${rate}%` }}
                    className="h-full bg-[#38BDF8] rounded-full transition-all duration-500 shadow-xs"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </ClayCard>

      <ComplaintDetailModal
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
      />
    </div>
  );
};
