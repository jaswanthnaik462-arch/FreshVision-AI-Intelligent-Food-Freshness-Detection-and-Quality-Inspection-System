import React, { useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet, Download } from 'lucide-react';
import { api } from '../api';

export default function ReportsPage() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api.inspections().then(setItems);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-forest-900">Inspection Reports</h2>
          <p className="text-sm text-slate-500">Download individual PDF/CSV reports or export your complete history</p>
        </div>
        <button
          onClick={() => api.downloadFile('/reports/export/csv', 'freshvision_inspection_history.csv')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-forest-800 hover:bg-forest-900 text-white text-sm font-semibold shadow-sm"
        >
          <Download className="w-4 h-4" />
          <span>Export Full History (CSV)</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {items.map((item) => (
          <div key={item.id} className="card-surface p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src={item.original_image_url}
                alt={item.produce_name}
                className="w-14 h-14 rounded-xl object-cover border border-slate-200"
              />
              <div>
                <p className="font-mono text-xs text-slate-500">{item.inspection_code}</p>
                <h3 className="font-bold text-forest-900">{item.produce_name}</h3>
                <p className="text-xs text-slate-600">
                  {item.freshness} • {item.confidence.toFixed(1)}%
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => api.downloadFile(`/reports/${item.id}/pdf`, `${item.inspection_code}_report.pdf`)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
              <button
                onClick={() => api.downloadFile(`/reports/${item.id}/csv`, `${item.inspection_code}_report.csv`)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-forest-900 text-xs font-semibold"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="card-surface p-6 text-sm text-slate-400 col-span-full">
            No inspection reports available yet.
          </div>
        )}
      </div>
    </div>
  );
}
