import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {
getAuth,
signInWithEmailAndPassword,
signOut,
onAuthStateChanged,
sendPasswordResetEmail
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
getFirestore,
doc,
setDoc,
getDoc,
collection,
addDoc,
deleteDoc,
getDocs,
serverTimestamp
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const firebaseConfig = {
apiKey: 'AIzaSyCgcw07q5D-KUFQTjJyYdwzjBd8aV53rjU',
authDomain: 'minah-international.firebaseapp.com',
projectId: 'minah-international',
storageBucket: 'minah-international.firebasestorage.app',
messagingSenderId: '306825932672',
appId: '1:306825932672:web:c8707c3d954c999264db65',
measurementId: 'G-Z7PPE3H7H0'
};

// Admin email (set password to admin@2026 in Firebase Authentication)
const ADMIN_EMAIL = 'admin@minahinternational.com';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = id => document.getElementById(id);

let current = null;

const collections = {
'Students': 'students',
'Teachers': 'teachers',
'Classes and Subjects': 'classes_subjects',
'Attendance': 'attendance',
'Examination Results': 'results'
};

const fieldMap = {
'Students': ['studentName', 'studentId', 'className'],
'Teachers': ['name', 'email', 'phone', 'subject'],
'Classes and Subjects': ['className', 'subjectName', 'subjectCode', 'room'],
'Attendance': ['studentId', 'date', 'status'],
'Examination Results': ['studentId', 'subject', 'exam', 'score']
};

function say(t) {
$('authMessage').textContent = t;
}

function esc(x) {
return String(x ?? '').replace(/[&<>"']/g, c => ({
'&': '&amp;',
'<': '&lt;',
'>': '&gt;',
'"': '&quot;',
"'": '&#39;'
}[c]));
}

// Hide parent signup elements if still present in HTML
if ($('signupToggle')) $('signupToggle').classList.add('hidden');
if ($('nameWrap')) $('nameWrap').classList.add('hidden');
if ($('confirmWrap')) $('confirmWrap').classList.add('hidden');
if ($('authTitle')) $('authTitle').textContent = 'MINAH INTERNATIONAL Portal';
if ($('authHint')) $('authHint').textContent = 'Sign in with your administrator or staff email and password.';

$('resetPassword').onclick = async () => {
let email = $('email').value.trim().toLowerCase();
if (!email) return say('Enter your email first, then select Forgot password.');
try {
await sendPasswordResetEmail(auth, email);
say('Password reset email sent. Check your inbox.');
} catch (e) {
say(e.message);
}
};

$('authForm').onsubmit = async e => {
e.preventDefault();
say('Signing in…');
const email = $('email').value.trim().toLowerCase();
const password = $('password').value;
try {
await signInWithEmailAndPassword(auth, email, password);
} catch (err) {
say(authError(err));
}
};

function authError(e) {
return ({
'auth/invalid-credential': 'Email or password is incorrect.',
'auth/user-not-found': 'No account found with this email.',
'auth/wrong-password': 'Incorrect password.',
'auth/too-many-requests': 'Too many attempts. Please wait and try again.'
})[e.code] || e.message || 'Authentication failed.';
}

onAuthStateChanged(auth, async user => {
if (!user) {
current = null;
$('appView').classList.add('hidden');
$('authView').classList.remove('hidden');
return;
}
try {
const snap = await getDoc(doc(db, 'users', user.uid));
let profile = snap.exists() ? snap.data() : {};
const isAdmin = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
let role = isAdmin ? 'admin' : (profile.role === 'teacher' ? 'teacher' : 'staff');

current = {
uid: user.uid,
email: user.email,
name: profile.name || user.displayName || (isAdmin ? 'Administrator' : user.email),
role
};

if (isAdmin && profile.role !== 'admin') {
await setDoc(doc(db, 'users', user.uid), {
uid: user.uid,
email: user.email,
name: current.name,
role: 'admin',
updatedAt: serverTimestamp()
}, { merge: true });
}
showApp();
} catch (err) {
say('Could not load account permissions: ' + err.message);
}
});

function showApp() {
$('authView').classList.add('hidden');
$('appView').classList.remove('hidden');
$('welcome').textContent = 'Welcome, ' + current.name;
$('userChip').textContent = current.role.toUpperCase();
document.querySelectorAll('#nav button').forEach(b => {
b.classList.toggle('hidden', !allowed(current.role, b.dataset.page));
});
render('Dashboard');
}

function allowed(role, page) {
if (role === 'admin') return true;
return [
'Dashboard',
'Students',
'Teachers',
'Classes and Subjects',
'Attendance',
'Examination Results',
'Settings'
].includes(page);
}

$('logout').onclick = () => signOut(auth);
$('menuToggle').onclick = () => $('sidebar').classList.toggle('open');
$('nav').onclick = e => {
let b = e.target.closest('[data-page]');
if (b && allowed(current.role, b.dataset.page)) render(b.dataset.page);
};

async function rowsFor(page) {
let col = collections[page];
if (!col) return [];
const s = await getDocs(collection(db, col));
return s.docs.map(d => ({ id: d.id, ...d.data() }));
}

function navSelect(page) {
document.querySelectorAll('#nav button').forEach(b => {
b.classList.toggle('selected', b.dataset.page === page);
});
}

async function render(page) {
$('sidebar').classList.remove('open');
navSelect(page);

if (!allowed(current.role, page)) {
return ($('pageContent').innerHTML = '<h1>Access restricted</h1>');
}

if (page === 'Dashboard') {
$('pageContent').innerHTML =
'<h1>Dashboard</h1><div class="panel"><h3>MINAH INTERNATIONAL</h3><p>Secure Firebase portal. Signed in as <b>' +
esc(current.role) +
'</b>.</p><p>Records are stored in Firestore and available across authorized devices.</p></div>';
return;
}

if (page === 'Settings') {
$('pageContent').innerHTML =
'<h1>Settings</h1><div class="panel"><p>Email: <b>' +
esc(current.email) +
'</b></p><p>Role: <b>' +
esc(current.role) +
'</b></p><button class="secondary" id="signout">Sign out</button></div>';
$('signout').onclick = () => signOut(auth);
return;
}

if (page === 'Reports') {
if (current.role !== 'admin') {
return ($('pageContent').innerHTML = '<h1>Access restricted</h1>');
}
$('pageContent').innerHTML =
'<h1>Reports</h1><div class="panel"><p id="reportStatus">Preparing live totals…</p><div id="reportTotals"></div><button class="secondary" id="reportRefresh">Refresh</button></div>';

async function reports() {
try {
let counts = {};
for (const [label, col] of Object.entries(collections)) {
counts[label] = (await getDocs(collection(db, col))).size;
}
$('reportStatus').textContent = 'Live Firestore record counts';
$('reportTotals').innerHTML =
'<ul>' +
Object.entries(counts)
.map(([k, v]) => '<li><b>' + esc(k) + ':</b> ' + v + '</li>')
.join('') +
'</ul>';
} catch (e) {
$('reportStatus').textContent = 'Report query failed: ' + e.message;
}
}
$('reportRefresh').onclick = reports;
reports();
return;
}

if (!collections[page]) return;

const fields = fieldMap[page] || [];
const labels = fields.map(f => f.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()));
const canWrite = current.role === 'admin';

$('pageContent').innerHTML =
'<h1>' + esc(page) + '</h1><div class="panel">' +
'<button class="secondary" id="refresh">Refresh records</button>' +
'<p id="status" class="muted">Loading…</p>' +
(canWrite
? '<form id="add" class="form-grid">' +
labels.map((l, i) => '<label>' + esc(l) + '<input name="f' + i + '" required></label>').join('') +
'<button class="primary">Add record</button></form>'
: '<p class="muted">Read-only view.</p>') +
'<div class="table-wrap"><table><thead><tr>' +
labels.map(l => '<th>' + esc(l) + '</th>').join('') +
(canWrite ? '<th>Action</th>' : '') +
'</tr></thead><tbody id="rows"></tbody></table></div></div>';

async function draw() {
try {
let data = await rowsFor(page);
$('status').textContent = data.length + ' record(s)';
$('rows').innerHTML = data.length
? data
.map(
r =>
'<tr>' +
fields.map(f => '<td>' + esc(r[f]) + '</td>').join('') +
(canWrite
? '<td><button class="secondary danger" data-id="' + esc(r.id) + '">Delete</button></td>'
: '') +
'</tr>'
)
.join('')
: '<tr><td class="empty" colspan="' +
(fields.length + (canWrite ? 1 : 0)) +
'">No records found.</td></tr>';
} catch (err) {
$('status').textContent = 'Firestore error: ' + err.message;
}
}

$('refresh').onclick = draw;
await draw();

if (canWrite) {
$('add').onsubmit = async e => {
e.preventDefault();
let obj = {};
fields.forEach((f, i) => (obj[f] = e.target['f' + i].value.trim()));
try {
await addDoc(collection(db, collections[page]), { ...obj, createdAt: serverTimestamp() });
e.target.reset();
await draw();
} catch (err) {
$('status').textContent = 'Save failed: ' + err.message;
}
};

$('rows').onclick = async e => {
let b = e.target.closest('[data-id]');
if (b && confirm('Delete this record?')) {
try {
await deleteDoc(doc(db, collections[page], b.dataset.id));
await draw();
} catch (err) {
