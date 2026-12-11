import React from 'react';
import { Complaint } from '../types';
import { ClayCard } from './clay/ClayCard';

interface AreaBarChartProps {
  complaints: Complaint[];
}

interface AreaStat {
  area: string;
  total: number;
  resolved: number;
  pending: number;
}

export const AreaBarChart: React.FC<AreaBarChartProps> = ({ complaints }) => {
  const areaMap: Record<string, AreaStat> = {};

  complaints.forEach((c) => {
    let key = 'Local Area';
    const wardMatch = c.address.match(/Ward\s*\d+/i);
    if (wardMatch) {
      key = wardMatch[0];
    } else if (c.address && !c.address.includes('°')) {
      const parts = c.address
        .split(',')
        .map((p) => p.trim())
        .filter((p) => p && !/^\d{5,6}$/.test(p));
      key = parts[1] || parts[0] || 'Local Area';
    }

    if (!areaMap[key]) {
      areaMap[key] = { area: key, total: 0, resolved: 0, pending: 0 };
    }

    areaMap[key].total += 1;
    if (c.status === 'Resolved') {
      areaMap[key].resolved += 1;
    } else {
      areaMap[key].pending += 1;
    }
  });

  const stats = Object.values(areaMap);
  const maxVal = Math.max(...stats.map((s) => s.total), 1);

  if (complaints.length === 0) {
    return (
      <ClayCard className="p-5 text-center space-y-1.5">
        <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#4F7592]">
          Complaints Per Area / Ward
        </h3>
        <p className="text-xs font-semibold text-[#4F7592]">
          No complaints registered across municipal wards yet.
        </p>
      </ClayCard>
    );
  }

  return (
    <ClayCard className="p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#4F7592]">
            Complaints Per Area / Ward
          </h3>
          <span className="text-[11px] font-semibold text-[#4F7592]">
            Municipal Zone Distribution
          </span>
        </div>
        <div className="flex items-center gap-2.5 text-[10px]">
          <span className="flex items-center gap-1 font-extrabold text-[#0369A1]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#38BDF8] shadow-xs" /> Active
          </span>
          <span className="flex items-center gap-1 font-extrabold text-[#14532D]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#86EFAC] shadow-xs" /> Resolved
          </span>
        </div>
      </div>

      <div className="space-y-3 pt-1">
        {stats.map((stat) => {
          const totalPct = Math.round((stat.total / maxVal) * 100);
          const resolvedPct = stat.total > 0 ? Math.round((stat.resolved / stat.total) * 100) : 0;

          return (
            <div key={stat.area} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-[#173B57]">{stat.area}</span>
                <span className="text-[#4F7592] font-mono text-[11px] font-bold">
                  {stat.resolved}/{stat.total} ({resolvedPct}%)
                </span>
              </div>

              <div className="w-full h-4 bg-[#EAF6FF] rounded-full overflow-hidden flex p-0.5 shadow-clay-pressed">
                {totalPct > 0 && (
                  <div
                    style={{ width: `${totalPct}%` }}
                    className="h-full rounded-full overflow-hidden flex"
                  >
                    <div
                      style={{ width: `${resolvedPct}%` }}
                      className="h-full bg-[#86EFAC] transition-all duration-500"
                    />
                    <div className="flex-1 h-full bg-[#38BDF8] transition-all duration-500" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ClayCard>
  );
};
