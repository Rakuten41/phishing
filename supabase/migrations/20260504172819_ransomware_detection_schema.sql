/*
  # Ransomware Threat Detection Schema

  1. New Tables
    - `threat_events` - Records of detected threat events
      - `id` (uuid, primary key)
      - `process_name` (text) - Name of the process that triggered the event
      - `process_path` (text) - File path of the process
      - `pid` (integer) - Process ID
      - `event_type` (text) - Type of behavioral event (file_encryption, mass_file_rename, entropy_spike, registry_mod, network_beacon, etc.)
      - `severity` (text) - low, medium, high, critical
      - `threat_score` (numeric) - 0-100 computed threat score
      - `details` (jsonb) - Additional event details (file paths, entropy values, etc.)
      - `is_ransomware` (boolean) - Whether event is classified as ransomware
      - `resolved` (boolean) - Whether the threat was resolved
      - `created_at` (timestamptz)

    - `behavior_rules` - Detection rules for behavior-based analysis
      - `id` (uuid, primary key)
      - `name` (text) - Rule name
      - `description` (text) - Rule description
      - `event_type` (text) - Which event type this rule applies to
      - `condition` (jsonb) - Rule conditions (thresholds, patterns)
      - `weight` (numeric) - Weight of this rule in overall scoring (0-1)
      - `is_active` (boolean) - Whether the rule is enabled
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `system_processes` - Monitored system processes and their behavior profiles
      - `id` (uuid, primary key)
      - `process_name` (text) - Process name
      - `file_operations_count` (integer) - Number of file operations in monitoring window
      - `encryption_operations` (integer) - Number of encryption-like operations
      - `rename_operations` (integer) - Number of file rename operations
      - `avg_entropy_delta` (numeric) - Average entropy change across modified files
      - `registry_modifications` (integer) - Number of registry modifications
      - `network_connections` (integer) - Number of outbound network connections
      - `behavior_score` (numeric) - Computed behavior anomaly score (0-100)
      - `is_flagged` (boolean) - Whether process is flagged as suspicious
      - `first_seen` (timestamptz)
      - `last_activity` (timestamptz)

    - `detection_sessions` - Monitoring sessions
      - `id` (uuid, primary key)
      - `status` (text) - active, paused, completed
      - `total_events` (integer) - Total events captured
      - `threats_detected` (integer) - Number of threats detected
      - `started_at` (timestamptz)
      - `ended_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - All tables are read/write for authenticated users only
    - No public access

  3. Important Notes
    1. The threat_events table stores all detected behavioral anomalies
    2. behavior_rules defines the rule-based detection logic
    3. system_processes tracks per-process behavior profiles
    4. detection_sessions groups events into monitoring sessions
*/

-- Threat Events Table
CREATE TABLE IF NOT EXISTS threat_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  process_name text NOT NULL,
  process_path text DEFAULT '',
  pid integer DEFAULT 0,
  event_type text NOT NULL,
  severity text NOT NULL DEFAULT 'low',
  threat_score numeric NOT NULL DEFAULT 0,
  details jsonb DEFAULT '{}',
  is_ransomware boolean DEFAULT false,
  resolved boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Behavior Rules Table
CREATE TABLE IF NOT EXISTS behavior_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  event_type text NOT NULL,
  condition jsonb NOT NULL DEFAULT '{}',
  weight numeric NOT NULL DEFAULT 0.5,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- System Processes Table
CREATE TABLE IF NOT EXISTS system_processes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  process_name text NOT NULL,
  file_operations_count integer DEFAULT 0,
  encryption_operations integer DEFAULT 0,
  rename_operations integer DEFAULT 0,
  avg_entropy_delta numeric DEFAULT 0,
  registry_modifications integer DEFAULT 0,
  network_connections integer DEFAULT 0,
  behavior_score numeric DEFAULT 0,
  is_flagged boolean DEFAULT false,
  first_seen timestamptz DEFAULT now(),
  last_activity timestamptz DEFAULT now()
);

-- Detection Sessions Table
CREATE TABLE IF NOT EXISTS detection_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL DEFAULT 'active',
  total_events integer DEFAULT 0,
  threats_detected integer DEFAULT 0,
  started_at timestamptz DEFAULT now(),
  ended_at timestamptz
);

-- Enable RLS on all tables
ALTER TABLE threat_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE behavior_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_processes ENABLE ROW LEVEL SECURITY;
ALTER TABLE detection_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for authenticated users
CREATE POLICY "Authenticated users can read threat events"
  ON threat_events FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert threat events"
  ON threat_events FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update threat events"
  ON threat_events FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can read behavior rules"
  ON behavior_rules FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert behavior rules"
  ON behavior_rules FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update behavior rules"
  ON behavior_rules FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete behavior rules"
  ON behavior_rules FOR DELETE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can read system processes"
  ON system_processes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert system processes"
  ON system_processes FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update system processes"
  ON system_processes FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete system processes"
  ON system_processes FOR DELETE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can read detection sessions"
  ON detection_sessions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert detection sessions"
  ON detection_sessions FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update detection sessions"
  ON detection_sessions FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_threat_events_created_at ON threat_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_threat_events_severity ON threat_events(severity);
CREATE INDEX IF NOT EXISTS idx_threat_events_process_name ON threat_events(process_name);
CREATE INDEX IF NOT EXISTS idx_system_processes_flagged ON system_processes(is_flagged);
CREATE INDEX IF NOT EXISTS idx_behavior_rules_active ON behavior_rules(is_active);
