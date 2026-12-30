/* ============================================================
   SkillSwap — plain JavaScript, কোনো framework নয়।
   দলের সবাই যেন বুঝতে পারে, তাই অংশে অংশে Bangla comment।
   Data: Firebase Firestore (profiles/posts/swaps) + localStorage fallback।
   ============================================================ */
"use strict";

/* ---------- Firebase connect (ব্যর্থ হলে app তবু চলবে) ---------- */
var db = null;
try {
  firebase.initializeApp({
    apiKey: "AIzaSyBxsare7pNieAZfySiS1iqKVB6iDYUFDfk",
    authDomain: "skillswap-68d4a.firebaseapp.com",
    projectId: "skillswap-68d4a",
    storageBucket: "skillswap-68d4a.firebasestorage.app",
    messagingSenderId: "707361854806",
    appId: "1:707361854806:web:ca6b2cd9e6885f8a9e72f7",
    measurementId: "G-H6W657ZY05"
  });
  db = firebase.firestore();
} catch (e) { db = null; }

/* ---------- Skill-এর তালিকা (community cover-সহ) ---------- */
var SKILLS = [
  { name: "Photography", bn: "ফটোগ্রাফি", icon: "📷", grad: "linear-gradient(135deg,#f59e0b,#ef4444)", img: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80" },
  { name: "English Speaking", bn: "ইংরেজি বলা", icon: "🗣️", grad: "linear-gradient(135deg,#3b82f6,#8b5cf6)", img: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80" },
  { name: "C Programming", bn: "C প্রোগ্রামিং", icon: "💻", grad: "linear-gradient(135deg,#0ea5e9,#22c55e)", img: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=800&q=80" },
  { name: "Video Editing", bn: "ভিডিও এডিটিং", icon: "🎬", grad: "linear-gradient(135deg,#ec4899,#f97316)", img: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=800&q=80" },
  { name: "Guitar", bn: "গিটার", icon: "🎸", grad: "linear-gradient(135deg,#a855f7,#ec4899)", img: "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=800&q=80" },
  { name: "Excel", bn: "Excel", icon: "📊", grad: "linear-gradient(135deg,#16a34a,#84cc16)", img: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80" },
  { name: "Drawing", bn: "আঁকা", icon: "🎨", grad: "linear-gradient(135deg,#f43f5e,#f59e0b)", img: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=800&q=80" },
  { name: "Bangla Typing", bn: "বাংলা টাইপিং", icon: "⌨️", grad: "linear-gradient(135deg,#14b8a6,#3b82f6)", img: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80" }
];
/* পরিচিত skill-এর বাংলা↔English dictionary: user বাংলায় লিখলেও English mode-এ English দেখাবে, উল্টোটাও */
var SKILL_DICT = [
  ["রং করা", "Painting"], ["আঁকা", "Drawing"], ["রান্না", "Cooking"], ["গান", "Singing"],
  ["নাচ", "Dancing"], ["ছবি তোলা", "Photography"], ["ফটোগ্রাফি", "Photography"],
  ["ভিডিও এডিটিং", "Video Editing"], ["ইংরেজি", "English Speaking"], ["ইংরেজি বলা", "English Speaking"],
  ["গিটার", "Guitar"], ["কম্পিউটার", "Computer"], ["প্রোগ্রামিং", "Programming"],
  ["সেলাই", "Sewing"], ["মেকআপ", "Makeup"], ["খেলা", "Sports"], ["ক্রিকেট", "Cricket"],
  ["ফুটবল", "Football"], ["গণিত", "Math"], ["পদার্থ", "Physics"], ["রসায়ন", "Chemistry"],
  ["জীববিজ্ঞান", "Biology"], ["বাংলা টাইপিং", "Bangla Typing"], ["এক্সেল", "Excel"],
  ["ডিজাইন", "Design"], ["লেখালেখি", "Writing"], ["কবিতা", "Poetry"], ["হস্তশিল্প", "Handicraft"],
  ["বাগান করা", "Gardening"], ["যোগব্যায়াম", "Yoga"], ["সাঁতার", "Swimming"], ["দাবা", "Chess"],
  ["আবৃত্তি", "Recitation"], ["অভিনয়", "Acting"], ["মাটির কাজ", "Clay Work"],
  ["ক্যালিগ্রাফি", "Calligraphy"], ["মেহেদি", "Mehendi"], ["চুল কাটা", "Haircut"],
  ["ইলেকট্রিক কাজ", "Electric Work"], ["প্লাম্বিং", "Plumbing"], ["ড্রাইভিং", "Driving"],
  ["সাইকেল মেরামত", "Cycle Repair"]
];

var DEPT_LIST = ["CSE","EEE","BBA","English","Pharmacy","Textile","Architecture","SSC","HSC"];
function deptValue(selId, otherId) { var v = $(selId).value; return v === "Others" ? $(otherId).value.trim() : v; }
function setDept(selId, otherId, val) {
  if (val && DEPT_LIST.indexOf(val) < 0) { $(selId).value = "Others"; $(otherId).value = val; $(otherId).classList.remove("hidden"); }
  else { $(selId).value = val || "CSE"; $(otherId).value = ""; $(otherId).classList.add("hidden"); }
}
function wireDeptOther(selId, otherId) {
  $(selId).addEventListener("change", function () {
    var show = $(selId).value === "Others";
    $(otherId).classList.toggle("hidden", !show);
    if (show) $(otherId).focus();
  });
}

function skillLabel(name) {
  if (!name) return name;
  var trimmed = String(name).trim();
  for (var i = 0; i < SKILLS.length; i++) {
    if (SKILLS[i].name === trimmed || SKILLS[i].bn === trimmed)
      return state.lang === "bn" ? SKILLS[i].bn : SKILLS[i].name;
  }
  for (var j = 0; j < SKILL_DICT.length; j++) {
    if (trimmed === SKILL_DICT[j][0]) return state.lang === "bn" ? SKILL_DICT[j][0] : SKILL_DICT[j][1];
    if (trimmed.toLowerCase() === SKILL_DICT[j][1].toLowerCase())
      return state.lang === "bn" ? SKILL_DICT[j][0] : SKILL_DICT[j][1];
  }
  return name; // dictionary-তে না থাকলে যেমন লেখা তেমনই
}
function skillMeta(name) {
  for (var i = 0; i < SKILLS.length; i++) if (SKILLS[i].name === name) return SKILLS[i];
  return { icon: "✨", grad: "linear-gradient(135deg,#0e9f6e,#3b82f6)" };
}

/* Community cover: শুধু আসল ছবি, emoji/icon badge নয় (ছবি না এলে gradient) */
function coverHtml(meta, extraStyle) {
  return '<div class="comm-cover" style="background:' + meta.grad + (extraStyle || "") + '">' +
    (meta.img ? '<img class="comm-img" src="' + meta.img + '" alt="" loading="lazy" onerror="this.remove()">' : "") +
    "</div>";
}

/* ---------- নমুনা সদস্য (সব জায়গায় "নমুনা" লেবেল) ---------- */
var SAMPLES = [
  { id: "s1", name: "সাকিব হাসান", username: "sakib.video", type: "student", inst: "Southeast University", dept: "CSE", batch: "2023", skills: ["Video Editing", "Photography"], rating: 4.9, reviews: 32, credits: 18, swaps: 41, whatsapp: "01711000001", sample: true },
  { id: "s2", name: "তানিয়া রহমান", username: "tania.eng", type: "student", inst: "Dhaka University", dept: "English", batch: "2024", skills: ["English Speaking"], rating: 4.8, reviews: 27, credits: 14, swaps: 35, whatsapp: "01711000002", sample: true },
  { id: "s3", name: "রাফি উদ্দিন", username: "rafi.guitar", type: "student", inst: "BRAC University", dept: "BBA", batch: "2024", skills: ["Guitar"], rating: 4.6, reviews: 19, credits: 9, swaps: 22, whatsapp: "01711000003", sample: true },
  { id: "s4", name: "মেহেদী হাসান", username: "mehedi.code", type: "student", inst: "BUET", dept: "CSE", batch: "2022", skills: ["C Programming"], rating: 4.7, reviews: 24, credits: 21, swaps: 30, whatsapp: "01711000004", sample: true },
  { id: "s5", name: "নুসরাত জাহান", username: "nusrat.draw", type: "student", inst: "Dhaka College", dept: "Arts", batch: "2025", skills: ["Drawing"], rating: 4.4, reviews: 12, credits: 7, swaps: 15, whatsapp: "01711000005", sample: true },
  { id: "s6", name: "আরিফুল ইসলাম", username: "arif.excel", type: "general", profession: "চাকরিজীবী", district: "Dhaka", skills: ["Excel"], rating: 4.5, reviews: 16, credits: 11, swaps: 18, whatsapp: "01711000006", sample: true },
  { id: "s7", name: "শারমিন আক্তার", username: "sharmin.type", type: "general", profession: "Freelancer", district: "Chattogram", skills: ["Bangla Typing", "Excel"], rating: 4.2, reviews: 9, credits: 6, swaps: 11, whatsapp: "01711000007", sample: true },
  { id: "s8", name: "তৌহিদুল ইসলাম", username: "touhid.photo", type: "student", inst: "NSU", dept: "BBA", batch: "2023", skills: ["Photography"], rating: 3.8, reviews: 8, credits: 5, swaps: 9, whatsapp: "01711000008", sample: true },
  { id: "s9", name: "ফারিয়া হক", username: "faria.eng", type: "student", inst: "Southeast University", dept: "Pharmacy", batch: "2024", skills: ["English Speaking", "Drawing"], rating: 3.5, reviews: 6, credits: 4, swaps: 7, whatsapp: "01711000009", sample: true },
  { id: "s10", name: "ইমরান খান", username: "imran.edit", type: "student", inst: "DIU", dept: "CSE", batch: "2025", skills: ["Video Editing"], rating: 3.2, reviews: 4, credits: 3, swaps: 5, whatsapp: "01711000010", sample: true }
];
/* Referral code: নাম দিয়ে নয়, unique random professional code, যেমন SS-7K2PX9 */
function makeReferralCode() {
  var chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // গুলিয়ে যাওয়া অক্ষর (I, L, O, 0, 1) বাদ
  var code = "SS-";
  for (var i = 0; i < 6; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
  return code;
}
var SAMPLE_REFERRALS = ["SS-7K2PX9", "SS-4M8QRT", "SS-9BX3KD", "SS-2F6WZN", "SS-8H5JPL", "SS-3D9VXC", "SS-6N4KMB", "SS-5R7TQW", "SS-9P2XFH", "SS-4Z8LKD"];
SAMPLES.forEach(function (m, i) { m.referral = SAMPLE_REFERRALS[i]; m.photo = ""; });

var SAMPLE_POSTS = [
  { id: "p1", authorId: "s2", type: "teach", skill: "English Speaking", text: "প্রতিদিন সন্ধ্যায় ১ ঘণ্টা English speaking practice করাতে পারি।", time: Date.now() - 3600e3 * 5, sample: true },
  { id: "p2", authorId: "s8", type: "swap", skill: "Photography", text: "আমি Photography শেখাবো, বদলে Video Editing শিখতে চাই।", time: Date.now() - 3600e3 * 9, sample: true },
  { id: "p3", authorId: "s5", type: "learn", skill: "Guitar", text: "আমার কোনো skill নেই, Guitar শিখতে চাই।", time: Date.now() - 3600e3 * 26, sample: true },
  { id: "p4", authorId: "s4", type: "teach", skill: "C Programming", text: "C programming-এর basic থেকে loop, array পর্যন্ত শেখাতে পারি।", time: Date.now() - 3600e3 * 50, sample: true }
];

/* ---------- ভাষা (বাংলা / English) ---------- */
var I18N = {
  bn: { heroTag: "সময়ের বদলে সময়।", hero1: "শেখাও → credit আয়", hero2: "শেখো → credit খরচ", hero3: "গোপন রেটিং", dashPoint1: "র‍্যাঙ্কিং — গড় রেটিং অনুযায়ী", dashPoint2: "ফিড — পছন্দের স্কিল বেছে নাও", dashPoint3: "কমিউনিটি — প্রতিটা স্কিলের জন্য একটা", dashPoint4: "শেখালে credit বাড়ে · শিখলে খরচ · platform ৫০% রাখে", dashPoint5: "গোপন রেটিং · swap-এর পরেই WhatsApp", loginSub: "স্বাগতম", signup: "সাইন আপ", username: "ইউজারনেম", usernameOrMobile: "ইউজারনেম / মোবাইল নম্বর", password: "পাসওয়ার্ড", name: "নাম", institution: "প্রতিষ্ঠান", dept: "বিভাগ", batch: "ব্যাচ", mobile: "মোবাইল নম্বর", login: "লগইন", sendOtp: "OTP পাঠাও", demoHint: "আগে অ্যাকাউন্ট থাকলে লগইন করো, নতুন হলে সাইন আপ।", createProfile: "প্রোফাইল তৈরি করো", updateProfile: "প্রোফাইল আপডেট করো", cp1: "নতুন অ্যাকাউন্টে ৫ credit ফ্রি", cp2: "রেফারেল কোড দিলে দুজনেই +৫ credit", cp3: "WhatsApp নম্বর গোপন থাকবে, swap-এর পরেই দেখা যাবে", addPhoto: "প্রোফাইল ছবি দাও", profession: "পেশা", district: "জেলা", mySkills: "আমার স্কিল", writeSkill: "নিজের স্কিল লেখো", addSkill: "+ স্কিল যোগ করো", referral: "রেফারেল কোড (থাকলে)", dashboard: "ড্যাশবোর্ড", profile: "প্রোফাইল", creditsWord: "ক্রেডিট", loggedIn: "লগইন:", you: "তুমি", swapCaption: "Swap: <b>দুজনেই Credit দেয়</b>", ranking: "র‍্যাঙ্কিং", post: "পোস্ট", feed: "ফিড", community: "কমিউনিটি", skillCommunity: "স্কিল কমিউনিটি", wallet: "ওয়ালেট", docs: "ডকস", settings: "সেটিংস", match: "ম্যাচ", skill: "স্কিল", studentProfile: "শিক্ষার্থী প্রোফাইল", generalProfile: "সাধারণ প্রোফাইল", mobileOtp: "মোবাইল OTP", otpCode: "OTP কোড", members: "সদস্য / ম্যাচ", sessions: "আমার সেশন", myProfile: "আমার প্রোফাইল", logout: "লগআউট", overallRanking: "সার্বিক র‍্যাঙ্কিং", skillRanking: "স্কিল অনুযায়ী র‍্যাঙ্কিং", chooseSkill: "স্কিল বাছো", all: "সব", refresh: "রিফ্রেশ", postPlaceholder: "কী শেখাতে / শিখতে চাও, পোস্ট করো…", createPost: "পোস্ট তৈরি করো", postType: "পোস্টের ধরন", details: "বিস্তারিত", postBtn: "পোস্ট করো", wantLearn: "কোন স্কিল শিখতে চাও?", findMatch: "ম্যাচ খুঁজো", back: "পেছনে", notifications: "নোটিফিকেশন", myInterests: "আমার পাঠানো আগ্রহ", language: "ভাষা", themeColor: "রঙ", scheme: "আলো", editProfile: "প্রোফাইল বদলাও", forgot: "পাসওয়ার্ড ভুলে গেছো?", forgotTitle: "পাসওয়ার্ড বদলাও", newPassword: "নতুন পাসওয়ার্ড", newPasswordAgain: "আবার নতুন পাসওয়ার্ড", resetPassword: "পাসওয়ার্ড বদলাও", sampleBadge: "নমুনা", forgotNote: "এটা নমুনা পদ্ধতি, আসল OTP পরে আসবে।", backToLogin: "← লগইনে ফিরে যাও" },
  en: { heroTag: "Time for time.", hero1: "Teach → earn Credit", hero2: "Learn → spend Credit", hero3: "Secret rating", loginSub: "Welcome", signup: "Sign up", username: "Username", usernameOrMobile: "Username / Mobile number", password: "Password", name: "Name", institution: "Institution", dept: "Department", batch: "Batch", mobile: "Mobile number", login: "Log in", sendOtp: "Send OTP", demoHint: "Already have an account? Log in. New here? Sign up.", createProfile: "Create Profile", updateProfile: "Update Profile", cp1: "5 free credits with a new account", cp2: "Use a referral code — both of you get +5 credits", cp3: "Your WhatsApp number stays hidden until a swap is confirmed", addPhoto: "Add Profile Photo", profession: "Profession", district: "District", mySkills: "My skills", writeSkill: "Write your skill", addSkill: "+ Add skill", referral: "Referral code (if any)", dashboard: "Dashboard", profile: "Profile", creditsWord: "credits", loggedIn: "Logged in:", you: "You", swapCaption: "Swap: <b>Both sides pay Credit</b>", ranking: "Ranking", post: "Post", members: "Members / Match", sessions: "My Sessions", myProfile: "My Profile", logout: "Logout", overallRanking: "Overall Ranking", skillRanking: "Ranking by Skill", chooseSkill: "Choose a skill", all: "All", refresh: "Refresh", postPlaceholder: "Post what you can teach or want to learn…", createPost: "Create Post", postType: "Post type", details: "Details", postBtn: "Post", wantLearn: "Which skill do you want to learn?", findMatch: "Find match", back: "Back", notifications: "Notifications", myInterests: "Interests I sent", language: "ভাষা · Language", themeColor: "Colour", scheme: "Appearance", dashPoint1: "Ranking — by average rating", dashPoint2: "Feed — pick a skill you like", dashPoint3: "Community — one for every skill", dashPoint4: "Teach to increase credits · learn to spend them · platform keeps 50%", dashPoint5: "Secret rating · WhatsApp after a swap", feed: "Feed", community: "Community", skillCommunity: "Skill Community", wallet: "Wallet", docs: "Docs", settings: "Settings", match: "Match", skill: "Skill", studentProfile: "Student Profile", generalProfile: "General Profile", mobileOtp: "Mobile OTP", otpCode: "OTP code", editProfile: "Edit Profile", forgot: "Forgot password?", forgotTitle: "Reset password", newPassword: "New password", newPasswordAgain: "New password again", resetPassword: "Change password", sampleBadge: "Sample", forgotNote: "This is a sample method; real OTP will come later.", backToLogin: "← Back to log in" }
};
function t(key) { return (I18N[state.lang] && I18N[state.lang][key]) || key; }
function bnNum(n) { // বাংলায় বাংলা সংখ্যা, English-এ English সংখ্যা
  var s = String(n);
  if (state.lang !== "bn") return s;
  var d = "০১২৩৪৫৬৭৮৯";
  return s.replace(/[0-9]/g, function (c) { return d[+c]; }).replace(".", ".");
}
function applyI18n() {
  document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
  document.querySelectorAll("option[data-bn]").forEach(function (el) {
    el.textContent = state.lang === "bn" ? el.getAttribute("data-bn") : el.getAttribute("data-en");
  });
  document.querySelectorAll("optgroup[data-bn]").forEach(function (el) {
    el.label = state.lang === "bn" ? el.getAttribute("data-bn") : el.getAttribute("data-en");
  });
  document.querySelectorAll("[data-ph-bn]").forEach(function (el) {
    el.placeholder = state.lang === "bn" ? el.getAttribute("data-ph-bn") : el.getAttribute("data-ph-en");
  });
  document.documentElement.lang = state.lang;
}
/* Profession/District-এর নাম ভাষা অনুযায়ী (save হওয়া value বদলায় না) */
var PROF_DICT = { "চাকরিজীবী": "Employee", "ব্যবসায়ী": "Businessman", "Freelancer": "ফ্রিল্যান্সার", "শিক্ষক": "Teacher", "গৃহিণী": "Homemaker", "Others": "অন্যান্য" };
var DISTRICT_DICT = { "Dhaka": "ঢাকা", "Chattogram": "চট্টগ্রাম", "Khulna": "খুলনা", "Rajshahi": "রাজশাহী", "Sylhet": "সিলেট", "Barishal": "বরিশাল", "Rangpur": "রংপুর", "Mymensingh": "ময়মনসিংহ", "Others": "অন্যান্য" };
function profLabel(v) {
  if (!v) return "";
  if (state.lang === "bn") return v === "Freelancer" ? "ফ্রিল্যান্সার" : v === "Others" ? "অন্যান্য" : v;
  return PROF_DICT[v] && /[^\x00-\x7F]/.test(v) ? PROF_DICT[v] : v;
}
function districtLabel(v) {
  if (!v) return "";
  return state.lang === "bn" ? (DISTRICT_DICT[v] || v) : v;
}
function othersLabel(v) { // Others/School ধরনের value ভাষা অনুযায়ী
  if (v === "Others") return state.lang === "bn" ? "অন্যান্য" : "Others";
  if (v === "School") return state.lang === "bn" ? "স্কুল" : "School";
  return v || "";
}

/* ---------- State (localStorage-এ থাকে) ---------- */
var state = {
  lang: "bn", me: null, lastProfile: null, authMode: "login", loginType: "student", loginMethod: "pass",
  loginInfo: {}, otp: "", chosenSkills: [], photoData: "",
  myPosts: [], sessions: [], ledger: [], overrides: {}, // নমুনা সদস্যের বদলে যাওয়া rating/credit
  remoteProfiles: [], remotePosts: [], interests: [], remoteInterests: [], appliedInterests: [],
  remoteRatings: [], myRatings: [], // গোপন rating event (কে দিলো থাকে না)
  settings: { theme: "green", scheme: "auto" },
  page: "dashboard", history: [], histIdx: -1, starFilter: 0, postCommunity: ""
};
function save() {
  try {
    if (state.me) localStorage.setItem("skillswap_last_profile", JSON.stringify(state.me));
    localStorage.setItem("skillswap_v1", JSON.stringify({
      lang: state.lang, me: state.me, myPosts: state.myPosts, sessions: state.sessions,
      ledger: state.ledger, overrides: state.overrides, settings: state.settings,
      interests: state.interests, appliedInterests: state.appliedInterests, myRatings: state.myRatings
    }));
  } catch (e) {}
}
function load() {
  try {
    var raw = localStorage.getItem("skillswap_v1");
    if (!raw) return;
    var d = JSON.parse(raw);
    state.lang = d.lang || "bn"; state.me = d.me || null;
    try { state.lastProfile = JSON.parse(localStorage.getItem("skillswap_last_profile") || "null"); } catch (e2) {}
    state.myPosts = d.myPosts || []; state.sessions = d.sessions || [];
    state.ledger = d.ledger || []; state.overrides = d.overrides || {};
    state.interests = d.interests || []; state.appliedInterests = d.appliedInterests || [];
    state.myRatings = d.myRatings || [];
    if (d.settings) state.settings = { theme: d.settings.theme || "green", scheme: d.settings.scheme || "auto" }; // আগের save করা layout বাদ — সবসময় normal
  } catch (e) {}
}

/* ---------- ছোট সাহায্যকারী ---------- */
function $(id) { return document.getElementById(id); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function toast(msg) {
  var el = $("toast"); el.textContent = msg; el.classList.remove("hidden");
  clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.add("hidden"); }, 3200);
}
function avatarHtml(m, cls) {
  if (m.photo) return '<img class="avatar ' + (cls || "") + '" src="' + esc(m.photo) + '" alt="">';
  var initials = esc((m.name || "?").trim().charAt(0));
  return '<span class="avatar ' + (cls || "") + '" style="display:inline-flex;align-items:center;justify-content:center;background:var(--accent);color:#fff;font-weight:800;font-size:1.2rem">' + initials + "</span>";
}
function costFor(rating) { return rating >= 4.5 ? 4 : rating >= 4 ? 3 : 2; } // 5★=4, 4★=3, 3★=2 credit
/* Credit নিয়ম: যে শিখবে সে দাম দেবে, যে শেখাবে সে অর্ধেক পাবে,
   platform মাঝখান থেকে ৫০% রাখবে। Swap-এ দুজনেই দুজনকে শেখায়,
   তাই প্রত্যেকে দাম দিয়ে অর্ধেক ফেরত পায় — net কাটে দামের অর্ধেক। */
function netFor(cost) { return cost / 2; }
function roundCredit(n) { return Math.round(n * 100) / 100; }
function swapLedgerText(name, cost) {
  var half = netFor(cost);
  return state.lang === "bn"
    ? "Swap — " + name + " · শেখার খরচ −" + bnNum(cost) + ", শেখানো আয় +" + bnNum(half) + ", net −" + bnNum(half)
    : "Swap — " + name + " · Learning −" + cost + ", teaching +" + half + ", net −" + half;
}
function bandOf(rating) { return rating <= 0 ? 0 : rating >= 4.5 ? 5 : rating >= 4 ? 4 : 3; } // rating না থাকলে কোনো star band নয়

/* গোপন rating event থেকে প্রতিটা আসল user-এর গড় rating হিসাব */
function ratingStats() {
  var seen = {}, stats = {};
  state.myRatings.concat(state.remoteRatings).forEach(function (r) {
    if (!r || !r.toUsername || seen[r.id]) return;
    seen[r.id] = true;
    var s = stats[r.toUsername] || (stats[r.toUsername] = { sum: 0, count: 0 });
    s.sum += Number(r.stars) || 0; s.count += 1;
  });
  return stats;
}
function withRating(m, stats) {
  if (m.sample) return m; // নমুনা সদস্যের rating আগের মতোই
  var s = stats[m.username];
  var o = Object.assign({}, m);
  o.reviews = s ? s.count : 0;
  o.rating = s && s.count ? Math.round((s.sum / s.count) * 10) / 10 : 0;
  return o;
}
function ratingLabel(m) {
  if (!m.reviews) return state.lang === "bn" ? "নতুন" : "New";
  return "★ " + bnNum(Number(m.rating || 0).toFixed(1));
}

/* সব সদস্য একসাথে: নমুনা + Firestore থেকে আসা + আমি */
function allMembers() {
  var stats = ratingStats();
  var list = SAMPLES.map(function (m) {
    var o = state.overrides[m.id] || {};
    return Object.assign({}, m, o);
  });
  state.remoteProfiles.forEach(function (p) {
    if (!state.me || p.username !== state.me.username) list.push(withRating(p, stats));
  });
  if (state.me) list.push(withRating(state.me, stats));
  return list;
}
function memberById(id) {
  var list = allMembers();
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}
function memberByUsername(username) {
  var list = allMembers();
  for (var i = 0; i < list.length; i++) if (list[i].username === username) return list[i];
  return null;
}
function ranked(list) {
  return list.slice().sort(function (a, b) {
    var ar = a.reviews > 0 ? 1 : 0, br = b.reviews > 0 ? 1 : 0;
    return br - ar || b.rating - a.rating || (b.reviews || 0) - (a.reviews || 0) || (b.swaps || 0) - (a.swaps || 0);
  });
}
function myRank() {
  var list = ranked(allMembers());
  for (var i = 0; i < list.length; i++) if (state.me && list[i].id === state.me.id) return i + 1;
  return "-";
}
function unlockedIds() { // যাদের সাথে swap হয়েছে, তাদের WhatsApp দেখা যাবে
  var ids = {};
  state.sessions.forEach(function (s) { ids[s.partnerId] = true; });
  return ids;
}

/* ---------- পর্দা বদলানো ---------- */
function showScreen(id) {
  ["langScreen", "loginScreen", "profileScreen", "app"].forEach(function (s) {
    $(s).classList.toggle("hidden", s !== id);
  });
}
function chooseLang(lang) { setLang(lang); showScreen(state.me ? "app" : "loginScreen"); if (state.me) enterApp(); }
function setLang(lang) {
  state.lang = lang; save(); applyI18n(); fillSkillSelects();
  $("setLangBn").classList.toggle("active", lang === "bn");
  $("setLangEn").classList.toggle("active", lang === "en");
  if (state.me) renderAll();
}

/* ---------- Sign up / Log in ---------- */
// Demo সীমাবদ্ধতা: আসল auth (Firebase Auth) পরে আসবে। এখন password সরাসরি না রেখে
// সাধারণ hash করে profile-এ রাখা হয়, যাতে পরে Log in-এ মিলিয়ে দেখা যায়।
function hashPass(username, pass) {
  var str = "skillswap::" + username + "::" + pass, h1 = 5381, h2 = 52711;
  for (var i = 0; i < str.length; i++) {
    var c = str.charCodeAt(i);
    h1 = ((h1 * 33) ^ c) >>> 0;
    h2 = ((h2 * 31) + c) >>> 0;
  }
  return "h" + h1.toString(16) + "-" + h2.toString(16);
}
function setAuthMode(mode) {
  state.authMode = mode;
  $("tabLogin").classList.toggle("active", mode === "login");
  $("tabSignup").classList.toggle("active", mode === "signup");
  $("loginForm").classList.toggle("hidden", mode !== "login");
  $("signupArea").classList.toggle("hidden", mode !== "signup");
  $("forgotForm").classList.add("hidden");
  if (mode === "login" && state.lastProfile && !$("loginUsername").value)
    $("loginUsername").value = state.lastProfile.username || "";
}
/* ---------- Forgot password (নমুনা পদ্ধতি, আসল OTP পরে) ---------- */
function showForgot() {
  $("loginForm").classList.add("hidden");
  $("signupArea").classList.add("hidden");
  $("forgotForm").classList.remove("hidden");
  if (!$("forgotIdent").value && $("loginUsername").value) $("forgotIdent").value = $("loginUsername").value;
  $("forgotIdent").focus();
}
function doForgotPassword(ev) {
  ev.preventDefault();
  var bn = state.lang === "bn";
  var ident = $("forgotIdent").value.trim();
  var pass1 = $("forgotPass").value, pass2 = $("forgotPass2").value;
  if (pass1 !== pass2) {
    toast(bn ? "দুইটা password মেলেনি, আবার দেখো" : "The two passwords do not match");
    return false;
  }
  var mobile = normMobile(ident);
  var byMobile = /^01\d{9}$/.test(mobile);
  var username = ident.toLowerCase().replace(/^@/, "");
  function done(foundUsername) {
    // এই phone-এ save থাকা profile হলে ওটারও hash বদলে দাও
    if (state.lastProfile && state.lastProfile.username === foundUsername) {
      state.lastProfile.passHash = hashPass(foundUsername, pass1);
      try { localStorage.setItem("skillswap_last_profile", JSON.stringify(state.lastProfile)); } catch (e) {}
    }
    $("forgotPass").value = ""; $("forgotPass2").value = "";
    setAuthMode("login");
    $("loginUsername").value = ident;
    toast(bn ? "Password বদলে গেছে, এখন log in করো" : "Password changed, now log in");
  }
  function notFound() {
    toast(bn ? "এই username / mobile নম্বরে account নেই — নতুন হলে সাইন আপ করো"
             : "No account with this username / mobile number — sign up if you are new");
  }
  function reset(profile) {
    if (!db) { done(profile.username); return; }
    db.collection("profiles").doc(profile.username)
      .update({ passHash: hashPass(profile.username, pass1) })
      .then(function () { done(profile.username); })
      .catch(function () { toast(bn ? "Internet পাওয়া যাচ্ছে না, আবার চেষ্টা করো" : "No connection, try again"); });
  }
  if (!db) { // cloud না থাকলে এই phone-এর save করা profile-এই বদলাও
    var local = state.lastProfile;
    var match = local && (byMobile
      ? (normMobile(local.whatsapp) === mobile || normMobile(local.mobile) === mobile)
      : local.username === username);
    if (match) reset(local); else notFound();
    return false;
  }
  if (byMobile) {
    db.collection("profiles").limit(100).get().then(function (snap) {
      var found = null;
      snap.docs.forEach(function (d) {
        var pr = d.data();
        if (!found && (normMobile(pr.whatsapp) === mobile || normMobile(pr.mobile) === mobile)) found = pr;
      });
      if (found) reset(found); else notFound();
    }).catch(function () { toast(bn ? "Internet পাওয়া যাচ্ছে না, আবার চেষ্টা করো" : "No connection, try again"); });
    return false;
  }
  db.collection("profiles").doc(username).get().then(function (doc) {
    if (doc.exists) reset(doc.data()); else notFound();
  }).catch(function () { toast(bn ? "Internet পাওয়া যাচ্ছে না, আবার চেষ্টা করো" : "No connection, try again"); });
  return false;
}
function finishAccountLogin(profile, localPhoto) {
  var me = Object.assign({}, profile);
  me.id = "me-" + me.username;
  me.skills = me.skills || []; me.credits = me.credits != null ? me.credits : 5;
  me.rating = me.rating || 0; me.reviews = me.reviews || 0; me.swaps = me.swaps || 0;
  me.photo = localPhoto || me.photo || "";
  if (!me.referral) me.referral = makeReferralCode();
  state.me = me; save(); enterApp();
  if (me.photo && (!profile.photo || me.photo.length > 700000)) {
    // আগের বড়/local ছবি ছোট করে cloud-এ তুলি, যাতে অন্যরাও দেখতে পায়
    shrinkPhoto(me.photo, function (small) {
      if (small && state.me && state.me.username === me.username) {
        state.me.photo = small; save(); saveProfileToCloud(state.me); renderAll();
      }
    });
  }
  toast(state.lang === "bn" ? "আবার স্বাগতম, " + me.name + "! 👋" : "Welcome back, " + me.name + "! 👋");
}
function normMobile(s) {
  // বাংলা সংখ্যা, space, +88 — সব এক রূপে আনি: 01XXXXXXXXX
  var bnDigits = "০১২৩৪৫৬৭৮৯";
  var d = String(s || "").replace(/[০-৯]/g, function (c) { return bnDigits.indexOf(c); }).replace(/\D/g, "");
  if (d.length === 13 && d.indexOf("880") === 0) d = d.slice(2);
  if (d.length === 10 && d.indexOf("1") === 0) d = "0" + d;
  return d;
}
function doAccountLogin(ev) {
  ev.preventDefault();
  var ident = $("loginUsername").value.trim();
  var pass = $("loginPass").value;
  var bn = state.lang === "bn";
  var mobile = normMobile(ident);
  var byMobile = /^01\d{9}$/.test(mobile);
  var username = ident.toLowerCase().replace(/^@/, "");
  var local = null;
  if (state.lastProfile) {
    if (byMobile) {
      if (normMobile(state.lastProfile.whatsapp) === mobile || normMobile(state.lastProfile.mobile) === mobile) local = state.lastProfile;
    } else if (state.lastProfile.username === username) local = state.lastProfile;
  }
  function verify(profile, localPhoto) {
    if (!profile.passHash) {
      toast(bn ? "এই account-এ password save নেই — সাইন আপ tab থেকে নতুন account খোলো" : "This account has no saved password — create a new one from Sign up");
      return;
    }
    if (profile.passHash !== hashPass(profile.username, pass)) {
      toast(bn ? "Password মেলেনি, আবার দেখো" : "Wrong password, check again");
      return;
    }
    finishAccountLogin(profile, localPhoto || "");
  }
  function tryLocal() {
    if (local && local.passHash && local.passHash === hashPass(local.username, pass)) {
      finishAccountLogin(local, local.photo); return true;
    }
    return false;
  }
  function notFound() {
    if (!tryLocal()) toast(bn
      ? "এই username / mobile নম্বরে account নেই — নতুন হলে সাইন আপ করো"
      : "No account with this username / mobile number — sign up if you are new");
  }
  if (!db) {
    if (!tryLocal()) toast(local
      ? (bn ? "Password মেলেনি, আবার দেখো" : "Wrong password, check again")
      : (bn ? "এই username / mobile নম্বরে account নেই — নতুন হলে সাইন আপ করো" : "No account with this username / mobile number — sign up if you are new"));
    return false;
  }
  if (byMobile) {
    // Mobile নম্বর দিয়ে: profiles থেকে যার WhatsApp/mobile মিলবে তাকে আনি
    db.collection("profiles").limit(100).get().then(function (snap) {
      var found = null;
      snap.docs.forEach(function (d) {
        var p = d.data();
        if (!found && (normMobile(p.whatsapp) === mobile || normMobile(p.mobile) === mobile)) found = p;
      });
      if (!found) { notFound(); return; }
      verify(found, local && local.username === found.username ? local.photo : "");
    }).catch(function () {
      if (!tryLocal()) toast(bn ? "Internet পাওয়া যাচ্ছে না, আবার চেষ্টা করো" : "No connection, try again");
    });
    return false;
  }
  db.collection("profiles").doc(username).get().then(function (doc) {
    if (!doc.exists) { notFound(); return; }
    verify(doc.data(), local ? local.photo : "");
  }).catch(function () {
    if (!tryLocal()) toast(bn ? "Internet পাওয়া যাচ্ছে না, আবার চেষ্টা করো" : "No connection, try again");
  });
  return false;
}
function setLoginType(type) {
  state.loginType = type;
  $("tabStudent").classList.toggle("active", type === "student");
  $("tabGeneral").classList.toggle("active", type === "general");
  updateLoginForms();
}
function setLoginMethod(method) {
  state.loginMethod = method;
  $("tabPass").classList.toggle("active", method === "pass");
  $("tabOtp").classList.toggle("active", method === "otp");
  updateLoginForms();
}
function updateLoginForms() {
  $("studentForm").classList.toggle("hidden", !(state.loginMethod === "pass" && state.loginType === "student"));
  $("generalForm").classList.toggle("hidden", !(state.loginMethod === "pass" && state.loginType === "general"));
  $("otpForm").classList.toggle("hidden", state.loginMethod !== "otp");
}
function doLogin(ev) {
  ev.preventDefault();
  if (state.loginType === "student") {
    state.loginInfo = { type: "student", name: $("liName").value.trim(), inst: $("liInst").value, dept: deptValue("liDept","liDeptOther"), batch: $("liBatch").value, studentId: $("liId").value.trim(), pass: $("liPass").value };
  } else {
    var mob = normMobile($("lgMobile").value);
    if (!/^01\d{9}$/.test(mob)) { toast(state.lang === "bn" ? "সঠিক ১১ সংখ্যার mobile নম্বর দাও" : "Enter a valid 11-digit mobile number"); return false; }
    state.loginInfo = { type: "general", name: "", mobile: mob, pass: $("lgPass").value };
  }
  gotoCreateProfile();
  return false;
}
function sendOtp() {
  var mob = normMobile($("otpMobile").value);
  if (!/^01\d{9}$/.test(mob)) { toast(state.lang === "bn" ? "আগে সঠিক mobile নম্বর দাও" : "Enter a valid mobile number first"); return; }
  state.otp = String(Math.floor(100000 + Math.random() * 900000));
  var hint = $("otpHint");
  hint.classList.remove("hidden");
  hint.textContent = (state.lang === "bn" ? "নমুনা OTP · Demo — আসল SMS পাঠানো হয়নি। Code: " : "Sample OTP · Demo — no real SMS sent. Code: ") + state.otp;
}
function verifyOtp(ev) {
  ev.preventDefault();
  if (!state.otp) { toast(state.lang === "bn" ? "আগে OTP পাঠাও" : "Send the OTP first"); return false; }
  if ($("otpCode").value.trim() !== state.otp) { toast(state.lang === "bn" ? "ভুল code, আবার দেখো" : "Wrong code, check again"); return false; }
  state.loginInfo = { type: state.loginType, name: "", mobile: normMobile($("otpMobile").value), pass: "" };
  gotoCreateProfile();
  return false;
}

/* ---------- Create Profile ---------- */
function fillSkillSelects() {
  var opts = SKILLS.map(function (s) { return '<option value="' + s.name + '">' + skillLabel(s.name) + "</option>"; }).join("");
  $("cpSkillSelect").innerHTML = opts + '<option value="__others">' + (state.lang === "bn" ? "অন্যান্য" : "Others") + "</option>";
  $("postSkill").innerHTML = opts;
  $("matchSkill").innerHTML = opts;
  $("dashSkill").innerHTML = opts;
}
/* Create নাকি Edit — শিরোনাম আর button-এর লেখা সেই অনুযায়ী */
function setProfileFormMode(editing) {
  var key = editing ? "updateProfile" : "createProfile";
  ["cpTitle", "cpSubmitBtn"].forEach(function (id) {
    var el = $(id); if (!el) return;
    el.setAttribute("data-i18n", key); el.textContent = t(key);
  });
}
function gotoCreateProfile() {
  state.editing = false; setProfileFormMode(false);
  var info = state.loginInfo;
  $("cpName").value = info.name || "";
  $("cpStudentFields").classList.toggle("hidden", info.type !== "student");
  $("cpGeneralFields").classList.toggle("hidden", info.type !== "general");
  if (info.type === "student") { $("cpInst").value = info.inst || ""; setDept("cpDept","cpDeptOther", info.dept || ""); $("cpBatch").value = info.batch || ""; }
  if (info.mobile) $("cpWhats").value = info.mobile;
  $("cpPassWrap").classList.toggle("hidden", !!info.pass);
  $("cpPass").required = !info.pass;
  showScreen("profileScreen");
}
/* Profile ছবি 256px বর্গ করে JPEG-এ ছোট করি, যাতে Firestore-এ save হয়ে
   অন্য phone থেকেও সবাই ছবিটা দেখতে পায় (বড় ছবি cloud-এ উঠত না) */
function shrinkPhoto(dataUrl, done) {
  if (!dataUrl || String(dataUrl).indexOf("data:image") !== 0) { done(dataUrl || ""); return; }
  var img = new Image();
  img.onload = function () {
    try {
      var size = 256, side = Math.min(img.width, img.height);
      var canvas = document.createElement("canvas");
      canvas.width = size; canvas.height = size;
      canvas.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      done(canvas.toDataURL("image/jpeg", 0.82));
    } catch (e) { done(dataUrl.length < 200000 ? dataUrl : ""); }
  };
  img.onerror = function () { done(""); };
  img.src = dataUrl;
}
function previewPhoto(ev) {
  var file = ev.target.files && ev.target.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function () {
    shrinkPhoto(reader.result, function (small) {
      state.photoData = small; if (small) $("photoPreview").src = small;
    });
  };
  reader.readAsDataURL(file);
}
function skillSelectChanged() {
  $("otherSkillRow").classList.toggle("hidden", $("cpSkillSelect").value !== "__others");
}
function addSkillChip() {
  var sel = $("cpSkillSelect").value;
  var skill = sel === "__others" ? $("cpOtherSkill").value.trim() : sel;
  if (!skill) { toast(state.lang === "bn" ? "স্কিলের নাম লেখো" : "Write the skill name"); return; }
  if (state.chosenSkills.indexOf(skill) === -1) state.chosenSkills.push(skill);
  $("cpOtherSkill").value = "";
  renderChips();
}
function removeChip(i) { state.chosenSkills.splice(i, 1); renderChips(); }
function renderChips() {
  $("skillChips").innerHTML = state.chosenSkills.map(function (s, i) {
    return '<span class="chip">' + esc(skillLabel(s)) + ' <button type="button" onclick="removeChip(' + i + ')">✕</button></span>';
  }).join("");
}
function editProfile() { // নিজের profile বদলানো — আগের তথ্য ভরা থাকবে
  var me = state.me; if (!me) return;
  state.editing = true; setProfileFormMode(true);
  state.loginInfo = { type: me.type, inst: me.inst, dept: me.dept, batch: me.batch, mobile: me.mobile, pass: "" };
  $("cpName").value = me.name; $("cpUsername").value = me.username; $("cpUsername").readOnly = true;
  $("cpInst").value = me.inst || ""; setDept("cpDept","cpDeptOther", me.dept || ""); $("cpBatch").value = me.batch || "";
  if (me.profession) $("cpProfession").value = me.profession;
  if (me.district) $("cpDistrict").value = me.district;
  $("cpStudentFields").classList.toggle("hidden", me.type === "general");
  $("cpGeneralFields").classList.toggle("hidden", me.type !== "general");
  $("cpWhats").value = me.whatsapp || ""; $("cpReferral").value = "";
  state.chosenSkills = (me.skills || []).slice(); renderChips();
  state.photoData = me.photo || ""; if (me.photo) $("photoPreview").src = me.photo;
  showScreen("profileScreen");
}
function createProfile(ev) {
  ev.preventDefault();
  if (state.editing) { // profile বদলানো save
    if (!state.chosenSkills.length) addSkillChip();
    if (!/^01\d{9}$/.test(normMobile($("cpWhats").value))) {
      toast(state.lang === "bn" ? "সঠিক ১১ সংখ্যার WhatsApp নম্বর দাও" : "Enter a valid 11-digit WhatsApp number");
      return false;
    }
    var me = state.me;
    me.name = $("cpName").value.trim();
    if (me.type === "general") { me.profession = $("cpProfession").value; me.district = $("cpDistrict").value; }
    else { me.inst = $("cpInst").value.trim(); me.dept = deptValue("cpDept","cpDeptOther"); me.batch = $("cpBatch").value.trim(); }
    me.skills = state.chosenSkills.slice();
    me.whatsapp = normMobile($("cpWhats").value);
    if (state.photoData) me.photo = state.photoData;
    state.editing = false; setProfileFormMode(false); $("cpUsername").readOnly = false;
    save(); saveProfileToCloud(me); showScreen("app"); enterApp(); showPage("profile");
    toast(state.lang === "bn" ? "Profile বদলে গেছে ✓" : "Profile updated ✓");
    return false;
  }
  var username = $("cpUsername").value.trim().toLowerCase();
  var taken = allMembers().some(function (m) { return m.username === username; });
  if (taken) { toast(state.lang === "bn" ? "এই username আগেই আছে — তোমার account হলে লগইন করো" : "Username taken — log in if it is your account"); return false; }
  if (db) { // cloud-এও দেখো, অন্য phone থেকে খোলা account যেন ধরা পড়ে
    db.collection("profiles").doc(username).get().then(function (doc) {
      if (doc.exists) toast(state.lang === "bn" ? "এই username আগেই আছে — তোমার account হলে লগইন করো" : "Username taken — log in if it is your account");
      else finishCreateProfile(username);
    }).catch(function () { finishCreateProfile(username); });
    return false;
  }
  return finishCreateProfile(username);
}
function finishCreateProfile(username) {
  if (!state.chosenSkills.length) addSkillChip(); // বাছাই করা skill-টা ধরে নাও
  if (!state.chosenSkills.length) return false;
  var info = state.loginInfo;
  if (!/^01\d{9}$/.test(normMobile($("cpWhats").value))) {
    toast(state.lang === "bn" ? "সঠিক ১১ সংখ্যার WhatsApp নম্বর দাও" : "Enter a valid 11-digit WhatsApp number");
    return false;
  }
  var me = {
    id: "me-" + username, name: $("cpName").value.trim(), username: username,
    type: info.type || "student", inst: info.inst || $("cpInst").value.trim(), dept: info.dept || deptValue("cpDept","cpDeptOther"), batch: info.batch || $("cpBatch").value.trim(),
    profession: info.type === "general" ? $("cpProfession").value : "",
    district: info.type === "general" ? $("cpDistrict").value : "",
    skills: state.chosenSkills.slice(), rating: 0, reviews: 0, credits: 5, swaps: 0,
    whatsapp: normMobile($("cpWhats").value), mobile: info.mobile || normMobile($("cpWhats").value), photo: state.photoData || "",
    passHash: hashPass(username, info.pass || $("cpPass").value),
    referral: makeReferralCode()
  };
  // Referral code যেন কারো সাথে না মেলে (unique)
  while (allMembers().some(function (m) { return m.referral === me.referral; })) me.referral = makeReferralCode();
  // Referral: code মিললে দুজনেই +৫ credit
  var refCode = $("cpReferral").value.trim().toUpperCase();
  var refBonus = false;
  if (refCode) {
    var referrer = allMembers().filter(function (m) { return (m.referral || "").toUpperCase() === refCode; })[0];
    if (!referrer) {
      toast(state.lang === "bn" ? "Referral code মেলেনি — ঠিক করে লেখো, নয়তো খালি রাখো" : "Referral code not found — fix it or leave it empty");
      return false;
    }
    if (referrer) {
      me.credits += 5; refBonus = true;
      if (referrer.sample) {
        var o = state.overrides[referrer.id] || {};
        o.credits = (o.credits != null ? o.credits : referrer.credits) + 5;
        state.overrides[referrer.id] = o;
      }
      state.ledger.unshift({ text: state.lang === "bn" ? "Referral bonus" : "Referral bonus", amount: 5, time: Date.now() });
    }
  }
  state.ledger.unshift({ text: state.lang === "bn" ? "নতুন account — free credit" : "New account — free credits", amount: 5, time: Date.now() });
  state.me = me; save();
  saveProfileToCloud(me);
  enterApp();
  toast(refBonus
    ? (state.lang === "bn" ? "স্বাগতম! Referral-এ দুজনেই +৫ credit পেয়েছো 🎉" : "Welcome! You both got +5 referral credits 🎉")
    : (state.lang === "bn" ? "স্বাগতম! ৫ credit free পেয়েছো 🎉" : "Welcome! You got 5 free credits 🎉"));
  return false;
}
function togglePass(id, btn) {
  var inp = $(id);
  if (inp.type === "password") { inp.type = "text"; btn.textContent = "🙈"; }
  else { inp.type = "password"; btn.textContent = "👁"; }
}
function logout() {
  if (state.me) state.lastProfile = state.me;
  state.me = null; save(); setAuthMode("login"); showScreen("loginScreen");
}

/* ---------- Firestore-এ save/load (ব্যর্থ হলে চুপচাপ local) ---------- */
function saveProfileToCloud(me) {
  if (!db) return;
  var data = Object.assign({}, me);
  // ছোট করা ছবি (256px JPEG) cloud-এ যাবে, সবাই দেখতে পাবে;
  // কোনোভাবে অতিরিক্ত বড় হলে শুধু ছবিটা বাদ, বাকি profile save আটকাবে না
  if (!data.photo || String(data.photo).length > 700000) delete data.photo;
  db.collection("profiles").doc(me.username).set(data).catch(function () {});
}
function savePostToCloud(post) {
  if (!db) return;
  db.collection("posts").doc(post.id).set(post).catch(function () {});
}
function saveSwapToCloud(swap) {
  if (!db) return;
  db.collection("swaps").doc(swap.id).set(swap).catch(function () {});
}
function saveInterestToCloud(it) { saveSwapToCloud(it); } // rules-এ swaps collection খোলা, তাই আগ্রহও ওখানেই type:"interest"
function loadFromCloud() {
  if (!db) return;
  db.collection("profiles").limit(50).get().then(function (snap) {
    state.remoteProfiles = snap.docs.map(function (d) { var p = d.data(); p.id = "r-" + p.username; p.photo = p.photo || ""; delete p.passHash; return p; });
    if (state.me) renderAll();
  }).catch(function () {});
  db.collection("posts").orderBy("time", "desc").limit(50).get().then(function (snap) {
    state.remotePosts = snap.docs.map(function (d) { return d.data(); });
    if (state.me) renderFeed();
  }).catch(function () {});
  db.collection("swaps").limit(100).get().then(function (snap) {
    var docs = snap.docs.map(function (d) { return d.data(); });
    state.remoteInterests = docs.filter(function (x) { return x.type === "interest"; });
    state.remoteRatings = docs.filter(function (x) { return x.type === "rating"; });
    applyAcceptedInterests();
    if (state.me) renderAll(); // rating/ranking/profile সব হালনাগাদ
  }).catch(function () {});
}

/* ---------- App-এ ঢোকা ও page বদলানো ---------- */
function enterApp() {
  showScreen("app");
  state.history = ["dashboard"]; state.histIdx = 0;
  showPage("dashboard", true);
  loadFromCloud();
  if (!state.pollTimer) state.pollTimer = setInterval(loadFromCloud, 15000);
}
function showPage(page, skipHistory) {
  state.page = page;
  ["dashboard", "ranking", "feed", "post", "community", "members", "notifications", "sessions", "wallet", "profile"].forEach(function (p) {
    $("page-" + p).classList.toggle("hidden", p !== page);
  });
  document.querySelectorAll("[data-nav]").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-nav") === page);
  });
  $("dotMenu").classList.add("hidden");
  if (!skipHistory && state.history[state.histIdx] !== page) {
    state.history = state.history.slice(0, state.histIdx + 1);
    state.history.push(page); state.histIdx++;
  }
  window.scrollTo(0, 0);
  renderAll();
}
function goBack() { if (state.histIdx > 0) { state.histIdx--; showPage(state.history[state.histIdx], true); } }
function goForward() { if (state.histIdx < state.history.length - 1) { state.histIdx++; showPage(state.history[state.histIdx], true); } }
function toggleMenu(ev) { ev.stopPropagation(); $("dotMenu").classList.toggle("hidden"); }
document.addEventListener("click", function () { var m = $("dotMenu"); if (m) m.classList.add("hidden"); });
function renderAll() {
  if (!state.me) return;
  $("creditPill").innerHTML = '<span class="mini-coin">' + bnNum(state.me.credits) + '</span><span class="cc-word">' + t("creditsWord") + "</span>";
  $("loggedBadge").textContent = t("loggedIn") + " " + state.me.name + " (@" + state.me.username + ")";
  renderDashboard(); renderRanking(); renderFeed(); renderCommunity();
  renderMembers(); renderNotifications(); renderSessions(); renderWallet(); renderMyProfile();
}

/* ---------- সদস্যের card/সারি ---------- */
function memberMeta(m) {
  if (m.type === "general") return esc(profLabel(m.profession)) + (m.district ? " · " + esc(districtLabel(m.district)) : "");
  return esc(othersLabel(m.inst)) + (m.dept ? " · " + esc(othersLabel(m.dept)) : "") + (m.batch ? " · " + bnNum(m.batch) : "");
}
function memberRow(m, rank) {
  var sampleBadge = m.sample ? ' <span class="badge sample">' + (state.lang === "bn" ? "নমুনা" : "Sample") + "</span>" : "";
  var typeBadge = ' <span class="badge">' + (m.type === "general" ? (state.lang === "bn" ? "সাধারণ" : "General") : (state.lang === "bn" ? "শিক্ষার্থী" : "Student")) + "</span>";
  return '<div class="row-card">' +
    (rank ? '<div class="rank-num">#' + bnNum(rank) + "</div>" : "") +
    avatarHtml(m) +
    '<div class="grow"><div class="name-line">' + esc(m.name) + ' <span class="username">@' + esc(m.username) + "</span>" + sampleBadge + typeBadge + "</div>" +
    '<div class="muted">' + memberMeta(m) + "</div>" +
    '<div class="chips">' + m.skills.map(function (s) { return '<span class="chip soft">' + esc(skillLabel(s)) + "</span>"; }).join("") + "</div></div>" +
    '<div style="text-align:right"><div class="stars">' + ratingLabel(m) + '</div>' +
    '<div class="muted">' + (state.lang === "bn" ? "গড় রেটিং" : "Avg rating") + "</div>" +
    '<button class="ghost-btn" onclick="openProfile(\'' + m.id + '\')">' + (state.lang === "bn" ? "প্রোফাইল" : "Profile") + "</button></div></div>";
}

/* ---------- Dashboard ---------- */
function renderDashSearch() {
  var q = ($("dashSearch").value || "").trim().toLowerCase().replace(/^@/, "");
  var box = $("dashSearchResults");
  if (!q) { box.innerHTML = ""; return; }
  var all = ranked(allMembers());
  var hits = all.filter(function (m) {
    return m.name.toLowerCase().indexOf(q) !== -1 || m.username.toLowerCase().indexOf(q) !== -1;
  });
  box.innerHTML = hits.length
    ? hits.map(function (m) { return memberRow(m, all.indexOf(m) + 1); }).join("")
    : '<p class="muted">' + (state.lang === "bn" ? "কাউকে পাওয়া গেল না।" : "No one found.") + "</p>";
}
function renderDashboard() {
  if (!state.me) return;
  var me = memberByUsername(state.me.username) || state.me;
  $("dashMe").innerHTML =
    '<div class="card"><div class="post-head">' + avatarHtml(me) +
    '<div><div class="name-line">' + esc(me.name) + ' <span class="username">@' + esc(me.username) + "</span></div>" +
    '<div class="muted">' + memberMeta(me) + "</div></div></div>" +
    '<div class="stat-row">' +
    '<div class="stat"><b>' + bnNum(me.credits) + "</b>" + (state.lang === "bn" ? "Credit" : "Credits") + "</div>" +
    '<div class="stat"><b>' + ratingLabel(me) + "</b>" + (state.lang === "bn" ? "আমার রেটিং" : "My Rating") + "</div>" +
    '<div class="stat"><b>#' + bnNum(myRank()) + "</b>" + (state.lang === "bn" ? "আমার র‍্যাঙ্কিং" : "My Ranking") + "</div></div></div>";
  var best = ranked(allMembers()).filter(function (m) { return m.username !== me.username; })[0] || me;
  function personHtml(m, label) {
    var stars = m.reviews ? "★★★★★".slice(0, Math.round(m.rating)) + "☆☆☆☆☆".slice(0, 5 - Math.round(m.rating)) + " " + bnNum(Number(m.rating).toFixed(1)) : (state.lang === "bn" ? "নতুন" : "New");
    return "<span>" + esc(label) + "<small>" + esc(skillLabel((m.skills || [])[0] || "")) + '</small><small class="p-stars">' + stars + "</small></span>";
  }
  $("heroMe").innerHTML = personHtml(me, t("you"));
  $("heroBest").innerHTML = personHtml(best, String(best.name || "").split(" ")[0]);
  $("heroCaption").innerHTML = t("swapCaption");
  $("coinDot1").textContent = bnNum(3); $("coinDot2").textContent = bnNum(4);
  var allM = allMembers();
  var ratedM = allM.filter(function (m) { return m.reviews > 0; });
  var avgR = ratedM.length ? (ratedM.reduce(function (a, m) { return a + m.rating; }, 0) / ratedM.length).toFixed(1) : "0.0";
  var totalSwaps = allM.reduce(function (a, m) { return a + (m.swaps || 0); }, 0);
  $("dashStats").innerHTML =
    '<div class="stat"><b>' + bnNum(allM.length) + "</b>" + (state.lang === "bn" ? "সদস্য" : "Members") + "</div>" +
    '<div class="stat"><b>' + bnNum(SKILLS.length) + "</b>" + (state.lang === "bn" ? "কমিউনিটি" : "Community") + "</div>" +
    '<div class="stat"><b>' + bnNum(totalSwaps) + "</b>" + (state.lang === "bn" ? "সোয়াপ" : "Swap") + "</div>" +
    '<div class="stat"><b>' + bnNum(avgR) + "★</b>" + (state.lang === "bn" ? "গড় রেটিং" : "Average rating") + "</div>";
  $("dashSearch").placeholder = state.lang === "bn" ? "নাম / @username দিয়ে খুঁজো" : "Search by name / @username";
  $("dashRanking").innerHTML = ranked(allMembers()).slice(0, 5).map(function (m, i) { return memberRow(m, i + 1); }).join("");
  var skill = $("dashSkill").value || SKILLS[0].name;
  var bySkill = ranked(allMembers().filter(function (m) { return m.skills.indexOf(skill) !== -1; }));
  $("dashSkillRanking").innerHTML = bySkill.length
    ? bySkill.map(function (m, i) { return memberRow(m, i + 1); }).join("")
    : '<p class="muted">' + (state.lang === "bn" ? "এই স্কিলে এখনো কেউ নেই।" : "No one with this skill yet.") + "</p>";
}

/* ---------- Ranking page ---------- */
function setStarFilter(star, btn) {
  state.starFilter = star;
  document.querySelectorAll("#starFilter .seg-btn").forEach(function (b) { b.classList.toggle("active", b === btn); });
  renderRanking();
}
function renderRanking() {
  var q = ($("rankSearch").value || "").trim().toLowerCase().replace(/^@/, "");
  var list = ranked(allMembers());
  var withRank = list.map(function (m, i) { return { m: m, rank: i + 1 }; });
  var filtered = withRank.filter(function (x) {
    if (state.starFilter && bandOf(x.m.rating) !== state.starFilter) return false;
    if (q && x.m.name.toLowerCase().indexOf(q) === -1 && x.m.username.toLowerCase().indexOf(q) === -1) return false;
    return true;
  });
  $("rankingList").innerHTML = filtered.length
    ? filtered.map(function (x) { return memberRow(x.m, x.rank); }).join("")
    : '<p class="muted">' + (state.lang === "bn" ? "কাউকে পাওয়া যায়নি।" : "No one found.") + "</p>";
}

/* ---------- Feed ও Post ---------- */
function allPosts() {
  var seen = {}, out = [];
  state.myPosts.concat(state.remotePosts).concat(SAMPLE_POSTS).forEach(function (p) {
    if (!seen[p.id]) { seen[p.id] = true; out.push(p); }
  });
  return out.sort(function (a, b) { return b.time - a.time; }); // শেষ post সবার উপরে
}
function postTypeLabel(type) {
  var map = { swap: ["Swap চাই", "Want to swap"], learn: ["শিখতে চাই", "Want to learn"], teach: ["শেখাতে চাই", "Want to teach"] };
  return map[type] ? map[type][state.lang === "bn" ? 0 : 1] : type;
}
function postCard(p) {
  var author = memberById(p.authorId) || memberByUsername(p.authorUsername) || { name: p.authorName || "?", username: p.authorUsername || "", skills: [], photo: "" };
  var sampleBadge = p.sample ? ' <span class="badge sample">' + (state.lang === "bn" ? "নমুনা" : "Sample") + "</span>" : "";
  var when = new Date(p.time).toLocaleString(state.lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  return '<article class="card"><div class="post-head">' + avatarHtml(author) +
    '<div><div class="name-line">' + esc(author.name) + ' <span class="username">@' + esc(author.username) + "</span>" + sampleBadge + "</div>" +
    '<div class="muted">' + memberMeta(author) + " · " + when + "</div></div>" +
    '<span class="badge post-type">' + postTypeLabel(p.type) + "</span></div>" +
    '<p><span class="chip soft">' + esc(skillLabel(p.skill)) + "</span></p><p>" + esc(p.text) + "</p>" +
    (author.id && author.username !== state.me.username
      ? '<div class="btn-row"><button class="ghost-btn" onclick="openProfile(\'' + author.id + '\')">' + (state.lang === "bn" ? "প্রোফাইল দেখো" : "View profile") + "</button>" +
        interestButton(author, p) + "</div>" : "") +
    "</article>";
}
function renderFeed() {
  if (!state.me) return;
  $("feedAvatar").innerHTML = avatarHtml(state.me);
  $("feedList").innerHTML = allPosts().map(postCard).join("");
}
function refreshFeed() {
  loadFromCloud();
  renderFeed();
  toast(state.lang === "bn" ? "ফিড রিফ্রেশ হয়েছে — শেষ পোস্ট সবার উপরে" : "Feed refreshed — newest post on top");
}
function submitPost(ev) {
  ev.preventDefault();
  var post = {
    id: "post-" + Date.now(), authorId: state.me.id, authorName: state.me.name,
    authorUsername: state.me.username, type: $("postType").value,
    skill: $("postSkill").value, text: $("postText").value.trim(),
    community: state.postCommunity || "", time: Date.now()
  };
  state.myPosts.unshift(post); save();
  savePostToCloud(post);
  $("postText").value = ""; state.postCommunity = "";
  $("postCommunityHint").classList.add("hidden");
  showPage("feed");
  toast(state.lang === "bn" ? "পোস্ট হয়েছে, ফিডে চলে গেছে" : "Posted — it is on the Feed now");
  return false;
}

/* ---------- Community ---------- */
function renderCommunity() {
  var members = allMembers();
  $("communityGrid").innerHTML = SKILLS.map(function (s) {
    var count = members.filter(function (m) { return m.skills.indexOf(s.name) !== -1; }).length;
    return '<button class="comm-card" onclick="openCommunity(\'' + s.name + '\')">' +
      coverHtml(s) +
      '<div class="comm-body"><b>' + esc(skillLabel(s.name)) + "</b><div class=\"muted\">" +
      bnNum(count) + " " + (state.lang === "bn" ? "জন সদস্য" : "members") + "</div></div></button>";
  }).join("");
}
function openCommunity(skill) {
  var meta = skillMeta(skill);
  var members = ranked(allMembers().filter(function (m) { return m.skills.indexOf(skill) !== -1; }));
  var posts = allPosts().filter(function (p) { return p.skill === skill || p.community === skill; });
  var box = $("communityDetail");
  box.classList.remove("hidden");
  box.innerHTML =
    '<div class="card">' + coverHtml(meta, ";border-radius:12px") +
    "<h3>" + esc(skillLabel(skill)) + (state.lang === "bn" ? " কমিউনিটি</h3>" : " Community</h3>") +
    '<button class="primary-btn" onclick="postInCommunity(\'' + skill + '\')">' +
    (state.lang === "bn" ? "এই কমিউনিটিতে পোস্ট করো" : "Post in this community") + "</button></div>" +
    "<h3>" + (state.lang === "bn" ? "সদস্য" : "Members") + "</h3>" +
    (members.length ? members.map(function (m, i) { return memberRow(m, i + 1); }).join("") : '<p class="muted">—</p>') +
    "<h3>" + (state.lang === "bn" ? "পোস্ট" : "Post") + "</h3>" +
    (posts.length ? posts.map(postCard).join("") : '<p class="muted">' + (state.lang === "bn" ? "এখনো পোস্ট নেই।" : "No posts yet.") + "</p>");
  box.scrollIntoView({ behavior: "smooth" });
}
function postInCommunity(skill) {
  state.postCommunity = skill;
  $("postSkill").value = skill;
  var hint = $("postCommunityHint");
  hint.classList.remove("hidden");
  hint.textContent = (state.lang === "bn" ? "Post-টা " : "This post will go to the ") + skillLabel(skill) +
    (state.lang === "bn" ? " community আর Feed — দুই জায়গাতেই যাবে।" : " community and the Feed.");
  showPage("post");
}

/* ---------- সদস্য / Match / Swap ---------- */
function renderMembers() {
  var q = ($("memberSearch").value || "").trim().toLowerCase().replace(/^@/, "");
  var list = ranked(allMembers()).filter(function (m) { return !state.me || m.id !== state.me.id; });
  if (q) list = list.filter(function (m) {
    return m.name.toLowerCase().indexOf(q) !== -1 || m.username.toLowerCase().indexOf(q) !== -1 ||
      m.skills.join(" ").toLowerCase().indexOf(q) !== -1;
  });
  $("memberList").innerHTML = list.map(function (m) { return memberRow(m); }).join("");
}
function findMatch() {
  var skill = $("matchSkill").value;
  var matches = ranked(allMembers().filter(function (m) {
    return m.id !== state.me.id && m.skills.indexOf(skill) !== -1;
  }));
  if (!matches.length) {
    $("matchResult").innerHTML = '<p class="muted">' + (state.lang === "bn" ? "এই স্কিলে এখনো কেউ নেই।" : "No match for this skill yet.") + "</p>";
    return;
  }
  var best = matches[0];
  var twoWay = best.skills.length && state.me.skills.some(function (s) { return best.skills.indexOf(s) === -1; });
  $("matchResult").innerHTML =
    '<div class="match-banner">🎉 ' + (state.lang === "bn" ? "ম্যাচ পেয়েছো: " : "Match found: ") + esc(best.name) +
    (twoWay ? (state.lang === "bn" ? " — দুই দিকের swap হতে পারে!" : " — a two-way swap is possible!") : "") + "</div>" +
    matches.map(function (m) { return memberRow(m); }).join("");
}
function requestSwap(partnerId) {
  var partner = memberById(partnerId);
  if (!partner || partner.id === state.me.id) return;
  var cost = costFor(partner.rating);
  if (state.me.credits < netFor(cost)) {
    toast(state.lang === "bn" ? "Credit কম আছে — ওয়ালেট থেকে credit কেনো" : "Not enough credits — buy some in Wallet");
    closeProfile(); showPage("wallet"); return;
  }
  // net অর্ধেক কাটে: শেখার খরচ −দাম, শেখানো আয় +অর্ধেক, platform ৫০%
  state.me.credits = roundCredit(state.me.credits - netFor(cost));
  if (partner.sample) {
    var o = state.overrides[partner.id] || {};
    o.credits = Math.max(0, roundCredit((o.credits != null ? o.credits : partner.credits) - netFor(cost)));
    state.overrides[partner.id] = o;
  }
  var session = {
    id: "swap-" + Date.now(), partnerId: partner.id, partnerName: partner.name,
    partnerUsername: partner.username, skill: partner.skills[0] || "", cost: cost,
    status: "active", time: Date.now(), rated: 0
  };
  state.sessions.unshift(session);
  state.ledger.unshift({ text: swapLedgerText(partner.name, cost), amount: -netFor(cost), time: Date.now() });
  save(); saveProfileToCloud(state.me); saveSwapToCloud(session);
  closeProfile(); showPage("sessions");
  toast(state.lang === "bn"
    ? "Swap নিশ্চিত! শেখার খরচ −" + bnNum(cost) + ", শেখানো আয় +" + bnNum(netFor(cost)) + " — net −" + bnNum(netFor(cost)) + " credit, WhatsApp unlock"
    : "Swap confirmed! Learning −" + cost + ", teaching +" + netFor(cost) + " — net −" + netFor(cost) + " credits, WhatsApp unlocked");
}


/* ---------- আগ্রহ / Notification / Accept ----------
   নিয়ম: আগ্রহ পাঠালে credit কাটে না। মালিক profile দেখে accept করলেই
   দুই পক্ষের net অর্ধেক credit কাটে (platform ৫০% রাখে), WhatsApp unlock হয়। */
function allInterests() {
  var seen = {}, out = [];
  state.interests.concat(state.remoteInterests).forEach(function (x) {
    if (!x || !x.id) return;
    if (seen[x.id]) { // cloud-এর অবস্থাটাই শেষ কথা
      for (var i = 0; i < out.length; i++) if (out[i].id === x.id) out[i] = x;
    } else { seen[x.id] = true; out.push(x); }
  });
  return out.sort(function (a, b) { return b.time - a.time; });
}
function mySentInterest(toUsername, postId) {
  // শুধু pending আগ্রহ duplicate আটকায়; আগের swap শেষ হলে আবার আগ্রহ পাঠানো যায়
  if (!state.me) return null;
  return allInterests().filter(function (x) {
    return x.fromUsername === state.me.username && x.toUsername === toUsername &&
      (postId ? x.postId === postId : true) && x.status === "pending";
  })[0] || null;
}
function activeSessionWith(username) {
  // একই মানুষের সর্বশেষ session-টাই আসল অবস্থা: সেটা শেষ (done) হলে
  // পুরনো duplicate active record থাকলেও আবার Interested দেওয়া যাবে
  var mine = state.sessions.filter(function (s) { return s.partnerUsername === username; })
    .sort(function (a, b) { return b.time - a.time; });
  if (!mine.length || mine[0].status !== "active") return null;
  return mine[0];
}
function interestButton(author, post, wide) {
  var bn = state.lang === "bn";
  var sent = mySentInterest(author.username, post ? post.id : "");
  var style = wide ? ' style="width:100%"' : "";
  if (!sent && activeSessionWith(author.username))
    return '<button class="ghost-btn" disabled' + style + '>' + (bn ? "✓ Swap চলছে" : "✓ Swap in progress") + "</button>";
  if (sent)
    return '<button class="ghost-btn" disabled' + style + '>' + (bn ? "⏳ আগ্রহ পাঠানো হয়েছে" : "⏳ Interest sent") + "</button>";
  var postArg = post ? "'" + post.id + "'" : "''";
  return '<button class="primary-btn" onclick="sendInterest(\'' + author.id + '\',' + postArg + ')"' + style + '>' +
    (bn ? "🙋 আগ্রহী" : "🙋 Interested") + "</button>";
}
function sendInterest(partnerId, postId) {
  var partner = memberById(partnerId);
  if (!partner || !state.me || partner.username === state.me.username) return;
  var post = postId ? allPosts().filter(function (x) { return x.id === postId; })[0] : null;
  if (mySentInterest(partner.username, postId) || activeSessionWith(partner.username)) return;
  var it = {
    id: "interest-" + Date.now(), type: "interest",
    fromUsername: state.me.username, fromName: state.me.name,
    toUsername: partner.username, toName: partner.name,
    postId: postId || "", skill: post ? post.skill : (partner.skills[0] || ""),
    status: "pending", time: Date.now(), sample: !!partner.sample
  };
  state.interests.unshift(it); save(); saveInterestToCloud(it);
  closeProfile(); renderAll();
  toast(state.lang === "bn"
    ? "আগ্রহ পাঠানো হয়েছে — " + partner.name + " accept করলেই credit কাটবে, তার আগে নয়"
    : "Interest sent — credits are deducted only if " + partner.name + " accepts");
  if (partner.sample) setTimeout(function () { sampleAccept(it.id); }, 3000); // নমুনা demo: নমুনা সদস্য নিজে accept করে
}
function sampleAccept(id) {
  var it = state.interests.filter(function (x) { return x.id === id; })[0];
  if (!it || it.status !== "pending") return;
  var partner = memberByUsername(it.toUsername);
  if (!partner) return;
  var cost = costFor(partner.rating);
  if (state.me.credits < netFor(cost)) {
    it.status = "declined"; save(); saveInterestToCloud(it); renderAll();
    toast(state.lang === "bn" ? "Credit কম — নমুনা swap গ্রহণ করা গেলো না, ওয়ালেট থেকে credit কেনো"
      : "Not enough credits — sample swap could not be accepted, buy credits in Wallet");
    return;
  }
  it.status = "accepted"; it.cost = cost;
  if (state.appliedInterests.indexOf(it.id) === -1) state.appliedInterests.push(it.id);
  state.me.credits = roundCredit(state.me.credits - netFor(cost));
  var o = state.overrides[partner.id] || {};
  o.credits = Math.max(0, roundCredit((o.credits != null ? o.credits : partner.credits) - netFor(cost)));
  state.overrides[partner.id] = o;
  state.sessions.unshift({
    id: "swap-" + Date.now(), partnerId: partner.id, partnerName: partner.name,
    partnerUsername: partner.username, skill: it.skill, cost: cost, interestId: it.id,
    status: "active", time: Date.now(), rated: 0
  });
  state.ledger.unshift({ text: swapLedgerText(partner.name, cost), amount: -netFor(cost), time: Date.now() });
  save(); saveProfileToCloud(state.me); saveInterestToCloud(it); renderAll();
  toast(state.lang === "bn"
    ? "🔔 " + partner.name + " (নমুনা) accept করেছে! শেখার খরচ −" + bnNum(cost) + ", শেখানো আয় +" + bnNum(netFor(cost)) + ", net −" + bnNum(netFor(cost)) + ", WhatsApp unlock"
    : "🔔 " + partner.name + " (Sample) accepted! Learning −" + cost + ", teaching +" + netFor(cost) + ", net −" + netFor(cost) + ", WhatsApp unlocked");
}
function acceptInterest(id) {
  var it = allInterests().filter(function (x) { return x.id === id; })[0];
  if (!it || it.status !== "pending" || it.toUsername !== state.me.username) return;
  var partner = memberByUsername(it.fromUsername) ||
    { id: "r-" + it.fromUsername, name: it.fromName, username: it.fromUsername, rating: 4, credits: 0, skills: [], photo: "" };
  var cost = costFor(partner.rating || 4);
  if (state.me.credits < netFor(cost)) {
    toast(state.lang === "bn" ? "Credit কম আছে — গ্রহণ করা যাবে না, ওয়ালেট থেকে credit কেনো"
      : "Not enough credits — cannot accept, buy credits in Wallet");
    showPage("wallet"); return;
  }
  it.status = "accepted"; it.cost = cost;
  if (state.appliedInterests.indexOf(it.id) === -1) state.appliedInterests.push(it.id);
  state.me.credits = roundCredit(state.me.credits - netFor(cost));
  if (partner.sample) {
    var o = state.overrides[partner.id] || {};
    o.credits = Math.max(0, roundCredit((o.credits != null ? o.credits : partner.credits) - netFor(cost)));
    state.overrides[partner.id] = o;
  }
  var local = state.interests.filter(function (x) { return x.id === id; })[0];
  if (local) { local.status = "accepted"; local.cost = cost; } else state.interests.unshift(it);
  state.sessions.unshift({
    id: "swap-" + Date.now(), partnerId: partner.id, partnerName: partner.name,
    partnerUsername: partner.username, skill: it.skill, cost: cost, interestId: it.id,
    status: "active", time: Date.now(), rated: 0
  });
  state.ledger.unshift({ text: swapLedgerText(partner.name, cost), amount: -netFor(cost), time: Date.now() });
  save(); saveProfileToCloud(state.me); saveInterestToCloud(it); renderAll();
  showPage("sessions");
  toast(state.lang === "bn"
    ? "Swap accept হয়েছে! শেখার খরচ −" + bnNum(cost) + ", শেখানো আয় +" + bnNum(netFor(cost)) + ", net −" + bnNum(netFor(cost)) + ", WhatsApp unlock"
    : "Swap accepted! Learning −" + cost + ", teaching +" + netFor(cost) + ", net −" + netFor(cost) + ", WhatsApp unlocked");
}
function declineInterest(id) {
  var it = allInterests().filter(function (x) { return x.id === id; })[0];
  if (!it || it.status !== "pending") return;
  it.status = "declined";
  var local = state.interests.filter(function (x) { return x.id === id; })[0];
  if (local) local.status = "declined"; else state.interests.unshift(it);
  save(); saveInterestToCloud(it); renderAll();
  toast(state.lang === "bn" ? "বাদ দেওয়া হয়েছে — কোনো credit কাটেনি" : "Declined — no credits deducted");
}
/* আমি আগ্রহ পাঠিয়েছিলাম, ওপাশ accept করেছে — আমার দিকের credit/session এখানে বসে */
function applyAcceptedInterests() {
  if (!state.me) return;
  var changed = false;
  allInterests().forEach(function (it) {
    if (it.fromUsername !== state.me.username || it.status !== "accepted") return;
    if (state.appliedInterests.indexOf(it.id) !== -1) return;
    var already = state.sessions.some(function (x) { return x.interestId === it.id; }) ||
      state.sessions.some(function (x) {
        return x.partnerUsername === it.toUsername && x.status === "done" && x.time >= it.time;
      });
    if (already) { state.appliedInterests.push(it.id); changed = true; return; }
    var cost = it.cost || 3;
    if (state.me.credits < netFor(cost)) return; // credit এলে পরের load-এ বসবে
    var partner = memberByUsername(it.toUsername) ||
      { id: "r-" + it.toUsername, name: it.toName, username: it.toUsername, skills: [], photo: "" };
    state.me.credits = roundCredit(state.me.credits - netFor(cost));
    state.sessions.unshift({
      id: "swap-" + Date.now(), partnerId: partner.id, partnerName: partner.name,
      partnerUsername: partner.username, skill: it.skill, cost: cost,
      status: "active", time: Date.now(), rated: 0
    });
    state.ledger.unshift({ text: swapLedgerText(partner.name, cost), amount: -netFor(cost), time: Date.now() });
    state.appliedInterests.push(it.id); changed = true;
    toast(state.lang === "bn"
      ? "🔔 " + partner.name + " accept করেছে! শেখার খরচ −" + bnNum(cost) + ", শেখানো আয় +" + bnNum(netFor(cost)) + ", net −" + bnNum(netFor(cost)) + ", WhatsApp unlock"
      : "🔔 " + partner.name + " accepted! Learning −" + cost + ", teaching +" + netFor(cost) + ", net −" + netFor(cost) + ", WhatsApp unlocked");
  });
  if (changed) { save(); saveProfileToCloud(state.me); if (state.me) renderAll(); }
}
function renderNotifications() {
  var badge = $("bellBadge");
  if (!state.me) { if (badge) badge.classList.add("hidden"); return; }
  var bn = state.lang === "bn";
  var incoming = allInterests().filter(function (x) { return x.toUsername === state.me.username && x.status === "pending"; });
  var sent = allInterests().filter(function (x) { return x.fromUsername === state.me.username; });
  if (badge) {
    badge.textContent = bnNum(incoming.length);
    badge.classList.toggle("hidden", !incoming.length);
  }
  var list = $("notifList"), sentBox = $("sentList");
  if (!list || !sentBox) return;
  list.innerHTML = incoming.length ? incoming.map(function (it) {
    var from = memberByUsername(it.fromUsername) ||
      { id: "r-" + it.fromUsername, name: it.fromName, username: it.fromUsername, rating: 4, skills: [], photo: "" };
    var cost = costFor(from.rating || 4);
    return '<div class="card"><div class="post-head">' + avatarHtml(from) +
      '<div><div class="name-line">' + esc(from.name) + ' <span class="username">@' + esc(from.username) + "</span>" +
      (it.sample ? ' <span class="badge sample">' + (bn ? "নমুনা" : "Sample") + "</span>" : "") + "</div>" +
      '<div class="muted">' + (bn ? "তোমার পোস্টে আগ্রহী" : "Interested in your post") + " · " + esc(skillLabel(it.skill)) + "</div></div></div>" +
      '<p class="hint">' + (bn
        ? "প্রোফাইল দেখে ভালো লাগলে গ্রহণ করো। গ্রহণ করলে শেখার খরচ −" + bnNum(cost) + ", শেখানো আয় +" + bnNum(netFor(cost)) + " (platform ৫০% রাখে), net −" + bnNum(netFor(cost)) + " — তার আগে কিছু কাটবে না।"
        : "View the profile first. On accept: learning −" + cost + ", teaching +" + netFor(cost) + " (platform keeps 50%), net −" + netFor(cost) + " — nothing before that.") + "</p>" +
      '<div class="btn-row"><button class="ghost-btn" onclick="openProfile(\'' + from.id + '\')">' + (bn ? "প্রোফাইল দেখো" : "View profile") + "</button>" +
      '<button class="primary-btn" onclick="acceptInterest(\'' + it.id + '\')">' + (bn ? "✓ Swap গ্রহণ করো" : "✓ Accept swap") + "</button>" +
      '<button class="ghost-btn" onclick="declineInterest(\'' + it.id + '\')">' + (bn ? "বাদ দাও" : "Decline") + "</button></div></div>";
  }).join("") : '<p class="muted">' + (bn ? "কোনো নোটিফিকেশন নেই। কেউ তোমার পোস্টে আগ্রহী হলে এখানে আসবে।"
    : "No notifications. When someone is interested in your post, it will appear here.") + "</p>";
  var statusLabel = { pending: bn ? "⏳ অপেক্ষায়" : "⏳ Pending", accepted: bn ? "✓ Accept হয়েছে" : "✓ Accepted", declined: bn ? "বাদ দেওয়া হয়েছে" : "Declined" };
  sentBox.innerHTML = sent.length ? sent.map(function (it) {
    return '<div class="card"><div class="name-line">' + esc(it.toName) + ' <span class="username">@' + esc(it.toUsername) + "</span>" +
      (it.sample ? ' <span class="badge sample">' + (bn ? "নমুনা" : "Sample") + "</span>" : "") + "</div>" +
      '<div class="muted">' + esc(skillLabel(it.skill)) + " · " + (statusLabel[it.status] || it.status) + "</div></div>";
  }).join("") : '<p class="muted">' + (bn ? "এখনো কাউকে আগ্রহ পাঠাওনি। ফিডের পোস্টে \"আগ্রহী\" চাপ দাও।"
    : "You have not sent any interest yet. Tap \"Interested\" on a Feed post.") + "</p>";
}

/* ---------- Session ও গোপন rating ---------- */
function renderSessions() {
  if (!state.sessions.length) {
    $("sessionList").innerHTML = '<p class="muted">' + (state.lang === "bn" ? "এখনো কোনো সেশন নেই। সদস্য পর্দা থেকে swap করো।" : "No sessions yet. Swap from the Members page.") + "</p>";
    return;
  }
  $("sessionList").innerHTML = state.sessions.map(function (s) {
    var partner = memberById(s.partnerId) || memberByUsername(s.partnerUsername) ||
      { name: s.partnerName, username: s.partnerUsername, whatsapp: "", skills: [], photo: "" };
    var wa = partner.whatsapp
      ? '<a class="ghost-btn" style="display:inline-block;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/88' + esc(partner.whatsapp) + '">💬 WhatsApp: ' + esc(partner.whatsapp) + "</a>"
      : "";
    var action = "";
    if (s.status === "active") {
      action = '<button class="primary-btn" onclick="finishSession(\'' + s.id + '\')">' +
        (state.lang === "bn" ? "সেশন শেষ করো" : "Finish session") + "</button>";
    } else if (!s.rated) {
      action = "<div>" + (state.lang === "bn" ? "রেটিং দাও (গোপন থাকবে, শুধু গড় বদলাবে):" : "Give a rating (kept secret, only the average changes):") +
        '<div class="rate-row">' + [1, 2, 3, 4, 5].map(function (n) {
          return '<button onclick="rateSession(\'' + s.id + '\',' + n + ')">★</button>';
        }).join("") + "</div></div>";
    } else {
      action = '<span class="badge">★ ' + bnNum(s.rated) + " " + (state.lang === "bn" ? "দিয়েছো (গোপন)" : "given (secret)") + "</span>";
    }
    return '<div class="card"><div class="post-head">' + avatarHtml(partner) +
      '<div><div class="name-line">' + esc(partner.name) + ' <span class="username">@' + esc(partner.username) + "</span></div>" +
      '<div class="muted">' + esc(skillLabel(s.skill)) + " · " + bnNum(s.cost) + " credit · " +
      (s.status === "active" ? (state.lang === "bn" ? "চলছে" : "Active") : (state.lang === "bn" ? "শেষ" : "Done")) + "</div></div></div>" +
      '<p>' + wa + "</p>" + action + "</div>";
  }).join("");
}
function finishSession(id) {
  var s = state.sessions.filter(function (x) { return x.id === id; })[0];
  if (!s || s.status !== "active") return;
  s.status = "done";
  state.me.swaps += 1; // credit ফেরত/আয় নেই — accept-এ কাটাটাই শেষ
  var partner = memberById(s.partnerId);
  if (partner && partner.sample) {
    var o = state.overrides[partner.id] || {};
    o.swaps = (o.swaps != null ? o.swaps : partner.swaps) + 1;
    state.overrides[partner.id] = o;
  }
  save(); saveProfileToCloud(state.me); saveSwapToCloud(s);
  renderAll();
  toast(state.lang === "bn" ? "সেশন শেষ! এখন রেটিং দিতে পারো" : "Session done! You can give a rating now");
}
function rateSession(id, stars) {
  var s = state.sessions.filter(function (x) { return x.id === id; })[0];
  if (!s || s.rated) return;
  s.rated = stars;
  var partner = memberById(s.partnerId);
  if (partner && partner.sample) { // গোপন rating: শুধু গড় বদলায়, কে দিলো দেখা যায় না
    var o = state.overrides[partner.id] || {};
    var curRating = o.rating != null ? o.rating : partner.rating;
    var curReviews = o.reviews != null ? o.reviews : partner.reviews;
    o.rating = Math.round(((curRating * curReviews + stars) / (curReviews + 1)) * 10) / 10;
    o.reviews = curReviews + 1;
    state.overrides[partner.id] = o;
  } else if (s.partnerUsername) { // আসল user: গোপন rating event cloud-এ (কে দিলো লেখা থাকে না)
    var ev = { id: "rating-" + s.id, type: "rating", toUsername: s.partnerUsername, stars: stars, time: Date.now() };
    state.myRatings.unshift(ev);
    saveSwapToCloud(ev);
  }
  save(); saveSwapToCloud(s); renderAll();
  toast(state.lang === "bn" ? "ধন্যবাদ! রেটিং গোপন থাকবে, শুধু গড়টা বদলেছে" : "Thanks! Your rating stays secret, only the average changed");
}

/* ---------- Profile modal ---------- */
function openProfile(id) {
  var m = memberById(id);
  if (!m) return;
  var list = ranked(allMembers());
  var rank = list.findIndex(function (x) { return x.id === id; }) + 1;
  var unlocked = unlockedIds()[id] || (state.me && id === state.me.id);
  var history = state.sessions.filter(function (s) { return s.partnerId === id; });
  var cost = costFor(m.rating);
  $("profileModalBody").innerHTML =
    '<div style="text-align:center">' + avatarHtml(m, "big-avatar") +
    "<h3>" + esc(m.name) + (m.sample ? ' <span class="badge sample">' + (state.lang === "bn" ? "নমুনা" : "Sample") + "</span>" : "") + "</h3>" +
    '<div class="muted">@' + esc(m.username) + " · " + (m.type === "general" ? (state.lang === "bn" ? "সাধারণ" : "General") : (state.lang === "bn" ? "শিক্ষার্থী" : "Student")) + "</div>" +
    '<div class="muted">' + memberMeta(m) + "</div></div>" +
    '<div class="stat-row">' +
    '<div class="stat"><b>' + ratingLabel(m) + "</b>" + (state.lang === "bn" ? "গড় রেটিং" : "Avg rating") + "</div>" +
    '<div class="stat"><b>#' + bnNum(rank) + "</b>Ranking</div>" +
    '<div class="stat"><b>' + bnNum(m.swaps) + "</b>" + (state.lang === "bn" ? "মোট সোয়াপ" : "Total swaps") + "</div></div>" +
    "<h4>" + (state.lang === "bn" ? "স্কিল" : "Skill") + "</h4><div class=\"chips\">" + m.skills.map(function (s) { return '<span class="chip soft">' + esc(skillLabel(s)) + "</span>"; }).join("") + "</div>" +
    "<h4>" + (state.lang === "bn" ? "আমার সাথে swap-এর ইতিহাস" : "Swap history with me") + "</h4>" +
    (history.length
      ? history.map(function (s) { return '<div class="ledger-item"><span>' + esc(skillLabel(s.skill)) + "</span><span>" + bnNum(s.cost) + " credit</span></div>"; }).join("")
      : '<p class="muted">' + (state.lang === "bn" ? "এখনো swap হয়নি।" : "No swaps yet.") + "</p>") +
    (unlocked && m.whatsapp
      ? '<p><a class="ghost-btn" style="display:inline-block;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/88' + esc(m.whatsapp) + '">💬 WhatsApp: ' + esc(m.whatsapp) + "</a></p>"
      : '<p class="locked">🔒 ' + (state.lang === "bn" ? "WhatsApp নম্বর swap নিশ্চিত হওয়ার পরেই দেখা যাবে" : "WhatsApp number unlocks after a confirmed swap") + "</p>") +
    (state.me && id !== state.me.id
      ? '<div class="btn-row">' + interestButton(m, null, true) + "</div>" +
        '<p class="hint">' + (state.lang === "bn"
          ? "আগ্রহ পাঠালে নোটিফিকেশন যাবে। ও গ্রহণ করলে শেখার খরচ −" + bnNum(cost) + ", শেখানো আয় +" + bnNum(netFor(cost)) + " (platform ৫০% রাখে), net −" + bnNum(netFor(cost)) + " — তার আগে নয়।"
          : "Sending interest notifies them. On accept: learning −" + cost + ", teaching +" + netFor(cost) + " (platform keeps 50%), net −" + netFor(cost) + " — not before.") + "</p>"
      : "");
  $("profileModal").classList.remove("hidden");
}
function closeProfile() { $("profileModal").classList.add("hidden"); }

/* ---------- Wallet: credit কেনা (নমুনা payment) ---------- */
var PACKS = [
  { credits: 10, price: 90 }, { credits: 25, price: 199 }, { credits: 60, price: 399 }
];
var walletSel = { pack: 0, method: "bkash" };
/* শিক্ষার্থীদের জন্য credit কেনায় ২০% ছাড়, সাধারণ profile-এ normal দাম */
function isStudent() { return !!(state.me && state.me.type !== "general"); }
function packPrice(pack) { return isStudent() ? Math.round(pack.price * 0.8) : pack.price; }
function renderWallet() {
  if (!state.me) return;
  var keep = {};
  ["payMobile", "payTrx", "payCard", "payExp", "payCvv"].forEach(function (id) {
    var el = $(id); if (el) keep[id] = el.value;
  });
  var bn = state.lang === "bn";
  var student = isStudent();
  var packs = PACKS.map(function (p, i) {
    var price = packPrice(p);
    return '<button class="pack' + (walletSel.pack === i ? " active" : "") + '" onclick="selectPack(' + i + ')">' +
      "<b>" + bnNum(p.credits) + "</b> credit<br>" +
      (student ? '<span class="old-price">' + bnNum(p.price) + "৳</span> " : "") +
      '<span class="pack-price">' + bnNum(price) + "৳</span></button>";
  }).join("");
  var methodFields = "";
  if (walletSel.method === "card") {
    methodFields =
      '<label>' + (bn ? "কার্ড নম্বর" : "Card number") + '<input id="payCard" inputmode="numeric" placeholder="1234 5678 9012 3456"></label>' +
      '<div class="two-col"><label>' + (bn ? "মেয়াদ" : "Expiry") + '<input id="payExp" placeholder="MM/YY"></label>' +
      '<label>CVV<input id="payCvv" inputmode="numeric" placeholder="123"></label></div>';
  } else {
    var appName = walletSel.method === "bkash" ? (bn ? "বিকাশ" : "bKash") : (bn ? "নগদ" : "Nagad");
    methodFields =
      '<ol class="bullets"><li>' + appName + " app " + (bn ? "খোলো" : "open") + "</li>" +
      "<li>Send Money " + (bn ? "বাছো" : "choose") + "</li>" +
      "<li>" + bnNum(packPrice(PACKS[walletSel.pack])) + "৳ " + (bn ? "পাঠাও এই নম্বরে: 01700000000 (নমুনা নম্বর)" : "send to: 01700000000 (sample number)") + "</li></ol>" +
      '<label>' + (bn ? "তোমার " + appName + " নম্বর" : "Your " + appName + " number") + '<input id="payMobile" inputmode="numeric" placeholder="01XXXXXXXXX"></label>' +
      '<label>TrxID<input id="payTrx" placeholder="যেমন: 9HX7K2LMNP"></label>';
  }
  $("walletBox").innerHTML =
    '<div class="card"><div class="stat-row">' +
    '<div class="stat"><b>' + bnNum(state.me.credits) + "</b>" + (bn ? "আমার Credit" : "My Credits") + "</div>" +
    '<div class="stat"><b>' + bnNum(state.ledger.filter(function (l) { return l.amount > 0; }).reduce(function (a, l) { return a + l.amount; }, 0)) + "</b>" + (bn ? "মোট আয়" : "Total earned") + "</div>" +
    '<div class="stat"><b>' + bnNum(state.sessions.length) + "</b>Swap</div></div>" +
    "<h4>" + (bn ? "Credit প্যাক বাছো" : "Choose a credit pack") + "</h4>" +
    (student ? '<p class="student-price">🎓 ' + (bn ? "শিক্ষার্থীদের জন্য বিশেষ দাম — ২০% ছাড়" : "Special student price — 20% off") + "</p>" : "") +
    '<div class="pack-row">' + packs + "</div>" +
    "<h4>" + (bn ? "পেমেন্ট মাধ্যম" : "Payment method") + '</h4><div class="seg">' +
    '<button class="seg-btn' + (walletSel.method === "bkash" ? " active" : "") + '" onclick="selectMethod(\'bkash\')">' + (bn ? "বিকাশ" : "bKash") + "</button>" +
    '<button class="seg-btn' + (walletSel.method === "nagad" ? " active" : "") + '" onclick="selectMethod(\'nagad\')">' + (bn ? "নগদ" : "Nagad") + "</button>" +
    '<button class="seg-btn' + (walletSel.method === "card" ? " active" : "") + '" onclick="selectMethod(\'card\')">' + (bn ? "কার্ড" : "Card") + "</button></div>" +
    '<form class="form" onsubmit="return confirmPayment(event)">' + methodFields +
    '<p class="hint">⚠ ' + (bn ? "নমুনা payment — আসল টাকা লেনদেন হবে না।" : "Sample payment — no real money moves.") + "</p>" +
    '<button class="primary-btn" type="submit">' + (bn ? "পেমেন্ট নিশ্চিত করো" : "Confirm payment") + "</button></form></div>" +
    '<div class="card"><h4>' + (bn ? "হিসাবের খাতা" : "Ledger") + "</h4>" +
    (state.ledger.length ? state.ledger.map(function (l) {
      return '<div class="ledger-item"><span>' + esc(l.text) + '<br><span class="muted">' +
        new Date(l.time).toLocaleString(bn ? "bn-BD" : "en-GB") + '</span></span>' +
        '<span class="' + (l.amount >= 0 ? "plus" : "minus") + '">' + (l.amount >= 0 ? "+" : "") + bnNum(l.amount) + "</span></div>";
    }).join("") : '<p class="muted">—</p>') + "</div>";
  Object.keys(keep).forEach(function (id) { var el = $(id); if (el) el.value = keep[id]; });
}
function selectPack(i) { walletSel.pack = i; renderWallet(); }
function selectMethod(m) { walletSel.method = m; renderWallet(); }
function confirmPayment(ev) {
  ev.preventDefault();
  var bn = state.lang === "bn";
  var pack = PACKS[walletSel.pack];
  var methodName = walletSel.method === "bkash" ? (bn ? "বিকাশ" : "bKash")
    : walletSel.method === "nagad" ? (bn ? "নগদ" : "Nagad") : (bn ? "কার্ড" : "Card");
  var detail = "";
  if (walletSel.method === "card") {
    if (($("payCard").value || "").replace(/\s/g, "").length < 12) { toast(bn ? "কার্ড নম্বর ঠিকমতো দাও" : "Enter a valid card number"); return false; }
    detail = "Card Payment";
  } else {
    if (!/^01\d{9}$/.test($("payMobile").value.trim())) { toast(bn ? "সঠিক mobile নম্বর দাও" : "Enter a valid mobile number"); return false; }
    if (!$("payTrx").value.trim()) { toast(bn ? "TrxID দাও" : "Enter the TrxID"); return false; }
    detail = methodName + " Send Money · TrxID " + $("payTrx").value.trim();
  }
  state.me.credits += pack.credits;
  state.ledger.unshift({
    text: detail + " · " + pack.credits + " credit " + (bn ? "কেনা" : "bought") + " (" + packPrice(pack) + "৳" +
      (isStudent() ? (bn ? ", শিক্ষার্থী ছাড় ২০%" : ", student discount 20%") : "") + ") · " + (bn ? "নমুনা payment" : "Sample payment"),
    amount: pack.credits, time: Date.now()
  });
  save(); saveProfileToCloud(state.me); renderAll();
  toast(bn ? "Payment হয়েছে! +" + bnNum(pack.credits) + " credit যোগ হয়েছে" : "Payment done! +" + pack.credits + " credits added");
  return false;
}

/* ---------- আমার Profile ---------- */
function renderMyProfile() {
  if (!state.me) return;
  var me = memberByUsername(state.me.username) || state.me, bn = state.lang === "bn";
  $("myProfileBox").innerHTML =
    '<div class="card"><div style="text-align:center">' + avatarHtml(me, "big-avatar") +
    "<h3>" + esc(me.name) + '</h3><div class="muted">@' + esc(me.username) + " · " + (me.type === "general" ? (bn ? "সাধারণ" : "General") : (bn ? "শিক্ষার্থী" : "Student")) + "</div>" +
    '<div class="muted">' + memberMeta(me) + "</div></div>" +
    '<div class="stat-row">' +
    '<div class="stat"><b>' + ratingLabel(me) + "</b>" + (bn ? "আমার রেটিং" : "My Rating") + "</div>" +
    '<div class="stat"><b>#' + bnNum(myRank()) + "</b>" + (bn ? "আমার র‍্যাঙ্কিং" : "My Ranking") + "</div>" +
    '<div class="stat"><b>' + bnNum(me.credits) + "</b>Credit</div></div>" +
    "<h4>" + (state.lang === "bn" ? "স্কিল" : "Skill") + "</h4><div class=\"chips\">" + me.skills.map(function (s) { return '<span class="chip soft">' + esc(skillLabel(s)) + "</span>"; }).join("") + "</div>" +
    "<h4>" + (bn ? "আমার রেফারেল কোড" : "My referral code") + "</h4>" +
    '<div class="toolbar"><input id="myReferral" readonly value="' + esc(me.referral) + '">' +
    '<button class="ghost-btn" onclick="copyReferral()">' + (bn ? "কপি করো" : "Copy") + "</button></div>" +
    '<p class="hint">' + (bn ? "বন্ধু এই কোড দিয়ে অ্যাকাউন্ট খুললে দুজনেই +৫ credit পাবে।" : "When a friend joins with this code, you both get +5 credits.") + "</p>" +
    '<p class="muted">WhatsApp: ' + esc(me.whatsapp) + " 🔒 " + (bn ? "(swap-এর পরেই অন্যরা দেখবে)" : "(others see it only after a swap)") + "</p>" +
    '<div class="toolbar"><button class="primary-btn" onclick="editProfile()">' + (bn ? "প্রোফাইল বদলাও" : "Edit Profile") + '</button>' +
    '<button class="ghost-btn" onclick="logout()">' + t("logout") + "</button></div></div>";
}
function copyReferral() {
  var input = $("myReferral");
  input.select();
  var done = function () { toast(state.lang === "bn" ? "রেফারেল কোড কপি হয়েছে" : "Referral code copied"); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(input.value).then(done, done);
  else { try { document.execCommand("copy"); } catch (e) {} done(); }
}

/* ---------- Settings (নিজস্ব design) ---------- */
var THEMES = [
  { id: "green", name: ["SkillSwap", "SkillSwap"], accent: "#00796b", dark: "#04564e" },
  { id: "blue", name: ["নীল", "Blue"], accent: "#2563eb", dark: "#1d4ed8" },
  { id: "teal", name: ["পান্না", "Teal"], accent: "#0d9488", dark: "#0f766e" },
  { id: "rose", name: ["গোলাপি", "Rose"], accent: "#e11d63", dark: "#be185d" },
  { id: "purple", name: ["বেগুনি", "Purple"], accent: "#7c3aed", dark: "#6d28d9" },
  { id: "amber", name: ["হলুদ", "Amber"], accent: "#d97706", dark: "#b45309" }
];
function applySettings() {
  var s = state.settings;
  var theme = THEMES.filter(function (x) { return x.id === s.theme; })[0] || THEMES[0];
  document.documentElement.style.setProperty("--accent", theme.accent);
  document.documentElement.style.setProperty("--accent-dark", theme.dark);
  var scheme = s.scheme;
  if (scheme === "auto") scheme = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.setAttribute("data-scheme", scheme);
  document.documentElement.setAttribute("data-layout", "normal"); // layout সবসময় normal, সবার জন্য balanced
}
function renderSettings() {
  var bn = state.lang === "bn";
  $("themeRow").innerHTML = THEMES.map(function (th) {
    return '<button class="swatch' + (state.settings.theme === th.id ? " active" : "") +
      '" style="background:linear-gradient(135deg,' + th.accent + "," + th.dark + ')" onclick="setTheme(\'' + th.id + '\')">' +
      th.name[bn ? 0 : 1] + "</button>";
  }).join("");
  document.querySelectorAll("#schemeSeg .seg-btn").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-scheme") === state.settings.scheme);
  });
  $("setLangBn").classList.toggle("active", state.lang === "bn");
  $("setLangEn").classList.toggle("active", state.lang === "en");
}
function openSettings() { renderSettings(); $("settingsModal").classList.remove("hidden"); }
function closeSettings() { $("settingsModal").classList.add("hidden"); }
function setTheme(id) { state.settings.theme = id; save(); applySettings(); renderSettings(); }
function setScheme(s) { state.settings.scheme = s; save(); applySettings(); renderSettings(); }

/* ---------- শুরু ---------- */
load();
applySettings();
applyI18n();
fillSkillSelects();
updateLoginForms();
setAuthMode("login");
if (state.me) { showScreen("app"); enterApp(); }
else showScreen("langScreen");
loadFromCloud();

wireDeptOther("liDept", "liDeptOther");
wireDeptOther("cpDept", "cpDeptOther");
