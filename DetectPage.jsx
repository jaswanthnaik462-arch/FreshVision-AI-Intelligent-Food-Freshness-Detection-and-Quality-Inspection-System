import React, { useState, useRef } from 'react';
import { UploadCloud, Sparkles, CheckCircle2, AlertTriangle, FileDown, FileSpreadsheet } from 'lucide-react';
import { api } from '../api';

export default function DetectPage() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPG, PNG, WEBP).');
      return;
    }
    setError('');
    setResult(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.predict(selectedFile);
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-forest-900">AI Freshness Detection</h2>
        <p className="text-sm text-slate-500">
          Upload a fruit or vegetable image for EfficientNet-B0 classification &amp; Grad-CAM explainability
        </p>
      </div>

      {/* Upload Card */}
      <div className="card-surface p-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files[0]);
          }}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors ${
            dragging
              ? 'border-emerald-500 bg-emerald-50'
              : 'border-emerald-200 hover:border-emerald-400 hover:bg-forest-50/50'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files[0])}
          />
          <UploadCloud className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
          <p className="text-sm font-semibold text-forest-900">
            Drag &amp; drop a produce image here, or click to browse
          </p>
          <p className="text-xs text-slate-500 mt-1">Supports JPG, PNG, WEBP</p>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        {previewUrl && (
          <div className="mt-6 flex flex-col sm:flex-row items-center gap-6">
            <img
              src={previewUrl}
              alt="Preview"
              className="w-48 h-48 object-cover rounded-2xl border border-emerald-100 shadow-sm"
            />
            <div className="space-y-3">
              <p className="text-sm font-medium text-slate-700">
                Selected: <span className="font-semibold text-forest-900">{selectedFile?.name}</span>
              </p>
              <button
                onClick={handleAnalyze}
                disabled={loading}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition-colors disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loading ? 'Analyzing with EfficientNet-B0...' : 'Analyze Freshness'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Prediction Results & Grad-CAM */}
      {result && (
        <div className="space-y-6">
          <div
            className={`card-surface p-6 border-l-4 ${
              result.freshness === 'Fresh' ? 'border-l-emerald-600' : 'border-l-rose-600'
            }`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                    result.freshness === 'Fresh'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {result.freshness === 'Fresh' ? (
                    <CheckCircle2 className="w-8 h-8" />
                  ) : (
                    <AlertTriangle className="w-8 h-8" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-xl font-bold text-forest-900">{result.produce_name}</h3>
                    <span
                      className={`px-3 py-0.5 rounded-full text-xs font-bold ${
                        result.freshness === 'Fresh'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {result.freshness}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Inspection ID: <span className="font-mono">{result.inspection_code}</span> • Confidence:{' '}
                    <span className="font-bold text-forest-900">{result.confidence.toFixed(2)}%</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => api.downloadFile(`/reports/${result.id}/pdf`, `${result.inspection_code}_report.pdf`)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-forest-800 hover:bg-forest-900 text-white text-xs font-semibold"
                >
                  <FileDown className="w-4 h-4" />
                  <span>PDF Report</span>
                </button>
                <button
                  onClick={() => api.downloadFile(`/reports/${result.id}/csv`, `${result.inspection_code}_report.csv`)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-forest-900 text-xs font-semibold"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>CSV Report</span>
                </button>
              </div>
            </div>

            <div className="mt-4 p-4 rounded-xl bg-forest-50 border border-emerald-100 text-sm text-slate-700">
              <span className="font-semibold text-forest-900">Visual Explanation: </span>
              {result.explanation}
            </div>
          </div>

          {/* Grad-CAM 3-Panel */}
          <div className="card-surface p-6">
            <h3 className="text-base font-semibold text-forest-900 mb-4">
              Explainable AI — Grad-CAM Visualization
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { title: 'Original Image', src: result.original_image_url },
                { title: 'Grad-CAM Heatmap', src: result.heatmap_image_url },
                { title: 'Heatmap Overlay', src: result.overlay_image_url },
              ].map((panel) => (
                <div key={panel.title} className="space-y-2">
                  <div className="aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                    <img src={panel.src} alt={panel.title} className="w-full h-full object-cover" />
                  </div>
                  <p className="text-xs font-semibold text-center text-forest-900">{panel.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
