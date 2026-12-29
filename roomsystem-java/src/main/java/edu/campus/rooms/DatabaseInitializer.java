package edu.campus.rooms;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import jakarta.annotation.PostConstruct;

@Component
public class DatabaseInitializer {

    private final JdbcTemplate jdbc;

    public DatabaseInitializer(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @PostConstruct
    public void createDatabase() {
        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                fullname TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('student', 'guard', 'faculty')),
                section TEXT,
                program TEXT,
                year_level TEXT,
                student_number TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
            """);


        List<Map<String, Object>> columns = jdbc.queryForList("PRAGMA table_info(users)");
        boolean hasStudentNumber = false;
        int i = 0;
        while (i < columns.size()) {
            if ("student_number".equals(columns.get(i).get("name"))) {
                hasStudentNumber = true;
            }
            i = i + 1;
        }
        if (!hasStudentNumber) {
            jdbc.execute("ALTER TABLE users ADD COLUMN student_number TEXT");
        }
        jdbc.execute("""
            CREATE UNIQUE INDEX IF NOT EXISTS idx_users_student_number
            ON users(student_number) WHERE student_number IS NOT NULL
            """);

        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS password_resets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                token_hash TEXT NOT NULL UNIQUE,
                expires_at TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """);

        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS rooms (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                room_name TEXT NOT NULL,
                floor INTEGER NOT NULL,
                room_type TEXT NOT NULL,
                is_active INTEGER DEFAULT 1
            )
            """);

        jdbc.execute("""
            CREATE TABLE IF NOT EXISTS reservations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                room_id INTEGER NOT NULL,
                student_name TEXT NOT NULL,
                section TEXT NOT NULL,
                program TEXT NOT NULL,
                year_level TEXT NOT NULL,
                adviser TEXT NOT NULL,
                subject TEXT NOT NULL,
                reservation_date TEXT NOT NULL,
                start_time TEXT NOT NULL,
                end_time TEXT NOT NULL,
                status TEXT DEFAULT 'Pending' CHECK(status IN ('Pending', 'Approved', 'Rejected')),
                reviewed_by INTEGER,
                reviewed_at DATETIME,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id),
                FOREIGN KEY (room_id) REFERENCES rooms(id),
                FOREIGN KEY (reviewed_by) REFERENCES users(id)
            )
            """);

        seedRooms();
    }

    private void seedRooms() {
        Object[][] roomList = {
            {"Computer Laboratory", 1, "Computer Laboratory"},
            {"AVR 1", 1, "AVR"},
            {"AVR 2", 1, "AVR"},
            {"Room 102", 1, "Classroom"},
            {"Room 103", 1, "Classroom"},
            {"Room 104", 1, "Classroom"},
            {"AVR 1", 2, "AVR"},
            {"AVR 2", 2, "AVR"},
            {"Room 201", 2, "Classroom"},
            {"Room 202", 2, "Classroom"},
            {"Room 203", 2, "Classroom"},
            {"Room 204", 2, "Classroom"},
            {"Room 301", 3, "Classroom"},
            {"Room 302", 3, "Classroom"},
            {"Room 303", 3, "Classroom"},
            {"Room 304", 3, "Classroom"}
        };

        int index = 0;
        while (index < roomList.length) {
            Object roomName = roomList[index][0];
            Object floor = roomList[index][1];
            Object roomType = roomList[index][2];

            List<Map<String, Object>> existing = jdbc.queryForList(
                "SELECT id FROM rooms WHERE room_name = ? AND floor = ?", roomName, floor);
            if (existing.isEmpty()) {
                jdbc.update("INSERT INTO rooms (room_name, floor, room_type) VALUES (?, ?, ?)",
                    roomName, floor, roomType);
            }
            index = index + 1;
        }
    }
}
