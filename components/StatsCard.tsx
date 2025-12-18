import React from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  icon?: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  color?: string;
}

export const StatsCard: React.FC<StatsCardProps> = ({ title, value, subValue, icon, trend, color = "text-white" }) => {
  return (
    <div className="bg-slate-850 border border-slate-700 rounded-xl p-6 shadow-lg hover:shadow-indigo-500/10 transition-shadow">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-slate-400 text-sm font-medium uppercase tracking-wider">{title}</p>
          <h3 className={`text-3xl font-bold mt-2 ${color}`}>{value}</h3>
          {subValue && <p className="text-slate-500 text-sm mt-1">{subValue}</p>}
        </div>
        {icon && (
          <div className="p-3 bg-slate-800 rounded-lg text-slate-300">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};
