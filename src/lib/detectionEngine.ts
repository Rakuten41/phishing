import type {
  ProcessBehavior,
  DetectionResult,
  Severity,
  EventType,
  BehaviorRule,
  RuleCondition,
} from './types';

const DEFAULT_RULES: BehaviorRule[] = [
  {
    id: 'rule-1',
    name: 'High Encryption Rate',
    description: 'Detects processes performing excessive encryption operations within a short time window',
    event_type: 'file_encryption',
    condition: { threshold: 10, operator: 'gte', field: 'encryptionOps', time_window_seconds: 60 },
    weight: 0.9,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'rule-2',
    name: 'Mass File Rename',
    description: 'Detects bulk file renaming patterns typical of ransomware encryption',
    event_type: 'mass_file_rename',
    condition: { threshold: 20, operator: 'gte', field: 'renameOps', time_window_seconds: 30 },
    weight: 0.95,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'rule-3',
    name: 'Entropy Spike',
    description: 'Detects unusually high entropy changes in files indicating encryption',
    event_type: 'entropy_spike',
    condition: { threshold: 0.7, operator: 'gte', field: 'avgEntropyDelta' },
    weight: 0.85,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'rule-4',
    name: 'Registry Modification',
    description: 'Detects suspicious registry modifications used for persistence or configuration',
    event_type: 'registry_modification',
    condition: { threshold: 5, operator: 'gte', field: 'registryMods' },
    weight: 0.6,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'rule-5',
    name: 'C2 Beacon Activity',
    description: 'Detects periodic outbound connections to potential command-and-control servers',
    event_type: 'network_beacon',
    condition: { threshold: 3, operator: 'gte', field: 'networkConns' },
    weight: 0.7,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'rule-6',
    name: 'Shadow Copy Deletion',
    description: 'Detects attempts to delete volume shadow copies (VSS) to prevent recovery',
    event_type: 'shadow_copy_delete',
    condition: { threshold: 1, operator: 'gte', field: 'registryMods' },
    weight: 0.95,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'rule-7',
    name: 'Rapid File Access',
    description: 'Detects processes accessing many files rapidly, a precursor to encryption',
    event_type: 'rapid_file_access',
    condition: { threshold: 50, operator: 'gte', field: 'fileOps', time_window_seconds: 10 },
    weight: 0.65,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'rule-8',
    name: 'Suspicious API Calls',
    description: 'Detects calls to cryptographic or process injection APIs',
    event_type: 'suspicious_api_call',
    condition: { threshold: 3, operator: 'gte', field: 'encryptionOps' },
    weight: 0.75,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

function evaluateCondition(value: number, condition: RuleCondition): boolean {
  const threshold = condition.threshold ?? 0;
  switch (condition.operator) {
    case 'gt':
      return value > threshold;
    case 'gte':
      return value >= threshold;
    case 'lt':
      return value < threshold;
    case 'lte':
      return value <= threshold;
    case 'eq':
      return value === threshold;
    default:
      return value >= threshold;
  }
}

function getFieldValue(behavior: ProcessBehavior, field: string): number {
  const map: Record<string, number> = {
    fileOps: behavior.fileOps,
    encryptionOps: behavior.encryptionOps,
    renameOps: behavior.renameOps,
    avgEntropyDelta: behavior.avgEntropyDelta,
    registryMods: behavior.registryMods,
    networkConns: behavior.networkConns,
  };
  return map[field] ?? 0;
}

function computeSeverity(score: number): Severity {
  if (score >= 80) return 'critical';
  if (score >= 60) return 'high';
  if (score >= 35) return 'medium';
  return 'low';
}

function inferEventType(behavior: ProcessBehavior): EventType {
  if (behavior.encryptionOps >= 10) return 'file_encryption';
  if (behavior.renameOps >= 20) return 'mass_file_rename';
  if (behavior.avgEntropyDelta >= 0.7) return 'entropy_spike';
  if (behavior.registryMods >= 5) return 'registry_modification';
  if (behavior.networkConns >= 3) return 'network_beacon';
  if (behavior.fileOps >= 50) return 'rapid_file_access';
  return 'suspicious_api_call';
}

export function analyzeBehavior(
  behavior: ProcessBehavior,
  rules: BehaviorRule[] = DEFAULT_RULES
): DetectionResult {
  const activeRules = rules.filter((r) => r.is_active);
  let weightedScore = 0;
  let totalWeight = 0;
  const matchedRules: string[] = [];

  for (const rule of activeRules) {
    const fieldValue = getFieldValue(behavior, rule.condition.field ?? '');
    const matches = evaluateCondition(fieldValue, rule.condition);

    if (matches) {
      const contribution = rule.weight * 100;
      weightedScore += contribution;
      matchedRules.push(rule.name);
    }
    totalWeight += rule.weight;
  }

  const normalizedScore = totalWeight > 0 ? Math.min((weightedScore / (totalWeight * 100)) * 100, 100) : 0;
  const threatScore = Math.round(normalizedScore * 10) / 10;
  const severity = computeSeverity(threatScore);
  const eventType = inferEventType(behavior);

  return {
    isThreat: threatScore >= 35,
    threatScore,
    severity,
    eventType,
    matchedRules,
    details: {
      processName: behavior.processName,
      processPath: behavior.processPath,
      pid: behavior.pid,
      fileOps: behavior.fileOps,
      encryptionOps: behavior.encryptionOps,
      renameOps: behavior.renameOps,
      avgEntropyDelta: behavior.avgEntropyDelta,
      registryMods: behavior.registryMods,
      networkConns: behavior.networkConns,
    },
  };
}

export function computeProcessBehaviorScore(behavior: ProcessBehavior): number {
  const result = analyzeBehavior(behavior);
  return result.threatScore;
}

export { DEFAULT_RULES };
