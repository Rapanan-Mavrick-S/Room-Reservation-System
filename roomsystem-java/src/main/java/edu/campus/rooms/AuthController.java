package edu.campus.rooms;

import java.util.Map;
import java.util.concurrent.CompletableFuture;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;


@RestController
@RequestMapping("/api")
public class AuthController {

    private final AuthService authService;
    private final MailService mailService;
    private final String appUrl;
    private final String port;

    public AuthController(
            AuthService authService,
            MailService mailService,
            @Value("${APP_URL:}") String appUrl,
            @Value("${server.port:3000}") String port) {
        this.authService = authService;
        this.mailService = mailService;
        this.appUrl = appUrl.trim();
        this.port = port;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> register(@RequestBody(required = false) Map<String, Object> body) {
        Map<String, Object> user = authService.registerUser(Api.body(body));
        return Api.map("success", true, "message", "Account created successfully.", "user", user);
    }

    @PostMapping("/login")
    public Map<String, Object> login(
            @RequestBody(required = false) Map<String, Object> body, HttpServletRequest request) {
        Map<String, Object> data = Api.body(body);
        Map<String, Object> user = authService.loginUser(
            Api.raw(data.get("email")), Api.raw(data.get("password")));

        HttpSession old = request.getSession(false);
        if (old != null) {
            old.invalidate();
        }
        HttpSession session = request.getSession(true);
        session.setAttribute(SessionUser.KEY, user);

        return Api.map("success", true, "message", "Login successful.", "user", user);
    }

    @GetMapping("/me")
    public Map<String, Object> me(HttpServletRequest request) {
        Map<String, Object> user = SessionUser.require(request);
        return Api.map("success", true, "user", user);
    }

    @PostMapping("/logout")
    public Map<String, Object> logout(HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        ResponseCookie expired = ResponseCookie.from("school.sid", "").path("/").maxAge(0).build();
        response.addHeader(HttpHeaders.SET_COOKIE, expired.toString());
        return Api.ok("Logged out successfully.");
    }

    @PostMapping("/forgot-password")
    public Map<String, Object> forgotPassword(@RequestBody(required = false) Map<String, Object> body) {
        try {
            Map<String, Object> reset = authService.createPasswordResetToken(Api.raw(Api.body(body).get("email")));
            if (reset != null) {
                String link = getBaseUrl() + "/?reset=" + reset.get("token");
                String email = String.valueOf(reset.get("email"));
                String fullname = String.valueOf(reset.get("fullname"));
            
                CompletableFuture.runAsync(() -> mailService.sendPasswordResetEmailQuietly(email, fullname, link));
            }
        } catch (Exception error) {
            System.err.println("FORGOT PASSWORD ERROR: " + error);
        }

        return Api.ok("If that email is registered, a password reset link has been sent.");
    }

    @PostMapping("/reset-password")
    public Map<String, Object> resetPassword(@RequestBody(required = false) Map<String, Object> body) {
        Map<String, Object> data = Api.body(body);
        authService.resetPassword(Api.raw(data.get("token")), Api.raw(data.get("password")));
        return Api.ok("Password reset successfully. Please sign in.");
    }

    @PostMapping("/change-password")
    public Map<String, Object> changePassword(
            @RequestBody(required = false) Map<String, Object> body, HttpServletRequest request) {
        Map<String, Object> user = SessionUser.require(request);
        Map<String, Object> data = Api.body(body);
        authService.changePassword(
            SessionUser.id(user),
            Api.raw(data.get("current_password")),
            Api.raw(data.get("new_password")));
        return Api.ok("Password changed successfully.");
    }

    private String getBaseUrl() {
        String configured = appUrl.isEmpty() ? "http://localhost:" + port : appUrl;
        return configured.replaceAll("/+$", "");
    }
}
