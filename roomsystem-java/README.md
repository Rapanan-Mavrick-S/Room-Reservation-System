# Campus Room Scheduling System (Java version)

This is the Node.js project rewritten in Java (Spring Boot). The website looks and works the same.
Your existing database (`data/school_rooms.db`: 6 users, 16 rooms, 4 reservations) is included, so existing accounts still log in.

## What you need

| Tool | Version | Check with |
|------|---------|-----------|
| Java JDK | 17 or newer (21 is fine) | `java -version` |
| Apache Maven | 3.9 or newer | `mvn -version` |

Install them if the check commands say "not found":

1. **JDK**: download "Temurin" from https://adoptium.net and install it.
2. **Maven**: download the binary zip from https://maven.apache.org/download.cgi, unzip it, and add its `bin` folder to your PATH.
   (Windows: Start menu > "Edit the system environment variables" > Environment Variables > Path > New.)
3. Close and reopen your terminal, then run both check commands again.

## Step-by-step: run it

1. **Unzip** `roomsystem-java.zip` and open a terminal **inside the unzipped folder** (the one that contains `pom.xml`).

2. **Create your settings file.** Copy `.env.example` to `.env`:
   - Windows (Command Prompt): `copy .env.example .env`
   - Mac / Linux: `cp .env.example .env`

3. **Edit `.env`** with Notepad or any editor and set your own secret key:
   `STAFF_REGISTRATION_KEY=something-only-your-staff-knows`
   Faculty and guards must type this key when they register. Use your old key from the Node version if you want to keep it.

4. **Start the server:**
   ```
   mvn spring-boot:run
   ```
   The first run downloads libraries (a few minutes, internet needed). Wait until you see
   `Started RoomSystemApplication`.

5. **Open the website:** http://localhost:3000

6. **Stop the server** with `Ctrl + C` in the terminal.

## Optional: build one runnable file

```
mvn clean package
java -jar target/roomsystem-1.0.0.jar
```
Run the second command from the project folder, so it finds `.env` and `data/`.

## Using IntelliJ IDEA / VS Code / Eclipse

Open the folder (or `pom.xml`) as a Maven project, then run the `main` method of
`src/main/java/edu/campus/rooms/RoomSystemApplication.java`.
Make sure the working directory is the project folder (where `.env` and `data/` are).

## Settings (`.env`)

| Key | Needed? | Meaning |
|-----|---------|---------|
| `STAFF_REGISTRATION_KEY` | **Yes** | Key for registering faculty / guard accounts. The app refuses to start without it. |
| `PORT` | No | Website port, default 3000 |
| `APP_URL` | No | Public address used in reset-password emails (default `http://localhost:PORT`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | No | Email server. While `SMTP_HOST` is empty, the "Forgot password" link is **printed in the terminal** instead of emailed. |

`SESSION_SECRET` from the Node version is no longer needed: Java keeps login sessions on the server.

## Testing "Forgot password" without email

1. Click **Forgot password?** on the sign-in page and enter a registered email.
2. Look at the terminal: it prints `[DEV] Password reset link for ...` followed by a link.
3. Open that link in the browser and choose a new password. The link works for 30 minutes.

## Start with an empty database

Stop the server, delete the `data` folder, and start again. The tables and the 16 rooms are created automatically.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `Missing required configuration: STAFF_REGISTRATION_KEY` | You did not create `.env` (step 2) or the key line is empty or misspelled. Run the command from the folder that contains `.env`. |
| `Port 3000 was already in use` | Stop the old Node server, or set `PORT=3001` in `.env`. |
| `mvn` / `java` is not recognized | Install the tool and reopen the terminal (see "What you need"). |
| `release version 17 not supported` | Your JDK is older than 17. Install a newer JDK. |
| Build cannot download libraries | Check your internet connection / proxy and run the command again. |

## Where things moved (Node file -> Java file)

All in `src/main/java/edu/campus/rooms/`:

| Node.js | Java |
|---------|------|
| `server.js` | `AuthController.java`, `WebConfig.java`, `RateLimitInterceptor.java`, `application.properties` |
| `auth.js` | `AuthService.java` |
| `mailer.js` | `MailService.java` |
| `database.js` | `DatabaseInitializer.java` |
| `rooms.js` | `RoomController.java` |
| `reservations.js` | `ReservationController.java`, `ReservationService.java` |
| `app.js` (browser) | `src/main/resources/static/js/app.js` (same file; one fix, see below) |
| `package.json` | `pom.xml` |

Small differences from the Node version:
- `app.js`: today's date is now computed from the local clock instead of UTC (the old code showed yesterday's date between midnight and 8 AM in the Philippines).
- Editing a reservation now validates the fields and returns "not found" for an unknown id (the Node version accepted anything).
- Passwords longer than 72 bytes are rejected (the BCrypt limit) instead of being silently cut.
