const fs = require("fs");
const path = require("path");

const projectRoot = __dirname;
const outputDir = path.join(projectRoot, "report_output");
const packageDir = path.join(outputDir, "docx_package");
const logoPath = path.join(projectRoot, "frontend", "src", "assets", "skillbridge-logo.png");

const students = [
  { name: "Aryan Gupta", sap: "1000018194", email: "1000018194@dit.edu.in" },
  { name: "Shikhar", sap: "1000018740", email: "1000018740@dit.edu.in" },
  { name: "Arnav Sangal", sap: "1000018547", email: "1000018547@dit.edu.in" },
];

const reportMeta = {
  title:
    "SkillBridge: A Peer-to-Peer Skill Exchange Platform for Reciprocal Learning, Real-Time Collaboration, and Credit-Based Learning",
  shortTitle: "SkillBridge",
  degree: "Bachelor of Technology",
  branch: "Computer Science and Engineering",
  advisor: "Dr. Naveen Kumar",
  advisorEmail: "naveen.kumar@dituniversity.edu.in",
  courseCode: "UCF439CS",
  group: "BTCSE-75",
  university: "DIT University, Dehradun",
  monthYear: "April 2026",
};

const references = [
  "[1] React Documentation, React.dev, Meta Platforms, Inc. Available: https://react.dev/",
  "[2] Node.js Documentation, OpenJS Foundation. Available: https://nodejs.org/",
  "[3] Express.js Documentation. Available: https://expressjs.com/",
  "[4] Socket.IO Documentation. Available: https://socket.io/docs/v4/",
  "[5] MDN Web Docs, WebRTC API. Available: https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API",
  "[6] PostgreSQL Documentation. Available: https://www.postgresql.org/docs/",
  "[7] Supabase Documentation. Available: https://supabase.com/docs",
  "[8] Vercel Documentation. Available: https://vercel.com/docs",
  "[9] Railway Documentation. Available: https://docs.railway.app/",
  "[10] Public product references used for problem framing include Udemy, Skillshare, Fiverr, and Upwork.",
  '[11] L. A. Roy and D. P. Agrawal, "Wearable Networks: Present and Future," IEEE Computer, vol. 36, no. 11, pp. 31-39, 2003.',
  '[12] Q. Le, T. Ngo-Quynh and T. Magedanz, "RPL-based multipath routing protocols for Internet of Things on wireless sensor networks," 2014 International Conference on Advanced Technologies for Communications, Hanoi, 2014, pp. 424-429.',
];

const apiRows = [
  ["GET", "/api/health", "Public", "Health status and backend identity"],
  ["POST", "/api/auth/register", "Public", "Registers a new user and creates a session token"],
  ["POST", "/api/auth/login", "Public", "Authenticates an existing user and returns a session token"],
  ["GET", "/api/auth/me", "Protected", "Restores user and profile data from the stored token"],
  ["POST", "/api/auth/logout", "Protected", "Terminates the current session"],
  ["GET", "/api/skills", "Public", "Returns the skill seed list for profile creation"],
  ["GET", "/api/users", "Public", "Returns all users with profile and rating summaries"],
  ["GET", "/api/profile", "Protected", "Returns the current user profile"],
  ["PUT", "/api/profile", "Protected", "Creates or updates the profile record"],
  ["GET", "/api/swaps/mine", "Protected", "Returns all swap requests associated with the current user"],
  ["GET", "/api/swaps/chats", "Protected", "Returns chat summaries for accepted and completed swaps"],
  ["GET", "/api/swaps/credits/summary", "Protected", "Returns total video credits and accumulated duration"],
  ["GET", "/api/swaps/notifications", "Protected", "Returns pending swaps and waiting calls"],
  ["POST", "/api/swaps", "Protected", "Creates a new skill swap request"],
  ["PATCH", "/api/swaps/:swapId", "Protected", "Accepts or rejects an incoming request"],
  ["PATCH", "/api/swaps/:swapId/complete", "Protected", "Marks completion from one side of an active swap"],
  ["GET", "/api/swaps/:swapId/video-summary", "Protected", "Returns session, invite, and rating summary for a swap"],
  ["POST", "/api/swaps/:swapId/call-rating", "Protected", "Submits one call rating after a session"],
  ["POST", "/api/swaps/:swapId/connection-rating", "Protected", "Submits one connection rating after completion"],
  ["PATCH", "/api/swaps/:swapId/call-invite/reject", "Protected", "Rejects a waiting call invite"],
  ["GET", "/api/swaps/:swapId/messages", "Protected", "Loads chat messages for an accepted or completed swap"],
  ["POST", "/api/swaps/:swapId/messages", "Protected", "Stores a new chat message"],
];

const dbDictionary = [
  ["users", "id, name, email, password, timezone, created_at", "Stores the master identity for each platform member."],
  ["profiles", "user_id, primary_field, avatar, teach_skills, learn_skills, teach_ratings, updated_at", "Stores extended profile data and skill metadata."],
  ["sessions", "token, user_id, created_at", "Stores server-side session tokens generated after login or registration."],
  ["swaps", "id, from_user_id, to_user_id, offer_skill, want_skill, message, status, completed_by_from, completed_by_to, completed_at, created_at, updated_at", "Represents the lifecycle of a skill exchange request."],
  ["swap_messages", "id, swap_id, sender_id, text, created_at", "Stores persistent one-to-one chat history between paired users."],
  ["video_sessions", "id, swap_id, started_by, started_at, ended_at, ended_by, duration_seconds, credits_awarded", "Captures call timing for the credit engine and audit trail."],
  ["call_invites", "id, swap_id, from_user_id, to_user_id, status, created_at, responded_at", "Tracks who initiated a call and the current call invitation state."],
  ["call_ratings", "id, session_id, swap_id, rater_user_id, ratee_user_id, stars, comment, created_at", "Stores one rating per user for each video session."],
  ["connection_ratings", "id, swap_id, rater_user_id, ratee_user_id, stars, comment, created_at", "Stores one rating per user for each fully completed swap relationship."],
];

const testCases = [
  ["TC-01", "User registration", "Provide unique name, email, and password", "Account is created, session token is stored, and the user is redirected to profile completion"],
  ["TC-02", "User login", "Login with valid credentials", "Dashboard session is restored and protected routes become accessible"],
  ["TC-03", "Invalid login", "Submit wrong password", "System returns an authentication error without exposing internal details"],
  ["TC-04", "Profile completion gate", "Login after signup without profile data", "Profile page opens and access is controlled until the required fields are filled"],
  ["TC-05", "Explore listing", "Open Explore page with a valid session", "Recommended users and paginated all-users list are shown"],
  ["TC-06", "Search by skill", "Search for a skill taught by another user", "Search page displays users whose teach skills match the query"],
  ["TC-07", "Swap request creation", "Send request from Explore or Search", "New swap is stored with pending status"],
  ["TC-08", "Swap acceptance", "Receiver accepts a pending swap", "Status changes to accepted and the match moves to active requests"],
  ["TC-09", "Swap rejection", "Receiver rejects a pending swap", "Status changes to rejected and appears in history"],
  ["TC-10", "Chat persistence", "Send messages in an active swap chat", "Messages persist in the database and appear after page refresh"],
  ["TC-11", "Live chat notification", "User A sends a chat message to User B", "User B receives a live unread notification in the header bell"],
  ["TC-12", "Video invite notification", "User A opens a call room for User B", "User B receives an incoming call notification and waiting-call state"],
  ["TC-13", "Call completion credits", "Run a session longer than five minutes", "Credits are awarded at the rule of one credit per five minutes"],
  ["TC-14", "Call rating uniqueness", "Rate the same session twice", "Second rating is rejected to preserve one rating per session per rater"],
  ["TC-15", "Connection rating uniqueness", "Rate the same completed swap twice", "Second rating attempt is denied"],
  ["TC-16", "Completion handshake", "Only one participant marks swap complete", "Swap remains active until both participants confirm"],
  ["TC-17", "Completed chat mode", "Open chat for a completed swap", "Past messages are visible but new messages are blocked"],
  ["TC-18", "Session restore on refresh", "Reload the home page while logged in", "Authenticated dashboard loads after bootstrap without forcing page navigation"],
  ["TC-19", "Notification panel state", "Open and close header notification bell", "Dropdown opens, closes on outside click, and keeps unread count accurate"],
  ["TC-20", "Deployment health check", "Open backend health endpoint after deployment", "Health endpoint returns backend identity and timestamp"],
];

const uiModules = [
  ["HomePage", "Public landing view and authenticated dashboard view with credits, active swaps, incoming requests, and recent chats."],
  ["LoginPage / SignupPage", "Credential capture, auth API integration, and session initialization."],
  ["ProfilePage", "Mandatory profile completion, editable teach/learn skills, avatar selection, and rating display."],
  ["ExplorePage", "Rule-based recommendations, all-user browsing, swap request initiation, and pagination."],
  ["SearchPage", "Dedicated filtered view that lists teachers for the searched skill without mutating Explore state."],
  ["MatchesPage", "Incoming, sent, active, completed, and history states with accept/reject, completion handshake, call launch, and rating submission."],
  ["ChatsPage", "Lists active and completed conversations separately with counterpart name, avatar, topic pair, and last activity."],
  ["ChatPage", "Real-time messaging, read-only completed state, completion request access, and navigation to the video call."],
  ["VideoCallPage", "WebRTC session, media controls, screen sharing, end/reject flow, post-call rating, and credit summary."],
  ["Header / Footer / Layout", "Navigation, search, live notifications, branding, footer status, and route framing."],
];

const figures = [
  ["Fig. 4.1", "Overall system architecture of SkillBridge"],
  ["Fig. 4.2", "User workflow from authentication to skill exchange"],
  ["Fig. 4.3", "Swap lifecycle and status transitions"],
  ["Fig. 4.4", "Persistent data model and entity relationships"],
  ["Fig. 5.1", "Backend module interaction and real-time layer"],
  ["Fig. 7.1", "Project timeline from February to May 2026"],
];

const tables = [
  ["Table 3.1", "Functional requirements of SkillBridge"],
  ["Table 3.2", "Non-functional requirements of SkillBridge"],
  ["Table 3.3", "Feasibility summary"],
  ["Table 4.1", "Technology stack used in final implementation"],
  ["Table 5.1", "Major REST API endpoints"],
  ["Table 6.1", "Functional test cases"],
  ["Table A.1", "Database dictionary"],
  ["Table B.1", "Frontend module summary"],
];

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function paragraphList(items) {
  return items.map((item) => `<p>${item}</p>`).join("\\n");
}

function unordered(items) {
  return `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;
}

function tableHtml(headers, rows, cls = "report-table") {
  return `<table class="${cls}"><thead><tr>${headers
    .map((h) => `<th>${h}</th>`)
    .join("")}</tr></thead><tbody>${rows
    .map((row) => `<tr>${row.map((col) => `<td>${col}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`;
}

function figureBox(label, title, body) {
  return `<div class="figure-block"><div class="figure-body">${body}</div><p class="figure-caption"><strong>${label}.</strong> ${title}</p></div>`;
}

function tableBlock(label, title, headers, rows) {
  return `<div class="table-block"><p class="table-caption"><strong>${label}.</strong> ${title}</p>${tableHtml(
    headers,
    rows
  )}</div>`;
}

function chapter(number, title, sectionsHtml) {
  return `<div class="page-break"></div><h1>Chapter ${number}</h1><h2>${title}</h2>${sectionsHtml}`;
}

const functionalRequirementRows = [
  ["FR-01", "User registration and login", "The system shall allow students or professionals to create accounts and restore sessions using server-side session tokens."],
  ["FR-02", "Profile completion", "The system shall require users to define primary field, teach skills, learn skills, ratings, and avatar before full platform use after first signup."],
  ["FR-03", "Browse and search", "The system shall allow browsing all users and searching teachers by skill keyword."],
  ["FR-04", "Recommendation engine", "The system shall recommend users who can teach one or more skills present in the learner profile."],
  ["FR-05", "Swap request workflow", "The system shall support request creation, acceptance, rejection, and history tracking."],
  ["FR-06", "Persistent chat", "The system shall store and retrieve one-to-one messages for accepted and completed swaps."],
  ["FR-07", "Video call and signaling", "The system shall support call invite, join, reject, media negotiation, and live peer-to-peer session establishment."],
  ["FR-08", "Credit engine", "The system shall calculate credits on the basis of session duration at a rule of one credit per five minutes."],
  ["FR-09", "Ratings", "The system shall allow post-call and post-connection ratings with one rating per rater per target entity."],
  ["FR-10", "Notifications", "The system shall notify users about new chat messages, incoming calls, and pending requests through a real-time bell interface."],
];

const nonFunctionalRows = [
  ["NFR-01", "Usability", "The user interface should be simple enough for first-time student users to complete a profile and request a swap without training."],
  ["NFR-02", "Responsiveness", "Pages should remain usable on desktop and mobile-sized screens with responsive layouts."],
  ["NFR-03", "Maintainability", "Frontend and backend should be modularized by route, page, and database responsibility."],
  ["NFR-04", "Scalability", "Database-backed persistence should allow the prototype to move beyond in-memory state for users, swaps, chats, and ratings."],
  ["NFR-05", "Security", "Protected API routes should require a valid session token and restrict access to the owning user or direct counterpart."],
  ["NFR-06", "Extensibility", "The architecture should allow future upgrades such as advanced matching, mobile apps, TURN servers, and analytics."],
];

const feasibilityRows = [
  ["Technical feasibility", "High", "The project stack uses widely adopted web technologies: React, Express, PostgreSQL, Socket.IO, and WebRTC."],
  ["Economic feasibility", "High", "The prototype uses open-source frameworks and free-tier hosting services, keeping development cost low."],
  ["Operational feasibility", "High", "The workflow maps directly to student use cases such as peer tutoring, interview prep, coding help, and portfolio feedback."],
  ["Schedule feasibility", "Moderate to High", "A phased implementation approach enabled a partial but functional capstone deliverable within the academic timeline."],
];

const techRows = [
  ["Frontend", "React with Vite", "Single-page application, route management, dashboard and page composition"],
  ["Styling", "CSS", "Custom visual identity, responsive layout, cards, tabs, and page-level interactions"],
  ["Backend", "Node.js with Express", "REST APIs, routing, session handling, and persistence orchestration"],
  ["Database", "PostgreSQL (Supabase)", "Stores users, profiles, sessions, swaps, chats, ratings, calls, and demo activity"],
  ["Real-time layer", "Socket.IO", "Chat updates, notification pushes, swap refresh, and signaling transport"],
  ["Media layer", "WebRTC", "Peer-to-peer audio-video communication, screen share, and call media exchange"],
  ["Hosting", "Vercel, Railway, Supabase", "Frontend deployment, backend deployment, and managed cloud database"],
  ["Development tooling", "VS Code, Git, npm", "Implementation, dependency management, and code organization"],
];

const architectureFigure = figureBox(
  "Fig. 4.1",
  "Overall system architecture of SkillBridge",
  `
  <table class="diagram-table"><tr>
    <td><strong>User Browser</strong><br/>Home, Explore, Matches, Chats, Video Call</td>
    <td class="arrow">&#8594;</td>
    <td><strong>React Frontend</strong><br/>Routing, auth context, UI state, notifications</td>
    <td class="arrow">&#8594;</td>
    <td><strong>Express API</strong><br/>Auth, profile, users, swaps, ratings</td>
  </tr>
  <tr>
    <td colspan="5" class="diagram-sub">Socket.IO channel for live notifications and messaging; WebRTC for media path after signaling.</td>
  </tr>
  <tr>
    <td><strong>Search & Matching</strong><br/>Rule-based skill overlap</td>
    <td class="arrow">&#8646;</td>
    <td><strong>Socket.IO Server</strong><br/>Chat events, notifications, call invites</td>
    <td class="arrow">&#8646;</td>
    <td><strong>PostgreSQL</strong><br/>Users, profiles, sessions, swaps, messages, sessions, ratings</td>
  </tr></table>
`
);

const workflowFigure = figureBox(
  "Fig. 4.2",
  "User workflow from authentication to skill exchange",
  `
  <table class="diagram-table compact"><tr>
    <td>Signup / Login</td><td class="arrow">&#8594;</td>
    <td>Complete Profile</td><td class="arrow">&#8594;</td>
    <td>Explore or Search</td><td class="arrow">&#8594;</td>
    <td>Request Swap</td><td class="arrow">&#8594;</td>
    <td>Accept Match</td>
  </tr><tr>
    <td>Chat</td><td class="arrow">&#8594;</td>
    <td>Video Call</td><td class="arrow">&#8594;</td>
    <td>Earn Credits</td><td class="arrow">&#8594;</td>
    <td>Rate Session</td><td class="arrow">&#8594;</td>
    <td>Complete Connection</td>
  </tr></table>
`
);

const lifecycleFigure = figureBox(
  "Fig. 4.3",
  "Swap lifecycle and status transitions",
  `
  <table class="diagram-table compact"><tr>
    <td><strong>Pending</strong><br/>New request stored</td><td class="arrow">&#8594;</td>
    <td><strong>Accepted</strong><br/>Chat and call enabled</td><td class="arrow">&#8594;</td>
    <td><strong>Completed</strong><br/>Both users confirm completion</td>
  </tr><tr>
    <td colspan="5" class="diagram-sub">Alternative branch: Pending &#8594; Rejected. Completed swaps remain visible in history and chats with read-only messages.</td>
  </tr></table>
`
);

const erFigure = figureBox(
  "Fig. 4.4",
  "Persistent data model and entity relationships",
  `
  <table class="report-table er-table"><thead><tr><th>Entity</th><th>Primary linkage</th><th>Relationship summary</th></tr></thead><tbody>
    <tr><td>users</td><td>id</td><td>Parent entity for profiles, sessions, swaps, messages, call invites, and ratings.</td></tr>
    <tr><td>profiles</td><td>user_id</td><td>One-to-one extension of users with teach and learn skill arrays.</td></tr>
    <tr><td>sessions</td><td>token</td><td>Many sessions can belong to one user across logins.</td></tr>
    <tr><td>swaps</td><td>id</td><td>Connects two users and anchors messages, calls, and ratings.</td></tr>
    <tr><td>swap_messages</td><td>swap_id</td><td>Many messages belong to one swap.</td></tr>
    <tr><td>video_sessions</td><td>swap_id</td><td>Many recorded call sessions can belong to one swap.</td></tr>
    <tr><td>call_invites</td><td>swap_id</td><td>Invite events track waiting, accepted, rejected, or ended states.</td></tr>
    <tr><td>call_ratings</td><td>session_id</td><td>One rating per rater per video session.</td></tr>
    <tr><td>connection_ratings</td><td>swap_id</td><td>One rating per rater for the completed swap relationship.</td></tr>
  </tbody></table>
`
);

const realtimeFigure = figureBox(
  "Fig. 5.1",
  "Backend module interaction and real-time layer",
  `
  <table class="diagram-table"><tr>
    <td><strong>REST routes</strong><br/>auth, profile, users, swaps</td>
    <td class="arrow">&#8594;</td>
    <td><strong>Database layer</strong><br/>index.js normalizes and persists data</td>
    <td class="arrow">&#8594;</td>
    <td><strong>Response to client</strong><br/>JSON payloads for UI state</td>
  </tr><tr>
    <td><strong>Socket events</strong><br/>chat:message, notifications:updated, video:*</td>
    <td class="arrow">&#8594;</td>
    <td><strong>Room model</strong><br/>swap:{id}, video:{id}, user:{id}</td>
    <td class="arrow">&#8594;</td>
    <td><strong>Live UX</strong><br/>bell notifications, chat updates, call signaling</td>
  </tr></table>
`
);

const timelineFigure = figureBox(
  "Fig. 7.1",
  "Project timeline from February to May 2026",
  `
  <table class="report-table timeline-table"><thead><tr><th>Workstream</th><th>Feb</th><th>Mar</th><th>Apr</th><th>May</th></tr></thead><tbody>
    <tr><td>Problem definition and architecture</td><td class="filled">Completed</td><td></td><td></td><td></td></tr>
    <tr><td>Frontend pages and branding</td><td class="filled">Completed</td><td class="filled">Completed</td><td></td><td></td></tr>
    <tr><td>Backend APIs and persistence</td><td></td><td class="filled">Built</td><td class="filled">Integrated</td><td></td></tr>
    <tr><td>Chat, notifications, video and ratings</td><td></td><td></td><td class="filled">Implemented</td><td class="filled">Stabilize</td></tr>
    <tr><td>Testing, report and final packaging</td><td></td><td></td><td class="filled">Ongoing</td><td class="filled">Finalize</td></tr>
  </tbody></table>
`
);

const frontMatter = `
<div class="cover-page">
  <img class="logo" src="skillbridge-logo.png" alt="SkillBridge logo" />
  <h1 class="cover-title">${reportMeta.title}</h1>
  <p class="cover-subtitle">Project Report submitted in partial fulfillment of the requirements for the degree of</p>
  <h2 class="degree-title">${reportMeta.degree}</h2>
  <h3 class="branch-title">in ${reportMeta.branch}</h3>
  <p class="submitted-label">Submitted by</p>
  <table class="student-table">
    ${students
      .map(
        (student) =>
          `<tr><td><strong>${student.name}</strong></td><td>SAP ID: ${student.sap}</td><td>${student.email}</td></tr>`
      )
      .join("")}
  </table>
  <p class="advisor-line">Under the supervision of <strong>${reportMeta.advisor}</strong><br/>Project Advisor | ${reportMeta.advisorEmail}</p>
  <p class="university-line">${reportMeta.university}<br/>Group ${reportMeta.group} | Course Code ${reportMeta.courseCode}<br/>${reportMeta.monthYear}</p>
</div>

<div class="page-break"></div>
<h1>Declaration</h1>
${paragraphList([
  'We hereby declare that the project report entitled <em>SkillBridge: A Peer-to-Peer Skill Exchange Platform for Reciprocal Learning, Real-Time Collaboration, and Credit-Based Learning</em> is an original record of work carried out by us during the B.Tech Major Project under the supervision of Dr. Naveen Kumar. The work presented in this report has not been submitted, either in part or in full, to any other university or institution for the award of any degree or diploma.',
  'We further declare that whenever ideas, concepts, implementation references, or technical documentation from external sources have been used, the same has been acknowledged appropriately in the text and in the reference section. We understand that any form of academic dishonesty, plagiarism, or misrepresentation is a violation of university regulations and may attract disciplinary action.',
  'The prototype described in this report reflects the actual codebase and deployment artifacts prepared for the SkillBridge capstone project. Where the project is still a partial or evolving implementation, such limitations have been explicitly mentioned in the relevant chapters.',
])}
<div class="signature-grid">
  ${students
    .map(
      (student) =>
        `<div class="signature-card"><div class="signature-line"></div><p>${student.name}<br/>SAP ID: ${student.sap}<br/>Signature & Date</p></div>`
    )
    .join("")}
</div>

<div class="page-break"></div>
<h1>Certificate</h1>
${paragraphList([
  `This is to certify that the project report entitled <em>${reportMeta.title}</em> has been prepared by ${students
    .map((s) => s.name)
    .join(", ")} in partial fulfillment of the requirements for the award of the degree of ${reportMeta.degree} in ${reportMeta.branch} at ${reportMeta.university}.`,
  "To the best of my knowledge, the work reported here is a bonafide record of the project carried out during the academic session 2025-2026 under my supervision. The report reflects the design, implementation, testing, and documentation activities completed by the team for the SkillBridge platform.",
  "The project is suitable for submission and evaluation as a B.Tech Major Project report.",
])}
<div class="signature-grid two-up">
  <div class="signature-card"><div class="signature-line"></div><p>${reportMeta.advisor}<br/>Project Advisor</p></div>
  <div class="signature-card"><div class="signature-line"></div><p>Head of Department<br/>${reportMeta.branch}</p></div>
</div>

<div class="page-break"></div>
<h1>Acknowledgements</h1>
${paragraphList([
  `We express our sincere gratitude to ${reportMeta.advisor}, Project Advisor, for his guidance, encouragement, and constructive feedback throughout the execution of the SkillBridge project. His support helped us shape the problem statement, refine the architecture, and evaluate the design decisions more critically than we would have on our own.`,
  `We are equally thankful to the faculty members of ${reportMeta.university} for creating an environment in which a socially relevant software system could be explored not merely as an academic submission, but as a product-like engineering exercise. The capstone framework encouraged us to think beyond coding and consider design, persistence, deployment, testing, and documentation as equally important parts of software delivery.`,
  "We also acknowledge the contribution of documentation, community resources, and official technical references related to React, Node.js, Express, Socket.IO, WebRTC, PostgreSQL, Supabase, Vercel, and Railway. These resources helped us implement several features correctly and compare our approach with accepted practices in full-stack web engineering.",
  "Finally, we thank our peers, friends, and test users who interacted with early versions of the platform and pointed out usability issues related to profile completion, swaps, chat persistence, notifications, and video calling. Their inputs made the project substantially better and helped us build a more realistic demonstration platform.",
])}

<div class="page-break"></div>
<h1>Abstract</h1>
${paragraphList([
  "SkillBridge is a full-stack web platform designed to enable reciprocal learning by allowing users to exchange skills directly with one another instead of relying exclusively on paid courses or competitive freelancing marketplaces. The system addresses a gap in the current ecosystem: many learners and early-stage professionals have teachable skills, but they lack a dedicated environment in which knowledge itself can function as a negotiable value unit. The platform therefore treats knowledge as a form of currency and organizes interactions around mutually beneficial skill swaps.",
  "The implemented prototype uses a React-based frontend and a Node.js with Express backend connected to a PostgreSQL database hosted through Supabase. The interface supports account creation, login, mandatory profile completion, skill listing, rule-based recommendation, search, swap requests, match management, persistent chat, real-time notifications, WebRTC-based video calls, session credits, and two-stage rating mechanisms. Socket.IO is used for live communication events such as incoming messages, bell notifications, and call signaling, while WebRTC establishes the peer-to-peer media channel during a live video session.",
  "A major contribution of the present implementation is that it goes beyond a static prototype and demonstrates a working exchange lifecycle. Users can create requests, accept or reject them, interact over chat, join video calls, accumulate credits on the basis of teaching time, mark connections complete through a bilateral confirmation model, and rate both the call experience and the completed connection. Persistent storage of users, profiles, swaps, call sessions, messages, invites, and ratings allows the system to remain meaningful after refresh and deployment.",
  "From a design perspective, the project emphasizes modularity, separation of frontend and backend concerns, deployment readiness, and presentation suitability for capstone evaluation. At the same time, the report acknowledges current prototype limitations such as the use of plain-text passwords in the demo build, the absence of a TURN server for production-grade video reliability, and the use of rule-based matching instead of machine-learning recommendation. Even with these limitations, SkillBridge successfully demonstrates that a knowledge-exchange platform can be implemented as a coherent and extensible software system for peer learning and collaboration.",
])}

<div class="page-break"></div>
<h1>Contents</h1>
<ol class="contents-list">
  <li>Declaration</li>
  <li>Certificate</li>
  <li>Acknowledgements</li>
  <li>Abstract</li>
  <li>Chapter 1: Introduction</li>
  <li>Chapter 2: Literature Survey and Related Work</li>
  <li>Chapter 3: Requirements Analysis and Feasibility Study</li>
  <li>Chapter 4: System Design and Architecture</li>
  <li>Chapter 5: Implementation Details</li>
  <li>Chapter 6: Results, Testing and Discussion</li>
  <li>Chapter 7: Project Management, Deployment and Documentation</li>
  <li>Chapter 8: Summary and Conclusions</li>
  <li>Chapter 9: Future Work</li>
  <li>References</li>
  <li>Appendix A: API Catalogue</li>
  <li>Appendix B: Database Dictionary</li>
  <li>Appendix C: Test Matrix</li>
  <li>Appendix D: Frontend Module Summary</li>
</ol>

<div class="page-break"></div>
<h1>List of Figures</h1>
<ol class="contents-list">${figures
  .map(([label, title]) => `<li>${label}. ${title}</li>`)
  .join("")}</ol>

<div class="page-break"></div>
<h1>List of Tables</h1>
<ol class="contents-list">${tables
  .map(([label, title]) => `<li>${label}. ${title}</li>`)
  .join("")}</ol>
`;

const chapterOne = chapter(
  "1",
  "Introduction",
  `
<h3>1.1 Background and Motivation</h3>
${paragraphList([
  "Digital learning and digital work have both grown rapidly over the past decade. Learning platforms have made it easier to access structured content, while freelancing platforms have made it easier to monetize expertise. However, a practical middle space remains underserved: people who want to exchange know-how directly, person-to-person, without converting every interaction into either a paid course or a marketplace transaction. In the student context this gap is even more visible. A learner may know basic web development and want help with public speaking, while another may be good at presentations but need support in frontend development. Existing mainstream platforms do not optimize for this reciprocal scenario.",
  "SkillBridge emerged from this problem statement. The project proposes a peer-centered platform in which teaching and learning are not separated into rigid roles. Instead, users can simultaneously act as learners in one topic and mentors in another. The central idea is that a useful skill can itself become the medium of exchange. This repositions the value proposition from buy a course or bid for a project to trade capability with another motivated peer. Such a model is particularly attractive for students, early professionals, creators, freelancers, and interdisciplinary learners who often have fragmented but valuable expertise.",
  "The motivation behind the project is therefore both social and technical. Socially, the platform tries to reduce financial barriers to skill development and build confidence through collaborative exchange. Technically, it offers a challenging but realistic full-stack engineering problem involving identity management, profile modeling, recommendation, stateful workflows, real-time messaging, video communication, session accounting, ratings, and deployment. As a major project, SkillBridge provided an opportunity to explore not only UI design and API construction but also the deeper system concerns that appear in multi-user interactive platforms.",
])}
<h3>1.2 Problem Statement</h3>
${paragraphList([
  "The core problem addressed in this report is the lack of a dedicated platform for direct, reciprocal exchange of skills between individuals. Current online learning systems are mostly one-directional: content creators publish courses and consumers purchase them. Current freelancing systems are mostly transactional: users compete to offer services in exchange for money. Neither model effectively supports a situation in which two individuals possess complementary strengths and would both benefit from a structured skill swap.",
  "This gap creates multiple challenges. Learners often struggle to find accessible peers who can teach them in a context-sensitive and conversational way. Skilled individuals, especially students, may feel that their knowledge is too partial to monetize but still valuable enough to share. New learners are frequently constrained by the cost of paid learning platforms. Beginners on freelancing sites face visibility barriers, ranking systems, and competition. As a result, a large volume of transferable knowledge remains underutilized because there is no exchange-oriented environment designed for mutual growth.",
  "The project therefore frames the problem as a system-design challenge: how can a software platform connect users with complementary skills, allow them to negotiate and conduct a learning exchange, support live communication, and record contribution through a simple credit and rating model? The answer explored in this project is a modular web application that turns reciprocal learning into a first-class workflow.",
])}
<h3>1.3 Objectives of the Project</h3>
${unordered([
  "To design and implement a full-stack platform that allows users to register, create profiles, and specify teachable and learnable skills.",
  "To provide a recommendation and discovery mechanism through which users can find suitable partners for a skill exchange.",
  "To implement a structured swap lifecycle including request creation, acceptance, rejection, completion, and history tracking.",
  "To support real-time communication through persistent chat, live notifications, and WebRTC-based video interaction.",
  "To introduce a simple credit model in which learning contribution is quantified using call duration.",
  "To record user experience quality through session-level and connection-level ratings.",
  "To deploy the system using modern free-tier web infrastructure suitable for an academic prototype.",
])}
<h3>1.4 Scope of the Present Work</h3>
${paragraphList([
  "The present implementation focuses on a working prototype suitable for capstone demonstration and evaluation. It covers registration and login using server-side session tokens, profile completion, browsing and search, rule-based recommendation, swap requests, persistent chat, live notifications, video calls, call credits, and ratings. It also includes seeded users and activity so that the system can be demonstrated with realistic traffic and interaction patterns. The system is implemented as a web application and has been prepared for cloud deployment using Vercel for the frontend and Railway plus Supabase for backend and database services.",
  "The scope intentionally excludes several production-level features. There is no advanced machine-learning recommendation engine, no calendar or scheduling engine, no automatic conflict resolution for availability, no payment gateway, and no certificate generation for completed learning. The video layer does not yet include a TURN server, which means the peer connection works best in common but not all network environments. Password handling in the current demo build is also intentionally simple and needs hardening before any public production use.",
  "Within these constraints, the prototype remains academically significant because it demonstrates end-to-end system behavior rather than only screens or diagrams. The scope is therefore appropriate for a B.Tech major project: broad enough to cover design, persistence, communication, and evaluation, yet bounded enough to be delivered within the academic timeline.",
])}
<h3>1.5 Contributions of the Work</h3>
${paragraphList([
  "The first contribution of this work is the formulation of a concrete software model for reciprocal learning. Instead of treating learning and earning as separate ecosystems, SkillBridge proposes a model in which expertise itself is the negotiable asset. The second contribution is a functional full-stack implementation of this model with modular routing, persistent storage, and live communication. The third contribution is the integration of multiple interaction modes, namely asynchronous messaging and synchronous video calling, into a single exchange workflow. The fourth contribution is the addition of a lightweight but meaningful incentive structure through session credits and dual ratings.",
  "From a capstone perspective, the project also contributes a reusable architecture. The frontend and backend are clearly separated. The database schema is explicit and extensible. Real-time communication is layered over a conventional REST system without breaking persistence. These qualities make the project a useful base for future work in recommendation, certification, monetization, moderation, and analytics.",
])}
`
);

const chapterTwo = chapter(
  "2",
  "Literature Survey and Related Work",
  `
<h3>2.1 Existing Learning Platforms</h3>
${paragraphList([
  "A review of existing online learning products shows that the majority of widely used platforms are designed around structured course delivery. Sites such as Udemy and Skillshare allow instructors to package knowledge as content modules and distribute them to many learners at scale. This model is highly effective when the objective is to publish repeatable instructional material, but it is less suitable for conversational, personalized, or reciprocal exchange. Learners are positioned as consumers and instructors as providers. The interaction depth is therefore constrained by the course format, review systems, and the economic structure of content sales.",
  "For the purpose of SkillBridge, these platforms are useful reference points because they demonstrate the value of discoverability, credibility, and categorization. However, they also highlight a design limitation: the relationship between two users is not inherently mutual. A user cannot naturally say, I can teach Excel automation if someone teaches me UI branding, and proceed through a negotiated exchange workflow. This missing reciprocity is one of the central gaps that the present project attempts to address.",
])}
<h3>2.2 Freelancing Marketplaces</h3>
${paragraphList([
  "Freelancing platforms such as Fiverr and Upwork represent another important comparison class. These systems are optimized for service delivery, reputation, bidding, and commercial transaction. They provide strong discovery mechanisms, but they are fundamentally market-driven. A client seeks a deliverable, and a freelancer seeks compensation. Skill exchange in such a context is indirect, secondary, or absent. Moreover, entry barriers can become high for beginners because platform ranking, previous reviews, pricing strategy, and competition heavily influence visibility and conversion.",
  "From an academic perspective, freelancing platforms illustrate both an opportunity and a caution. The opportunity lies in their strong profile and trust models. The caution lies in the fact that when every interaction becomes monetized, peer learning loses priority. SkillBridge borrows the idea of discoverable expertise from freelancing systems but intentionally avoids a money-first interaction model in the prototype.",
])}
<h3>2.3 Peer Learning and Collaboration Models</h3>
${paragraphList([
  "Peer learning as a pedagogical idea is well established in education. Study circles, mentoring groups, and collaborative workshops have shown that learners often understand concepts more deeply when they explain them to others or engage in co-learning relationships. Digital tools such as Discord communities, study servers, and message groups have partially enabled this behavior online. However, these tools are general-purpose communication spaces rather than structured systems for reciprocal skill exchange. They support interaction but do not provide a workflow for profile-based discovery, request management, completion acknowledgment, or platform-level credit tracking.",
  "SkillBridge draws from the logic of peer learning while embedding it inside software workflows. The platform recognizes that a meaningful exchange requires more than communication alone. It requires profile clarity, discoverability, lifecycle state, and accountability. The project therefore treats collaboration not as a side effect of community chat, but as the primary object of the platform design.",
])}
<h3>2.4 Real-Time Learning Tools</h3>
${paragraphList([
  "Modern browser capabilities and real-time frameworks have made synchronous digital learning significantly more feasible. Socket.IO enables live signaling and event propagation in web applications, while WebRTC allows browsers to establish peer-to-peer media connections for audio and video communication. This technical landscape is crucial for SkillBridge because the value of a skill exchange platform increases when the transition from discovery to discussion to live teaching is frictionless.",
  "Most communication tools, however, are not tightly integrated with exchange logic. A generic video call product does not know whether two participants were matched through complementary skills, whether the session should grant credits, or whether the call should unlock a rating flow afterward. SkillBridge attempts to bridge that gap by integrating real-time media into a structured exchange model rather than treating calls as detached utilities.",
])}
<h3>2.5 Gap Analysis</h3>
${paragraphList([
  "The literature and product review indicate a consistent gap. Course platforms provide scale but not reciprocity. Freelancing systems provide discoverability but rely on monetary exchange and competition. Generic communication tools support interaction but not exchange-specific lifecycle management. SkillBridge addresses this gap by bringing together profile-driven discovery, request-based exchange, persistent chat, live calls, credits, and ratings inside one coordinated system.",
  "The project does not claim to replace learning platforms or freelancer marketplaces. Instead, it addresses a distinct use case: complementary peer learning. In this sense, the project contributes not through a novel protocol or theoretical algorithm but through a well-defined integration of several established technologies into a new and useful product model.",
])}
`
);

const chapterThree = chapter(
  "3",
  "Requirements Analysis and Feasibility Study",
  `
<h3>3.1 Stakeholders and Use Context</h3>
${paragraphList([
  "The primary stakeholders of SkillBridge are students, early-career professionals, creators, and self-directed learners who possess at least one teachable skill and want to acquire another skill through direct exchange. Secondary stakeholders include project evaluators, faculty members, and future administrators of the platform. A typical use context involves a learner logging into the application, specifying the skills they can teach and want to learn, reviewing recommended partners, initiating a swap request, and eventually moving into chat and video interaction after acceptance.",
  "The stakeholder analysis influenced the design in several ways. Because first-time users may not be platform experts, profile completion was made mandatory after signup. Because peer trust is essential, ratings and visible histories were incorporated. Because academic demos need observable activity, seeded users and activity data were created. Because the platform should remain presentable on different devices, the UI was kept lightweight and card-based. These decisions are not incidental; they are derived from the stakeholder environment in which the prototype is meant to operate.",
])}
${tableBlock("Table 3.1", "Functional requirements of SkillBridge", ["ID", "Requirement", "Description"], functionalRequirementRows)}
${tableBlock("Table 3.2", "Non-functional requirements of SkillBridge", ["ID", "Attribute", "Description"], nonFunctionalRows)}
<h3>3.2 Feasibility Study</h3>
${paragraphList([
  "The project was evaluated through technical, economic, operational, and schedule feasibility lenses. Technical feasibility was high because the chosen stack is mature, well documented, and compatible with the expected scope. React provides component-driven UI construction, while Express offers a straightforward server framework for REST APIs. PostgreSQL on Supabase supplies managed persistence, and Socket.IO plus WebRTC add the required real-time communication layer. The combination is sufficiently robust for a capstone-grade prototype while remaining accessible to a student engineering team.",
  "Economic feasibility was also high. The project uses open-source tools and free-tier hosting services. There is no licensing cost for the chosen frontend and backend frameworks, and the deployment strategy was deliberately aligned with student constraints. Operational feasibility was strong because the workflow closely matches how students already exchange help informally: ask someone, negotiate a topic, chat, call, and provide feedback. The platform formalizes a behavior that already exists but is currently fragmented across multiple unrelated tools.",
  "Schedule feasibility required more careful planning. The original vision of a full decentralized knowledge-exchange platform was too broad for a single semester. As a result, the project was reframed around a modular partial implementation. This reduced risk and made it possible to deliver meaningful progress in each phase: interface and workflow planning in February, frontend and protected flows in March, backend integration and real-time features in April, and final stabilization, seeding, and documentation toward the closing phase.",
])}
${tableBlock("Table 3.3", "Feasibility summary", ["Dimension", "Assessment", "Observation"], feasibilityRows)}
<h3>3.3 Assumptions and Constraints</h3>
${paragraphList([
  "Several assumptions guided the current implementation. The system assumes that users are willing to specify authentic skills, that the first teach skill and first matched learn skill can serve as a viable starting point for a swap request, and that users are comfortable with browser-based communication. It also assumes a stable browser environment with access to modern web APIs needed for WebRTC and local media capture.",
  "Important constraints remain. The current authentication model uses randomly generated session tokens stored in the database, but it does not yet use hashed passwords or role-based access control. The recommendation engine is rule-based rather than semantic or learned. The call stack uses STUN-based peer setup without a TURN relay for difficult network paths. These constraints do not invalidate the prototype, but they define the boundaries within which the results should be interpreted.",
])}
`
);

const chapterFour = chapter(
  "4",
  "System Design and Architecture",
  `
<h3>4.1 Design Philosophy</h3>
${paragraphList([
  "The design philosophy of SkillBridge was shaped by three guiding principles: reciprocity, modularity, and demonstrability. Reciprocity means that the platform should treat users as capable of both learning and teaching, avoiding a rigid split between provider and consumer. Modularity means that pages, route groups, and database responsibilities should remain cleanly separated so that the prototype can evolve. Demonstrability means that the system should expose visible states such as requests, chats, calls, ratings, credits, and notifications so evaluators can observe real workflows instead of static claims.",
  "These principles led to a conventional client-server architecture enhanced by selective peer-to-peer media exchange. The application is centralized with respect to identity, persistence, workflow control, and notifications. However, once a call is negotiated, audio-video traffic is transmitted through WebRTC between browsers. This distinction is important. SkillBridge is not a fully decentralized application in the blockchain sense; rather, it is a centralized web application that uses peer-to-peer media channels for specific interaction flows.",
])}
${architectureFigure}
<h3>4.2 Frontend Architecture</h3>
${paragraphList([
  "The frontend is organized as a React single-page application using route-based composition. The layout module provides a shared header, main shell, and footer. The header integrates branding, search, and notification state. ProtectedRoute controls access to authenticated pages and the profile-completion gate. AuthContext centralizes session restoration, token usage, profile storage, and guarded request helpers, reducing duplication across pages. Page components are kept focused on their domain behavior: Explore handles recommendation and request initiation, Matches governs status transitions, Chat handles messaging, and VideoCall encapsulates media and post-call actions.",
  "The UI design favors presentation-oriented cards, pills, grid layouts, and stepwise navigation. This was a deliberate decision to support both usability and capstone demonstration quality. Because the frontend is deployed separately from the backend, environment variables are used to route API requests to either local development endpoints or hosted services. The application also includes a reveal hook and controlled scroll-based branding behavior to support the visual identity of the demo.",
])}
<h3>4.3 Backend Architecture</h3>
${paragraphList([
  "The backend is an Express application organized by route groups and supported by a centralized database layer. Authentication routes handle registration, login, session restore, and logout. Profile routes manage profile persistence. User routes expose public browsing data with skill and rating summaries. Swap routes provide the most complex workflow logic, including request storage, status transitions, chat retrieval, notification summaries, call invite rejection, ratings, completion handshake, and credits summary. The server entry point also configures CORS, initializes the HTTP and Socket.IO servers, and binds route groups under the /api namespace.",
  "A notable design feature is the split between REST and sockets. REST endpoints handle durable state changes and query operations. Socket events handle volatile or event-driven behavior such as room joins, chat broadcast, notification pushes, call signaling, participant state, and session state updates. This hybrid model is appropriate for interactive applications because it preserves a reliable data source in the database while still enabling real-time user experience.",
])}
${workflowFigure}
${lifecycleFigure}
<h3>4.4 Database Design</h3>
${paragraphList([
  "The persistent data model was designed to support both account state and exchange state. Users and profiles are separated so that authentication identity remains stable while profile richness can evolve independently. Sessions provide explicit server-side control over active logins. Swaps represent the core exchange unit. Messages, call invites, video sessions, and ratings all relate back to swaps. This anchoring strategy simplifies traceability because a single swap becomes the narrative container for all direct interaction between two matched users.",
  "PostgreSQL was selected in the final implementation over the initially proposed MySQL-style plan because the managed Supabase environment simplified cloud setup and because JSONB columns offered convenient storage for teach skills, learn skills, and self-ratings. The schema remains relational where it matters most, especially for ownership, foreign keys, and lifecycle entities, while still taking advantage of flexible structured fields for user skills.",
])}
${erFigure}
${tableBlock("Table 4.1", "Technology stack used in final implementation", ["Layer", "Technology", "Role in the system"], techRows)}
<h3>4.5 Matching Model and Credit Model</h3>
${paragraphList([
  "The current matching model is rule-based and transparent. The recommendation process examines the skills a user wants to learn and compares them against the teach skills listed by other users. A recommendation score is effectively the count of overlapping skill matches. Users with at least one match are retained, sorted by descending match count and then by name. This approach is intentionally simple, explainable, and easy to validate in a prototype setting. It also integrates naturally with the dedicated search page, which filters the public user list by skill keyword.",
  "The credit model is similarly pragmatic. Video sessions are recorded with start and end timestamps. Credits are awarded by dividing session duration by three hundred seconds and taking the floor value, thereby producing one credit per five-minute interval. This scheme avoids over-complex gamification while still making platform contribution visible. Credits are displayed in the authenticated home dashboard and can form the basis of future reputation or redeemable learning models.",
])}
`
);

const chapterFive = chapter(
  "5",
  "Implementation Details",
  `
<h3>5.1 Authentication and Session Management</h3>
${paragraphList([
  "Authentication in the present build is based on server-side session tokens rather than JWT. During registration or login, the backend generates a random 24-byte token represented as hex and stores it in the sessions table along with the user identifier. The frontend stores this token in localStorage under a dedicated key and sends it as a Bearer token for protected API requests. On page reload, AuthContext attempts to restore the session by calling /api/auth/me. If restoration fails, local session state is cleared. This pattern is simple and sufficiently robust for a prototype, while also being easier to reason about than a full stateless token implementation in an academic setting.",
  "The main limitation is that the demo build still stores passwords in plain text. This was acceptable for presentation speed but is not production-ready. The report therefore treats the current model as a prototype implementation and explicitly recommends future migration to bcrypt-based password hashing, token expiration, revocation control, and potentially refresh-token workflows.",
])}
<h3>5.2 Profile Completion and User Identity</h3>
${paragraphList([
  "SkillBridge relies heavily on profile quality because matching, browsing, and request creation all depend on the user's declared skill state. For this reason, the application forces a newly registered user to complete a profile before the rest of the platform becomes meaningful. The profile includes a primary field, multiple teach skills, multiple learn skills, self-ratings for teach skills, and an avatar. This design balances structure and flexibility. Users are guided enough to create useful data, but the system remains lightweight enough for fast onboarding.",
  "Profile information is stored persistently in PostgreSQL and mirrored in local client state for fast UI rendering. The profile page also supports edit and view modes, ensuring that the page is not permanently locked in a form state after completion. This was a usability improvement made during the project as the interface evolved from a raw onboarding form into a more presentation-ready dashboard component.",
])}
<h3>5.3 Discovery, Search, and Rule-Based Recommendation</h3>
${paragraphList([
  "The Explore page loads the public user listing from the /api/users endpoint and excludes the currently logged-in user from visible results. The all-users section is paginated to keep the interface clean and readable for demonstrations. Separately, the recommendation section computes a relevance score by comparing the current user's learn skills against each other user's teach skills. Only users with at least one overlap are retained. The top-scoring users are then displayed as recommendations, and the matched skills are shown explicitly so the recommendation remains interpretable.",
  "The search flow was implemented on a dedicated page rather than mutating the Explore page in place. This was a product decision taken after interface iteration. It preserves the integrity of the all-users listing and creates a clear mental model: Explore shows the platform ecosystem, while Search shows a query result. Both flows reuse the same request-creation logic, ensuring that a user can request a swap from either context without duplication of backend state management.",
])}
<h3>5.4 Swap Workflow and Lifecycle Control</h3>
${paragraphList([
  "Swap requests are created by selecting an offered skill from the requester profile and a desired skill from the target user's teach list. The backend validates the request and stores it with pending status. MatchesPage then splits the requests into incoming, sent, active, completed, and rejected views. Incoming requests can be accepted or rejected by the receiver. Once accepted, the swap becomes active and unlocks the chat and call features. This lifecycle is central to the platform because it ensures that communication is contextual and based on a mutually recognized exchange.",
  "A bilateral completion mechanism was later added to better model real-world exchange closure. One user marking the swap complete is not enough to finalize the exchange. Instead, the system stores whether the sender and receiver have each confirmed completion. Only when both flags are true does the swap become completed. This model is fairer and avoids unilateral closure of an unfinished exchange. It also provides a clear gate for connection-level ratings.",
])}
<h3>5.5 Persistent Chat and Real-Time Messaging</h3>
${paragraphList([
  "Chat messages are stored in the swap_messages table and retrieved per swap. This allows the system to maintain conversation history even after refresh or deployment. The frontend chat page supports loading previous messages and listening to real-time updates through Socket.IO. The backend uses room-based broadcast keyed by swap identifier, ensuring that only participants in a given exchange receive the message stream. Messages remain writable only for active accepted swaps, while completed swaps enter a read-only mode in which old conversation history can still be reviewed.",
  "The system also emits user-specific notification events when a new message is sent. The frontend header subscribes to these events and updates the notification bell in real time. This event path adds practical responsiveness to the application and demonstrates a well-scoped use of sockets beyond simple chat broadcast.",
])}
${realtimeFigure}
<h3>5.6 Video Calling, Signaling, and Credits</h3>
${paragraphList([
  "The video communication module is one of the most technically significant parts of the prototype. It combines Socket.IO signaling with WebRTC media exchange. When a user joins a video room, the server validates authorization, manages participant state, records or updates call invites, and emits room snapshots. Offer, answer, and ICE candidate events are then exchanged through the signaling channel. Once the peer connection is established, media flows directly between clients where network conditions allow. The client interface supports mute and unmute, camera on and off, screen sharing, call rejection, and call ending.",
  "The backend also records session timing in the video_sessions table. When a session ends, the duration is computed and credits are awarded according to the defined rule. These credits appear in the dashboard and become a visible reward signal in the platform. Although the present build does not yet redeem credits in a marketplace sense, the tracking model is sufficient to demonstrate how learning contribution can be quantified.",
])}
<h3>5.7 Notifications, Ratings, and Trust Signals</h3>
${paragraphList([
  "The notification system evolved from a page-level panel into a compact header bell with an unread count badge. This design change improved usability and aligned better with the platform's visual hierarchy. The bell now aggregates pending requests, waiting calls, new incoming messages, and live call notifications. Live notifications are stored for the current session so that switching between pages does not immediately erase the alert state.",
  "Trust is reinforced through two separate rating systems. Call ratings are given after a video session ends and are tied to the session record. Connection ratings are given after a swap has been completed by both users and are tied to the swap. The backend enforces one rating per rater per session and one connection rating per rater per completed swap. These ratings are then aggregated and surfaced on profiles and recommendation cards, giving users a sense of who has delivered useful learning interactions before.",
])}
<h3>5.8 Deployment-Ready Separation of Concerns</h3>
${paragraphList([
  "An important engineering milestone of the project was the separation of frontend and backend into independent directories and deployment targets. The frontend is packaged and deployed independently of the backend, while the backend connects to the managed database service through environment variables. This separation not only improved presentation clarity during evaluation but also mirrors real-world full-stack deployment practice.",
  "The deployment process revealed several practical issues that were addressed during the project: misconfigured root directories on Railway, incorrect environment variable paths on Vercel, WebSocket transport alignment, route availability mismatches during redeploy, and database migration gaps. These issues, while frustrating during implementation, made the final system more realistic and gave the team direct exposure to environment-specific debugging.",
])}
${tableBlock("Table 5.1", "Major REST API endpoints", ["Method", "Endpoint", "Access", "Purpose"], apiRows)}
`
);

const chapterSix = chapter(
  "6",
  "Results, Testing and Discussion",
  `
<h3>6.1 Functional Outcomes</h3>
${paragraphList([
  "The finished prototype demonstrates the full backbone of the proposed platform. Users can sign up, log in, complete a profile, browse and search by skill, request exchanges, accept or reject requests, chat in real time, join browser-based video calls, receive live notifications, mark exchanges complete through bilateral agreement, and submit ratings. Persistent storage ensures that this state remains available after refresh. These outcomes are significant because they transform the project from a conceptual peer-learning idea into an operational full-stack system with observable multi-user workflows.",
  "The seeded demo data further improves the evaluation value of the platform. Instead of an empty system, the deployed application can show a realistic user list, multiple swap states, previous chat logs, completed call sessions, credits, and ratings. This allows project examiners to inspect different views and modules without needing to create all interactions manually during the demonstration.",
])}
<h3>6.2 Quality Observations</h3>
${paragraphList([
  "From a user-experience perspective, the project has reached a coherent prototype stage. The page organization is meaningful, the profile-first onboarding makes the matching logic understandable, the Explore and Search split reduces confusion, and the bell notification pattern provides a modern dashboard feeling. The project branding also contributes to presentation quality. The use of a custom logo, supportive layout, and clearly labeled modules makes the system suitable for capstone communication in addition to software demonstration.",
  "From a technical perspective, the most valuable outcome is the integration of persistent data and live communication. Many student prototypes demonstrate either UI or APIs or chat, but not a connected lifecycle spanning all of them. SkillBridge shows how stateful workflow, sockets, media signaling, and post-interaction ratings can be integrated around a single exchange entity. This integration is the strongest engineering result of the project.",
])}
<h3>6.3 Limitations and Risk Discussion</h3>
${paragraphList([
  "The project also has important limitations that should be evaluated honestly. Passwords are not yet hashed, meaning the current build is appropriate for a demo environment but not for public release. The recommendation model is keyword-based and therefore cannot understand semantic relationships or user history. Call reliability depends on the network because no TURN server has yet been integrated. There is also no moderator workflow, abuse reporting layer, or anti-spam control, all of which would become necessary in a scaled public community.",
  "Even within these limitations, the current build still succeeds as a major project because it demonstrates a realistic architecture and a functional core. The limitations are best understood not as failures but as the natural boundary between a capstone deliverable and a production-grade product. Documenting them is academically important because it separates implemented capability from aspirational scope.",
])}
<h3>6.4 Test Results</h3>
${paragraphList([
  "Functional testing was performed against major user workflows such as registration, profile completion, recommendation, swap request transitions, chat persistence, notification delivery, call joining, completion handshake, and rating submission. The test strategy was manual but systematic, aligned to the modular structure of the system. Particular attention was given to cases that previously caused instability during development, such as refresh behavior, page visibility after auth bootstrap, repeated rating submissions, completed-chat write restrictions, and cross-deployment route mismatches.",
  "The final state of the system supports successful execution of the critical demo scenarios. Some edge conditions remain subject to infrastructure variability, especially in WebRTC behavior across networks, but the application is strong enough to serve as a complete academic demonstration of the proposed idea.",
])}
${tableBlock("Table 6.1", "Functional test cases", ["ID", "Scenario", "Action", "Expected result"], testCases)}
<h3>6.5 Discussion</h3>
${paragraphList([
  "The project demonstrates that a reciprocal learning platform can be implemented with mainstream full-stack technologies while preserving product clarity. The most promising aspect is not any single feature in isolation, but the way the system ties them together around a unified exchange model. The value of the project lies in workflow cohesion: profiles drive discovery, discovery drives requests, requests unlock communication, communication produces credits and ratings, and ratings reinforce future trust. This loop gives the prototype a product logic stronger than that of a disconnected collection of features.",
  "For an academic major project, this cohesion is important. It shows that the team did not simply add chat, video, or search as isolated modules. Instead, these modules were integrated into a narrative structure meaningful to the domain problem. That is why the project has educational value even beyond the code itself.",
])}
`
);

const chapterSeven = chapter(
  "7",
  "Project Management, Deployment and Documentation",
  `
<h3>7.1 Phase-Wise Execution</h3>
${paragraphList([
  "The project was executed in iterative phases. February was used for problem framing, visual planning, and architecture sketching. March focused on UI construction and the controlled navigation model, including login, signup, profile completion, and the major page skeletons. April concentrated on backend integration, database persistence, chat, notifications, video calling, ratings, deployment debugging, and seeded demo data. The documentation and final packaging phase followed naturally as the system matured into a demonstrable state.",
  "This phased model was necessary because full-stack systems often expose hidden dependencies. For example, recommendation could not be meaningfully evaluated before profile data became persistent. Chat could not be considered complete without accepted swaps. Ratings made little sense before completion logic existed. By building in dependency order, the team reduced rework and ensured that each later feature was attached to a stable workflow foundation.",
])}
${timelineFigure}
<h3>7.2 Deployment Architecture</h3>
${paragraphList([
  "The deployed architecture uses Vercel for the React frontend, Railway for the Node.js backend, and Supabase for the PostgreSQL database. This selection balanced ease of deployment, free-tier accessibility, and relevance to current web engineering practice. Environment variables are used to bind API URLs and database connection strings, and health checks are provided at the backend root and under the /api/health endpoint. During deployment, issues such as incorrect Railway root directories, stale route versions, and socket path problems were encountered and resolved.",
  "The deployment experience became a valuable part of the project rather than a peripheral activity. It required understanding of build roots, service separation, environment scoping, database migration order, and WebSocket behavior across hosted environments. These are precisely the types of operational concerns that distinguish a product-minded engineering effort from a local-only classroom exercise.",
])}
<h3>7.3 Documentation Strategy</h3>
${paragraphList([
  "Project documentation was not deferred until the end. The codebase was progressively modularized, the backend README was extended with seed and setup instructions, the frontend page organization remained explicit, and the midterm presentation captured the evolution of scope and implementation status. The final report builds on these artifacts by consolidating the technical rationale, module behavior, diagrams, testing observations, and future scope into a formal capstone document.",
  "This documentation approach improves maintainability and evaluation readiness. A reviewer can inspect not only the running application but also the route structure, schema design, seeded activity, and deployment logic that support it. For future contributors, the report and appendices also serve as onboarding material.",
])}
`
);

const chapterEight = chapter(
  "8",
  "Summary and Conclusions",
  `
${paragraphList([
  "SkillBridge began as a response to a straightforward but meaningful question: why is there no dedicated platform where two people can systematically trade useful skills without reducing the interaction to either a paid course or a marketplace transaction? The project answered that question by designing and implementing a working web platform that combines identity, profile-based discovery, swap lifecycle management, persistent chat, live video, credits, ratings, and deployment-ready separation of concerns.",
  "The final prototype demonstrates that reciprocal learning can be modeled as a coherent software workflow. The system is not merely a visual mockup; it supports real state transitions and persistent multi-user interaction. Through seeded data and cloud deployment, the platform is also suitable for evaluation and presentation in an academic setting. The strongest conclusion of the project is that knowledge exchange can be treated as a product domain in its own right and that full-stack web technologies are sufficient to deliver a compelling proof of concept for it.",
  "At the same time, the project reveals the difference between a prototype and a production platform. Security hardening, moderation, scheduling, advanced matching, and more robust media infrastructure remain future concerns. Nevertheless, within the goals of a B.Tech major project, SkillBridge can be considered a successful implementation because it converts a socially relevant problem into a demonstrable, modular, and extensible software system.",
])}
`
);

const chapterNine = chapter(
  "9",
  "Future Work",
  `
${paragraphList([
  "There are several clear directions for future enhancement. The first is matching intelligence. The current keyword-overlap approach is transparent and effective for a prototype, but a richer model could consider user behavior, successful past swaps, rating quality, availability overlap, and semantic similarity between related skills. Machine learning or embedding-based recommendation could make the discovery layer much more adaptive and personalized.",
  "The second direction is production hardening. Password hashing, role-based admin tools, spam prevention, moderation, abuse reporting, and audit logging would all be necessary before public rollout. On the media side, the integration of a TURN server would significantly improve WebRTC reliability. Calendar-aware scheduling and reminders could also reduce friction in coordinating exchanges.",
  "The third direction is ecosystem expansion. A mobile application, certificate generation for completed learning journeys, portfolio export, mentor circles, group sessions, institution-specific onboarding, and tokenized or redeemable credit mechanics could all emerge from the same foundation. Because the current architecture cleanly separates persistence, routes, realtime events, and UI pages, it provides a practical base for these future additions.",
])}
`
);

const appendices = `
<div class="page-break"></div>
<h1>References</h1>
<ol class="reference-list">${references.map((ref) => `<li>${ref}</li>`).join("")}</ol>

<div class="page-break"></div>
<h1>Appendix A: API Catalogue</h1>
${paragraphList([
  "This appendix summarizes the major REST interfaces exposed by the SkillBridge backend. The list is useful for understanding how the frontend pages map to backend responsibilities and how persistence is coordinated through route groups.",
])}
${tableBlock("Table A.1", "API catalogue of the SkillBridge backend", ["Method", "Endpoint", "Access", "Purpose"], apiRows)}

<div class="page-break"></div>
<h1>Appendix B: Database Dictionary</h1>
${paragraphList([
  "This appendix provides a compact dictionary of the final PostgreSQL schema used by the hosted SkillBridge backend. The schema was designed to preserve exchange state across refresh, redeploy, and testing sessions.",
])}
${tableBlock("Table B.1", "Database dictionary", ["Table", "Key columns", "Purpose"], dbDictionary)}

<div class="page-break"></div>
<h1>Appendix C: Functional Test Matrix</h1>
${paragraphList([
  "The following matrix captures the primary functional scenarios considered during manual testing. The table is especially useful for capstone evaluation because it shows how the implementation was validated beyond static page rendering.",
])}
${tableBlock("Table C.1", "Functional test matrix", ["ID", "Scenario", "Action", "Expected result"], testCases)}

<div class="page-break"></div>
<h1>Appendix D: Frontend Module Summary</h1>
${paragraphList([
  "This appendix describes the key React modules that shape the user experience. The page list demonstrates that the frontend is organized by domain responsibility rather than as a single monolithic component tree.",
])}
${tableBlock("Table D.1", "Frontend module summary", ["Module", "Responsibility"], uiModules)}

<div class="page-break"></div>
<h1>Appendix E: Demo Dataset Summary</h1>
${paragraphList([
  "To support a realistic project demonstration, the backend includes seed data for baseline users, approximately twenty additional users, and a companion activity seed. The seeded activity covers pending, accepted, rejected, and completed swaps; persistent chat history; call invites; video sessions; and ratings. This dataset ensures that multiple pages of the application have meaningful content during evaluation.",
  "The demo dataset is not merely cosmetic. It acts as a controlled environment in which the recommendation view, pagination logic, notification bell, call summaries, rating aggregation, and profile trust signals can all be inspected without needing to recreate the entire platform state manually in front of evaluators.",
])}
${unordered([
  "Base seeded users for faculty-approved demo credentials.",
  "Approximately 20 additional users with diverse teach and learn profiles.",
  "Swaps in pending, accepted, completed, and rejected states.",
  "Persistent message trails across selected accepted and completed swaps.",
  "Video sessions with duration, credit awards, and call invite history.",
  "Call and connection ratings to populate profile trust indicators.",
])}
`;

const reportHtml = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${reportMeta.title}</title>
<style>
  @page { size: A4; margin: 3cm; }
  body { font-family: "Times New Roman", serif; font-size: 12pt; line-height: 1.5; color: #111; }
  h1, h2, h3 { font-family: "Times New Roman", serif; margin: 0 0 10pt 0; }
  h1 { font-size: 20pt; text-align: center; text-transform: uppercase; }
  h2 { font-size: 16pt; margin-top: 10pt; }
  h3 { font-size: 13pt; margin-top: 12pt; }
  p { margin: 0 0 10pt 0; text-align: justify; }
  ul, ol { margin: 0 0 10pt 22pt; }
  li { margin-bottom: 6pt; }
  .page-break { page-break-before: always; }
  .cover-page { text-align: center; padding-top: 20pt; }
  .logo { width: 180pt; margin: 0 auto 18pt auto; display: block; }
  .cover-title { font-size: 24pt; line-height: 1.25; text-transform: none; }
  .cover-subtitle, .submitted-label, .advisor-line, .university-line { text-align: center; }
  .degree-title { font-size: 20pt; text-align: center; }
  .branch-title { font-size: 16pt; text-align: center; font-style: italic; }
  .student-table { width: 100%; border-collapse: collapse; margin: 12pt 0 18pt; }
  .student-table td { border: 1px solid #444; padding: 6pt; font-size: 11pt; }
  .signature-grid { width: 100%; margin-top: 26pt; }
  .signature-grid.two-up .signature-card { width: 46%; display: inline-block; vertical-align: top; margin-right: 3%; }
  .signature-card { width: 31%; display: inline-block; vertical-align: top; margin-right: 2%; }
  .signature-line { border-top: 1px solid #111; margin: 24pt 0 6pt; }
  .contents-list li { margin-bottom: 4pt; }
  .reference-list li { margin-bottom: 8pt; text-align: justify; }
  .report-table { width: 100%; border-collapse: collapse; margin: 8pt 0 14pt; }
  .report-table th, .report-table td { border: 1px solid #444; padding: 6pt; vertical-align: top; }
  .report-table th { background: #eaeaea; text-align: left; }
  .table-caption { font-weight: bold; margin: 8pt 0 6pt; text-align: center; }
  .figure-block { margin: 10pt 0 16pt; }
  .figure-body { padding: 6pt 0; }
  .figure-caption { text-align: center; font-size: 10.5pt; }
  .diagram-table { width: 100%; border-collapse: separate; border-spacing: 6pt; }
  .diagram-table td { border: 1px solid #444; padding: 8pt; text-align: center; vertical-align: middle; }
  .diagram-table.compact td { padding: 6pt; }
  .diagram-table .arrow { border: none; font-size: 16pt; width: 18pt; }
  .diagram-table .diagram-sub { font-style: italic; border: none; padding: 4pt 0 0; }
  .timeline-table td.filled { background: #dbeee0; font-weight: bold; text-align: center; }
  .er-table td:first-child { font-weight: bold; }
</style>
</head>
<body>
${frontMatter}
${chapterOne}
${chapterTwo}
${chapterThree}
${chapterFour}
${chapterFive}
${chapterSix}
${chapterSeven}
${chapterEight}
${chapterNine}
${appendices}
</body>
</html>`;

const boundary = "----=_NextPart_SkillBridge_Report_0001";
const logoBase64 = fs.existsSync(logoPath) ? fs.readFileSync(logoPath).toString("base64") : "";
const mht = [
  "MIME-Version: 1.0",
  `Content-Type: multipart/related; boundary=\"${boundary}\"; type=\"text/html\"`,
  "",
  `--${boundary}`,
  "Content-Location: file:///C:/skillbridge-report.html",
  "Content-Transfer-Encoding: 8bit",
  'Content-Type: text/html; charset=\"utf-8\"',
  "",
  reportHtml,
  "",
  `--${boundary}`,
  "Content-Location: skillbridge-logo.png",
  "Content-Transfer-Encoding: base64",
  "Content-Type: image/png",
  "",
  logoBase64,
  "",
  `--${boundary}--`,
  "",
].join("\\r\\n");

const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="mht" ContentType="message/rfc822"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    <w:altChunk r:id="htmlChunk"/>
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1701" w:right="1701" w:bottom="1701" w:left="1701" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

const documentRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="htmlChunk" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/aFChunk" Target="afchunk.mht"/>
</Relationships>`;

fs.rmSync(outputDir, { recursive: true, force: true });
ensureDir(path.join(packageDir, "_rels"));
ensureDir(path.join(packageDir, "word", "_rels"));

fs.writeFileSync(path.join(outputDir, "SkillBridge_Final_Project_Report.html"), reportHtml, "utf8");
fs.writeFileSync(path.join(packageDir, "[Content_Types].xml"), contentTypesXml, "utf8");
fs.writeFileSync(path.join(packageDir, "_rels", ".rels"), rootRelsXml, "utf8");
fs.writeFileSync(path.join(packageDir, "word", "document.xml"), documentXml, "utf8");
fs.writeFileSync(path.join(packageDir, "word", "_rels", "document.xml.rels"), documentRelsXml, "utf8");
fs.writeFileSync(path.join(packageDir, "word", "afchunk.mht"), mht, "utf8");

console.log("Report source generated at:", outputDir);
