-- ============================================
-- Multi-Caregiver Access Database Schema
-- ============================================
-- Run this script in your Supabase SQL editor to add multi-caregiver support

-- ============================================
-- CAREGIVERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS caregivers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  baby_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL, -- 'Parent', 'Partner', 'Grandparent', 'Nanny/Babysitter', 'Daycare Provider', 'Other'
  permission TEXT NOT NULL DEFAULT 'edit', -- 'view_only', 'edit', 'admin'
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'active', 'inactive'
  invited_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  accepted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_caregivers_baby_id ON caregivers(baby_id);
CREATE INDEX IF NOT EXISTS idx_caregivers_user_id ON caregivers(user_id);
CREATE INDEX IF NOT EXISTS idx_caregivers_email ON caregivers(email);
CREATE INDEX IF NOT EXISTS idx_caregivers_status ON caregivers(status);

-- ============================================
-- UPDATE ACTIVITIES TABLE TO ADD ATTRIBUTION
-- ============================================
-- Add columns to track who logged each activity
ALTER TABLE activities 
  ADD COLUMN IF NOT EXISTS logged_by TEXT,
  ADD COLUMN IF NOT EXISTS logged_at TIMESTAMP WITH TIME ZONE;

-- Add index for querying by who logged
CREATE INDEX IF NOT EXISTS idx_activities_logged_by ON activities(logged_by);

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on caregivers table
ALTER TABLE caregivers ENABLE ROW LEVEL SECURITY;

-- Caregivers policies: Users can view caregivers for babies they own or have caregiver access to
CREATE POLICY "Users can view caregivers for their babies" 
  ON caregivers FOR SELECT 
  USING (
    -- User is the caregiver being viewed
    user_id = auth.uid()
    OR
    -- User is invited (by email)
    email = (SELECT email FROM auth.users WHERE id = auth.uid())
    OR
    -- User owns the baby
    baby_id IN (
      SELECT id FROM babies WHERE user_id = auth.uid()
    )
  );

-- Baby owners and existing admin caregivers can invite new caregivers
CREATE POLICY "Admins can invite caregivers" 
  ON caregivers FOR INSERT 
  WITH CHECK (
    -- Baby owners can invite
    baby_id IN (
      SELECT id FROM babies WHERE user_id = auth.uid()
    )
  );

-- Users can update caregivers in specific cases
CREATE POLICY "Admins can update caregivers" 
  ON caregivers FOR UPDATE 
  USING (
    -- Baby owners can update any caregiver
    baby_id IN (
      SELECT id FROM babies WHERE user_id = auth.uid()
    )
    OR
    -- Users can accept their own invitations
    (user_id = auth.uid() AND status = 'pending')
    OR
    (email = (SELECT email FROM auth.users WHERE id = auth.uid()) AND status = 'pending')
  );

-- Baby owners can delete caregivers
CREATE POLICY "Admins can delete caregivers" 
  ON caregivers FOR DELETE 
  USING (
    -- Baby owners can delete any caregiver
    baby_id IN (
      SELECT id FROM babies WHERE user_id = auth.uid()
    )
  );

-- ============================================
-- UPDATE ACTIVITIES RLS TO ALLOW CAREGIVER ACCESS
-- ============================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view their own activities" ON activities;
DROP POLICY IF EXISTS "Users can insert their own activities" ON activities;
DROP POLICY IF EXISTS "Users can update their own activities" ON activities;
DROP POLICY IF EXISTS "Users can delete their own activities" ON activities;

-- Activities policies: Users can access activities for babies they're caregivers of
CREATE POLICY "Users can view activities for their babies" 
  ON activities FOR SELECT 
  USING (
    auth.uid() = user_id
    OR
    -- Caregivers with any permission level can view
    EXISTS (
      SELECT 1 FROM caregivers c
      WHERE c.baby_id = activities.baby_id
      AND c.user_id = auth.uid()
      AND c.status = 'active'
    )
  );

CREATE POLICY "Users can insert activities for their babies" 
  ON activities FOR INSERT 
  WITH CHECK (
    auth.uid() = user_id
    OR
    -- Caregivers with edit or admin permission can add activities
    EXISTS (
      SELECT 1 FROM caregivers c
      WHERE c.baby_id = activities.baby_id
      AND c.user_id = auth.uid()
      AND c.status = 'active'
      AND c.permission IN ('edit', 'admin')
    )
  );

CREATE POLICY "Users can update activities for their babies" 
  ON activities FOR UPDATE 
  USING (
    auth.uid() = user_id
    OR
    -- Caregivers with edit or admin permission can update activities
    EXISTS (
      SELECT 1 FROM caregivers c
      WHERE c.baby_id = activities.baby_id
      AND c.user_id = auth.uid()
      AND c.status = 'active'
      AND c.permission IN ('edit', 'admin')
    )
  );

CREATE POLICY "Users can delete activities for their babies" 
  ON activities FOR DELETE 
  USING (
    auth.uid() = user_id
    OR
    -- Caregivers with edit or admin permission can delete activities
    EXISTS (
      SELECT 1 FROM caregivers c
      WHERE c.baby_id = activities.baby_id
      AND c.user_id = auth.uid()
      AND c.status = 'active'
      AND c.permission IN ('edit', 'admin')
    )
  );

-- ============================================
-- UPDATE BABIES RLS TO ALLOW CAREGIVER ACCESS
-- ============================================

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view their own babies" ON babies;
DROP POLICY IF EXISTS "Users can insert their own babies" ON babies;
DROP POLICY IF EXISTS "Users can update their own babies" ON babies;
DROP POLICY IF EXISTS "Users can delete their own babies" ON babies;

-- Babies policies: Users can access babies they're caregivers of
CREATE POLICY "Users can view babies they have access to" 
  ON babies FOR SELECT 
  USING (
    auth.uid() = user_id
    OR
    -- Caregivers with any permission level can view baby info
    EXISTS (
      SELECT 1 FROM caregivers c
      WHERE c.baby_id = babies.id
      AND c.user_id = auth.uid()
      AND c.status = 'active'
    )
  );

CREATE POLICY "Users can insert their own babies" 
  ON babies FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update babies they have access to" 
  ON babies FOR UPDATE 
  USING (
    auth.uid() = user_id
    OR
    -- Caregivers with admin permission can update baby info
    EXISTS (
      SELECT 1 FROM caregivers c
      WHERE c.baby_id = babies.id
      AND c.user_id = auth.uid()
      AND c.status = 'active'
      AND c.permission = 'admin'
    )
  );

CREATE POLICY "Only owners can delete babies" 
  ON babies FOR DELETE 
  USING (auth.uid() = user_id);

-- ============================================
-- REAL-TIME PUBLICATION
-- ============================================

-- Enable real-time for caregivers table
ALTER PUBLICATION supabase_realtime ADD TABLE caregivers;

-- ============================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================

-- Trigger for caregivers table
DROP TRIGGER IF EXISTS update_caregivers_updated_at ON caregivers;
CREATE TRIGGER update_caregivers_updated_at
  BEFORE UPDATE ON caregivers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- HELPER FUNCTION: Automatically set baby owner as admin caregiver
-- ============================================

CREATE OR REPLACE FUNCTION create_owner_as_caregiver()
RETURNS TRIGGER AS $$
BEGIN
  -- Add the baby owner as an admin caregiver
  INSERT INTO caregivers (baby_id, user_id, email, name, role, permission, status, accepted_at)
  SELECT 
    NEW.id,
    NEW.user_id,
    COALESCE((SELECT email FROM auth.users WHERE id = NEW.user_id), 'owner@example.com'),
    NEW.name || '''s Parent',
    'Parent',
    'admin',
    'active',
    NOW()
  WHERE NOT EXISTS (
    SELECT 1 FROM caregivers 
    WHERE baby_id = NEW.id AND user_id = NEW.user_id
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-add owner as caregiver
DROP TRIGGER IF EXISTS auto_create_owner_caregiver ON babies;
CREATE TRIGGER auto_create_owner_caregiver
  AFTER INSERT ON babies
  FOR EACH ROW
  EXECUTE FUNCTION create_owner_as_caregiver();
