import { useEffect, useRef } from 'react';
import { Shield, Clock, Eye, CheckCircle2 } from 'lucide-react';
import type { ThreatEvent } from '../lib/types';
import { SEVERITY_COLORS, EVENT_TYPE_LABELS } from '../lib/simulator';

interface LiveMonitorProps {
  events: ThreatEvent[];
  isMonitoring: boolean;
  onResolve: (id: string) => void;
}

export default function LiveMonitor({ events, isMonitoring, onResolve }: LiveMonitorProps) {
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [events]);

  const unresolvedEvents = events.filter((e) => !e.resolved);
  const resolvedEvents = events.filter((e) => e.resolved);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Live Threat Monitor</h2>
          <p className="text-sm text-slate-400 mt-1">
            Real-time behavioral event feed with detection scoring
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Eye className="w-3 h-3" />
            <span>{unresolvedEvents.length} unresolved</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-emerald-400">
            <CheckCircle2 className="w-3 h-3" />
            <span>{resolvedEvents.length} resolved</span>
          </div>
        </div>
      </div>

      {/* Event Feed */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isMonitoring ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
            <span className="text-xs font-medium text-slate-300">
              {isMonitoring ? 'Live Feed' : 'Feed Paused'}
            </span>
          </div>
          <span className="text-xs text-slate-500">{events.length} events</span>
        </div>

        <div ref={feedRef} className="max-h-[600px] overflow-y-auto custom-scrollbar">
          {events.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Shield className="w-12 h-12 text-slate-600 mb-3" />
              <p className="text-sm text-slate-400">No events detected</p>
              <p className="text-xs text-slate-500 mt-1">
                {isMonitoring
                  ? 'Monitoring in progress - events will appear here'
                  : 'Start monitoring to detect threats'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-700/30">
              {events.map((event) => {
                const colors = SEVERITY_COLORS[event.severity];
                const time = new Date(event.created_at).toLocaleTimeString();
                return (
                  <div
                    key={event.id}
                    className={`px-4 py-3 transition-all duration-300 ${
                      event.resolved ? 'opacity-50' : 'hover:bg-slate-700/20'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-1 w-2.5 h-2.5 rounded-full flex-shrink-0 ${colors.dot} ${!event.resolved && event.severity === 'critical' ? 'animate-pulse' : ''}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-white truncate">
                            {event.process_name}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium uppercase ${colors.bg} ${colors.text} ${colors.border} border`}
                          >
                            {event.severity}
                          </span>
                          {event.is_ransomware && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-500/20 text-red-400 border border-red-500/30">
                              RANSOMWARE
                            </span>
                          )}
                          {event.resolved && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              RESOLVED
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-4 text-xs text-slate-400">
                          <span>{EVENT_TYPE_LABELS[event.event_type]}</span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {time}
                          </span>
                          <span>PID: {event.pid}</span>
                        </div>
                        {event.details && (
                          <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {Object.entries(event.details)
                              .filter(([, v]) => typeof v === 'number')
                              .slice(0, 4)
                              .map(([key, val]) => (
                                <div key={key} className="bg-slate-900/50 rounded px-2 py-1">
                                  <p className="text-[10px] text-slate-500">{key}</p>
                                  <p className="text-xs text-white font-medium">
                                    {typeof val === 'number' ? (Number.isInteger(val) ? val : val.toFixed(2)) : String(val)}
                                  </p>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <div className="text-right">
                          <p className={`text-lg font-bold ${colors.text}`}>
                            {Math.round(event.threat_score)}
                          </p>
                          <p className="text-[10px] text-slate-500">score</p>
                        </div>
                        {!event.resolved && (
                          <button
                            onClick={() => onResolve(event.id)}
                            className="text-[10px] px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20 transition-colors"
                          >
                            Resolve
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
