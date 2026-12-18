import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, ScanLine, Percent, ArrowRight } from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { api } from '../api';

const PIE_COLORS = ['#16a34a', '#dc2626'];

export default function DashboardPage({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.dashboard().then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-8 text-slate-500">Loading dashboard analytics...</div>;
  }

  const stats = [
    {
      label: 'Total Images Inspected',
      value: data?.total_inspected ?? 0,
      icon: ScanLine,
      accent: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Fresh Produce Detected',
      value: data?.total_fresh ?? 0,
      icon: CheckCircle2,
      accent: 'bg-green-50 text-green-700',
    },
    {
      label: 'Rotten Produce Detected',
      value: data?.total_rotten ?? 0,
      icon: AlertTriangle,
      accent: 'bg-rose-50 text-rose-700',
    },
    {
      label: 'Overall Freshness Rate',
      value: `${data?.freshness_percentage ?? 0}%`,
      icon: Percent,
      accent: 'bg-teal-50 text-teal-700',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-forest-900">Quality Inspection Dashboard</h2>
          <p className="text-sm text-slate-500">Real-time overview of produce freshness analytics</p>
        </div>
        <button
          onClick={() => onNavigate('detect')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <span>New Inspection</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card-surface p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">{s.label}</p>
                <p className="text-2xl font-bold text-forest-900 mt-1">{s.value}</p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${s.accent}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface p-6">
          <h3 className="text-base font-semibold text-forest-900 mb-4">Fresh vs Rotten Analytics</h3>
          <div className="h-64">
            {data?.total_inspected > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.fresh_vs_rotten}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {data.fresh_vs_rotten.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                Inspect your first produce image to view analytics.
              </div>
            )}
          </div>
        </div>

        <div className="card-surface p-6">
          <h3 className="text-base font-semibold text-forest-900 mb-4">Produce Category Distribution</h3>
          <div className="h-64">
            {data?.produce_distribution?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.produce_distribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#16a34a" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No produce categories recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Inspection History */}
      <div className="card-surface p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-forest-900">Recent Inspection History</h3>
          <button
            onClick={() => onNavigate('history')}
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            View All
          </button>
        </div>
        {data?.recent_inspections?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-500">
                  <th className="py-2.5 pr-4">Preview</th>
                  <th className="py-2.5 pr-4">Inspection ID</th>
                  <th className="py-2.5 pr-4">Produce</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Confidence</th>
                  <th className="py-2.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recent_inspections.map((item) => (
                  <tr key={item.id} className="hover:bg-forest-50/50">
                    <td className="py-2.5 pr-4">
                      <img
                        src={item.original_image_url}
                        alt={item.produce_name}
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                      />
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">{item.inspection_code}</td>
                    <td className="py-2.5 pr-4 font-medium text-slate-800">{item.produce_name}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          item.freshness === 'Fresh'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {item.freshness}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-semibold">{item.confidence.toFixed(1)}%</td>
                    <td className="py-2.5 text-xs text-slate-500">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-400">No inspections yet. Upload an image in Freshness Detection.</p>
        )}
      </div>
    </div>
  );
}
