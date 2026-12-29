package edu.campus.rooms;

import java.util.Properties;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.internet.MimeMessage;

@Service
public class MailService {

    private final String smtpHost;
    private final int smtpPort;
    private final boolean smtpSecure;
    private final String smtpUser;
    private final String smtpPass;
    private final String mailFrom;

    public MailService(
            @Value("${SMTP_HOST:}") String smtpHost,
            @Value("${SMTP_PORT:587}") int smtpPort,
            @Value("${SMTP_SECURE:false}") boolean smtpSecure,
            @Value("${SMTP_USER:}") String smtpUser,
            @Value("${SMTP_PASS:}") String smtpPass,
            @Value("${MAIL_FROM:}") String mailFrom) {
        this.smtpHost = smtpHost.trim();
        this.smtpPort = smtpPort;
        this.smtpSecure = smtpSecure;
        this.smtpUser = smtpUser.trim();
        this.smtpPass = smtpPass;
        this.mailFrom = mailFrom.trim();
    }

    private String escapeHtml(String text) {
        return text
            .replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace("\"", "&quot;");
    }

    public void sendPasswordResetEmailQuietly(String to, String fullname, String link) {
        try {
            sendPasswordResetEmail(to, fullname, link);
        } catch (Exception error) {
            System.err.println("FORGOT PASSWORD EMAIL ERROR: " + error);
        }
    }


    private void sendPasswordResetEmail(String to, String fullname, String link) throws Exception {
        if (smtpHost.isEmpty()) {
            System.out.println();
            System.out.println("[DEV] Password reset link for " + to + ":");
            System.out.println(link);
            System.out.println();
            return;
        }

        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setHost(smtpHost);
        sender.setPort(smtpPort);

        Properties props = sender.getJavaMailProperties();
        if (smtpSecure) {
            props.put("mail.smtp.ssl.enable", "true");
        } else {
            props.put("mail.smtp.starttls.enable", "true");
        }
        props.put("mail.smtp.connectiontimeout", "10000");
        props.put("mail.smtp.timeout", "10000");
        props.put("mail.smtp.writetimeout", "10000");

        if (!smtpUser.isEmpty()) {
            sender.setUsername(smtpUser);
            sender.setPassword(smtpPass);
            props.put("mail.smtp.auth", "true");
        }

        String from = mailFrom.isEmpty() ? smtpUser : mailFrom;

        String plain =
            "Hello " + fullname + ",\n\n"
            + "We received a request to reset your password. Open this link within 30 minutes:\n"
            + link + "\n\n"
            + "If you did not request this, you can ignore this email.";

        String html =
            "<p>Hello " + escapeHtml(fullname) + ",</p>"
            + "<p>We received a request to reset your password. This link works for 30 minutes:</p>"
            + "<p><a href=\"" + escapeHtml(link) + "\">Reset my password</a></p>"
            + "<p>If you did not request this, you can ignore this email.</p>";

        MimeMessage message = sender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
        helper.setFrom(from);
        helper.setTo(to);
        helper.setSubject("Reset your Campus Room Scheduling password");
        helper.setText(plain, html);

        sender.send(message);
    }
}
