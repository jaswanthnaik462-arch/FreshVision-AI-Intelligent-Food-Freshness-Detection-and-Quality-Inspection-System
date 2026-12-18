import React, { useEffect, useState } from 'react';
import { Search, FileDown, FileSpreadsheet, Trash2 } from 'lucide-react';
import { api } from '../api';

export default function HistoryPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [freshness, setFreshness] = useState('All');
  const [sortBy, setSortBy] = useState('date_desc');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api
      .inspections({ search, freshness, sort_by: sortBy })
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [freshness, sortBy]);

  const handleSearch = (e) => {
    e.preventDefault();
    load();
  };

  const handleDelete = async (id) => {
    await api.deleteInspection(id);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-forest-900">Inspection History</h2>
        <p className="text-sm text-slate-500">Search, filter, sort, and export past produce inspections</p>
      </div>

      {/* Filters */}
      <form onSubmit={handleSearch} className="card-surface p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by produce name or Inspection ID..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={freshness}
          onChange={(e) => setFreshness(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="All">All Statuses</option>
          <option value="Fresh">Fresh</option>
          <option value="Rotten">Rotten</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="date_desc">Newest First</option>
          <option value="date_asc">Oldest First</option>
          <option value="confidence_desc">Highest Confidence</option>
          <option value="confidence_asc">Lowest Confidence</option>
        </select>
        <button
          type="submit"
          className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
        >
          Search
        </button>
      </form>

      {/* Table */}
      <div className="card-surface p-6 overflow-x-auto">
        {loading ? (
          <p className="text-sm text-slate-500">Loading history...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-slate-400">No inspection records found.</p>
        ) : (
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500">
                <th className="py-2.5 pr-4">Image</th>
                <th className="py-2.5 pr-4">Inspection ID</th>
                <th className="py-2.5 pr-4">Produce</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Confidence</th>
                <th className="py-2.5 pr-4">Date &amp; Time</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-forest-50/50">
                  <td className="py-3 pr-4">
                    <img
                      src={item.original_image_url}
                      alt={item.produce_name}
                      className="w-11 h-11 rounded-lg object-cover border border-slate-200"
                    />
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-600">{item.inspection_code}</td>
                  <td className="py-3 pr-4 font-semibold text-slate-800">{item.produce_name}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        item.freshness === 'Fresh'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {item.freshness}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-semibold">{item.confidence.toFixed(2)}%</td>
                  <td className="py-3 pr-4 text-xs text-slate-500">
                    {new Date(item.created_at).toLocaleString()}
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        title="Download PDF"
                        onClick={() => api.downloadFile(`/reports/${item.id}/pdf`, `${item.inspection_code}_report.pdf`)}
                        className="p-2 rounded-lg hover:bg-emerald-100 text-forest-800"
                      >
                        <FileDown className="w-4 h-4" />
                      </button>
                      <button
                        title="Download CSV"
                        onClick={() => api.downloadFile(`/reports/${item.id}/csv`, `${item.inspection_code}_report.csv`)}
                        className="p-2 rounded-lg hover:bg-emerald-100 text-forest-800"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                      </button>
                      <button
                        title="Delete"
                        onClick={() => handleDelete(item.id)}
                        className="p-2 rounded-lg hover:bg-rose-100 text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
