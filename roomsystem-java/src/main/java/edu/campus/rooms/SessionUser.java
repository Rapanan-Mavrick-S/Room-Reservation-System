package edu.campus.rooms;

import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

public final class SessionUser {

    public static final String KEY = "user";

    private SessionUser() {
    }

    @SuppressWarnings("unchecked")
    public static Map<String, Object> require(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute(KEY) == null) {
            throw new ApiException(401, "Please log in first.");
        }
        return (Map<String, Object>) session.getAttribute(KEY);
    }

    public static Map<String, Object> requireStaff(HttpServletRequest request) {
        Map<String, Object> user = require(request);
        if (!isStaffRole(user.get("role"))) {
            throw new ApiException(403, "Only faculty and guards can perform this action.");
        }
        return user;
    }

    public static boolean isStaffRole(Object role) {
        String cleanRole = Api.text(role).toLowerCase();
        return cleanRole.equals("faculty") || cleanRole.equals("guard");
    }

    public static long id(Map<String, Object> user) {
        return ((Number) user.get("id")).longValue();
    }
}
