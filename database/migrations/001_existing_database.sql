-- Run this ONCE against an existing take_leave database created from the old SQL.
-- Back up the database first. This migration preserves existing leave rows.
ALTER TABLE users MODIFY user_pass VARCHAR(255) NOT NULL;

ALTER TABLE data
  ADD COLUMN end_date DATE NULL AFTER date_time,
  ADD COLUMN reason TEXT NULL AFTER status,
  ADD COLUMN approval_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending' AFTER reason,
  ADD COLUMN approved_by VARCHAR(13) NULL AFTER approval_status,
  ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER approved_by;

UPDATE data SET end_date = DATE(date_time) WHERE end_date IS NULL;
ALTER TABLE data MODIFY end_date DATE NOT NULL;
ALTER TABLE data ADD KEY idx_data_approval_status (approval_status);
ALTER TABLE data
  ADD CONSTRAINT fk_data_approver FOREIGN KEY (approved_by) REFERENCES users (user_id);
