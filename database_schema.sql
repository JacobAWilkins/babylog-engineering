-- ============================================
-- Baby Tracker Cloud Sync Database Schema
-- ============================================
-- Run this script in your Supabase SQL editor to set up cloud sync

-- ============================================
-- ACTIVITIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  baby_id TEXT NOT NULL,
  type TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  duration INTEGER,
  amount NUMERIC,
  notes TEXT,
  photos JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_activities_user_id ON activities(user_id);
CREATE INDEX IF NOT EXISTS idx_activities_baby_id ON activities(baby_id);
CREATE INDEX IF NOT EXISTS idx_activities_date ON activities(date);
CREATE INDEX IF NOT EXISTS idx_activities_updated_at ON activities(updated_at);

-- ============================================
-- BABIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS babies (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  birth_date TEXT,
  gender TEXT,
  photo_url TEXT,
  pinned_activities JSONB DEFAULT '["feeding", "diaper", "pumping", "sleep"]'::jsonb,
  health_data JSONB DEFAULT '{}'::jsonb,
  milestone_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_babies_user_id ON babies(user_id);
CREATE INDEX IF NOT EXISTS idx_babies_updated_at ON babies(updated_at);

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on both tables
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE babies ENABLE ROW LEVEL SECURITY;

-- Activities policies: Users can only access their own data
CREATE POLICY "Users can view their own activities" 
  ON activities FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own activities" 
  ON activities FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own activities" 
  ON activities FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own activities" 
  ON activities FOR DELETE 
  USING (auth.uid() = user_id);

-- Babies policies: Users can only access their own babies
CREATE POLICY "Users can view their own babies" 
  ON babies FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own babies" 
  ON babies FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own babies" 
  ON babies FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own babies" 
  ON babies FOR DELETE 
  USING (auth.uid() = user_id);

-- ============================================
-- REAL-TIME PUBLICATION
-- ============================================

-- Enable real-time for both tables (required for subscriptions)
ALTER PUBLICATION supabase_realtime ADD TABLE activities;
ALTER PUBLICATION supabase_realtime ADD TABLE babies;

-- ============================================
-- TRIGGERS FOR UPDATED_AT
-- ============================================

-- Function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for activities table
DROP TRIGGER IF EXISTS update_activities_updated_at ON activities;
CREATE TRIGGER update_activities_updated_at
  BEFORE UPDATE ON activities
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger for babies table
DROP TRIGGER IF EXISTS update_babies_updated_at ON babies;
CREATE TRIGGER update_babies_updated_at
  BEFORE UPDATE ON babies
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
