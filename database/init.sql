CREATE TABLE users (
    user_id char(13) PRIMARY KEY,
    user_name char(100) not null,
    user_pass char(255) not null,
    user_tel char(10) not null,
    user_email char(100) not null UNIQUE,
    user_pic char(255) null DEFAULT 'null',
    role enum('admin','it','user'),
    CONSTRAINT chk_pass_len CHECK (CHAR_LENGTH(user_pass) >= 8)
);

CREATE TABLE jwt_token (
    token_id char(36) not null PRIMARY KEY DEFAULT uuid(),
    user_id char(13) not null,
    token_hash char(64) not null UNIQUE,
    token_family_id char(36) not null,
    token_expires_at datetime not null,
    token_revoked_at datetime DEFAULT null,
    token_create_at datetime not null DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id)
    REFERENCES users (user_id)
);

CREATE TABLE iot (
    device_id varchar(255) NOT NULL,
    temperature varchar(10) NOT NULL,
    pressure varchar(10) NOT NULL,
    altitude varchar(10) NOT NULL
);

CREATE TABLE repair_request (
    repair_id char(36) NOT NULL PRIMARY KEY DEFAULT (uuid()),
    user_id char(13) NOT NULL,
    equipment enum('computer','printer','projector','network','other') NOT NULL,
    repair_detail text NOT NULL,
    repair_status enum('pending','in progress','done') NOT NULL DEFAULT 'pending',
    reported_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id) REFERENCES users (user_id)
);