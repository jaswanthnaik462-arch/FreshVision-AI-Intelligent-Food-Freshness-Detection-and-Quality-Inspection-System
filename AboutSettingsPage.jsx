import React, { useEffect, useState } from 'react';
import { Cpu, Layers, ShieldCheck } from 'lucide-react';
import { api } from '../api';

export default function AboutSettingsPage({ mode = 'about', user }) {
  const [info, setInfo] = useState(null);
  const [threshold, setThreshold] = useState(75);

  useEffect(() => {
    api.modelInfo().then(setInfo);
  }, []);

  if (mode === 'settings') {
    return (
      <div className="space-y-6 max-w-2xl">
        <div>
          <h2 className="text-2xl font-bold text-forest-900">Application Settings</h2>
          <p className="text-sm text-slate-500">Configure inspection preferences and account details</p>
        </div>

        <div className="card-surface p-6 space-y-4">
          <h3 className="font-semibold text-forest-900">Inspector Profile</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3 rounded-xl bg-forest-50">
              <p className="text-xs text-slate-500">Full Name</p>
              <p className="font-semibold text-forest-900">{user?.full_name}</p>
            </div>
            <div className="p-3 rounded-xl bg-forest-50">
              <p className="text-xs text-slate-500">Email</p>
              <p className="font-semibold text-forest-900">{user?.email}</p>
            </div>
          </div>
        </div>

        <div className="card-surface p-6 space-y-4">
          <h3 className="font-semibold text-forest-900">Confidence Alert Threshold</h3>
          <p className="text-xs text-slate-500">
            Minimum confidence percentage ({threshold}%) for automated quality pass.
          </p>
          <input
            type="range"
            min="50"
            max="95"
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-full accent-emerald-600"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-forest-900">About FreshVision AI</h2>
        <p className="text-sm text-slate-500">Deep Learning &amp; Explainable AI for Produce Quality Inspection</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card-surface p-5 space-y-2">
          <Cpu className="w-6 h-6 text-emerald-600" />
          <h3 className="font-semibold text-forest-900">EfficientNet-B0</h3>
          <p className="text-xs text-slate-600">
            Transfer-learned convolutional neural network optimized for high-accuracy produce freshness classification.
          </p>
        </div>
        <div className="card-surface p-5 space-y-2">
          <Layers className="w-6 h-6 text-emerald-600" />
          <h3 className="font-semibold text-forest-900">Grad-CAM Explainability</h3>
          <p className="text-xs text-slate-600">
            Visualizes the exact surface regions, spots, and textures influencing each Fresh or Rotten prediction.
          </p>
        </div>
        <div className="card-surface p-5 space-y-2">
          <ShieldCheck className="w-6 h-6 text-emerald-600" />
          <h3 className="font-semibold text-forest-900">Audit-Ready Reports</h3>
          <p className="text-xs text-slate-600">
            Instant PDF &amp; CSV inspection reports with timestamps, confidence scores, and heatmaps.
          </p>
        </div>
      </div>

      {info && (
        <div className="card-surface p-6 space-y-4">
          <h3 className="font-semibold text-forest-900">Model &amp; Supported Categories</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <p><span className="font-semibold">Model:</span> {info.model_name}</p>
            <p><span className="font-semibold">Framework:</span> {info.framework}</p>
            <p><span className="font-semibold">Input Resolution:</span> {info.input_resolution}</p>
            <p><span className="font-semibold">Explainability:</span> {info.explainability}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-2">Supported Produce Categories</p>
            <div className="flex flex-wrap gap-2">
              {info.supported_categories.map((cat) => (
                <span key={cat} className="px-3 py-1 rounded-full bg-emerald-50 text-forest-900 text-xs font-medium border border-emerald-100">
                  {cat}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
