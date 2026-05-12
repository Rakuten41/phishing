export type View = 'dashboard' | 'monitor' | 'analysis' | 'rules' | 'processes';
export type Severity = 'low' | 'medium' | 'high' | 'critical';
export type EventType =
  | 'file_encryption'
  | 'mass_file_rename'
  | 'entropy_spike'
  | 'registry_modification'
  | 'network_beacon'
  | 'process_injection'
  | 'shadow_copy_delete'
  | 'ransom_note_creation'
  | 'rapid_file_access'
  | 'suspicious_api_call';

export interface ThreatEvent {
  id: string;
  process_name: string;
  process_path: string;
  pid: number;
  event_type: EventType;
  severity: Severity;
  threat_score: number;
  details: Record<string, unknown>;
  is_ransomware: boolean;
  resolved: boolean;
  created_at: string;
}

export interface BehaviorRule {
  id: string;
  name: string;
  description: string;
  event_type: EventType;
  condition: RuleCondition;
  weight: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RuleCondition {
  threshold?: number;
  operator?: 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'contains';
  value?: number | string;
  field?: string;
  time_window_seconds?: number;
  count_threshold?: number;
}

export interface SystemProcess {
  id: string;
  process_name: string;
  file_operations_count: number;
  encryption_operations: number;
  rename_operations: number;
  avg_entropy_delta: number;
  registry_modifications: number;
  network_connections: number;
  behavior_score: number;
  is_flagged: boolean;
  first_seen: string;
  last_activity: string;
}

export interface DetectionSession {
  id: string;
  status: 'active' | 'paused' | 'completed';
  total_events: number;
  threats_detected: number;
  started_at: string;
  ended_at: string | null;
}

export interface ProcessBehavior {
  processName: string;
  processPath: string;
  pid: number;
  fileOps: number;
  encryptionOps: number;
  renameOps: number;
  avgEntropyDelta: number;
  registryMods: number;
  networkConns: number;
}

export interface DetectionResult {
  isThreat: boolean;
  threatScore: number;
  severity: Severity;
  eventType: EventType;
  matchedRules: string[];
  details: Record<string, unknown>;
}
