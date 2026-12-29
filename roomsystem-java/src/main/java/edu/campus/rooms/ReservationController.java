package edu.campus.rooms;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService reservations;

    public ReservationController(ReservationService reservations) {
        this.reservations = reservations;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> create(
            @RequestBody(required = false) Map<String, Object> body, HttpServletRequest request) {
        Map<String, Object> user = SessionUser.require(request);
        return reservations.createReservation(user, Api.body(body));
    }

    @GetMapping("/my")
    public Map<String, Object> myReservations(HttpServletRequest request) {
        Map<String, Object> user = SessionUser.require(request);
        List<Map<String, Object>> rows = reservations.getMyReservations(SessionUser.id(user));
        return Api.map("success", true, "reservations", rows);
    }

    @GetMapping("/requests")
    public Map<String, Object> allRequests(HttpServletRequest request) {
        SessionUser.requireStaff(request);
        return Api.map("success", true, "reservations", reservations.getAllRequests());
    }

    @PatchMapping("/{id}/review")
    public Map<String, Object> review(
            @PathVariable("id") long id,
            @RequestBody(required = false) Map<String, Object> body,
            HttpServletRequest request) {
        Map<String, Object> user = SessionUser.requireStaff(request);
        String status = Api.raw(Api.body(body).get("status"));
        String message = reservations.reviewReservation(id, status, SessionUser.id(user));
        return Api.ok(message);
    }

    @PutMapping("/{id}")
    public Map<String, Object> update(
            @PathVariable("id") long id,
            @RequestBody(required = false) Map<String, Object> body,
            HttpServletRequest request) {
        Map<String, Object> user = SessionUser.requireStaff(request);
        reservations.updateReservation(id, Api.body(body), SessionUser.id(user));
        return Api.ok("Schedule updated successfully.");
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable("id") long id, HttpServletRequest request) {
        SessionUser.requireStaff(request);
        reservations.deleteReservation(id);
        return Api.ok("Schedule deleted.");
    }
}
