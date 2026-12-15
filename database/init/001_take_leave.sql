-- Fresh-install schema based on the supplied take_leave.sql.
-- user_pass is 255 chars for bcrypt hashes; data includes approval fields.
SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE DATABASE IF NOT EXISTS take_leave CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE take_leave;

CREATE TABLE users (
  user_id VARCHAR(13) NOT NULL,
  user_name VARCHAR(50) NOT NULL,
  user_pass VARCHAR(255) NOT NULL,
  user_tel VARCHAR(15) NOT NULL,
  user_email VARCHAR(50) NOT NULL,
  role ENUM('admin','user','manager','engineer') NOT NULL DEFAULT 'user',
  department ENUM('engineer','it') NOT NULL,
  user_pic VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_email (user_email),
  CONSTRAINT chk_users_password_length CHECK (CHAR_LENGTH(user_pass) >= 8)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE data (
  data_id INT NOT NULL AUTO_INCREMENT,
  user_id VARCHAR(13) NOT NULL,
  date_time DATETIME NOT NULL,
  end_date DATE NOT NULL,
  status ENUM('ลากิจ','ลาป่วย','ลาคลอด','ลาพักร้อน') NOT NULL,
  reason TEXT DEFAULT NULL,
  approval_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  approved_by VARCHAR(13) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (data_id),
  KEY idx_data_user_id (user_id),
  KEY idx_data_approval_status (approval_status),
  CONSTRAINT fk_data_user FOREIGN KEY (user_id) REFERENCES users (user_id),
  CONSTRAINT fk_data_approver FOREIGN KEY (approved_by) REFERENCES users (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE jwt_token (
  token_id VARCHAR(36) NOT NULL DEFAULT (UUID()),
  user_id VARCHAR(13) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  token_family_id VARCHAR(36) NOT NULL,
  token_expires_at DATETIME NOT NULL,
  token_revoked_at DATETIME DEFAULT NULL,
  token_create_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (token_id),
  UNIQUE KEY uq_token_hash (token_hash),
  KEY idx_jwt_user_id (user_id),
  KEY idx_jwt_family (token_family_id),
  CONSTRAINT fk_jwt_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE iot (
  device_id VARCHAR(255) NOT NULL,
  temperature VARCHAR(10) NOT NULL,
  pressure VARCHAR(10) NOT NULL,
  altitude VARCHAR(10) NOT NULL,
  PRIMARY KEY (device_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Initial account from the supplied SQL. Run `npm run migrate:passwords`
-- once before using this account; password before hashing: 12345678.
INSERT INTO users (user_id, user_name, user_pass, user_tel, user_email, role, department, user_pic)
VALUES ('1429900641749', 'khao', '12345678', '0621748055', 'admin@gmail.com', 'admin', 'it', NULL);
