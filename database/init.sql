-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: mariadb
-- Generation Time: Dec 29, 2026 at 06:22 AM
-- Server version: 11.8.10-MariaDB-ubu2404
-- PHP Version: 8.3.37

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `estimate`
--

-- --------------------------------------------------------

--
-- Table structure for table `estimate`
--

CREATE TABLE `estimate` (
  `estimate_id` int(11) NOT NULL,
  `user_id` varchar(13) NOT NULL,
  `quality` tinyint(4) NOT NULL,
  `responsibility` tinyint(4) NOT NULL,
  `teamwork` tinyint(4) NOT NULL,
  `punctuality` tinyint(4) NOT NULL,
  `total` int(11) GENERATED ALWAYS AS (`quality` + `responsibility` + `teamwork` + `punctuality`) VIRTUAL,
  `comment` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `iot`
--

CREATE TABLE `iot` (
  `id` varchar(255) NOT NULL PRIMARY KEY AUTO_INCREMENT,
  `device_id` varchar(255) NOT NULL,
  `temperature` varchar(10) NOT NULL,
  `pressure` varchar(10) NOT NULL,
  `altitude` varchar(10) NOT NULL,
  `wifi_rssi` varchar(10) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `jwt_token`
--

CREATE TABLE `jwt_token` (
  `token_id` varchar(36) NOT NULL DEFAULT uuid(),
  `user_id` varchar(13) NOT NULL,
  `token_hash` varchar(64) NOT NULL,
  `token_family_id` varchar(36) NOT NULL,
  `token_expires_at` datetime NOT NULL,
  `token_revoked_at` datetime DEFAULT NULL,
  `token_create_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `user_id` varchar(13) NOT NULL,
  `user_name` varchar(100) NOT NULL,
  `user_email` varchar(100) NOT NULL,
  `user_tel` varchar(10) NOT NULL,
  `user_pass` varchar(255) NOT NULL,
  `user_pic` varchar(255) DEFAULT NULL,
  `role` enum('Admin','Evaluator','User') NOT NULL DEFAULT 'User'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`user_id`, `user_name`, `user_email`, `user_tel`, `user_pass`, `user_pic`, `role`) VALUES
('1', 'khao', 'admin@gmail.com', '0621748055', '$2b$10$BB5ITvjUei1sBHjMmfxyveD4cKuNvV./DLANJ6MxL8Bfj73vE28qC', NULL, 'Admin');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `estimate`
--
ALTER TABLE `estimate`
  ADD PRIMARY KEY (`estimate_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `jwt_token`
--
ALTER TABLE `jwt_token`
  ADD PRIMARY KEY (`token_id`),
  ADD UNIQUE KEY `token_hash` (`token_hash`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `user_email` (`user_email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `estimate`
--
ALTER TABLE `estimate`
  MODIFY `estimate_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `estimate`
--
ALTER TABLE `estimate`
  ADD CONSTRAINT `estimate_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);

--
-- Constraints for table `jwt_token`
--
ALTER TABLE `jwt_token`
  ADD CONSTRAINT `jwt_token_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
