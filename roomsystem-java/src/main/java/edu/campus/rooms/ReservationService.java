package edu.campus.rooms;

import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReservationService {

    private static final Pattern DATE_PATTERN = Pattern.compile("\\d{4}-\\d{2}-\\d{2}");
    private static final Pattern TIME_PATTERN = Pattern.compile("([01]\\d|2[0-3]):[0-5]\\d");

    private static final String LIST_COLUMNS = """
        r.id, r.user_id, r.room_id, r.student_name, r.section, r.program, r.year_level,
        r.adviser, r.subject, r.reservation_date, r.start_time, r.end_time, r.status,
        r.reviewed_by, rooms.room_name, rooms.floor
        """;

    private final JdbcTemplate jdbc;

    public ReservationService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }


    private boolean isValidDate(String dateText) {
        if (!DATE_PATTERN.matcher(dateText).matches()) {
            return false;
        }
        try {

            return LocalDate.parse(dateText).toString().equals(dateText);
        } catch (DateTimeParseException e) {
            return false;
        }
    }

    private boolean isValidTime(String timeText) {
        return TIME_PATTERN.matcher(timeText).matches();
    }

    private boolean hasApprovedConflict(long roomId, String dateText, String startTime, String endTime, Long ignoreId) {
        String query = """
            SELECT id FROM reservations
            WHERE room_id = ?
              AND reservation_date = ?
              AND status = 'Approved'
              AND start_time < ?
              AND end_time > ?
            """;

        List<Map<String, Object>> rows;
        if (ignoreId != null) {
            rows = jdbc.queryForList(query + " AND id != ?", roomId, dateText, endTime, startTime, ignoreId);
        } else {
            rows = jdbc.queryForList(query, roomId, dateText, endTime, startTime);
        }
        return !rows.isEmpty();
    }

    private void requireRoomExists(long roomId) {
        List<Map<String, Object>> rooms = jdbc.queryForList(
            "SELECT id FROM rooms WHERE id = ? AND is_active = 1", roomId);
        if (rooms.isEmpty()) {
            throw new ApiException(404, "Room not found.");
        }
    }


    @Transactional
    public Map<String, Object> createReservation(Map<String, Object> user, Map<String, Object> body) {
        long roomId = Api.number(body.get("room_id"));
        String requesterName = Api.text(body.get("student_name"));
        if (requesterName.isEmpty()) {
            requesterName = Api.text(user.get("fullname"));
        }
        String section = Api.text(body.get("section"));
        String program = Api.text(body.get("program"));
        String yearLevel = Api.text(body.get("year_level"));
        String adviser = Api.text(body.get("adviser"));
        String subject = Api.text(body.get("subject"));
        String reservationDate = Api.text(body.get("reservation_date"));
        String startTime = Api.text(body.get("start_time"));
        String endTime = Api.text(body.get("end_time"));

        if (roomId == 0 || requesterName.isEmpty() || section.isEmpty() || program.isEmpty()
                || yearLevel.isEmpty() || adviser.isEmpty() || subject.isEmpty()
                || reservationDate.isEmpty() || startTime.isEmpty() || endTime.isEmpty()) {
            throw new ApiException(400, "Please complete all reservation fields.");
        }

        if (!isValidDate(reservationDate)) {
            throw new ApiException(400, "Invalid reservation date.");
        }

        String today = LocalDate.now().toString();
        if (reservationDate.compareTo(today) < 0) {
            throw new ApiException(400, "Past dates cannot be reserved.");
        }

        if (!isValidTime(startTime) || !isValidTime(endTime) || startTime.compareTo(endTime) >= 0) {
            throw new ApiException(400, "End time must be after start time.");
        }

        requireRoomExists(roomId);

        if (hasApprovedConflict(roomId, reservationDate, startTime, endTime, null)) {
            throw new ApiException(409, "This room is already booked during your selected time.");
        }

        boolean staffUser = SessionUser.isStaffRole(user.get("role"));
        String initialStatus = staffUser ? "Approved" : "Pending";
        Object reviewedBy = staffUser ? user.get("id") : null;
        String reviewedAt = staffUser ? Instant.now().toString() : null;

        jdbc.update("""
            INSERT INTO reservations (
                user_id, room_id, student_name, section, program,
                year_level, adviser, subject, reservation_date,
                start_time, end_time, status, reviewed_by, reviewed_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            user.get("id"), roomId, requesterName, section, program,
            yearLevel, adviser, subject, reservationDate,
            startTime, endTime, initialStatus, reviewedBy, reviewedAt);

        Long newId = jdbc.queryForObject("SELECT last_insert_rowid()", Long.class);

        String messageText = "Reservation request submitted! Waiting for Faculty/Guard approval.";
        if (staffUser) {
            messageText = "Schedule added and approved immediately.";
        }

        return Api.map("success", true, "message", messageText, "reservation_id", newId, "status", initialStatus);
    }


    public List<Map<String, Object>> getMyReservations(long userId) {
        return jdbc.queryForList(
            "SELECT " + LIST_COLUMNS + """
            FROM reservations r
            JOIN rooms ON rooms.id = r.room_id
            WHERE r.user_id = ?
            ORDER BY r.reservation_date DESC, r.start_time ASC
            """, userId);
    }

    public List<Map<String, Object>> getAllRequests() {
        return jdbc.queryForList(
            "SELECT " + LIST_COLUMNS + """
            , users.fullname AS requester_name,
              users.role AS requester_role
            FROM reservations r
            JOIN rooms ON rooms.id = r.room_id
            JOIN users ON users.id = r.user_id
            ORDER BY
                CASE WHEN r.status = 'Pending' THEN 0 ELSE 1 END,
                r.reservation_date ASC,
                r.start_time ASC
            """);
    }


    @Transactional
    public String reviewReservation(long reservationId, String status, long reviewerId) {
        if (!status.equals("Approved") && !status.equals("Rejected")) {
            throw new ApiException(400, "Invalid status.");
        }

        List<Map<String, Object>> rows = jdbc.queryForList(
            "SELECT room_id, reservation_date, start_time, end_time FROM reservations WHERE id = ?",
            reservationId);
        if (rows.isEmpty()) {
            throw new ApiException(404, "Reservation not found.");
        }
        Map<String, Object> reservation = rows.get(0);

        if (status.equals("Approved")) {
            boolean conflict = hasApprovedConflict(
                ((Number) reservation.get("room_id")).longValue(),
                String.valueOf(reservation.get("reservation_date")),
                String.valueOf(reservation.get("start_time")),
                String.valueOf(reservation.get("end_time")),
                reservationId);
            if (conflict) {
                throw new ApiException(409, "Conflict detected: Another approved booking already occupies this time.");
            }
        }

        jdbc.update("""
            UPDATE reservations
            SET status = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """, status, reviewerId, reservationId);

        return "Reservation " + status.toLowerCase() + " successfully.";
    }


    @Transactional
    public void updateReservation(long reservationId, Map<String, Object> body, long reviewerId) {
        long roomId = Api.number(body.get("room_id"));
        String studentName = Api.text(body.get("student_name"));
        String section = Api.text(body.get("section"));
        String program = Api.text(body.get("program"));
        String yearLevel = Api.text(body.get("year_level"));
        String adviser = Api.text(body.get("adviser"));
        String subject = Api.text(body.get("subject"));
        String reservationDate = Api.text(body.get("reservation_date"));
        String startTime = Api.text(body.get("start_time"));
        String endTime = Api.text(body.get("end_time"));
        String status = Api.text(body.get("status"));
        if (status.isEmpty()) {
            status = "Approved";
        }

        if (roomId == 0 || studentName.isEmpty() || section.isEmpty() || program.isEmpty()
                || yearLevel.isEmpty() || adviser.isEmpty() || subject.isEmpty()
                || reservationDate.isEmpty() || startTime.isEmpty() || endTime.isEmpty()) {
            throw new ApiException(400, "Please complete all reservation fields.");
        }
        if (!isValidDate(reservationDate)) {
            throw new ApiException(400, "Invalid reservation date.");
        }
        if (!isValidTime(startTime) || !isValidTime(endTime) || startTime.compareTo(endTime) >= 0) {
            throw new ApiException(400, "End time must be after start time.");
        }
        if (!status.equals("Approved") && !status.equals("Pending") && !status.equals("Rejected")) {
            throw new ApiException(400, "Invalid status.");
        }

        List<Map<String, Object>> existing = jdbc.queryForList(
            "SELECT id FROM reservations WHERE id = ?", reservationId);
        if (existing.isEmpty()) {
            throw new ApiException(404, "Reservation not found.");
        }
        requireRoomExists(roomId);

        if (status.equals("Approved")
                && hasApprovedConflict(roomId, reservationDate, startTime, endTime, reservationId)) {
            throw new ApiException(409, "Time conflict with another approved schedule.");
        }

        jdbc.update("""
            UPDATE reservations
            SET room_id = ?, student_name = ?, section = ?, program = ?, year_level = ?,
                adviser = ?, subject = ?, reservation_date = ?,
                start_time = ?, end_time = ?, status = ?,
                reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            roomId, studentName, section, program, yearLevel,
            adviser, subject, reservationDate,
            startTime, endTime, status,
            reviewerId, reservationId);
    }

    public void deleteReservation(long reservationId) {
        int deleted = jdbc.update("DELETE FROM reservations WHERE id = ?", reservationId);
        if (deleted == 0) {
            throw new ApiException(404, "Reservation not found.");
        }
    }
}
