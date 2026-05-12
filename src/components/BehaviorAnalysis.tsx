import { useState, useCallback } from 'react';
import { FileSearch, Zap, AlertTriangle, BarChart3 } from 'lucide-react';
import type { ProcessBehavior, DetectionResult } from '../lib/types';
import { analyzeBehavior } from '../lib/detectionEngine';
import { SEVERITY_COLORS, EVENT_TYPE_LABELS } from '../lib/simulator';

export default function BehaviorAnalysis() {
  const [behavior, setBehavior] = useState<ProcessBehavior>({
    processName: '',
    processPath: '',
    pid: 0,
    fileOps: 0,
    encryptionOps: 0,
    renameOps: 0,
    avgEntropyDelta: 0,
    registryMods: 0,
    networkConns: 0,
  });
  const [result, setResult] = useState<DetectionResult | null>(null);

  const analyze = useCallback(() => {
    const res = analyzeBehavior(behavior);
    setResult(res);
  }, [behavior]);

  const fields: { key: keyof ProcessBehavior; label: string; min: number; max: number; step: number; isNumber: boolean }[] = [
    { key: 'processName', label: 'Process Name', min: 0, max: 0, step: 0, isNumber: false },
    { key: 'processPath', label: 'Process Path', min: 0, max: 0, step: 0, isNumber: false },
    { key: 'pid', label: 'Process ID', min: 0, max: 65535, step: 1, isNumber: true },
    { key: 'fileOps', label: 'File Operations', min: 0, max: 200, step: 1, isNumber: true },
    { key: 'encryptionOps', label: 'Encryption Operations', min: 0, max: 50, step: 1, isNumber: true },
    { key: 'renameOps', label: 'Rename Operations', min: 0, max: 100, step: 1, isNumber: true },
    { key: 'avgEntropyDelta', label: 'Avg Entropy Delta', min: 0, max: 1, step: 0.01, isNumber: true },
    { key: 'registryMods', label: 'Registry Modifications', min: 0, max: 20, step: 1, isNumber: true },
    { key: 'networkConns', label: 'Network Connections', min: 0, max: 15, step: 1, isNumber: true },
  ];

  const presets = [
    {
      name: 'Ransomware Pattern',
      behavior: {
        processName: 'cryptolocker.exe',
        processPath: 'C:\\Temp\\cryptolocker.exe',
        pid: 4821,
        fileOps: 120,
        encryptionOps: 35,
        renameOps: 80,
        avgEntropyDelta: 0.92,
        registryMods: 8,
        networkConns: 5,
      } as ProcessBehavior,
    },
    {
      name: 'Suspicious Process',
      behavior: {
        processName: 'update_helper.exe',
        processPath: 'C:\\ProgramData\\update_helper.exe',
        pid: 3120,
        fileOps: 45,
        encryptionOps: 5,
        renameOps: 12,
        avgEntropyDelta: 0.45,
        registryMods: 3,
        networkConns: 4,
      } as ProcessBehavior,
    },
    {
      name: 'Legitimate Process',
      behavior: {
        processName: 'explorer.exe',
        processPath: 'C:\\Windows\\explorer.exe',
        pid: 1024,
        fileOps: 15,
        encryptionOps: 0,
        renameOps: 2,
        avgEntropyDelta: 0.05,
        registryMods: 0,
        networkConns: 1,
      } as ProcessBehavior,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Behavior Analysis</h2>
        <p className="text-sm text-slate-400 mt-1">
          Input process behavior metrics to evaluate threat scores using the detection algorithm
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Panel */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-cyan-400" />
            Process Behavior Input
          </h3>

          {/* Presets */}
          <div className="flex flex-wrap gap-2 mb-5">
            {presets.map((preset) => (
              <button
                key={preset.name}
                onClick={() => {
                  setBehavior(preset.behavior);
                  setResult(null);
                }}
                className="text-xs px-3 py-1.5 rounded-lg bg-slate-700/50 text-slate-300 border border-slate-600/50 hover:bg-slate-700 hover:text-white transition-colors"
              >
                {preset.name}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {fields.map(({ key, label, min, max, step, isNumber }) => (
              <div key={key}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs text-slate-400">{label}</label>
                  {isNumber && (
                    <span className="text-xs font-mono text-cyan-400">
                      {String(behavior[key])}
                    </span>
                  )}
                </div>
                {isNumber ? (
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={behavior[key] as number}
                    onChange={(e) =>
                      setBehavior((prev) => ({
                        ...prev,
                        [key]: step < 1 ? parseFloat(e.target.value) : parseInt(e.target.value),
                      }))
                    }
                    className="w-full h-1.5 bg-slate-700 rounded-full appearance-none cursor-pointer accent-cyan-500"
                  />
                ) : (
                  <input
                    type="text"
                    value={behavior[key] as string}
                    onChange={(e) =>
                      setBehavior((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                    placeholder={label}
                  />
                )}
              </div>
            ))}
          </div>

          <button
            onClick={analyze}
            className="mt-6 w-full py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-900 font-semibold text-sm hover:from-cyan-400 hover:to-teal-400 transition-all duration-200 flex items-center justify-center gap-2"
          >
            <Zap className="w-4 h-4" />
            Analyze Behavior
          </button>
        </div>

        {/* Results Panel */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-cyan-400" />
            Detection Result
          </h3>

          {!result ? (
            <div className="flex flex-col items-center justify-center py-16">
              <FileSearch className="w-12 h-12 text-slate-600 mb-3" />
              <p className="text-sm text-slate-400">No analysis yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Configure behavior metrics and click Analyze
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Threat Score */}
              <div className="flex items-center gap-6">
                <div className="relative w-28 h-28 flex-shrink-0">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="52" fill="none" stroke="rgb(51,65,85)" strokeWidth="8" />
                    <circle
                      cx="60"
                      cy="60"
                      r="52"
                      fill="none"
                      stroke={
                        result.threatScore >= 80
                          ? '#ef4444'
                          : result.threatScore >= 60
                            ? '#f97316'
                            : result.threatScore >= 35
                              ? '#f59e0b'
                              : '#10b981'
                      }
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={`${result.threatScore * 3.27} 327`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-white">{Math.round(result.threatScore)}</span>
                    <span className="text-[9px] text-slate-400 uppercase">Score</span>
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    {result.isThreat ? (
                      <AlertTriangle className="w-5 h-5 text-red-400" />
                    ) : (
                      <FileSearch className="w-5 h-5 text-emerald-400" />
                    )}
                    <span
                      className={`text-lg font-bold ${
                        result.isThreat ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      {result.isThreat ? 'THREAT DETECTED' : 'NO THREAT'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium uppercase ${
                        SEVERITY_COLORS[result.severity].bg
                      } ${SEVERITY_COLORS[result.severity].text} ${
                        SEVERITY_COLORS[result.severity].border
                      } border`}
                    >
                      {result.severity}
                    </span>
                    <span className="text-xs text-slate-400">
                      {EVENT_TYPE_LABELS[result.eventType]}
                    </span>
                  </div>
                </div>
              </div>

              {/* Matched Rules */}
              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2">Matched Rules</h4>
                {result.matchedRules.length === 0 ? (
                  <p className="text-xs text-slate-500">No rules matched</p>
                ) : (
                  <div className="space-y-1.5">
                    {result.matchedRules.map((rule, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 px-3 py-2 bg-red-500/5 border border-red-500/20 rounded-lg"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                        <span className="text-xs text-slate-300">{rule}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Behavior Metrics */}
              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2">Behavior Metrics</h4>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(result.details)
                    .filter(([, v]) => typeof v === 'number')
                    .map(([key, val]) => (
                      <div
                        key={key}
                        className="bg-slate-900/50 rounded-lg px-3 py-2"
                      >
                        <p className="text-[10px] text-slate-500 mb-0.5">{key}</p>
                        <p className="text-sm font-medium text-white">
                          {typeof val === 'number'
                            ? Number.isInteger(val)
                              ? val
                              : val.toFixed(2)
                            : String(val)}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
