import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  ArrowRight,
  MapPin,
  Clock,
  Sparkles,
  PhoneCall,
  ChevronRight,
} from 'lucide-react';
import { ISSUE_CATEGORIES, Complaint } from '../types';
import { complaintsService } from '../services/complaintsService';
import { StatusBadge } from '../components/StatusBadge';
import { ComplaintDetailModal } from '../components/ComplaintDetailModal';
import { ClayCard } from '../components/clay/ClayCard';
import { ClayIconBlob } from '../components/clay/ClayIconBlob';
import { ClayEmptyState } from '../components/clay/ClayEmptyState';

export const HomePage: React.FC = () => {
  const [allComplaints, setAllComplaints] = useState<Complaint[]>([]);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);

  useEffect(() => {
    const update = () => {
      setAllComplaints(complaintsService.getAll());
    };
    update();
    const unsubscribe = complaintsService.subscribe(update);
    return () => unsubscribe();
  }, []);

  const recentComplaints = allComplaints.slice(0, 5);
  const totalCount = allComplaints.length;
  const resolvedCount = allComplaints.filter((c) => c.status === 'Resolved').length;
  const activeCount = totalCount - resolvedCount;

  const categoryTiles = [
    { type: 'garbage_overflow' as const, title: 'Garbage / Waste', dept: 'Solid Waste Mgmt Dept' },
    { type: 'pothole' as const, title: 'Pothole', dept: 'Roads Dept' },
    { type: 'water_leakage' as const, title: 'Water Leakage', dept: 'Water Supply' },
    { type: 'manhole' as const, title: 'Open Manhole', dept: 'Drainage Dept' },
  ];

  return (
    <div className="flex-1 pb-28 px-4 pt-3 space-y-5">
      {/* 1. Hero section */}
      <section className="text-center space-y-2 pt-1">
        <div className="clay-badge inline-flex items-center gap-1.5 px-3.5 py-1 bg-white text-xs font-extrabold text-[#0369A1] mx-auto">
          <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>Smart Municipal Grievance Redressal</span>
        </div>
        <h1 className="text-2xl font-black text-[#173B57] tracking-tight">
          Report a civic issue
        </h1>
        <p className="text-sm font-semibold text-[#4F7592] max-w-xs mx-auto">
          Fast, transparent resolution for your neighborhood issues
        </p>
      </section>

      {/* 2. Large Floating Puffy Clay "Register a Complaint" Button */}
      <section>
        <Link
          to="/report"
          className="clay-button animate-clay-float w-full min-h-[60px] flex items-center justify-center gap-3 px-6 group active:scale-[0.96]"
        >
          <div className="w-10 h-10 rounded-[14px] bg-white/25 flex items-center justify-center shadow-clay-blob group-hover:scale-105 transition-transform">
            <Camera className="w-5 h-5 text-white" strokeWidth={2.4} />
          </div>
          <span className="text-base font-extrabold tracking-wide text-white">
            Register a Complaint
          </span>
        </Link>
      </section>

      {/* 3. Quick Stats as Small Clay Cards */}
      <section className="grid grid-cols-3 gap-2.5">
        <ClayCard index={0} interactive className="p-3 text-center">
          <span className="text-[11px] font-bold text-[#4F7592] block">Total</span>
          <span className="text-xl font-black text-[#0369A1] mt-0.5 block">{totalCount}</span>
        </ClayCard>
        <ClayCard index={1} interactive className="p-3 text-center">
          <span className="text-[11px] font-bold text-[#4F7592] block">Active</span>
          <span className="text-xl font-black text-[#D97706] mt-0.5 block">{activeCount}</span>
        </ClayCard>
        <ClayCard index={2} interactive className="p-3 text-center">
          <span className="text-[11px] font-bold text-[#4F7592] block">Resolved</span>
          <span className="text-xl font-black text-[#14532D] mt-0.5 block">{resolvedCount}</span>
        </ClayCard>
      </section>

      {/* 4. 2x2 Grid of Category Tiles with Clay Icon Blobs & Bouncy Press */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#4F7592]">
            Issue Categories
          </h2>
          <span className="text-[11px] font-bold text-[#4F7592]">Tap to report</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {categoryTiles.map((tile, idx) => (
            <Link key={tile.type} to={`/report?type=${tile.type}`} className="block">
              <ClayCard
                index={idx + 1}
                interactive
                tilt
                bouncyPress
                className="p-3.5 h-full flex flex-col justify-between group"
              >
                <div className="flex items-center justify-between mb-3">
                  <ClayIconBlob
                    type={tile.type}
                    className="group-hover:scale-105 transition-transform"
                  />
                  <div className="w-7 h-7 rounded-full bg-[#EAF6FF] flex items-center justify-center shadow-clay-pressed">
                    <ChevronRight className="w-4 h-4 text-[#0369A1]" />
                  </div>
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-[#173B57] leading-snug">
                    {tile.title}
                  </h3>
                  <p className="text-[11px] text-[#4F7592] mt-0.5 font-bold">
                    {tile.dept}
                  </p>
                </div>
              </ClayCard>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Recent Complaints Feed */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#4F7592]">
            Recent Complaints
          </h2>
          <Link
            to="/complaints"
            className="text-xs font-extrabold text-[#0369A1] hover:underline flex items-center gap-1"
          >
            View all <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="space-y-3">
          {recentComplaints.length === 0 ? (
            <ClayEmptyState
              title="No Complaints Registered Yet"
              subtitle="Everything looks clean! Be the first citizen to report a civic issue in your neighborhood."
              action={
                <Link
                  to="/report"
                  className="clay-button inline-flex items-center gap-2 px-4 py-2.5 text-xs font-extrabold text-white"
                >
                  <Camera className="w-4 h-4" />
                  <span>Register First Complaint</span>
                </Link>
              }
            />
          ) : (
            recentComplaints.map((c, idx) => {
              const meta = ISSUE_CATEGORIES[c.type];
              return (
                <ClayCard
                  key={c.id}
                  index={idx}
                  interactive
                  tilt
                  onClick={() => setSelectedComplaint(c)}
                  className="w-full p-3.5 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div className="w-13 h-13 w-12 h-12 rounded-[16px] overflow-hidden shadow-clay-pressed bg-[#EAF6FF] flex-shrink-0">
                      <img
                        src={c.photoUrl}
                        alt={c.wasteCategory || meta?.label || c.type}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-[11px] font-extrabold text-[#0369A1]">
                          {c.id}
                        </span>
                        <StatusBadge status={c.status} size="sm" />
                      </div>
                      <h4 className="font-extrabold text-xs text-[#173B57] truncate">
                        {c.wasteCategory || meta?.label || c.type}
                      </h4>
                      <p className="text-[11px] font-semibold text-[#4F7592] flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 text-[#0369A1] flex-shrink-0" />
                        <span className="truncate">{c.address}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end flex-shrink-0 text-[10px] font-bold text-[#4F7592]">
                    <span className="flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {new Date(c.createdAt).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#4F7592] mt-2" />
                  </div>
                </ClayCard>
              );
            })
          )}
        </div>
      </section>

      {/* 6. Municipal Helpline Clay Card with Round Call Button */}
      <ClayCard index={5} className="p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="clay-icon-blob bg-[#BAE6FD] text-[#0284C7]">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="font-extrabold text-xs text-[#173B57] block">
              Toll-Free Civic Helpline
            </span>
            <span className="text-[11px] font-semibold text-[#4F7592] block truncate">
              Call 1800-11-2026 for urgent hazards
            </span>
          </div>
        </div>
        <a
          href="tel:1800112026"
          aria-label="Call toll-free civic helpline"
          className="clay-button w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 text-white"
        >
          <PhoneCall className="w-4 h-4" />
        </a>
      </ClayCard>

      <ComplaintDetailModal
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
      />
    </div>
  );
};
