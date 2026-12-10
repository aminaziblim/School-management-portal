import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile,
    sendEmailVerification,
    sendPasswordResetEmail,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
    getFirestore,
    doc,
    setDoc,
    getDoc,
    collection,
    addDoc,
    deleteDoc,
    getDocs,
    query,
    where,
    serverTimestamp,
    updateDoc,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
const firebaseConfig = {
    apiKey: "AIzaSyCgcw07q5D-KUFQTjJyYdwzjBd8aV53rjU",
    authDomain: "minah-international.firebaseapp.com",
    projectId: "minah-international",
    storageBucket: "minah-international.firebasestorage.app",
    messagingSenderId: "306825932672",
    appId: "1:306825932672:web:c8707c3d954c999264db65",
    measurementId: "G-Z7PPE3H7H0",
};
// Replace with the exact verified administrator email before deployment; mirror it in firestore.rules.
const ADMIN_EMAIL = "admin@minahinternational.com";
const app = initializeApp(firebaseConfig),
    auth = getAuth(app),
    db = getFirestore(app),
    $ = (id) => document.getElementById(id);
let current = null,
    mode = "login";
const collections = {
    Students: "students",
    Teachers: "teachers",
    Classes: "classes",
    Subjects: "subjects",
    Attendance: "attendance",
    "Examination Results": "results",
};
const fieldMap = {
    Students: ["studentName", "studentId", "className", "parentEmail"],
    Teachers: ["name", "email", "phone", "subject"],
    Classes: ["className", "classTeacher", "room"],
    Subjects: ["subjectName", "subjectCode", "className", "teacherEmail"],
    Attendance: ["studentId", "date", "status", "parentEmail", "teacherEmail"],
    "Examination Results": ["studentId", "subject", "exam", "score", "parentEmail"],
};
function say(t) {
    $("authMessage").textContent = t;
}
function esc(x) {
    return String(x ?? "").replace(
        /[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
    );
}
function setMode(m) {
    mode = m;
    const signup = m === "signup";
    $("authTitle").textContent = signup ? "Create parent account" : "Welcome back";
    $("authHint").textContent = signup
        ? "Parent self-registration. Staff accounts are created/assigned by the administrator."
        : "Sign in with your email address and password.";
    $("nameWrap").classList.toggle("hidden", !signup);
    $("confirmWrap").classList.toggle("hidden", !signup);
    $("fullName").required = signup;
    $("confirmPassword").required = signup;
    $("authSubmit").textContent = signup ? "Create parent account" : "Login";
    $("signupToggle").textContent = signup ? "Back to login" : "Create parent account";
    say("");
}
$("signupToggle").onclick = () => setMode(mode === "login" ? "signup" : "login");
$("resetPassword").onclick = async () => {
    let email = $("email").value.trim().toLowerCase();
    if (!email) return say("Enter your email first, then select Forgot password.");
    try {
        await sendPasswordResetEmail(auth, email);
        say("Password reset email sent. Check your inbox.");
    } catch (e) {
        say(e.message);
    }
};
$("authForm").onsubmit = async (e) => {
    e.preventDefault();
    say("Signing in…");
    const email = $("email").value.trim().toLowerCase(),
        password = $("password").value;
    try {
        if (mode === "signup") {
            if (password !== $("confirmPassword").value) throw Error("Passwords do not match.");
            const cred = await createUserWithEmailAndPassword(auth, email, password),
                name = $("fullName").value.trim();
            await updateProfile(cred.user, { displayName: name });
            await setDoc(doc(db, "users", cred.user.uid), {
                uid: cred.user.uid,
                name,
                email,
                role: "parent",
                createdAt: serverTimestamp(),
            });
            try {
                await sendEmailVerification(cred.user);
            } catch {}
            say("Parent account created. Verification email sent if available.");
        } else await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
        say(authError(err));
    }
};
function authError(e) {
    return (
        {
            "auth/invalid-credential": "Email or password is incorrect.",
            "auth/email-already-in-use": "An account already exists for this email.",
            "auth/weak-password": "Use a stronger password (at least 8 characters).",
            "auth/too-many-requests": "Too many attempts. Please wait and try again.",
        }[e.code] ||
        e.message ||
        "Authentication failed."
    );
}
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        current = null;
        $("appView").classList.add("hidden");
        $("authView").classList.remove("hidden");
        return;
    }
    try {
        const snap = await getDoc(doc(db, "users", user.uid));
        let profile = snap.exists() ? snap.data() : {};
        const admin =
            ADMIN_EMAIL.includes("@") && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() && user.emailVerified;
        let role = admin ? "admin" : ["teacher", "parent"].includes(profile.role) ? profile.role : "parent";
        current = { uid: user.uid, email: user.email, name: profile.name || user.displayName || user.email, role };
        if (!snap.exists() && !admin)
            await setDoc(doc(db, "users", user.uid), {
                uid: user.uid,
                email: user.email,
                name: current.name,
                role: "parent",
                createdAt: serverTimestamp(),
            });
        if (admin && profile.role !== "admin")
            await setDoc(
                doc(db, "users", user.uid),
                { uid: user.uid, email: user.email, name: current.name, role: "admin" },
                { merge: true }
            );
        showApp();
    } catch (err) {
        say("Could not load account permissions: " + err.message);
    }
});
function showApp() {
    $("authView").classList.add("hidden");
    $("appView").classList.remove("hidden");
    $("welcome").textContent = "Welcome, " + current.name;
    $("userChip").textContent = current.role.toUpperCase();
    document
        .querySelectorAll("#nav button")
        .forEach((b) => b.classList.toggle("hidden", !allowed(current.role, b.dataset.page)));
    render("Dashboard");
}
function allowed(role, page) {
    if (role === "admin") return true;
    if (role === "teacher")
        return [
            "Dashboard",
            "Students",
            "Teachers",
            "Classes",
            "Subjects",
            "Attendance",
            "Examination Results",
            "Settings",
        ].includes(page);
    return ["Dashboard", "Students", "Attendance", "Examination Results", "Settings"].includes(page);
}
$("logout").onclick = () => signOut(auth);
$("menuToggle").onclick = () => $("sidebar").classList.toggle("open");
$("nav").onclick = (e) => {
    let b = e.target.closest("[data-page]");
    if (b && allowed(current.role, b.dataset.page)) render(b.dataset.page);
};
async function rowsFor(page) {
    let col = collections[page];
    if (!col) return [];
    let ref = collection(db, col),
        q = ref;
    if (current.role === "parent")
        q = query(ref, where(page === "Parents" ? "email" : "parentEmail", "==", current.email));
    else if (current.role === "teacher")
        q = query(ref, where(page === "Teachers" ? "email" : "teacherEmail", "==", current.email));
    const s = await getDocs(q);
    return s.docs.map((d) => ({ id: d.id, ...d.data() }));
}
function navSelect(page) {
    document.querySelectorAll("#nav button").forEach((b) => b.classList.toggle("selected", b.dataset.page === page));
}
async function render(page) {
    $("sidebar").classList.remove("open");
    navSelect(page);
    if (!allowed(current.role, page)) return ($("pageContent").innerHTML = "<h1>Access restricted</h1>");
    if (page === "Dashboard") {
        $("pageContent").innerHTML =
            '<h1>Dashboard</h1><div class="panel"><h3>MINAH INTERNATIONAL</h3><p>Secure Firebase portal. Signed in as <b>' +
            esc(current.role) +
            "</b>.</p><p>Records are stored in Firestore and available across authorized devices.</p></div>";
        return;
    }
    if (page === "Settings") {
        $("pageContent").innerHTML =
            '<h1>Account</h1><div class="panel"><p>' +
            esc(current.email) +
            "</p><p>Role: <b>" +
            esc(current.role) +
            '</b></p><button class="secondary" id="signout">Sign out</button></div>';
        $("signout").onclick = () => signOut(auth);
        return;
    }
    if (page === "Reports") {
        if (current.role !== "admin") return ($("pageContent").innerHTML = "<h1>Access restricted</h1>");
        $("pageContent").innerHTML =
            '<h1>Reports</h1><div class="panel"><p id="reportStatus">Preparing live totals…</p><div id="reportTotals"></div><button class="secondary" id="reportRefresh">Refresh</button></div>';
        async function reports() {
            try {
                let counts = {};
                for (const [label, col] of Object.entries(collections)) {
                    counts[label] = (await getDocs(collection(db, col))).size;
                }
                $("reportStatus").textContent = "Live Firestore record counts";
                $("reportTotals").innerHTML =
                    "<ul>" +
                    Object.entries(counts)
                        .map(([k, v]) => "<li><b>" + esc(k) + ":</b> " + v + "</li>")
                        .join("") +
                    "</ul>";
            } catch (e) {
                $("reportStatus").textContent = "Report query failed: " + e.message;
            }
        }
        $("reportRefresh").onclick = reports;
        reports();
        return;
    }
    if (!collections[page]) return;
    const fields = fieldMap[page] || [],
        labels = fields.map((f) => f.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())),
        canWrite = current.role === "admin";
    $("pageContent").innerHTML =
        "<h1>" +
        esc(page) +
        '</h1><div class="panel"><button class="secondary" id="refresh">Refresh records</button><p id="status" class="muted">Loading…</p>' +
        (canWrite
            ? '<form id="add" class="form-grid">' +
              labels.map((l, i) => "<label>" + esc(l) + '<input name="f' + i + '" required></label>').join("") +
              '<button class="primary">Add record</button></form>'
            : '<p class="muted">Read-only view. Records shown are limited to your account association.</p>') +
        '<div class="table-wrap"><table><thead><tr>' +
        labels.map((l) => "<th>" + esc(l) + "</th>").join("") +
        (canWrite ? "<th>Action</th>" : "") +
        '</tr></thead><tbody id="rows"></tbody></table></div></div>';
    async function draw() {
        try {
            let data = await rowsFor(page);
            $("status").textContent = data.length + " record(s)";
            $("rows").innerHTML = data.length
                ? data
                      .map(
                          (r) =>
                              "<tr>" +
                              fields.map((f) => "<td>" + esc(r[f]) + "</td>").join("") +
                              (canWrite
                                  ? '<td><button class="secondary danger" data-id="' +
                                    esc(r.id) +
                                    '">Delete</button></td>'
                                  : "") +
                              "</tr>"
                      )
                      .join("")
                : '<tr><td class="empty" colspan="' +
                  (fields.length + (canWrite ? 1 : 0)) +
                  '">No records found.</td></tr>';
        } catch (err) {
            $("status").textContent = "Firestore error: " + err.message;
        }
    }
    $("refresh").onclick = draw;
    await draw();
    if (canWrite) {
        $("add").onsubmit = async (e) => {
            e.preventDefault();
            let obj = {};
            fields.forEach((f, i) => (obj[f] = e.target["f" + i].value.trim()));
            try {
                await addDoc(collection(db, collections[page]), { ...obj, createdAt: serverTimestamp() });
                e.target.reset();
                await draw();
            } catch (err) {
                $("status").textContent = "Save failed: " + err.message;
            }
        };
        $("rows").onclick = async (e) => {
            let b = e.target.closest("[data-id]");
            if (b && confirm("Delete this record?"))
                try {
                    await deleteDoc(doc(db, collections[page], b.dataset.id));
                    await draw();
                } catch (err) {
                    $("status").textContent = "Delete failed: " + err.message;
                }
        };
    }
}
setMode("login");
