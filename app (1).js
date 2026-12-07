/* ====== SET THE ADMINISTRATOR EMAIL HERE (only this email can be admin) ====== */
const ADMIN_EMAIL = "admin@minah.com";
/* ============================================================================ */

const $=id=>document.getElementById(id);
let mode="signup";
const keys={users:"minah_users",data:"minah_data",session:"minah_session"};
const EMPTY={"Students":[],"Teachers":[],"Fees & Payments":[],"Examination Results":[],"Classes & Subjects":[],"Attendance":[],"Reports":[]};
let data=JSON.parse(localStorage.getItem(keys.data)||JSON.stringify(EMPTY));
Object.keys(EMPTY).forEach(k=>{if(!data[k])data[k]=[]});
let currentUser=null;

const ADMIN_NAV=[["Dashboard","▦ Dashboard"],["Students","♙ Students"],["Teachers","♟ Teachers"],["Classes & Subjects","▤ Classes & Subjects"],["Attendance","▣ Attendance"],["Fees & Payments","▣ Fees & Payments"],["Examination Results","🏆 Examination Results"],["Reports","▥ Reports"],["Settings","⚙ Settings"]];
const PARENT_NAV=[["My Child","♙ My Child"],["Attendance","▣ Attendance"],["Fees & Payments","▣ Fees & Payments"],["Examination Results","🏆 Examination Results"]];

function persist(){localStorage.setItem(keys.data,JSON.stringify(data))}
function roleOf(email){return email===ADMIN_EMAIL.toLowerCase()?"admin":"parent"}
function getUsers(){return JSON.parse(localStorage.getItem(keys.users)||"[]")}

/* ---------- Auth screen ---------- */
function updateAuthUI(){
  const signup=mode==="signup",parent=$("role").value==="parent";
  $("signupTab").classList.toggle("active",signup);
  $("loginTab").classList.toggle("active",!signup);
  $("authTitle").textContent=signup?"Join MINAH INTERNATIONAL":"Welcome Back";
  $("authHint").textContent=signup?"Fill in the details below to create your account.":"Enter your email and password to login.";
  $("nameLabel").classList.toggle("hidden",!signup);
  $("confirmLabel").classList.toggle("hidden",!signup);
  $("studentLabel").classList.toggle("hidden",!(signup&&parent));
  $("fullName").required=signup;
  $("confirmPassword").required=signup;
  $("studentId").required=signup&&parent;
  $("password").autocomplete=signup?"new-password":"current-password";
  $("authSubmit").textContent=signup?"Sign Up":"Login";
  $("authMessage").textContent="";
}
function setMode(m){mode=m;updateAuthUI()}
$("signupTab").onclick=()=>setMode("signup");
$("loginTab").onclick=()=>setMode("login");
$("role").onchange=updateAuthUI;

$("authForm").onsubmit=e=>{
  e.preventDefault();
  const email=$("email").value.trim().toLowerCase(),password=$("password").value,name=$("fullName").value.trim();
  const chosen=$("role").value,msg=t=>{$("authMessage").textContent=t};
  const users=getUsers();
  if(mode==="signup"){
    if(chosen==="admin"&&email!==ADMIN_EMAIL.toLowerCase())return msg("Only the school administrator can register as Admin. Choose Parent instead.");
    if(chosen==="parent"&&email===ADMIN_EMAIL.toLowerCase())return msg("This email belongs to the administrator. Choose Admin.");
    if(password!==$("confirmPassword").value)return msg("Passwords do not match.");
    if(users.some(u=>u.email===email))return msg("An account with this email already exists.");
    const user={email,password,name,studentId:chosen==="parent"?$("studentId").value.trim():""};
    users.push(user);localStorage.setItem(keys.users,JSON.stringify(users));
    localStorage.setItem(keys.session,JSON.stringify({email}));
    showApp(user);
  }else{
    const user=users.find(u=>u.email===email&&u.password===password);
    if(!user)return msg("Invalid email or password.");
    if(roleOf(user.email)!==chosen)return msg(chosen==="admin"?"This account is not an administrator account.":"This is the administrator account. Choose Admin to log in.");
    localStorage.setItem(keys.session,JSON.stringify({email:user.email}));
    showApp(user);
  }
};

/* ---------- App shell ---------- */
function showApp(user){
  currentUser={...user,role:roleOf(user.email)};
  const nav=currentUser.role==="admin"?ADMIN_NAV:PARENT_NAV;
  $("nav").innerHTML=nav.map(([p,l],i)=>`<button data-page="${p}" class="${i===0?"selected":""}">${l}</button>`).join("");
  $("authView").classList.add("hidden");$("appView").classList.remove("hidden");
  $("welcome").textContent=`Welcome, ${user.name||"User"} 👋`;
  $("userChip").textContent=(currentUser.role==="admin"?"Admin · ":"Parent · ")+(user.name||"");
  closeMenu();
  render(nav[0][0]);
}
function closeMenu(){document.querySelector(".sidebar").classList.remove("open");$("backdrop").classList.remove("show")}
function toggleMenu(){const s=document.querySelector(".sidebar");s.classList.toggle("open");$("backdrop").classList.toggle("show",s.classList.contains("open"))}
$("menuToggle").onclick=toggleMenu;
$("backdrop").onclick=closeMenu;
$("logout").onclick=()=>{localStorage.removeItem(keys.session);currentUser=null;closeMenu();$("appView").classList.add("hidden");$("authView").classList.remove("hidden");$("password").value="";setMode("login")};
$("nav").onclick=e=>{
  const b=e.target.closest("button[data-page]");if(!b)return;
  document.querySelectorAll("#nav button").forEach(x=>x.classList.remove("selected"));
  b.classList.add("selected");render(b.dataset.page);closeMenu();
};

/* ---------- Pages ---------- */
function render(page){
  if(!currentUser)return;
  if(currentUser.role==="parent")return renderParent(page);
  renderAdmin(page);
}

function tableHTML(fields,rows,emptyMsg){
  return `<div class="table-wrap"><table><thead><tr>${fields.map(f=>`<th>${f}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${fields.map(f=>`<td>${escapeHTML(r[f]||"")}</td>`).join("")}</tr>`).join("")||`<tr><td colspan="${fields.length}" class="empty">${emptyMsg}</td></tr>`}</tbody></table></div>`;
}

function renderParent(page){
  const c=$("pageContent"),sid=(currentUser.studentId||"").toLowerCase();
  const child=data.Students.find(s=>(s["Student ID"]||"").toLowerCase()===sid);
  const mine=list=>data[list].filter(r=>(r["Student ID"]||"").toLowerCase()===sid);
  if(page==="Attendance"){
    const cls=child?child["Class"]:"";
    c.innerHTML=`<div class="page-heading"><h2>Attendance${cls?" – "+escapeHTML(cls):""}</h2></div>`+tableHTML(["Class","Date","Present Count","Absent Count"],data.Attendance.filter(r=>cls&&r["Class"]===cls),"No attendance records for your child's class yet.");
  }else if(page==="Fees & Payments"){
    c.innerHTML=`<div class="page-heading"><h2>Fees & Payments</h2></div>`+tableHTML(["Student Name","Student ID","Amount (GH₵)","Payment Date","Status"],mine("Fees & Payments"),"No fee records for your child yet.");
  }else if(page==="Examination Results"){
    c.innerHTML=`<div class="page-heading"><h2>Examination Results</h2></div>`+tableHTML(["Student Name","Student ID","Class","Subject","Score","Term"],mine("Examination Results"),"No results uploaded for your child yet.");
  }else{
    c.innerHTML=`<div class="page-heading"><h2>My Child</h2></div><div class="panel">${child?`<p><b>Name:</b> ${escapeHTML(child["Full Name"])}</p><p><b>Student ID:</b> ${escapeHTML(child["Student ID"])}</p><p><b>Class:</b> ${escapeHTML(child["Class"]||"")}</p>`:`<p>No student found with ID <b>${escapeHTML(currentUser.studentId||"")}</b>. Please check with the school office.</p>`}</div>
    <div class="stats" style="margin-top:16px"><div class="stat"><small>Fee Records</small><strong>${mine("Fees & Payments").length}</strong></div><div class="stat"><small>Results</small><strong>${mine("Examination Results").length}</strong></div></div>`;
  }
}

function renderAdmin(page){
  const c=$("pageContent");
  if(page==="Dashboard"){c.innerHTML=`<div class="stats"><div class="stat"><small>Total Students</small><strong>${data.Students.length}</strong></div><div class="stat"><small>Total Teachers</small><strong>${data.Teachers.length}</strong></div><div class="stat"><small>Fee Records</small><strong>${data["Fees & Payments"].length}</strong></div><div class="stat"><small>Results Uploaded</small><strong>${data["Examination Results"].length}</strong></div></div><div class="panels"><div class="panel"><h3>School Overview</h3><p>Manage student and teacher records, attendance, fees, and examination results from the menu.</p></div><div class="panel"><h3>Quick Actions</h3><div class="quick">${["Students","Teachers","Fees & Payments","Examination Results"].map(p=>`<button onclick="render('${p}')">+ ${p==="Examination Results"?"Upload Results":p==="Fees & Payments"?"Record Fee":"Add "+p.slice(0,-1)}</button>`).join("")}</div></div></div>`;return}
  if(page==="Settings"){c.innerHTML=`<div class="panel"><h3>Settings</h3><p>School: MINAH INTERNATIONAL</p><p>Portal data is saved in this browser for this demo.</p><button class="primary" onclick="if(confirm('Clear all portal records?')){data=JSON.parse(JSON.stringify(EMPTY));persist();render('Dashboard')}">Clear Demo Records</button></div>`;return}
  const fields=page==="Students"?["Full Name","Student ID","Class","Guardian Contact"]:page==="Teachers"?["Full Name","Staff ID","Subject","Email"]:page==="Fees & Payments"?["Student Name","Student ID","Amount (GH₵)","Payment Date","Status"]:page==="Examination Results"?["Student Name","Student ID","Class","Subject","Score","Term"]:page==="Attendance"?["Class","Date","Present Count","Absent Count"]:page==="Classes & Subjects"?["Class Name","Subject","Class Teacher"]:["Report Title","Description"];
  const rows=data[page]||[];
  c.innerHTML=`<div class="page-heading"><h2>${page}</h2><button class="primary" onclick="exportCSV('${page}')">Export CSV</button></div><div class="panel"><form class="form-row" id="recordForm">${fields.map((f,i)=>`<input name="f${i}" placeholder="${f}" aria-label="${f}" ${i===0?"required":""} ${f.includes("Date")?'type="date"':f.includes("Amount")||f==="Score"||f.includes("Count")?'type="number"':''}>`).join("")}<button class="primary" type="submit">Add Record</button></form></div><div class="table-wrap" style="margin-top:16px"><table><thead><tr>${fields.map(f=>`<th>${f}</th>`).join("")}<th>Action</th></tr></thead><tbody>${rows.map((r,i)=>`<tr>${fields.map(f=>`<td>${escapeHTML(r[f]||"")}</td>`).join("")}<td><button onclick="removeRecord('${page}',${i})">Delete</button></td></tr>`).join("")||`<tr><td colspan="${fields.length+1}" class="empty">No records yet. Add your first record above.</td></tr>`}</tbody></table></div>`;
  $("recordForm").onsubmit=e=>{e.preventDefault();const r={};fields.forEach((f,i)=>r[f]=e.target.elements["f"+i].value.trim());data[page].push(r);persist();render(page)};
}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function removeRecord(page,i){if(currentUser?.role!=="admin")return;if(confirm("Delete this record?")){data[page].splice(i,1);persist();render(page)}}
function exportCSV(page){if(currentUser?.role!=="admin")return;const rows=data[page]||[];if(!rows.length){alert("There are no records to export.");return}const headers=Object.keys(rows[0]),csv=[headers.join(","),...rows.map(r=>headers.map(h=>'"'+String(r[h]||"").replace(/"/g,'""')+'"').join(","))].join("\r\n"),blob=new Blob([csv],{type:"text/csv"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=page.replace(/[^a-z0-9]/gi,"_")+".csv";a.click();URL.revokeObjectURL(url)}

if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.error));
const saved=JSON.parse(localStorage.getItem(keys.session)||"null");
const savedUser=saved&&getUsers().find(u=>u.email===saved.email);
if(savedUser)showApp(savedUser);else setMode("signup");
