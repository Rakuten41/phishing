import { useState } from 'react';
import { ToggleLeft, ToggleRight, Plus, Trash2, Info } from 'lucide-react';
import type { BehaviorRule, EventType } from '../lib/types';
import { DEFAULT_RULES } from '../lib/detectionEngine';

interface DetectionRulesProps {
  rules: BehaviorRule[];
  onToggleRule: (id: string, active: boolean) => void;
  onDeleteRule: (id: string) => void;
  onAddRule: (rule: Omit<BehaviorRule, 'id' | 'created_at' | 'updated_at'>) => void;
}

const EVENT_TYPES: EventType[] = [
  'file_encryption',
  'mass_file_rename',
  'entropy_spike',
  'registry_modification',
  'network_beacon',
  'process_injection',
  'shadow_copy_delete',
  'ransom_note_creation',
  'rapid_file_access',
  'suspicious_api_call',
];

const EVENT_TYPE_LABELS: Record<EventType, string> = {
  file_encryption: 'File Encryption',
  mass_file_rename: 'Mass File Rename',
  entropy_spike: 'Entropy Spike',
  registry_modification: 'Registry Modification',
  network_beacon: 'C2 Beacon Activity',
  process_injection: 'Process Injection',
  shadow_copy_delete: 'Shadow Copy Deletion',
  ransom_note_creation: 'Ransom Note Creation',
  rapid_file_access: 'Rapid File Access',
  suspicious_api_call: 'Suspicious API Call',
};

export default function DetectionRules({ rules, onToggleRule, onDeleteRule, onAddRule }: DetectionRulesProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRule, setNewRule] = useState({
    name: '',
    description: '',
    event_type: 'file_encryption' as EventType,
    condition: { threshold: 10, operator: 'gte' as 'gt' | 'gte' | 'lt' | 'lte' | 'eq', field: 'encryptionOps' },
    weight: 0.5,
    is_active: true,
  });

  const displayRules = rules.length > 0 ? rules : DEFAULT_RULES;

  const handleSubmit = () => {
    if (!newRule.name.trim()) return;
    onAddRule({
      name: newRule.name,
      description: newRule.description,
      event_type: newRule.event_type,
      condition: newRule.condition,
      weight: newRule.weight,
      is_active: newRule.is_active,
    });
    setNewRule({
      name: '',
      description: '',
      event_type: 'file_encryption',
      condition: { threshold: 10, operator: 'gte', field: 'encryptionOps' },
      weight: 0.5,
      is_active: true,
    });
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Detection Rules</h2>
          <p className="text-sm text-slate-400 mt-1">
            Configure behavior-based detection rules and thresholds
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 hover:bg-cyan-500/20 transition-colors text-sm"
        >
          <Plus className="w-4 h-4" />
          Add Rule
        </button>
      </div>

      {/* Add Rule Form */}
      {showAddForm && (
        <div className="bg-slate-800/50 border border-cyan-500/30 rounded-xl p-6 space-y-4 animate-in">
          <h3 className="text-sm font-semibold text-cyan-400">New Detection Rule</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">Rule Name</label>
              <input
                type="text"
                value={newRule.name}
                onChange={(e) => setNewRule((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
                placeholder="e.g., High Encryption Rate"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">Event Type</label>
              <select
                value={newRule.event_type}
                onChange={(e) =>
                  setNewRule((prev) => ({ ...prev, event_type: e.target.value as EventType }))
                }
                className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50"
              >
                {EVENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {EVENT_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">Description</label>
              <input
                type="text"
                value={newRule.description}
                onChange={(e) => setNewRule((prev) => ({ ...prev, description: e.target.value }))}
                className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
                placeholder="Describe what this rule detects"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">Weight (0-1)</label>
              <input
                type="number"
                min="0"
                max="1"
                step="0.05"
                value={newRule.weight}
                onChange={(e) =>
                  setNewRule((prev) => ({ ...prev, weight: parseFloat(e.target.value) }))
                }
                className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">Threshold</label>
              <input
                type="number"
                value={newRule.condition.threshold}
                onChange={(e) =>
                  setNewRule((prev) => ({
                    ...prev,
                    condition: { ...prev.condition, threshold: parseInt(e.target.value) },
                  }))
                }
                className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">Operator</label>
              <select
                value={newRule.condition.operator}
                onChange={(e) =>
                  setNewRule((prev) => ({
                    ...prev,
                    condition: {
                      ...prev.condition,
                      operator: e.target.value as 'gt' | 'gte' | 'lt' | 'lte' | 'eq',
                    },
                  }))
                }
                className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50"
              >
                <option value="gt">Greater Than</option>
                <option value="gte">Greater Than or Equal</option>
                <option value="lt">Less Than</option>
                <option value="lte">Less Than or Equal</option>
                <option value="eq">Equal</option>
              </select>
            </div>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={handleSubmit}
              className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-900 font-semibold text-sm hover:bg-cyan-400 transition-colors"
            >
              Create Rule
            </button>
            <button
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-lg bg-slate-700/50 text-slate-300 text-sm hover:bg-slate-700 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Rules List */}
      <div className="space-y-3">
        {displayRules.map((rule) => (
          <div
            key={rule.id}
            className={`bg-slate-800/50 border rounded-xl p-4 transition-all duration-200 ${
              rule.is_active ? 'border-slate-700/50' : 'border-slate-700/30 opacity-60'
            }`}
          >
            <div className="flex items-start gap-4">
              <button
                onClick={() => onToggleRule(rule.id, !rule.is_active)}
                className="mt-0.5 flex-shrink-0"
              >
                {rule.is_active ? (
                  <ToggleRight className="w-6 h-6 text-cyan-400" />
                ) : (
                  <ToggleLeft className="w-6 h-6 text-slate-500" />
                )}
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="text-sm font-medium text-white">{rule.name}</h4>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    {EVENT_TYPE_LABELS[rule.event_type as EventType] ?? rule.event_type}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-700/50 text-slate-400">
                    w: {rule.weight}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mb-2">{rule.description}</p>
                <div className="flex items-center gap-4 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <Info className="w-3 h-3" />
                    Threshold: {rule.condition.threshold}
                  </span>
                  <span>Operator: {rule.condition.operator}</span>
                  {rule.condition.field && <span>Field: {rule.condition.field}</span>}
                  {rule.condition.time_window_seconds && (
                    <span>Window: {rule.condition.time_window_seconds}s</span>
                  )}
                </div>
              </div>
              <button
                onClick={() => onDeleteRule(rule.id)}
                className="text-slate-500 hover:text-red-400 transition-colors p-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
