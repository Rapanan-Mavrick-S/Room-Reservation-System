(function () {
    const PROGRAMS = ["BSA", "BSBA-HRM", "BSBA-MM", "BSENTREP", "BSIT", "BSEDEN", "BSEDMT"];

    function programOptions(selected, extras) {
        const list = PROGRAMS.concat(extras || []);
        if (selected && list.indexOf(selected) === -1) {
            list.push(selected);
        }
        let html = '<option value="">Select program</option>';
        let i = 0;
        while (i < list.length) {
            const isSelected = list[i] === selected ? " selected" : "";
            html = html + '<option value="' + list[i] + '"' + isSelected + ">" + list[i] + "</option>";
            i = i + 1;
        }
        return html;
    }

    function passwordField(id, attrs) {
        return '<span class="password-wrap"><input type="password" id="' + id + '" ' + (attrs || "") +
            ' /><button type="button" class="toggle-password" aria-label="Show password" aria-pressed="false"></button></span>';
    }

    let resetToken = null;
    let currentUser = null;
    let allRooms = [];
    let monthSchedules = [];
    let allAdminRequests = [];

    const now = new Date();
    let currentYear = now.getFullYear();
    let currentMonth = now.getMonth();
    const todayStr = currentYear + "-" + String(currentMonth + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");

    function injectThemeStyles() {
        const styleEl = document.createElement("style");
        styleEl.textContent = `
            :root {
                --maroon-dark: #5c0a16;
                --maroon: #800020;
                --maroon-tint: #fdf2f4;
                --white: #ffffff;
                --off-white: #f8f9fa;
                --border: #e2d6d8;
                --text-dark: #23191b;
                --text-muted: #6c5b5e;
                --green: #1b7a3d;
                --green-bg: #e7f6ec;
                --amber: #9a5b00;
                --amber-bg: #fff4e0;
                --red: #b42318;
                --red-bg: #fee4e2;
            }
            * { box-sizing: border-box; margin: 0; padding: 0; font-family: "Segoe UI", Arial, sans-serif; }
            body { background: var(--off-white); color: var(--text-dark); min-height: 100vh; }
            .hidden { display: none !important; }

            .navbar {
                background: linear-gradient(135deg, var(--maroon-dark), var(--maroon));
                color: var(--white); padding: 1rem 2rem;
                display: flex; justify-content: space-between; align-items: center;
                box-shadow: 0 3px 10px rgba(92, 10, 22, 0.25);
            }
            .brand { display: flex; align-items: center; gap: 0.8rem; }
            .brand-badge {
                background: var(--white); color: var(--maroon); font-weight: 800;
                padding: 0.25rem 0.6rem; border-radius: 4px; font-size: 0.8rem;
            }
            .brand h1 { font-size: 1.2rem; }
            .nav-user { display: flex; align-items: center; gap: 1rem; }
            .role-pill {
                background: rgba(255,255,255,0.2); border: 1px solid rgba(255,255,255,0.45);
                padding: 0.25rem 0.7rem; border-radius: 999px; font-size: 0.78rem;
                text-transform: uppercase; font-weight: 700;
            }

            .btn {
                padding: 0.6rem 1.1rem; border-radius: 6px; border: none;
                cursor: pointer; font-weight: 600; font-size: 0.9rem;
            }
            .btn-maroon { background: var(--maroon); color: var(--white); }
            .btn-maroon:hover { background: var(--maroon-dark); }
            .btn-outline { background: var(--white); color: var(--maroon); border: 1px solid var(--maroon); }
            .btn-outline:hover { background: var(--maroon-tint); }
            .btn-outline-light { background: transparent; color: var(--white); border: 1px solid var(--white); }
            .btn-sm { padding: 0.35rem 0.65rem; font-size: 0.8rem; }
            .btn-approve { background: var(--green); color: #fff; }
            .btn-reject { background: var(--red); color: #fff; }
            .full-width { width: 100%; margin-top: 0.5rem; }

            .auth-container { display: flex; justify-content: center; padding: 3rem 1rem; }
            .auth-card {
                background: var(--white); width: 100%; max-width: 480px; border-radius: 12px;
                border-top: 6px solid var(--maroon); box-shadow: 0 10px 25px rgba(0,0,0,0.08);
                overflow: hidden;
            }
            .auth-tabs { display: flex; border-bottom: 1px solid var(--border); }
            .auth-tab {
                flex: 1; padding: 1rem; background: var(--off-white); border: none;
                font-weight: 700; color: var(--text-muted); cursor: pointer;
            }
            .auth-tab.active { background: var(--white); color: var(--maroon); border-bottom: 3px solid var(--maroon); }
            .auth-form { padding: 1.8rem; }
            .auth-form h2 { color: var(--maroon); margin-bottom: 0.25rem; }
            .subtitle { color: var(--text-muted); font-size: 0.9rem; margin-bottom: 1.2rem; }

            label { display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 0.9rem; }
            input, select {
                width: 100%; padding: 0.6rem 0.75rem; margin-top: 0.3rem;
                border: 1px solid #cbbec0; border-radius: 6px; font-size: 0.92rem; background: var(--white);
            }
            input:focus, select:focus { outline: none; border-color: var(--maroon); }
            .password-wrap { position: relative; display: block; }
            .password-wrap input { padding-right: 2.6rem; }
            .toggle-password {
                position: absolute; right: 0.4rem; top: 0.3rem; bottom: 0; margin: auto 0;
                height: 2rem; width: 2rem; display: flex; align-items: center; justify-content: center;
                background: none; border: none; border-radius: 6px; cursor: pointer; color: var(--text-muted);
            }
            .toggle-password:hover, .toggle-password:focus-visible { color: var(--maroon); outline: none; background: var(--maroon-tint); }
            .toggle-password svg { width: 20px; height: 20px; }

            .link-btn {
                background: none; border: none; padding: 0; cursor: pointer;
                color: var(--maroon); font-weight: 600; font-size: 0.85rem; text-decoration: underline;
            }
            .link-btn:hover { color: var(--maroon-dark); }
            .auth-link-row { text-align: center; margin-top: 0.9rem; }
            .auth-link-row.right { text-align: right; margin: -0.3rem 0 0.4rem; }

            .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
            .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.75rem; }

            .dashboard { max-width: 1350px; margin: 0 auto; padding: 1.5rem; }
            .dash-nav {
                display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 1.5rem;
                border-bottom: 2px solid var(--border); padding-bottom: 0.75rem;
            }
            .dash-tab {
                padding: 0.65rem 1.2rem; background: var(--white); border: 1px solid var(--border);
                border-radius: 8px; font-weight: 600; cursor: pointer;
            }
            .dash-tab.active { background: var(--maroon); color: var(--white); border-color: var(--maroon); }
            .view-panel {
                background: var(--white); border-radius: 10px; padding: 1.5rem;
                border: 1px solid var(--border);
            }
            .panel-header {
                display: flex; flex-wrap: wrap; justify-content: space-between;
                align-items: center; gap: 1rem; margin-bottom: 1rem;
            }
            .panel-header h2 { color: var(--maroon); }
            .calendar-controls { display: flex; flex-wrap: wrap; gap: 0.6rem; align-items: center; }
            .calendar-controls select { width: auto; margin-top: 0; }
            .month-switcher {
                display: flex; align-items: center; gap: 0.6rem; background: var(--maroon-tint);
                padding: 0.35rem 0.6rem; border-radius: 8px; border: 1px solid var(--border);
            }

            .legend { display: flex; gap: 1rem; margin-bottom: 1rem; flex-wrap: wrap; }
            .tag { display: inline-block; padding: 0.2rem 0.55rem; border-radius: 5px; font-size: 0.78rem; font-weight: 700; }
            .tag-available { background: var(--green-bg); color: var(--green); }
            .tag-approved { background: var(--maroon-tint); color: var(--maroon); border: 1px solid #e7b8c0; }
            .tag-pending { background: var(--amber-bg); color: var(--amber); }
            .tag-rejected { background: var(--red-bg); color: var(--red); }

            .calendar-weekdays {
                display: grid; grid-template-columns: repeat(7, 1fr); background: var(--maroon);
                color: var(--white); font-weight: 700; text-align: center; padding: 0.6rem 0;
                border-radius: 8px 8px 0 0;
            }
            .calendar-grid {
                display: grid; grid-template-columns: repeat(7, 1fr);
                border-left: 1px solid var(--border); border-top: 1px solid var(--border);
            }
            .cal-day {
                min-height: 125px; border-right: 1px solid var(--border); border-bottom: 1px solid var(--border);
                padding: 0.45rem; background: var(--white); cursor: pointer;
                display: flex; flex-direction: column; gap: 0.3rem;
            }
            .cal-day:hover { background: var(--maroon-tint); }
            .cal-day.empty { background: #f3eff0; cursor: default; }
            .cal-day.today { border: 2px solid var(--maroon); }
            .cal-day-header { display: flex; justify-content: space-between; align-items: center; }
            .day-num { font-weight: 700; font-size: 0.9rem; }
            .avail-pill {
                font-size: 0.68rem; background: var(--green-bg); color: var(--green);
                padding: 0.1rem 0.4rem; border-radius: 4px; font-weight: 700;
            }
            .cal-event {
                font-size: 0.73rem; padding: 0.22rem 0.4rem; border-radius: 4px;
                border-left: 3px solid var(--maroon); background: var(--maroon-tint);
                color: var(--maroon-dark); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
            }
            .cal-event.pending { border-left-color: var(--amber); background: var(--amber-bg); color: var(--amber); }

            .floor-section { margin-bottom: 1.8rem; }
            .floor-title {
                background: var(--maroon-tint); color: var(--maroon); padding: 0.6rem 1rem;
                border-left: 5px solid var(--maroon); border-radius: 4px; margin-bottom: 0.9rem;
            }
            .room-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 0.9rem; }
            .room-card {
                border: 1px solid var(--border); border-radius: 8px; padding: 1rem; background: var(--white);
            }
            .room-card h4 { color: var(--maroon-dark); }
            .room-type { font-size: 0.8rem; color: var(--text-muted); }

            .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
            @media (max-width: 900px) {
                .two-col { grid-template-columns: 1fr; }
                .calendar-grid { grid-template-columns: repeat(2, 1fr); }
                .calendar-weekdays { display: none; }
            }
            .card { border: 1px solid var(--border); border-radius: 8px; padding: 1.25rem; background: var(--white); }
            .card h2 { color: var(--maroon); font-size: 1.15rem; margin-bottom: 0.25rem; }
            .request-item {
                border: 1px solid var(--border); border-left: 4px solid var(--maroon);
                border-radius: 6px; padding: 0.85rem; margin-bottom: 0.75rem; background: var(--off-white);
            }
            .table-wrapper { overflow-x: auto; }
            .data-table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
            .data-table th { background: var(--maroon); color: var(--white); text-align: left; padding: 0.75rem; }
            .data-table td { padding: 0.75rem; border-bottom: 1px solid var(--border); vertical-align: top; }

            .modal-overlay {
                position: fixed; inset: 0; background: rgba(35,25,27,0.55);
                display: flex; justify-content: center; align-items: center; z-index: 1000; padding: 1rem;
            }
            .modal-box {
                background: var(--white); width: 100%; max-width: 560px; border-radius: 10px;
                border-top: 5px solid var(--maroon); padding: 1.5rem; max-height: 90vh; overflow-y: auto;
            }
            .modal-header {
                display: flex; justify-content: space-between; align-items: center;
                margin-bottom: 1rem; border-bottom: 1px solid var(--border); padding-bottom: 0.5rem;
            }
            .close-btn { background: none; border: none; font-size: 1.6rem; cursor: pointer; color: var(--maroon); }
            .toast {
                position: fixed; bottom: 1.5rem; right: 1.5rem; background: var(--maroon-dark);
                color: var(--white); padding: 0.85rem 1.3rem; border-radius: 8px;
                box-shadow: 0 6px 20px rgba(0,0,0,0.25); z-index: 2000; font-weight: 600;
            }
        `;
        document.head.appendChild(styleEl);
    }

    function buildInterface() {
        document.body.innerHTML = `
            <header class="navbar">
                <div class="brand">
                    <span class="brand-badge">CAMPUS</span>
                    <h1>Room Scheduling & Availability System</h1>
                </div>
                <div id="navUserArea" class="nav-user hidden">
                    <span id="userRoleBadge" class="role-pill"></span>
                    <span id="userDisplayName"></span>
                    <button id="changePasswordBtn" class="btn btn-outline-light">Change Password</button>
                    <button id="logoutBtn" class="btn btn-outline-light">Logout</button>
                </div>
            </header>

            <div id="toast" class="toast hidden"></div>

            <main id="authSection" class="auth-container">
                <div class="auth-card">
                    <div class="auth-tabs">
                        <button class="auth-tab active" data-tab="login">Sign In</button>
                        <button class="auth-tab" data-tab="register">Register Account</button>
                    </div>

                    <form id="loginForm" class="auth-form">
                        <h2>Welcome Back</h2>
                        <p class="subtitle">Access room availability, schedules, and reservations.</p>
                        <label>Email Address
                            <input type="email" id="loginEmail" required placeholder="name@school.edu" />
                        </label>
                        <label>Password
                            <span class="password-wrap"><input type="password" id="loginPassword" required placeholder="••••••••" /><button type="button" class="toggle-password" aria-label="Show password" aria-pressed="false"></button></span>
                        </label>
                        <p class="auth-link-row right"><button type="button" id="forgotLink" class="link-btn">Forgot password?</button></p>
                        <button type="submit" class="btn btn-maroon full-width">Login to System</button>
                    </form>

                    <form id="registerForm" class="auth-form hidden">
                        <h2>Create Account</h2>
                        <p class="subtitle">Choose from Student, Faculty, or Guard.</p>
                        <label>Account Role
                            <select id="regRole" required>
                                <option value="student">Student (View & Request Rooms)</option>
                                <option value="faculty">Faculty / Admin (Manage & Approve)</option>
                                <option value="guard">Guard / Admin (Monitor & Approve)</option>
                            </select>
                        </label>
                        <label>Full Name
                            <input type="text" id="regFullname" required placeholder="Juan Dela Cruz" />
                        </label>
                        <label>Email Address
                            <input type="email" id="regEmail" required placeholder="name@school.edu" />
                        </label>
                        <div id="studentRegFields">
                            <label>Student Number
                                <input type="text" id="regStudentNumber" required inputmode="numeric" pattern="[0-9]+" maxlength="20" autocomplete="off" placeholder="Numbers only, e.g. 2024001234" />
                            </label>
                            <div class="grid-3">
                                <label>Program <select id="regProgram">${programOptions("")}</select></label>
                                <label>Year Level
                                    <select id="regYear">
                                        <option value="1st Year">1st Year</option>
                                        <option value="2nd Year">2nd Year</option>
                                        <option value="3rd Year">3rd Year</option>
                                        <option value="4th Year">4th Year</option>
                                    </select>
                                </label>
                                <label>Section <input type="text" id="regSection" placeholder="3A" /></label>
                            </div>
                        </div>
                        <div id="staffRegFields" class="hidden">
                            <label>Faculty / Guard Authorization Key
                                <span class="password-wrap"><input type="password" id="regStaffKey" placeholder="Enter Staff Registration Key" /><button type="button" class="toggle-password" aria-label="Show password" aria-pressed="false"></button></span>
                            </label>
                        </div>
                        <label>Password (min. 8 characters)
                            <span class="password-wrap"><input type="password" id="regPassword" required minlength="8" /><button type="button" class="toggle-password" aria-label="Show password" aria-pressed="false"></button></span>
                        </label>
                        <button type="submit" class="btn btn-maroon full-width">Create Account</button>
                    </form>

                    <form id="forgotForm" class="auth-form hidden">
                        <h2>Forgot Password</h2>
                        <p class="subtitle">Enter your account email and we will send you a link to reset your password.</p>
                        <label>Email Address
                            <input type="email" id="forgotEmail" required placeholder="name@school.edu" />
                        </label>
                        <button type="submit" class="btn btn-maroon full-width">Send Reset Link</button>
                        <p class="auth-link-row"><button type="button" class="link-btn" data-back="login">Back to Sign In</button></p>
                    </form>

                    <form id="resetForm" class="auth-form hidden">
                        <h2>Set a New Password</h2>
                        <p class="subtitle">Choose a new password for your account.</p>
                        <label>New Password (min. 8 characters)
                            ${passwordField("resetNewPassword", 'required minlength="8" autocomplete="new-password"')}
                        </label>
                        <label>Confirm New Password
                            ${passwordField("resetConfirmPassword", 'required minlength="8" autocomplete="new-password"')}
                        </label>
                        <button type="submit" class="btn btn-maroon full-width">Reset Password</button>
                        <p class="auth-link-row"><button type="button" class="link-btn" data-back="login">Back to Sign In</button></p>
                    </form>
                </div>
            </main>

            <main id="dashboardSection" class="dashboard hidden">
                <div class="dash-nav">
                    <button class="dash-tab active" data-view="calendarView">Monthly Room Calendar</button>
                    <button class="dash-tab" data-view="roomsView">Floor & Room Directory (16 Rooms)</button>
                    <button id="tabStudentReq" class="dash-tab hidden" data-view="requestView">Request a Room</button>
                    <button id="tabAdminPanel" class="dash-tab hidden" data-view="adminView">Manage & Approve Requests</button>
                </div>

                <section id="calendarView" class="view-panel">
                    <div class="panel-header">
                        <div>
                            <h2>Full Month Schedule Ahead</h2>
                            <p class="subtitle">Click any date to inspect available rooms, sections, and time slots.</p>
                        </div>
                        <div class="calendar-controls">
                            <select id="filterFloor">
                                <option value="all">All Floors (1st - 3rd)</option>
                                <option value="1">1st Floor (ComLab, AVR 1-2, 102-104)</option>
                                <option value="2">2nd Floor (AVR 1-2, 201-204)</option>
                                <option value="3">3rd Floor (301-304)</option>
                            </select>
                            <select id="filterRoom"><option value="all">All Rooms</option></select>
                            <div class="month-switcher">
                                <button id="prevMonthBtn" class="btn btn-outline">Prev</button>
                                <strong id="currentMonthLabel"></strong>
                                <button id="nextMonthBtn" class="btn btn-outline">Next</button>
                            </div>
                        </div>
                    </div>
                    <div class="legend">
                        <span class="tag tag-available">Rooms Available</span>
                        <span class="tag tag-approved">Approved / Occupied</span>
                        <span class="tag tag-pending">Pending Approval</span>
                    </div>
                    <div class="calendar-weekdays">
                        <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
                    </div>
                    <div id="calendarGrid" class="calendar-grid"></div>
                </section>

                <section id="roomsView" class="view-panel hidden">
                    <div class="panel-header">
                        <div>
                            <h2>School Rooms & Live Status</h2>
                            <p class="subtitle">Select a date to view room availability across all 3 floors.</p>
                        </div>
                        <div>
                            <label>Check Date: <input type="date" id="roomDirectoryDate" /></label>
                        </div>
                    </div>
                    <div id="floorsContainer"></div>
                </section>

                <section id="requestView" class="view-panel hidden">
                    <div class="two-col">
                        <div class="card">
                            <h2>Submit Room Reservation Request</h2>
                            <p class="subtitle">Students can request available rooms. Faculty or Guard will approve it.</p>
                            <form id="reservationForm">
                                <label>Student Full Name <input type="text" id="reqStudentName" required /></label>
                                <div class="grid-3">
                                    <label>Program <select id="reqProgram" required>${programOptions("")}</select></label>
                                    <label>Year Level
                                        <select id="reqYear" required>
                                            <option value="1st Year">1st Year</option>
                                            <option value="2nd Year">2nd Year</option>
                                            <option value="3rd Year">3rd Year</option>
                                            <option value="4th Year">4th Year</option>
                                        </select>
                                    </label>
                                    <label>Section <input type="text" id="reqSection" required placeholder="3A" /></label>
                                </div>
                                <label>Select Room <select id="reqRoomId" required></select></label>
                                <div class="grid-2">
                                    <label>Adviser / Teacher <input type="text" id="reqAdviser" required /></label>
                                    <label>Subject <input type="text" id="reqSubject" required /></label>
                                </div>
                                <div class="grid-3">
                                    <label>Date <input type="date" id="reqDate" required /></label>
                                    <label>Start Time <input type="time" id="reqStart" required /></label>
                                    <label>End Time <input type="time" id="reqEnd" required /></label>
                                </div>
                                <button type="submit" class="btn btn-maroon full-width">Submit Room Request</button>
                            </form>
                        </div>
                        <div class="card">
                            <h2>My Submitted Requests</h2>
                            <p class="subtitle">Check approval status from Faculty or Guard.</p>
                            <div id="myRequestsList"></div>
                        </div>
                    </div>
                </section>

                <section id="adminView" class="view-panel hidden">
                    <div class="panel-header">
                        <div>
                            <h2>Faculty & Guard Room Management</h2>
                            <p class="subtitle">Approve/reject student requests or directly add/edit room schedules.</p>
                        </div>
                        <button id="openDirectBookBtn" class="btn btn-maroon">+ Add / Assign Room Schedule</button>
                    </div>
                    <div class="table-wrapper">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>Date & Time</th>
                                    <th>Room (Floor)</th>
                                    <th>Student / Section</th>
                                    <th>Program & Year</th>
                                    <th>Subject & Adviser</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody id="adminRequestsTable"></tbody>
                        </table>
                    </div>
                </section>
            </main>

            <div id="modalOverlay" class="modal-overlay hidden">
                <div class="modal-box">
                    <div class="modal-header">
                        <h3 id="modalTitle">Schedule Details</h3>
                        <button id="closeModalBtn" class="close-btn">&times;</button>
                    </div>
                    <div id="modalBody"></div>
                </div>
            </div>
        `;
    }

    function showToast(msg) {
        const toast = document.getElementById("toast");
        toast.textContent = msg;
        toast.classList.remove("hidden");
        setTimeout(function () {
            toast.classList.add("hidden");
        }, 3500);
    }

    async function apiRequest(url, method, bodyObj) {
        const options = {
            method: method || "GET",
            headers: { "Content-Type": "application/json" }
        };

        if (bodyObj) {
            options.body = JSON.stringify(bodyObj);
        }

        const response = await fetch(url, options);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Request failed");
        }

        return data;
    }

    const EYE_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    const EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';

    function setupPasswordToggles(root) {
        const buttons = (root || document).querySelectorAll(".toggle-password");
        let i = 0;
        while (i < buttons.length) {
            const btn = buttons[i];
            if (btn.dataset.bound === "1") {
                i = i + 1;
                continue;
            }
            btn.dataset.bound = "1";
            const input = btn.parentElement.querySelector("input");
            btn.innerHTML = EYE_OPEN;
            btn.addEventListener("click", function () {
                const showing = input.type === "text";
                input.type = showing ? "password" : "text";
                btn.innerHTML = showing ? EYE_OPEN : EYE_OFF;
                btn.setAttribute("aria-label", showing ? "Show password" : "Hide password");
                btn.setAttribute("aria-pressed", showing ? "false" : "true");
            });
            i = i + 1;
        }
    }

    function showAuthForm(name) {
        const formIds = {
            login: "loginForm",
            register: "registerForm",
            forgot: "forgotForm",
            reset: "resetForm"
        };

        Object.keys(formIds).forEach(function (key) {
            document.getElementById(formIds[key]).classList.toggle("hidden", key !== name);
        });

        const allTabs = document.querySelectorAll(".auth-tab");
        let i = 0;
        while (i < allTabs.length) {
            allTabs[i].classList.toggle("active", allTabs[i].dataset.tab === name);
            i = i + 1;
        }
    }

    function handleAuthTabClick(tab) {
        showAuthForm(tab.dataset.tab);
    }

    function handleRoleChange(event) {
        const isStudent = event.target.value === "student";
        document.getElementById("studentRegFields").classList.toggle("hidden", !isStudent);
        document.getElementById("staffRegFields").classList.toggle("hidden", isStudent);
        document.getElementById("regStudentNumber").required = isStudent;
    }

    async function handleLoginSubmit(event) {
        event.preventDefault();
        try {
            const data = await apiRequest("/api/login", "POST", {
                email: document.getElementById("loginEmail").value,
                password: document.getElementById("loginPassword").value
            });
            currentUser = data.user;
            showToast("Welcome, " + currentUser.fullname + "!");
            await loadDashboard();
        } catch (err) {
            showToast(err.message);
        }
    }

    async function handleRegisterSubmit(event) {
        event.preventDefault();
        try {
            await apiRequest("/api/register", "POST", {
                role: document.getElementById("regRole").value,
                fullname: document.getElementById("regFullname").value,
                email: document.getElementById("regEmail").value,
                password: document.getElementById("regPassword").value,
                student_number: document.getElementById("regStudentNumber").value,
                program: document.getElementById("regProgram").value,
                year_level: document.getElementById("regYear").value,
                section: document.getElementById("regSection").value,
                staffKey: document.getElementById("regStaffKey").value
            });
            showToast("Account created! Please sign in.");
            document.querySelector('.auth-tab[data-tab="login"]').click();
        } catch (err) {
            showToast(err.message);
        }
    }

    async function handleForgotSubmit(event) {
        event.preventDefault();
        try {
            const data = await apiRequest("/api/forgot-password", "POST", {
                email: document.getElementById("forgotEmail").value
            });
            showToast(data.message);
            document.getElementById("forgotForm").reset();
            showAuthForm("login");
        } catch (err) {
            showToast(err.message);
        }
    }

    async function handleResetSubmit(event) {
        event.preventDefault();
        const newPassword = document.getElementById("resetNewPassword").value;
        const confirmPassword = document.getElementById("resetConfirmPassword").value;

        if (newPassword !== confirmPassword) {
            showToast("Passwords do not match.");
            return;
        }

        try {
            const data = await apiRequest("/api/reset-password", "POST", {
                token: resetToken,
                password: newPassword
            });
            resetToken = null;
            window.history.replaceState(null, "", window.location.pathname);
            document.getElementById("resetForm").reset();
            showAuthForm("login");
            showToast(data.message);
        } catch (err) {
            showToast(err.message);
        }
    }

    function openChangePasswordModal() {
        const html = `
            <form id="changePasswordForm">
                <label>Current Password
                    ${passwordField("cpCurrent", 'required autocomplete="current-password"')}
                </label>
                <label>New Password (min. 8 characters)
                    ${passwordField("cpNew", 'required minlength="8" autocomplete="new-password"')}
                </label>
                <label>Confirm New Password
                    ${passwordField("cpConfirm", 'required minlength="8" autocomplete="new-password"')}
                </label>
                <button type="submit" class="btn btn-maroon full-width">Update Password</button>
            </form>
        `;

        openModal("Change Password", html);
        setupPasswordToggles(document.getElementById("modalBody"));

        document.getElementById("changePasswordForm").addEventListener("submit", async function (event) {
            event.preventDefault();
            const newPassword = document.getElementById("cpNew").value;

            if (newPassword !== document.getElementById("cpConfirm").value) {
                showToast("New passwords do not match.");
                return;
            }

            try {
                const data = await apiRequest("/api/change-password", "POST", {
                    current_password: document.getElementById("cpCurrent").value,
                    new_password: newPassword
                });
                closeModal();
                showToast(data.message);
            } catch (err) {
                showToast(err.message);
            }
        });
    }

    async function handleLogoutClick() {
        await apiRequest("/api/logout", "POST", null);
        currentUser = null;
        document.getElementById("dashboardSection").classList.add("hidden");
        document.getElementById("navUserArea").classList.add("hidden");
        document.getElementById("authSection").classList.remove("hidden");
        showToast("Logged out.");
    }

    function handleDashTabClick(btn) {
        const allButtons = document.querySelectorAll(".dash-tab");
        let i = 0;
        while (i < allButtons.length) {
            allButtons[i].classList.remove("active");
            i = i + 1;
        }
        btn.classList.add("active");

        const allPanels = document.querySelectorAll(".view-panel");
        let j = 0;
        while (j < allPanels.length) {
            allPanels[j].classList.add("hidden");
            j = j + 1;
        }
        document.getElementById(btn.dataset.view).classList.remove("hidden");
    }

    function goPreviousMonth() {
        currentMonth = currentMonth - 1;
        if (currentMonth < 0) {
            currentMonth = 11;
            currentYear = currentYear - 1;
        }
        loadMonthSchedule();
    }

    function goNextMonth() {
        currentMonth = currentMonth + 1;
        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear = currentYear + 1;
        }
        loadMonthSchedule();
    }

    async function handleReservationSubmit(event) {
        event.preventDefault();
        try {
            const data = await apiRequest("/api/reservations", "POST", {
                student_name: document.getElementById("reqStudentName").value,
                program: document.getElementById("reqProgram").value,
                year_level: document.getElementById("reqYear").value,
                section: document.getElementById("reqSection").value,
                room_id: document.getElementById("reqRoomId").value,
                adviser: document.getElementById("reqAdviser").value,
                subject: document.getElementById("reqSubject").value,
                reservation_date: document.getElementById("reqDate").value,
                start_time: document.getElementById("reqStart").value,
                end_time: document.getElementById("reqEnd").value
            });
            showToast(data.message);
            event.target.reset();
            document.getElementById("reqStudentName").value = currentUser.fullname;
            await loadMyRequests();
            await loadMonthSchedule();
        } catch (err) {
            showToast(err.message);
        }
    }

    async function loadDashboard() {
        document.getElementById("authSection").classList.add("hidden");
        document.getElementById("dashboardSection").classList.remove("hidden");
        document.getElementById("navUserArea").classList.remove("hidden");

        document.getElementById("userRoleBadge").textContent = currentUser.role;
        document.getElementById("userDisplayName").textContent = currentUser.fullname;

        const isStudent = currentUser.role === "student";
        const isStaff = currentUser.role === "faculty" || currentUser.role === "guard";

        document.getElementById("tabStudentReq").classList.toggle("hidden", !isStudent);
        document.getElementById("tabAdminPanel").classList.toggle("hidden", !isStaff);

        if (isStudent) {
            document.getElementById("reqStudentName").value = currentUser.fullname || "";
            document.getElementById("reqProgram").value = currentUser.program || "";
            document.getElementById("reqSection").value = currentUser.section || "";
            if (currentUser.year_level) {
                document.getElementById("reqYear").value = currentUser.year_level;
            }
            document.getElementById("reqDate").value = todayStr;
        }

        document.getElementById("roomDirectoryDate").value = todayStr;

        await fetchRooms();
        await loadMonthSchedule();

        if (isStudent) {
            await loadMyRequests();
        }
        if (isStaff) {
            await loadAdminRequests();
        }
    }

    async function fetchRooms() {
        const data = await apiRequest("/api/rooms", "GET", null);
        allRooms = data.rooms;

        let optionsHtml = "";
        let i = 0;
        while (i < allRooms.length) {
            const r = allRooms[i];
            optionsHtml = optionsHtml + `<option value="${r.id}">Floor ${r.floor} — ${r.room_name} (${r.room_type})</option>`;
            i = i + 1;
        }
        document.getElementById("reqRoomId").innerHTML = optionsHtml;
        populateRoomFilter();
    }

    function populateRoomFilter() {
        const floorVal = document.getElementById("filterFloor").value;
        const filtered = [];
        let i = 0;
        while (i < allRooms.length) {
            if (floorVal === "all" || String(allRooms[i].floor) === floorVal) {
                filtered.push(allRooms[i]);
            }
            i = i + 1;
        }

        let html = `<option value="all">All Rooms (${filtered.length})</option>`;
        let j = 0;
        while (j < filtered.length) {
            const r = filtered[j];
            html = html + `<option value="${r.id}">F${r.floor} - ${r.room_name}</option>`;
            j = j + 1;
        }
        document.getElementById("filterRoom").innerHTML = html;
    }

    async function loadMonthSchedule() {
        const monthStr = currentYear + "-" + String(currentMonth + 1).padStart(2, "0");
        document.getElementById("currentMonthLabel").textContent =
            new Date(currentYear, currentMonth, 1).toLocaleString("default", {
                month: "long",
                year: "numeric"
            });

        const data = await apiRequest("/api/schedule?month=" + monthStr, "GET", null);
        monthSchedules = data.schedules;
        renderCalendar();
        renderFloorDirectory();
    }

    function renderCalendar() {
        const grid = document.getElementById("calendarGrid");
        grid.innerHTML = "";

        const floorFilter = document.getElementById("filterFloor").value;
        const roomFilter = document.getElementById("filterRoom").value;

        const matchingRooms = [];
        let rIdx = 0;
        while (rIdx < allRooms.length) {
            const r = allRooms[rIdx];
            const floorOk = floorFilter === "all" || String(r.floor) === floorFilter;
            const roomOk = roomFilter === "all" || String(r.id) === roomFilter;
            if (floorOk && roomOk) {
                matchingRooms.push(r);
            }
            rIdx = rIdx + 1;
        }

        const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

        let emptyCount = 0;
        while (emptyCount < firstDayIndex) {
            const empty = document.createElement("div");
            empty.className = "cal-day empty";
            grid.appendChild(empty);
            emptyCount = emptyCount + 1;
        }

        let day = 1;
        while (day <= daysInMonth) {
            const dateStr =
                currentYear + "-" +
                String(currentMonth + 1).padStart(2, "0") + "-" +
                String(day).padStart(2, "0");

            const dayEvents = [];
            const approvedIds = new Set();

            let sIdx = 0;
            while (sIdx < monthSchedules.length) {
                const s = monthSchedules[sIdx];
                const dateOk = s.reservation_date === dateStr;
                const floorOk = floorFilter === "all" || String(s.floor) === floorFilter;
                const roomOk = roomFilter === "all" || String(s.room_id) === roomFilter;

                if (dateOk && floorOk && roomOk) {
                    dayEvents.push(s);
                    if (s.status === "Approved") {
                        approvedIds.add(s.room_id);
                    }
                }
                sIdx = sIdx + 1;
            }

            const freeCount = Math.max(0, matchingRooms.length - approvedIds.size);

            const cell = document.createElement("div");
            cell.className = "cal-day" + (dateStr === todayStr ? " today" : "");
            cell.innerHTML = `
                <div class="cal-day-header">
                    <span class="day-num">${day}</span>
                    <span class="avail-pill">${freeCount}/${matchingRooms.length} Free</span>
                </div>
            `;

            const maxPreview = Math.min(3, dayEvents.length);
            let eIdx = 0;
            while (eIdx < maxPreview) {
                const ev = dayEvents[eIdx];
                const tag = document.createElement("div");
                tag.className = "cal-event" + (ev.status === "Pending" ? " pending" : "");
                tag.textContent = `${ev.start_time} ${ev.room_name} (${ev.program} ${ev.section})`;
                cell.appendChild(tag);
                eIdx = eIdx + 1;
            }

            if (dayEvents.length > 3) {
                const more = document.createElement("small");
                more.style.color = "var(--maroon)";
                more.style.fontWeight = "700";
                more.textContent = `+${dayEvents.length - 3} more...`;
                cell.appendChild(more);
            }

            cell.addEventListener("click", function () {
                openDayDetailsModal(dateStr, dayEvents, matchingRooms);
            });

            grid.appendChild(cell);
            day = day + 1;
        }
    }

    function openDayDetailsModal(dateStr, events, matchingRooms) {
        const approvedIds = new Set();
        let i = 0;
        while (i < events.length) {
            if (events[i].status === "Approved") {
                approvedIds.add(events[i].room_id);
            }
            i = i + 1;
        }

        const availableRooms = [];
        let rIdx = 0;
        while (rIdx < matchingRooms.length) {
            if (!approvedIds.has(matchingRooms[rIdx].id)) {
                availableRooms.push(matchingRooms[rIdx]);
            }
            rIdx = rIdx + 1;
        }

        let availHtml = "";
        let aIdx = 0;
        while (aIdx < availableRooms.length) {
            const ar = availableRooms[aIdx];
            availHtml = availHtml + `<span class="tag tag-available">F${ar.floor} - ${ar.room_name}</span>`;
            aIdx = aIdx + 1;
        }
        if (!availHtml) {
            availHtml = "<small>No completely free rooms.</small>";
        }

        let eventsHtml = "";
        if (events.length === 0) {
            eventsHtml = `<p class="subtitle">All rooms are open for this date.</p>`;
        } else {
            let eIdx = 0;
            while (eIdx < events.length) {
                const ev = events[eIdx];
                const badgeClass = ev.status === "Approved" ? "tag-approved" : "tag-pending";
                eventsHtml = eventsHtml + `
                    <div class="request-item">
                        <div style="display:flex;justify-content:space-between;">
                            <strong>Floor ${ev.floor} — ${ev.room_name}</strong>
                            <span class="tag ${badgeClass}">${ev.status}</span>
                        </div>
                        <div><strong>Time:</strong> ${ev.start_time} – ${ev.end_time}</div>
                        <div><strong>Section:</strong> ${ev.program} ${ev.year_level} - ${ev.section}</div>
                        <div><strong>Subject:</strong> ${ev.subject} | <strong>Adviser:</strong> ${ev.adviser}</div>
                    </div>
                `;
                eIdx = eIdx + 1;
            }
        }

        let html = `
            <p style="margin-bottom:0.8rem;"><strong>Date:</strong> ${dateStr}</p>
            <h4 style="color:var(--green);margin-bottom:0.4rem;">Available Rooms (${availableRooms.length})</h4>
            <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:1rem;">${availHtml}</div>
            <h4 style="color:var(--maroon);margin-bottom:0.5rem;">Scheduled / Requested Slots (${events.length})</h4>
            ${eventsHtml}
        `;

        if (currentUser.role === "student") {
            html = html + `<button id="modalJumpBtn" class="btn btn-maroon full-width">Request a Room on This Date</button>`;
        }

        openModal("Room Schedule — " + dateStr, html);

        const jumpBtn = document.getElementById("modalJumpBtn");
        if (jumpBtn) {
            jumpBtn.addEventListener("click", function () {
                closeModal();
                document.getElementById("reqDate").value = dateStr;
                document.getElementById("tabStudentReq").click();
            });
        }
    }

    function renderFloorDirectory() {
        const selectedDate = document.getElementById("roomDirectoryDate").value || todayStr;
        const container = document.getElementById("floorsContainer");
        container.innerHTML = "";

        const floors = [1, 2, 3];
        let fIdx = 0;
        while (fIdx < floors.length) {
            const floor = floors[fIdx];
            const floorRooms = [];
            let rIdx = 0;
            while (rIdx < allRooms.length) {
                if (allRooms[rIdx].floor === floor) {
                    floorRooms.push(allRooms[rIdx]);
                }
                rIdx = rIdx + 1;
            }

            const section = document.createElement("div");
            section.className = "floor-section";
            section.innerHTML = `<h3 class="floor-title">Floor ${floor} (${floorRooms.length} Rooms)</h3>`;

            const grid = document.createElement("div");
            grid.className = "room-cards";

            let cIdx = 0;
            while (cIdx < floorRooms.length) {
                const room = floorRooms[cIdx];
                const bookings = [];
                let sIdx = 0;
                while (sIdx < monthSchedules.length) {
                    const s = monthSchedules[sIdx];
                    if (s.room_id === room.id && s.reservation_date === selectedDate && s.status === "Approved") {
                        bookings.push(s);
                    }
                    sIdx = sIdx + 1;
                }

                let badge = `<span class="tag tag-available">Available All Day</span>`;
                if (bookings.length > 0) {
                    badge = `<span class="tag tag-approved">${bookings.length} Slot(s) Booked</span>`;
                }

                let details = "";
                let bIdx = 0;
                while (bIdx < bookings.length) {
                    const b = bookings[bIdx];
                    details = details + `<div style="font-size:0.78rem;color:var(--maroon-dark);">• ${b.start_time}-${b.end_time}: ${b.program} ${b.section} (${b.subject})</div>`;
                    bIdx = bIdx + 1;
                }

                const card = document.createElement("div");
                card.className = "room-card";
                card.innerHTML = `
                    <div style="display:flex;justify-content:space-between;align-items:start;">
                        <h4>${room.room_name}</h4>
                        ${badge}
                    </div>
                    <div class="room-type">${room.room_type}</div>
                    <div style="margin-top:0.5rem;">${details}</div>
                `;
                grid.appendChild(card);
                cIdx = cIdx + 1;
            }

            section.appendChild(grid);
            container.appendChild(section);
            fIdx = fIdx + 1;
        }
    }

    async function loadMyRequests() {
        const data = await apiRequest("/api/reservations/my", "GET", null);
        const list = document.getElementById("myRequestsList");

        if (data.reservations.length === 0) {
            list.innerHTML = `<p class="subtitle">You have not submitted any room requests yet.</p>`;
            return;
        }

        let html = "";
        let i = 0;
        while (i < data.reservations.length) {
            const r = data.reservations[i];
            const statusClass = "tag-" + String(r.status || "pending").toLowerCase();
            html = html + `
                <div class="request-item">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <strong>Floor ${r.floor} — ${r.room_name}</strong>
                        <span class="tag ${statusClass}">${r.status}</span>
                    </div>
                    <div style="font-size:0.85rem;margin-top:0.3rem;">
                        <strong>Date:</strong> ${r.reservation_date} (${r.start_time} – ${r.end_time})<br/>
                        <strong>Subject:</strong> ${r.subject} | <strong>Adviser:</strong> ${r.adviser}
                    </div>
                </div>
            `;
            i = i + 1;
        }
        list.innerHTML = html;
    }

    async function loadAdminRequests() {
        const data = await apiRequest("/api/reservations/requests", "GET", null);
        allAdminRequests = data.reservations;
        const tbody = document.getElementById("adminRequestsTable");

        if (allAdminRequests.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;">No room requests or schedules found.</td></tr>`;
            return;
        }

        let html = "";
        let i = 0;
        while (i < allAdminRequests.length) {
            const r = allAdminRequests[i];
            const statusClass = "tag-" + String(r.status || "pending").toLowerCase();
            let reviewButtons = "";
            if (r.status === "Pending") {
                reviewButtons = `
                    <button class="btn btn-sm btn-approve" data-action="approve" data-id="${r.id}">Approve</button>
                    <button class="btn btn-sm btn-reject" data-action="reject" data-id="${r.id}">Reject</button>
                `;
            }

            html = html + `
                <tr>
                    <td><strong>${r.reservation_date}</strong><br/><small>${r.start_time} – ${r.end_time}</small></td>
                    <td><strong>${r.room_name}</strong><br/><small>Floor ${r.floor}</small></td>
                    <td>${r.student_name}<br/><small>Sec: ${r.section}</small></td>
                    <td>${r.program}<br/><small>${r.year_level}</small></td>
                    <td><strong>${r.subject}</strong><br/><small>Adviser: ${r.adviser}</small></td>
                    <td><span class="tag ${statusClass}">${r.status}</span></td>
                    <td>
                        <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
                            ${reviewButtons}
                            <button class="btn btn-sm btn-outline" data-action="edit" data-id="${r.id}">Edit</button>
                            <button class="btn btn-sm btn-reject" data-action="delete" data-id="${r.id}">Delete</button>
                        </div>
                    </td>
                </tr>
            `;
            i = i + 1;
        }

        tbody.innerHTML = html;

        const actionButtons = tbody.querySelectorAll("button[data-action]");
        let bIdx = 0;
        while (bIdx < actionButtons.length) {
            const btn = actionButtons[bIdx];
            btn.addEventListener("click", async function () {
                const id = Number(btn.dataset.id);
                const action = btn.dataset.action;
                try {
                    if (action === "approve" || action === "reject") {
                        const status = action === "approve" ? "Approved" : "Rejected";
                        const res = await apiRequest("/api/reservations/" + id + "/review", "PATCH", {
                            status: status
                        });
                        showToast(res.message);
                        await loadAdminRequests();
                        await loadMonthSchedule();
                    } else if (action === "edit") {
                        openEditModal(id);
                    } else if (action === "delete") {
                        if (!confirm("Delete this room schedule?")) {
                            return;
                        }
                        const res = await apiRequest("/api/reservations/" + id, "DELETE", null);
                        showToast(res.message);
                        await loadAdminRequests();
                        await loadMonthSchedule();
                    }
                } catch (err) {
                    showToast(err.message);
                }
            });
            bIdx = bIdx + 1;
        }
    }

    function openEditModal(id) {
        let item = null;
        if (id) {
            let i = 0;
            while (i < allAdminRequests.length) {
                if (allAdminRequests[i].id === id) {
                    item = allAdminRequests[i];
                    break;
                }
                i = i + 1;
            }
        }

        let roomOptions = "";
        let rIdx = 0;
        while (rIdx < allRooms.length) {
            const r = allRooms[rIdx];
            const selected = item && item.room_id === r.id ? "selected" : "";
            roomOptions = roomOptions + `<option value="${r.id}" ${selected}>Floor ${r.floor} - ${r.room_name}</option>`;
            rIdx = rIdx + 1;
        }

        const nameVal = item ? item.student_name : currentUser.fullname;
        const programVal = item ? item.program : "FACULTY";
        const yearVal = item ? item.year_level : "N/A";
        const sectionVal = item ? item.section : "ALL";
        const adviserVal = item ? item.adviser : currentUser.fullname;
        const subjectVal = item ? item.subject : "";
        const dateVal = item ? item.reservation_date : todayStr;
        const startVal = item ? item.start_time : "08:00";
        const endVal = item ? item.end_time : "10:00";
        const statusVal = item ? item.status : "Approved";
        const submitLabel = item ? "Save Changes" : "Create Approved Schedule";

        const html = `
            <form id="staffEditForm">
                <label>Room <select id="editRoomId" required>${roomOptions}</select></label>
                <div class="grid-2">
                    <label>Student / Faculty Name <input type="text" id="editName" required value="${nameVal}" /></label>
                    <label>Status
                        <select id="editStatus">
                            <option value="Approved" ${statusVal === "Approved" ? "selected" : ""}>Approved</option>
                            <option value="Pending" ${statusVal === "Pending" ? "selected" : ""}>Pending</option>
                            <option value="Rejected" ${statusVal === "Rejected" ? "selected" : ""}>Rejected</option>
                        </select>
                    </label>
                </div>
                <div class="grid-3">
                    <label>Program <select id="editProgram" required>${programOptions(programVal, ["FACULTY"])}</select></label>
                    <label>Year Level <input type="text" id="editYear" required value="${yearVal}" /></label>
                    <label>Section <input type="text" id="editSection" required value="${sectionVal}" /></label>
                </div>
                <div class="grid-2">
                    <label>Adviser / Instructor <input type="text" id="editAdviser" required value="${adviserVal}" /></label>
                    <label>Subject / Purpose <input type="text" id="editSubject" required value="${subjectVal}" /></label>
                </div>
                <div class="grid-3">
                    <label>Date <input type="date" id="editDate" required value="${dateVal}" /></label>
                    <label>Start Time <input type="time" id="editStart" required value="${startVal}" /></label>
                    <label>End Time <input type="time" id="editEnd" required value="${endVal}" /></label>
                </div>
                <button type="submit" class="btn btn-maroon full-width">${submitLabel}</button>
            </form>
        `;

        openModal(item ? "Edit Room Schedule" : "Assign / Book Room Schedule", html);

        document.getElementById("staffEditForm").addEventListener("submit", async function (event) {
            event.preventDefault();
            const payload = {
                room_id: document.getElementById("editRoomId").value,
                student_name: document.getElementById("editName").value,
                status: document.getElementById("editStatus").value,
                program: document.getElementById("editProgram").value,
                year_level: document.getElementById("editYear").value,
                section: document.getElementById("editSection").value,
                adviser: document.getElementById("editAdviser").value,
                subject: document.getElementById("editSubject").value,
                reservation_date: document.getElementById("editDate").value,
                start_time: document.getElementById("editStart").value,
                end_time: document.getElementById("editEnd").value
            };

            try {
                if (item) {
                    await apiRequest("/api/reservations/" + item.id, "PUT", payload);
                    showToast("Schedule updated!");
                } else {
                    await apiRequest("/api/reservations", "POST", payload);
                    showToast("Room schedule added!");
                }
                closeModal();
                await loadAdminRequests();
                await loadMonthSchedule();
            } catch (err) {
                showToast(err.message);
            }
        });
    }

    function openModal(title, htmlContent) {
        document.getElementById("modalTitle").textContent = title;
        document.getElementById("modalBody").innerHTML = htmlContent;
        document.getElementById("modalOverlay").classList.remove("hidden");
    }

    function closeModal() {
        document.getElementById("modalOverlay").classList.add("hidden");
    }

    function bindEvents() {
        const authTabs = document.querySelectorAll(".auth-tab");
        let i = 0;
        while (i < authTabs.length) {
            const tab = authTabs[i];
            tab.addEventListener("click", function () {
                handleAuthTabClick(tab);
            });
            i = i + 1;
        }

        document.getElementById("regRole").addEventListener("change", handleRoleChange);
        setupPasswordToggles();
        document.getElementById("loginForm").addEventListener("submit", handleLoginSubmit);
        document.getElementById("registerForm").addEventListener("submit", handleRegisterSubmit);
        document.getElementById("logoutBtn").addEventListener("click", handleLogoutClick);
        document.getElementById("changePasswordBtn").addEventListener("click", openChangePasswordModal);
        document.getElementById("forgotForm").addEventListener("submit", handleForgotSubmit);
        document.getElementById("resetForm").addEventListener("submit", handleResetSubmit);
        document.getElementById("forgotLink").addEventListener("click", function () {
            showAuthForm("forgot");
        });

        const backLinks = document.querySelectorAll("[data-back]");
        let b = 0;
        while (b < backLinks.length) {
            backLinks[b].addEventListener("click", function () {
                showAuthForm("login");
            });
            b = b + 1;
        }

        const studentNumberInput = document.getElementById("regStudentNumber");
        studentNumberInput.addEventListener("input", function () {
            studentNumberInput.value = studentNumberInput.value.replace(/\D/g, "");
        });

        const dashTabs = document.querySelectorAll(".dash-tab");
        let j = 0;
        while (j < dashTabs.length) {
            const btn = dashTabs[j];
            btn.addEventListener("click", function () {
                handleDashTabClick(btn);
            });
            j = j + 1;
        }

        document.getElementById("prevMonthBtn").addEventListener("click", goPreviousMonth);
        document.getElementById("nextMonthBtn").addEventListener("click", goNextMonth);

        document.getElementById("filterFloor").addEventListener("change", function () {
            populateRoomFilter();
            renderCalendar();
        });

        document.getElementById("filterRoom").addEventListener("change", renderCalendar);
        document.getElementById("roomDirectoryDate").addEventListener("change", renderFloorDirectory);
        document.getElementById("reservationForm").addEventListener("submit", handleReservationSubmit);

        document.getElementById("openDirectBookBtn").addEventListener("click", function () {
            openEditModal(null);
        });
        document.getElementById("closeModalBtn").addEventListener("click", closeModal);
        document.getElementById("modalOverlay").addEventListener("click", function (event) {
            if (event.target.id === "modalOverlay") {
                closeModal();
            }
        });
    }

    async function initApp() {
        injectThemeStyles();
        buildInterface();
        bindEvents();

        const tokenFromUrl = new URLSearchParams(window.location.search).get("reset");
        if (tokenFromUrl) {
            resetToken = tokenFromUrl;
            showAuthForm("reset");
            return;
        }

        try {
            const data = await apiRequest("/api/me", "GET", null);
            currentUser = data.user;
            await loadDashboard();
        } catch (err) {
            document.getElementById("authSection").classList.remove("hidden");
        }
    }

    initApp();
})();