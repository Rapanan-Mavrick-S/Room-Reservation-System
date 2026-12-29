package edu.campus.rooms;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final int SALT_ROUNDS = 12;
    private static final int RESET_TOKEN_MINUTES = 30;
    private static final Pattern STUDENT_NUMBER = Pattern.compile("\\d{1,20}");

    private final JdbcTemplate jdbc;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(SALT_ROUNDS);
    private final SecureRandom random = new SecureRandom();
    private final String staffRegistrationKey;

    public AuthService(JdbcTemplate jdbc, @Value("${STAFF_REGISTRATION_KEY:}") String staffRegistrationKey) {
        if (staffRegistrationKey == null || staffRegistrationKey.isBlank()) {
            throw new IllegalStateException(
                "Missing required configuration: STAFF_REGISTRATION_KEY. "
                + "Copy .env.example to .env and set it (see README).");
        }
        this.jdbc = jdbc;
        this.staffRegistrationKey = staffRegistrationKey;
    }


    private boolean isValidRole(String role) {
        return role.equals("student") || role.equals("guard") || role.equals("faculty");
    }

    private void validateNewPassword(String password) {
        if (password.length() < 8) {
            throw new ApiException(400, "Password must be at least 8 characters.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ApiException(400, "Password is too long (72 bytes maximum).");
        }
    }

    private boolean passwordMatches(String plain, String hash) {
        try {
            return encoder.matches(plain, hash);
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private Map<String, Object> toPublicUser(Map<String, Object> user) {
        return Api.map(
            "id", user.get("id"),
            "fullname", user.get("fullname"),
            "email", user.get("email"),
            "role", user.get("role"),
            "section", user.get("section"),
            "program", user.get("program"),
            "year_level", user.get("year_level"),
            "student_number", user.get("student_number")
        );
    }

    private String blankToNull(String value) {
        if (value.isEmpty()) {
            return null;
        }
        return value;
    }


    @Transactional
    public Map<String, Object> registerUser(Map<String, Object> data) {
        String fullname = Api.text(data.get("fullname"));
        String email = Api.text(data.get("email")).toLowerCase(Locale.ROOT);
        String password = Api.raw(data.get("password"));
        String role = Api.text(data.get("role")).toLowerCase(Locale.ROOT);
        String section = blankToNull(Api.text(data.get("section")));
        String program = blankToNull(Api.text(data.get("program")));
        String yearLevel = blankToNull(Api.text(data.get("year_level")));
        String studentNumber = Api.text(data.get("student_number"));
        String staffKey = Api.raw(data.get("staffKey"));

        if (fullname.isEmpty() || email.isEmpty() || password.isEmpty() || role.isEmpty()) {
            throw new ApiException(400, "Please complete all required fields.");
        }

        if (!isValidRole(role)) {
            throw new ApiException(400, "Invalid account role.");
        }

        validateNewPassword(password);

        if (role.equals("student")) {
            if (studentNumber.isEmpty()) {
                throw new ApiException(400, "Student number is required.");
            }
            if (!STUDENT_NUMBER.matcher(studentNumber).matches()) {
                throw new ApiException(400, "Student number must contain numbers only (no letters or symbols).");
            }

            List<Map<String, Object>> existingNumber = jdbc.queryForList(
                "SELECT id FROM users WHERE student_number = ?", studentNumber);
            if (!existingNumber.isEmpty()) {
                throw new ApiException(400, "Student number is already registered.");
            }
        }

        if (!role.equals("student")) {
            boolean keyMatches = MessageDigest.isEqual(
                staffKey.getBytes(StandardCharsets.UTF_8),
                staffRegistrationKey.getBytes(StandardCharsets.UTF_8));
            if (!keyMatches) {
                throw new ApiException(400, "Invalid staff registration key.");
            }
        }

        List<Map<String, Object>> existingUser = jdbc.queryForList(
            "SELECT id FROM users WHERE email = ?", email);
        if (!existingUser.isEmpty()) {
            throw new ApiException(400, "Email is already registered.");
        }

        String hashedPassword = encoder.encode(password);

        boolean isStudent = role.equals("student");
        String studentSection = isStudent ? section : null;
        String studentProgram = isStudent ? program : null;
        String studentYear = isStudent ? yearLevel : null;
        String studentNo = isStudent ? studentNumber : null;

        jdbc.update("""
            INSERT INTO users (fullname, email, password, role, section, program, year_level, student_number)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            fullname, email, hashedPassword, role, studentSection, studentProgram, studentYear, studentNo);

        Long newId = jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);

        return Api.map(
            "id", newId,
            "fullname", fullname,
            "email", email,
            "role", role,
            "section", studentSection,
            "program", studentProgram,
            "year_level", studentYear,
            "student_number", studentNo
        );
    }

    public Map<String, Object> loginUser(String emailInput, String passwordInput) {
        String email = Api.text(emailInput).toLowerCase(Locale.ROOT);
        String password = Api.raw(passwordInput);

        if (email.isEmpty() || password.isEmpty()) {
            throw new ApiException(401, "Email and password are required.");
        }

        List<Map<String, Object>> rows = jdbc.queryForList(
            "SELECT id, fullname, email, password, role, section, program, year_level, student_number "
            + "FROM users WHERE email = ?", email);

        if (rows.isEmpty()) {
            throw new ApiException(401, "Invalid email or password.");
        }

        Map<String, Object> user = rows.get(0);
        if (!passwordMatches(password, String.valueOf(user.get("password")))) {
            throw new ApiException(401, "Invalid email or password.");
        }

        return toPublicUser(user);
    }


    @Transactional
    public void changePassword(long userId, String currentPasswordInput, String newPasswordInput) {
        String currentPassword = Api.raw(currentPasswordInput);
        String newPassword = Api.raw(newPasswordInput);

        if (currentPassword.isEmpty() || newPassword.isEmpty()) {
            throw new ApiException(400, "Please fill in all password fields.");
        }

        List<Map<String, Object>> rows = jdbc.queryForList(
            "SELECT id, password FROM users WHERE id = ?", userId);
        if (rows.isEmpty()) {
            throw new ApiException(400, "Account not found.");
        }

        String currentHash = String.valueOf(rows.get(0).get("password"));
        if (!passwordMatches(currentPassword, currentHash)) {
            throw new ApiException(400, "Current password is incorrect.");
        }

        validateNewPassword(newPassword);

        if (newPassword.equals(currentPassword)) {
            throw new ApiException(400, "New password must be different from your current password.");
        }

        String hashedPassword = encoder.encode(newPassword);
        jdbc.update("UPDATE users SET password = ? WHERE id = ?", hashedPassword, userId);
        jdbc.update("DELETE FROM password_resets WHERE user_id = ?", userId);
    }


    @Transactional
    public Map<String, Object> createPasswordResetToken(String emailInput) {
        String email = Api.text(emailInput).toLowerCase(Locale.ROOT);
        if (email.isEmpty()) {
            return null;
        }

        List<Map<String, Object>> rows = jdbc.queryForList(
            "SELECT id, fullname, email FROM users WHERE email = ?", email);
        if (rows.isEmpty()) {
            return null;
        }
        Map<String, Object> user = rows.get(0);

        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = HexFormat.of().formatHex(bytes);
        String expiresAt = Instant.now().plus(RESET_TOKEN_MINUTES, ChronoUnit.MINUTES).toString();

        jdbc.update("DELETE FROM password_resets WHERE user_id = ?", user.get("id"));
        jdbc.update("INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)",
            user.get("id"), hashToken(token), expiresAt);

        return Api.map("email", user.get("email"), "fullname", user.get("fullname"), "token", token);
    }

    @Transactional
    public void resetPassword(String tokenInput, String newPasswordInput) {
        String token = Api.raw(tokenInput);
        String newPassword = Api.raw(newPasswordInput);

        if (token.isEmpty() || newPassword.isEmpty()) {
            throw new ApiException(400, "Please fill in all required fields.");
        }

        validateNewPassword(newPassword);

        List<Map<String, Object>> rows = jdbc.queryForList(
            "SELECT id, user_id, expires_at FROM password_resets WHERE token_hash = ?", hashToken(token));

        if (rows.isEmpty() || isExpired(String.valueOf(rows.get(0).get("expires_at")))) {
            throw new ApiException(400, "This reset link is invalid or has expired. Please request a new one.");
        }

        Object userId = rows.get(0).get("user_id");
        String hashedPassword = encoder.encode(newPassword);

        jdbc.update("UPDATE users SET password = ? WHERE id = ?", hashedPassword, userId);
        jdbc.update("DELETE FROM password_resets WHERE user_id = ?", userId);
    }

    private boolean isExpired(String expiresAt) {
        try {
            return Instant.parse(expiresAt).isBefore(Instant.now());
        } catch (RuntimeException e) {
            return true;
        }
    }
}
