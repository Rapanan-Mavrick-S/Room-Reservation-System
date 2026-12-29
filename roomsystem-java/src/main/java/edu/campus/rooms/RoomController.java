package edu.campus.rooms;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api")
public class RoomController {

    private static final Pattern MONTH_PATTERN = Pattern.compile("\\d{4}-\\d{2}");

    private final JdbcTemplate jdbc;

    public RoomController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/rooms")
    public Map<String, Object> getRoomsList(HttpServletRequest request) {
        SessionUser.require(request);

        List<Map<String, Object>> rooms = jdbc.queryForList("""
            SELECT id, room_name, floor, room_type, is_active
            FROM rooms
            WHERE is_active = 1
            ORDER BY floor, id
            """);

        return Api.map("success", true, "total", rooms.size(), "rooms", rooms);
    }

    @GetMapping("/schedule")
    public Map<String, Object> getMonthSchedule(
            @RequestParam(name = "month", required = false, defaultValue = "") String month,
            HttpServletRequest request) {
        SessionUser.require(request);

        if (!MONTH_PATTERN.matcher(month).matches()) {
            throw new ApiException(400, "Use month format YYYY-MM.");
        }

        int year = Integer.parseInt(month.substring(0, 4));
        int monthNumber = Integer.parseInt(month.substring(5, 7));
        if (monthNumber < 1 || monthNumber > 12) {
            throw new ApiException(400, "Use month format YYYY-MM.");
        }

        LocalDate start = LocalDate.of(year, monthNumber, 1);
        String startDate = start.toString();
        String endDate = start.plusMonths(1).toString();

        List<Map<String, Object>> schedules = jdbc.queryForList("""
            SELECT
                r.id AS room_id,
                r.room_name,
                r.floor,
                r.room_type,
                res.id AS reservation_id,
                res.student_name,
                res.section,
                res.program,
                res.year_level,
                res.adviser,
                res.subject,
                res.reservation_date,
                res.start_time,
                res.end_time,
                res.status
            FROM reservations res
            JOIN rooms r ON r.id = res.room_id
            WHERE res.reservation_date >= ?
              AND res.reservation_date < ?
              AND res.status IN ('Pending', 'Approved')
            ORDER BY res.reservation_date, res.start_time
            """, startDate, endDate);

        return Api.map("success", true, "month", month, "schedules", schedules);
    }
}
