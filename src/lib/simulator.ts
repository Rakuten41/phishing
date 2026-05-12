import type { ProcessBehavior, ThreatEvent, SystemProcess, EventType, Severity } from './types';
import { analyzeBehavior } from './detectionEngine';

const RANSOMWARE_PROCESSES = [
  { name: 'cryptolocker.exe', path: 'C:\\Users\\Admin\\AppData\\Local\\Temp\\cryptolocker.exe' },
  { name: 'wannacry.exe', path: 'C:\\ProgramData\\wannacry\\wannacry.exe' },
  { name: 'ryuk_payload.exe', path: 'C:\\Windows\\Temp\\ryuk_payload.exe' },
  { name: 'lockbit3.exe', path: 'C:\\Users\\Public\\lockbit3.exe' },
  { name: 'blackbasta.dll', path: 'C:\\Windows\\System32\\blackbasta.dll' },
  { name: 'conti_encryptor.exe', path: 'C:\\ProgramData\\Microsoft\\conti_encryptor.exe' },
  { name: 'revil_runner.exe', path: 'C:\\Users\\Default\\revil_runner.exe' },
  { name: 'maze_payload.exe', path: 'C:\\Windows\\Temp\\maze_payload.exe' },
];

const LEGITIMATE_PROCESSES = [
  { name: 'explorer.exe', path: 'C:\\Windows\\explorer.exe' },
  { name: 'chrome.exe', path: 'C:\\Program Files\\Google\\Chrome\\chrome.exe' },
  { name: 'code.exe', path: 'C:\\Users\\Admin\\AppData\\Local\\Programs\\code.exe' },
  { name: 'svchost.exe', path: 'C:\\Windows\\System32\\svchost.exe' },
  { name: 'node.exe', path: 'C:\\Program Files\\nodejs\\node.exe' },
  { name: 'python.exe', path: 'C:\\Python39\\python.exe' },
  { name: 'winword.exe', path: 'C:\\Program Files\\Microsoft Office\\winword.exe' },
  { name: 'sqlservr.exe', path: 'C:\\Program Files\\Microsoft SQL Server\\MSSQL\\sqlservr.exe' },
];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number, decimals = 2): number {
  const val = Math.random() * (max - min) + min;
  return parseFloat(val.toFixed(decimals));
}

function generateRansomwareBehavior(): ProcessBehavior {
  const proc = RANSOMWARE_PROCESSES[randomInt(0, RANSOMWARE_PROCESSES.length - 1)];
  return {
    processName: proc.name,
    processPath: proc.path,
    pid: randomInt(1000, 65535),
    fileOps: randomInt(40, 200),
    encryptionOps: randomInt(8, 50),
    renameOps: randomInt(15, 100),
    avgEntropyDelta: randomFloat(0.5, 0.99),
    registryMods: randomInt(3, 15),
    networkConns: randomInt(2, 10),
  };
}

function generateLegitimateBehavior(): ProcessBehavior {
  const proc = LEGITIMATE_PROCESSES[randomInt(0, LEGITIMATE_PROCESSES.length - 1)];
  return {
    processName: proc.name,
    processPath: proc.path,
    pid: randomInt(1000, 65535),
    fileOps: randomInt(0, 30),
    encryptionOps: randomInt(0, 2),
    renameOps: randomInt(0, 5),
    avgEntropyDelta: randomFloat(0, 0.3),
    registryMods: randomInt(0, 2),
    networkConns: randomInt(0, 3),
  };
}

function generateSuspiciousBehavior(): ProcessBehavior {
  const isRansomwareBase = Math.random() > 0.5;
  const proc = isRansomwareBase
    ? RANSOMWARE_PROCESSES[randomInt(0, RANSOMWARE_PROCESSES.length - 1)]
    : LEGITIMATE_PROCESSES[randomInt(0, LEGITIMATE_PROCESSES.length - 1)];
  return {
    processName: proc.name,
    processPath: proc.path,
    pid: randomInt(1000, 65535),
    fileOps: randomInt(20, 60),
    encryptionOps: randomInt(3, 9),
    renameOps: randomInt(5, 18),
    avgEntropyDelta: randomFloat(0.3, 0.7),
    registryMods: randomInt(2, 6),
    networkConns: randomInt(1, 5),
  };
}

export function generateRandomBehavior(): ProcessBehavior {
  const roll = Math.random();
  if (roll < 0.35) return generateRansomwareBehavior();
  if (roll < 0.65) return generateSuspiciousBehavior();
  return generateLegitimateBehavior();
}

export function behaviorToThreatEvent(behavior: ProcessBehavior): Omit<ThreatEvent, 'id' | 'created_at'> {
  const result = analyzeBehavior(behavior);
  return {
    process_name: behavior.processName,
    process_path: behavior.processPath,
    pid: behavior.pid,
    event_type: result.eventType,
    severity: result.severity,
    threat_score: result.threatScore,
    details: result.details,
    is_ransomware: result.threatScore >= 60,
    resolved: false,
  };
}

export function behaviorToSystemProcess(behavior: ProcessBehavior): Omit<SystemProcess, 'id' | 'first_seen' | 'last_activity'> {
  const result = analyzeBehavior(behavior);
  return {
    process_name: behavior.processName,
    file_operations_count: behavior.fileOps,
    encryption_operations: behavior.encryptionOps,
    rename_operations: behavior.renameOps,
    avg_entropy_delta: behavior.avgEntropyDelta,
    registry_modifications: behavior.registryMods,
    network_connections: behavior.networkConns,
    behavior_score: result.threatScore,
    is_flagged: result.isThreat,
  };
}

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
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

export const SEVERITY_COLORS: Record<Severity, { bg: string; text: string; border: string; dot: string }> = {
  low: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30', dot: 'bg-emerald-400' },
  medium: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30', dot: 'bg-amber-400' },
  high: { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/30', dot: 'bg-orange-400' },
  critical: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/30', dot: 'bg-red-400' },
};
