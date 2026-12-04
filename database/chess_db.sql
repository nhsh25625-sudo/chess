-- =====================================================================
--  Chess Analyzer - Database schema
--  Run this file once from phpMyAdmin (or the MySQL CLI).
--  Database name (default): chess_db   (see backend/config/config.php)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Users table
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(50)  UNIQUE NOT NULL,
    email         VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Games table
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS games (
    id        INT AUTO_INCREMENT PRIMARY KEY,
    user_id   INT,
    pgn       TEXT,
    fen       VARCHAR(100),
    result    VARCHAR(20),
    played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- Analyses table (move-by-move engine results)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS analyses (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    game_id     INT,
    move_number INT,
    fen         VARCHAR(100),
    best_move   VARCHAR(10),
    evaluation  VARCHAR(20),
    annotation  VARCHAR(10) DEFAULT NULL,  -- e.g. '!!', '!', '!?', '?', '??', 'BOOK'
    FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;