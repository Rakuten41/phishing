import { Cpu, AlertTriangle, Shield, ArrowUpDown } from 'lucide-react';
import { useState } from 'react';
import type { SystemProcess } from '../lib/types';

interface ProcessListProps {
  processes: SystemProcess[];
}

type SortKey = 'behavior_score' | 'encryption_operations' | 'rename_operations' | 'avg_entropy_delta' | 'process_name';
type SortDir = 'asc' | 'desc';

export default function ProcessList({ processes }: ProcessListProps) {
  const [sortKey, setSortKey] = useState<SortKey>('behavior_score');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [filter, setFilter] = useState<'all' | 'flagged' | 'safe'>('all');

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const filtered = processes.filter((p) => {
    if (filter === 'flagged') return p.is_flagged;
    if (filter === 'safe') return !p.is_flagged;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const aVal = a[sortKey];
    const bVal = b[sortKey];
    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return sortDir === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }
    return sortDir === 'asc'
      ? (aVal as number) - (bVal as number)
      : (bVal as number) - (aVal as number);
  });

  const SortHeader = ({ label, sortKeyName }: { label: string; sortKeyName: SortKey }) => (
    <button
      onClick={() => toggleSort(sortKeyName)}
      className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition-colors"
    >
      {label}
      <ArrowUpDown className={`w-3 h-3 ${sortKey === sortKeyName ? 'text-cyan-400' : 'text-slate-600'}`} />
    </button>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">System Processes</h2>
          <p className="text-sm text-slate-400 mt-1">
            Monitored processes with behavior profiles and anomaly scores
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(['all', 'flagged', 'safe'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === f
                  ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30'
                  : 'bg-slate-700/50 text-slate-400 border border-slate-600/30 hover:text-slate-200'
              }`}
            >
              {f === 'all' ? `All (${processes.length})` : f === 'flagged' ? `Flagged (${processes.filter((p) => p.is_flagged).length})` : `Safe (${processes.filter((p) => !p.is_flagged).length})`}
            </button>
          ))}
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-12 text-center">
          <Cpu className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <p className="text-sm text-slate-400">No processes monitored yet</p>
          <p className="text-xs text-slate-500 mt-1">Start monitoring to track process behavior</p>
        </div>
      ) : (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700/50">
                  <th className="px-4 py-3 text-left">
                    <SortHeader label="Process" sortKeyName="process_name" />
                  </th>
                  <th className="px-4 py-3 text-center text-xs text-slate-400">File Ops</th>
                  <th className="px-4 py-3 text-center text-xs text-slate-400">Enc Ops</th>
                  <th className="px-4 py-3 text-center">
                    <SortHeader label="Renames" sortKeyName="rename_operations" />
                  </th>
                  <th className="px-4 py-3 text-center">
                    <SortHeader label="Entropy" sortKeyName="avg_entropy_delta" />
                  </th>
                  <th className="px-4 py-3 text-center text-xs text-slate-400">Reg Mods</th>
                  <th className="px-4 py-3 text-center text-xs text-slate-400">Net Conns</th>
                  <th className="px-4 py-3 text-center">
                    <SortHeader label="Score" sortKeyName="behavior_score" />
                  </th>
                  <th className="px-4 py-3 text-center text-xs text-slate-400">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/30">
                {sorted.map((proc) => (
                  <tr
                    key={proc.id}
                    className={`transition-colors hover:bg-slate-700/20 ${
                      proc.is_flagged ? 'bg-red-500/5' : ''
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {proc.is_flagged ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                        ) : (
                          <Shield className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                        )}
                        <span className="text-sm text-white font-medium truncate max-w-[200px]">
                          {proc.process_name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-slate-300">
                      {proc.file_operations_count}
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-slate-300">
                      {proc.encryption_operations}
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-slate-300">
                      {proc.rename_operations}
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-slate-300">
                      {proc.avg_entropy_delta.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-slate-300">
                      {proc.registry_modifications}
                    </td>
                    <td className="px-4 py-3 text-center text-xs text-slate-300">
                      {proc.network_connections}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`text-sm font-bold ${
                          proc.behavior_score >= 80
                            ? 'text-red-400'
                            : proc.behavior_score >= 60
                              ? 'text-orange-400'
                              : proc.behavior_score >= 35
                                ? 'text-amber-400'
                                : 'text-emerald-400'
                        }`}
                      >
                        {Math.round(proc.behavior_score)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                          proc.is_flagged
                            ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        }`}
                      >
                        {proc.is_flagged ? 'FLAGGED' : 'SAFE'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
