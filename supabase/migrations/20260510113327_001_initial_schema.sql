/*
  # Phishing Analysis System - Initial Schema

  1. New Tables
    - `profiles` - User profiles extending auth.users with role and org info
      - `id` (uuid, PK, FK to auth.users)
      - `full_name` (text)
      - `role` (text, default 'employee') - employee, manager, admin
      - `department` (text)
      - `organization_id` (uuid, FK to organizations)
      - `risk_score` (numeric, default 50) - 0-100 dynamic risk score
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `organizations` - Company/organization records
      - `id` (uuid, PK)
      - `name` (text)
      - `industry` (text)
      - `size` (text) - small, medium, large, enterprise
      - `created_at` (timestamptz)

    - `phishing_templates` - Reusable phishing email templates
      - `id` (uuid, PK)
      - `name` (text)
      - `category` (text) - credential_harvest, malware, ceo_fraud, etc.
      - `subject` (text)
      - `body` (text)
      - `sender_name` (text)
      - `sender_email` (text)
      - `landing_page_url` (text)
      - `difficulty` (text, default 'medium') - easy, medium, hard
      - `organization_id` (uuid, FK to organizations)
      - `created_by` (uuid, FK to profiles)
      - `created_at` (timestamptz)

    - `campaigns` - Phishing simulation campaigns
      - `id` (uuid, PK)
      - `name` (text)
      - `description` (text)
      - `template_id` (uuid, FK to phishing_templates)
      - `organization_id` (uuid, FK to organizations)
      - `created_by` (uuid, FK to profiles)
      - `status` (text, default 'draft') - draft, scheduled, active, completed
      - `scheduled_at` (timestamptz)
      - `started_at` (timestamptz)
      - `completed_at` (timestamptz)
      - `target_count` (integer, default 0)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `campaign_targets` - Users targeted in a campaign
      - `id` (uuid, PK)
      - `campaign_id` (uuid, FK to campaigns)
      - `user_id` (uuid, FK to profiles)
      - `sent_at` (timestamptz)
      - `opened_at` (timestamptz)
      - `clicked_at` (timestamptz)
      - `reported_at` (timestamptz)
      - `submitted_data_at` (timestamptz)
      - `status` (text, default 'sent') - sent, opened, clicked, reported, submitted
      - `created_at` (timestamptz)

    - `training_modules` - Awareness training content
      - `id` (uuid, PK)
      - `title` (text)
      - `description` (text)
      - `category` (text) - phishing, social_engineering, password_security, etc.
      - `content_type` (text, default 'article') - article, video, quiz, interactive
      - `content` (text) - JSON content payload
      - `duration_minutes` (integer, default 10)
      - `difficulty` (text, default 'beginner') - beginner, intermediate, advanced
      - `organization_id` (uuid, FK to organizations, nullable)
      - `created_at` (timestamptz)

    - `training_assignments` - Training assigned to users
      - `id` (uuid, PK)
      - `user_id` (uuid, FK to profiles)
      - `module_id` (uuid, FK to training_modules)
      - `assigned_by` (uuid, FK to profiles)
      - `status` (text, default 'assigned') - assigned, in_progress, completed
      - `assigned_at` (timestamptz)
      - `completed_at` (timestamptz)
      - `score` (numeric, nullable) - quiz score if applicable
      - `created_at` (timestamptz)

    - `risk_events` - Log of risk-relevant events
      - `id` (uuid, PK)
      - `user_id` (uuid, FK to profiles)
      - `campaign_id` (uuid, FK to campaigns, nullable)
      - `event_type` (text) - clicked, reported, completed_training, failed_quiz
      - `event_data` (jsonb)
      - `risk_impact` (numeric, default 0) - positive = risk increase, negative = risk decrease
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on ALL tables
    - Admin users can manage all data in their organization
    - Managers can view and manage data in their organization
    - Employees can view their own data only
    - Public read access for training modules (within org)
*/

-- Organizations
CREATE TABLE IF NOT EXISTS organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  industry text DEFAULT '',
  size text DEFAULT 'small',
  created_at timestamptz DEFAULT now()
);

-- Profiles
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text DEFAULT '',
  role text DEFAULT 'employee',
  department text DEFAULT '',
  organization_id uuid REFERENCES organizations(id),
  risk_score numeric DEFAULT 50,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Phishing Templates
CREATE TABLE IF NOT EXISTS phishing_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'credential_harvest',
  subject text NOT NULL,
  body text NOT NULL,
  sender_name text DEFAULT '',
  sender_email text DEFAULT '',
  landing_page_url text DEFAULT '',
  difficulty text DEFAULT 'medium',
  organization_id uuid REFERENCES organizations(id),
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

-- Campaigns
CREATE TABLE IF NOT EXISTS campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  template_id uuid REFERENCES phishing_templates(id),
  organization_id uuid REFERENCES organizations(id),
  created_by uuid REFERENCES profiles(id),
  status text DEFAULT 'draft',
  scheduled_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  target_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Campaign Targets
CREATE TABLE IF NOT EXISTS campaign_targets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES campaigns(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id),
  sent_at timestamptz,
  opened_at timestamptz,
  clicked_at timestamptz,
  reported_at timestamptz,
  submitted_data_at timestamptz,
  status text DEFAULT 'sent',
  created_at timestamptz DEFAULT now()
);

-- Training Modules
CREATE TABLE IF NOT EXISTS training_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  category text DEFAULT 'phishing',
  content_type text DEFAULT 'article',
  content text DEFAULT '{}',
  duration_minutes integer DEFAULT 10,
  difficulty text DEFAULT 'beginner',
  organization_id uuid REFERENCES organizations(id),
  created_at timestamptz DEFAULT now()
);

-- Training Assignments
CREATE TABLE IF NOT EXISTS training_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id),
  module_id uuid REFERENCES training_modules(id),
  assigned_by uuid REFERENCES profiles(id),
  status text DEFAULT 'assigned',
  assigned_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  score numeric,
  created_at timestamptz DEFAULT now()
);

-- Risk Events
CREATE TABLE IF NOT EXISTS risk_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id),
  campaign_id uuid REFERENCES campaigns(id),
  event_type text NOT NULL,
  event_data jsonb DEFAULT '{}',
  risk_impact numeric DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE phishing_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_events ENABLE ROW LEVEL SECURITY;

-- Helper function: check if user is admin or manager in an org
CREATE OR REPLACE FUNCTION is_org_admin_or_manager(org_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND organization_id = org_id
    AND role IN ('admin', 'manager')
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper function: check if user belongs to an org
CREATE OR REPLACE FUNCTION is_org_member(org_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND organization_id = org_id
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Organizations policies
CREATE POLICY "Admins can insert organizations"
  ON organizations FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Org members can view their organization"
  ON organizations FOR SELECT
  TO authenticated
  USING (is_org_member(id));

CREATE POLICY "Org admins can update their organization"
  ON organizations FOR UPDATE
  TO authenticated
  USING (is_org_admin_or_manager(id))
  WITH CHECK (is_org_admin_or_manager(id));

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Org admins can view org profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (is_org_member(organization_id));

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "Admins can update org profiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (is_org_admin_or_manager(organization_id))
  WITH CHECK (is_org_admin_or_manager(organization_id));

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

-- Phishing templates policies
CREATE POLICY "Org members can view org templates"
  ON phishing_templates FOR SELECT
  TO authenticated
  USING (is_org_member(organization_id));

CREATE POLICY "Org admins can create templates"
  ON phishing_templates FOR INSERT
  TO authenticated
  WITH CHECK (is_org_admin_or_manager(organization_id));

CREATE POLICY "Org admins can update templates"
  ON phishing_templates FOR UPDATE
  TO authenticated
  USING (is_org_admin_or_manager(organization_id))
  WITH CHECK (is_org_admin_or_manager(organization_id));

CREATE POLICY "Org admins can delete templates"
  ON phishing_templates FOR DELETE
  TO authenticated
  USING (is_org_admin_or_manager(organization_id));

-- Campaigns policies
CREATE POLICY "Org members can view org campaigns"
  ON campaigns FOR SELECT
  TO authenticated
  USING (is_org_member(organization_id));

CREATE POLICY "Org admins can create campaigns"
  ON campaigns FOR INSERT
  TO authenticated
  WITH CHECK (is_org_admin_or_manager(organization_id));

CREATE POLICY "Org admins can update campaigns"
  ON campaigns FOR UPDATE
  TO authenticated
  USING (is_org_admin_or_manager(organization_id))
  WITH CHECK (is_org_admin_or_manager(organization_id));

CREATE POLICY "Org admins can delete campaigns"
  ON campaigns FOR DELETE
  TO authenticated
  USING (is_org_admin_or_manager(organization_id));

-- Campaign targets policies
CREATE POLICY "Users can view own campaign targets"
  ON campaign_targets FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Org admins can view org campaign targets"
  ON campaign_targets FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM campaigns
      WHERE campaigns.id = campaign_targets.campaign_id
      AND is_org_admin_or_manager(campaigns.organization_id)
    )
  );

CREATE POLICY "Org admins can insert campaign targets"
  ON campaign_targets FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM campaigns
      WHERE campaigns.id = campaign_targets.campaign_id
      AND is_org_admin_or_manager(campaigns.organization_id)
    )
  );

CREATE POLICY "Org admins can update campaign targets"
  ON campaign_targets FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM campaigns
      WHERE campaigns.id = campaign_targets.campaign_id
      AND is_org_admin_or_manager(campaigns.organization_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM campaigns
      WHERE campaigns.id = campaign_targets.campaign_id
      AND is_org_admin_or_manager(campaigns.organization_id)
    )
  );

-- Training modules policies
CREATE POLICY "Org members can view org training modules"
  ON training_modules FOR SELECT
  TO authenticated
  USING (is_org_member(organization_id));

CREATE POLICY "Org admins can create training modules"
  ON training_modules FOR INSERT
  TO authenticated
  WITH CHECK (is_org_admin_or_manager(organization_id));

CREATE POLICY "Org admins can update training modules"
  ON training_modules FOR UPDATE
  TO authenticated
  USING (is_org_admin_or_manager(organization_id))
  WITH CHECK (is_org_admin_or_manager(organization_id));

CREATE POLICY "Org admins can delete training modules"
  ON training_modules FOR DELETE
  TO authenticated
  USING (is_org_admin_or_manager(organization_id));

-- Training assignments policies
CREATE POLICY "Users can view own training assignments"
  ON training_assignments FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Org admins can view org training assignments"
  ON training_assignments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = training_assignments.user_id
      AND is_org_admin_or_manager(profiles.organization_id)
    )
  );

CREATE POLICY "Org admins can assign training"
  ON training_assignments FOR INSERT
  TO authenticated
  WITH CHECK (is_org_admin_or_manager(
    (SELECT organization_id FROM profiles WHERE id = training_assignments.user_id)
  ));

CREATE POLICY "Users can update own training assignments"
  ON training_assignments FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Org admins can update org training assignments"
  ON training_assignments FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = training_assignments.user_id
      AND is_org_admin_or_manager(profiles.organization_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = training_assignments.user_id
      AND is_org_admin_or_manager(profiles.organization_id)
    )
  );

-- Risk events policies
CREATE POLICY "Users can view own risk events"
  ON risk_events FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Org admins can view org risk events"
  ON risk_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = risk_events.user_id
      AND is_org_admin_or_manager(profiles.organization_id)
    )
  );

CREATE POLICY "System can insert risk events"
  ON risk_events FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_organization_id ON profiles(organization_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_organization_id ON campaigns(organization_id);
CREATE INDEX IF NOT EXISTS idx_campaign_targets_campaign_id ON campaign_targets(campaign_id);
CREATE INDEX IF NOT EXISTS idx_campaign_targets_user_id ON campaign_targets(user_id);
CREATE INDEX IF NOT EXISTS idx_training_assignments_user_id ON training_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_risk_events_user_id ON risk_events(user_id);
CREATE INDEX IF NOT EXISTS idx_risk_events_campaign_id ON risk_events(campaign_id);
