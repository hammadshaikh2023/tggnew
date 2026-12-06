-- ==============================================================================
-- The Great Garden School OS - Migration 002: Core Students & Guardians Schema
-- Phase 22G: Durable Relational Student & Guardian Records with Relationship Links
-- ==============================================================================

-- 1. Students Core Table
CREATE TABLE IF NOT EXISTS students (
  id VARCHAR(64) PRIMARY KEY,
  organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  campus_id VARCHAR(64) NOT NULL REFERENCES campuses(id) ON DELETE CASCADE,
  admission_number VARCHAR(64) NOT NULL,
  roll_number VARCHAR(64),
  first_name VARCHAR(128) NOT NULL,
  middle_name VARCHAR(128),
  last_name VARCHAR(128) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  gender VARCHAR(32) NOT NULL,
  date_of_birth DATE NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(64),
  avatar_url TEXT,
  address TEXT,
  city VARCHAR(128),
  state VARCHAR(128),
  country VARCHAR(128),
  postal_code VARCHAR(32),
  academic_year VARCHAR(32) NOT NULL,
  grade_level VARCHAR(64) NOT NULL,
  class_section_id VARCHAR(64),
  class_section_name VARCHAR(128),
  admission_date DATE NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active', -- 'active', 'pending', 'transferred', 'graduated', 'suspended'
  fee_status VARCHAR(32) NOT NULL DEFAULT 'paid', -- 'paid', 'partial', 'overdue', 'waived'
  fee_balance_due_minor BIGINT NOT NULL DEFAULT 0,
  gpa NUMERIC(4, 2) DEFAULT 0.00,
  attendance_rate NUMERIC(5, 2) DEFAULT 100.00,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_student_org_admission UNIQUE (organization_id, admission_number)
);

CREATE INDEX IF NOT EXISTS idx_students_org_campus ON students(organization_id, campus_id);
CREATE INDEX IF NOT EXISTS idx_students_status ON students(organization_id, status);
CREATE INDEX IF NOT EXISTS idx_students_grade ON students(organization_id, grade_level);
CREATE INDEX IF NOT EXISTS idx_students_archived ON students(organization_id, is_archived);

-- 2. Guardians / Parents Table
CREATE TABLE IF NOT EXISTS guardians (
  id VARCHAR(64) PRIMARY KEY,
  organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  campus_id VARCHAR(64) REFERENCES campuses(id) ON DELETE SET NULL,
  user_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL, -- Linked user identity for portal access
  first_name VARCHAR(128) NOT NULL,
  last_name VARCHAR(128) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(64) NOT NULL,
  relationship VARCHAR(64) NOT NULL, -- 'Father', 'Mother', 'Guardian', 'Other'
  occupation VARCHAR(128),
  employer VARCHAR(128),
  address TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'Active', -- 'Active', 'Pending', 'Suspended', 'Unregistered'
  communication_preference VARCHAR(32) NOT NULL DEFAULT 'All', -- 'All', 'Email', 'SMS', 'WhatsApp'
  portal_access_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_guardians_org ON guardians(organization_id);
CREATE INDEX IF NOT EXISTS idx_guardians_email ON guardians(organization_id, email);
CREATE INDEX IF NOT EXISTS idx_guardians_user ON guardians(user_id);

-- 3. Student-Guardian Relationships (Junction)
CREATE TABLE IF NOT EXISTS student_guardians (
  id VARCHAR(64) PRIMARY KEY,
  organization_id VARCHAR(64) NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  student_id VARCHAR(64) NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  guardian_id VARCHAR(64) NOT NULL REFERENCES guardians(id) ON DELETE CASCADE,
  relationship VARCHAR(64) NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  is_emergency_contact BOOLEAN NOT NULL DEFAULT FALSE,
  can_pickup BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_student_guardian UNIQUE (student_id, guardian_id)
);

CREATE INDEX IF NOT EXISTS idx_student_guardians_student ON student_guardians(student_id);
CREATE INDEX IF NOT EXISTS idx_student_guardians_guardian ON student_guardians(guardian_id);
CREATE INDEX IF NOT EXISTS idx_student_guardians_org ON student_guardians(organization_id);
