import { useEffect, useState, useRef, useCallback } from 'react';
import {
  Shield,
  ShieldAlert,
  Activity,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Zap,
} from 'lucide-react';
import type { ThreatEvent, SystemProcess } from '../lib/types';
import { SEVERITY_COLORS, EVENT_TYPE_LABELS } from '../lib/simulator';

interface DashboardProps {
  events: ThreatEvent[];
  processes: SystemProcess[];
  isMonitoring: boolean;
  onNavigate: (view: string) => void;
}

export default function Dashboard({ events, processes, isMonitoring, onNavigate }: DashboardProps) {
  const [animatedScores, setAnimatedScores] = useState<Record<string, number>>({});
  const frameRef = useRef<number>(0);

  const criticalEvents = events.filter((e) => e.severity === 'critical');
  const highEvents = events.filter((e) => e.severity === 'high');
  const mediumEvents = events.filter((e) => e.severity === 'medium');
  const flaggedProcesses = processes.filter((p) => p.is_flagged);
  const resolvedEvents = events.filter((e) => e.resolved);
  const avgThreatScore =
    events.length > 0
      ? Math.round(events.reduce((sum, e) => sum + e.threat_score, 0) / events.length)
      : 0;

  const animateScore = useCallback((key: string, target: number) => {
    const current = animatedScores[key] ?? 0;
    if (Math.abs(current - target) < 0.5) {
      setAnimatedScores((prev) => ({ ...prev, [key]: target }));
      return;
    }
    const next = current + (target - current) * 0.1;
    setAnimatedScores((prev) => ({ ...prev, [key]: next }));
    frameRef.current = requestAnimationFrame(() => animateScore(key, target));
  }, [animatedScores]);

  useEffect(() => {
    animateScore('avg', avgThreatScore);
    return () => cancelAnimationFrame(frameRef.current);
  }, [avgThreatScore]);

  const stats = [
    {
      label: 'Total Events',
      value: events.length,
      icon: Activity,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
      borderColor: 'border-cyan-500/20',
    },
    {
      label: 'Critical Threats',
      value: criticalEvents.length,
      icon: ShieldAlert,
      color: 'text-red-400',
      bgColor: 'bg-red-500/10',
      borderColor: 'border-red-500/20',
    },
    {
      label: 'Flagged Processes',
      value: flaggedProcesses.length,
      icon: AlertTriangle,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/20',
    },
    {
      label: 'Resolved',
      value: resolvedEvents.length,
      icon: CheckCircle2,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/20',
    },
  ];

  const recentEvents = events.slice(0, 8);

  const severityDistribution = [
    { label: 'Critical', count: criticalEvents.length, color: 'bg-red-500' },
    { label: 'High', count: highEvents.length, color: 'bg-orange-500' },
    { label: 'Medium', count: mediumEvents.length, color: 'bg-amber-500' },
    { label: 'Low', count: events.filter((e) => e.severity === 'low').length, color: 'bg-emerald-500' },
  ];

  const maxDist = Math.max(...severityDistribution.map((s) => s.count), 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Threat Dashboard</h2>
          <p className="text-sm text-slate-400 mt-1">Real-time ransomware behavior detection overview</p>
        </div>
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${
              isMonitoring
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                : 'bg-slate-700/50 text-slate-400 border border-slate-600/30'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isMonitoring ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
            {isMonitoring ? 'Monitoring Active' : 'Monitoring Paused'}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={`${stat.bgColor} border ${stat.borderColor} rounded-xl p-4 transition-all duration-300 hover:scale-[1.02]`}
          >
            <div className="flex items-center justify-between mb-3">
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
              <TrendingUp className="w-3 h-3 text-slate-500" />
            </div>
            <p className="text-2xl font-bold text-white">{stat.value}</p>
            <p className="text-xs text-slate-400 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Threat Score Gauge */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
            <Zap className="w-4 h-4 text-cyan-400" />
            Average Threat Score
          </h3>
          <div className="flex items-center justify-center">
            <div className="relative w-40 h-40">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="52" fill="none" stroke="rgb(51,65,85)" strokeWidth="8" />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke={
                    avgThreatScore >= 80
                      ? '#ef4444'
                      : avgThreatScore >= 60
                        ? '#f97316'
                        : avgThreatScore >= 35
                          ? '#f59e0b'
                          : '#10b981'
                  }
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${(animatedScores['avg'] ?? 0) * 3.27} 327`}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-white">{Math.round(animatedScores['avg'] ?? 0)}</span>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider">Score</span>
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            {severityDistribution.map((s) => (
              <div key={s.label}>
                <div className="flex items-center justify-center gap-1 mb-1">
                  <span className={`w-2 h-2 rounded-full ${s.color}`} />
                  <span className="text-[10px] text-slate-400">{s.label}</span>
                </div>
                <p className="text-sm font-semibold text-white">{s.count}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Severity Distribution */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
            <Shield className="w-4 h-4 text-cyan-400" />
            Severity Distribution
          </h3>
          <div className="space-y-4">
            {severityDistribution.map((s) => (
              <div key={s.label}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-slate-400">{s.label}</span>
                  <span className="text-xs font-medium text-white">{s.count}</span>
                </div>
                <div className="h-2 bg-slate-700/50 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${s.color} rounded-full transition-all duration-700 ease-out`}
                    style={{ width: `${maxDist > 0 ? (s.count / maxDist) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 pt-4 border-t border-slate-700/50">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">Detection Rate</span>
              <span className="text-sm font-semibold text-cyan-400">
                {events.length > 0
                  ? Math.round(
                      ((criticalEvents.length + highEvents.length) / events.length) * 100
                    )
                  : 0}
                %
              </span>
            </div>
          </div>
        </div>

        {/* Recent Events */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-400" />
              Recent Events
            </h3>
            <button
              onClick={() => onNavigate('monitor')}
              className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              View All
            </button>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar">
            {recentEvents.length === 0 ? (
              <div className="text-center py-8">
                <Shield className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-500">No events detected yet</p>
                <p className="text-[10px] text-slate-600 mt-1">Start monitoring to detect threats</p>
              </div>
            ) : (
              recentEvents.map((event) => {
                const colors = SEVERITY_COLORS[event.severity];
                return (
                  <div
                    key={event.id}
                    className={`flex items-center gap-3 p-2.5 rounded-lg ${colors.bg} border ${colors.border} transition-all duration-200 hover:scale-[1.01]`}
                  >
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${colors.dot}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-white truncate">{event.process_name}</p>
                      <p className="text-[10px] text-slate-400">
                        {EVENT_TYPE_LABELS[event.event_type]}
                      </p>
                    </div>
                    <span className={`text-xs font-bold ${colors.text}`}>
                      {Math.round(event.threat_score)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Top Flagged Processes */}
      {flaggedProcesses.length > 0 && (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Top Flagged Processes
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {flaggedProcesses.slice(0, 6).map((proc) => (
              <div
                key={proc.id}
                className="bg-slate-900/50 border border-red-500/20 rounded-lg p-3 hover:border-red-500/40 transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-white truncate">{proc.process_name}</span>
                  <span className="text-xs font-bold text-red-400">
                    {Math.round(proc.behavior_score)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-[10px] text-slate-500">Enc Ops</p>
                    <p className="text-xs text-white">{proc.encryption_operations}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">Renames</p>
                    <p className="text-xs text-white">{proc.rename_operations}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">Entropy</p>
                    <p className="text-xs text-white">{proc.avg_entropy_delta.toFixed(2)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
