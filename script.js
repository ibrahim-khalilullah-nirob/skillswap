/* ============================================================
   SkillSwap — প্রথম অংশ: data, ভাষা, login, profile
   ------------------------------------------------------------
   দলের সিদ্ধান্তগুলো code-এর ভিতরেই comment-এ লেখা আছে,
   যাতে যে-কেউ পড়ে বুঝতে পারে কেন এমন করা হলো।
   Idea, নিয়ম আর design দলের; AI code লিখতে সাহায্য করেছে
   (docs/README-তে জানানো আছে)।
   ফাইলের মানচিত্র:
     script.js  = data, ভাষা, login, profile তৈরি
     script2.js = cloud, page সাজানো, swap, wallet, settings
     script3.js = chat box আর তার credit হিসাব
   HTML = গঠন, CSS = design, JS = কাজ। কোনো framework নয়,
   যাতে দলের সবাই পড়ে বুঝতে পারে।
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
/* বিভাগের মান নেওয়া: Others বেছে থাকলে নিজের লেখাটাই আসল বিভাগ। */
function deptValue(selId, otherId) { var v = $(selId).value; return v === "Others" ? $(otherId).value.trim() : v; }
/* Edit-এর সময় আগের বিভাগ form-এ বসানো। */
function setDept(selId, otherId, val) {
  if (val && DEPT_LIST.indexOf(val) < 0) { $(selId).value = "Others"; $(otherId).value = val; $(otherId).classList.remove("hidden"); }
  else { $(selId).value = val || "CSE"; $(otherId).value = ""; $(otherId).classList.add("hidden"); }
}
/* Others বাছলেই নিজের বিভাগ লেখার ঘর খুলবে — দলের সিদ্ধান্ত। */
function wireDeptOther(selId, otherId) {
  $(selId).addEventListener("change", function () {
    var show = $(selId).value === "Others";
    $(otherId).classList.toggle("hidden", !show);
    if (show) $(otherId).focus();
  });
}

/* Skill-এর নাম ভাষা অনুযায়ী: বাংলা mode-এ বাংলা, English mode-এ English। */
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
/* Skill-এর ছবি/রঙ খুঁজে বের করা। */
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

/* ---------- নমুনা সদস্য: অল্প কয়েকজনই (সব জায়গায় "নমুনা" লেবেল) ----------
   আসল মানুষ sign up করলেই তাদের profile এখানে যোগ হয় (Firestore থেকে)।
   Community-তে মানুষ দেখানোর জন্য এই কয়েকজন রাখা, বাকি সব আসল। */
var SAMPLES = [
  { id: "s1", name: "সাকিব হাসান", username: "sakib.video", type: "student", inst: "Southeast University", dept: "CSE", batch: "2023", skills: ["Video Editing", "Photography"], rating: 4.9, reviews: 32, credits: 18, swaps: 41, sample: true },
  { id: "s2", name: "তানিয়া রহমান", username: "tania.eng", type: "student", inst: "Dhaka University", dept: "English", batch: "2024", skills: ["English Speaking", "Bangla Typing"], rating: 4.8, reviews: 27, credits: 14, swaps: 35, sample: true },
  { id: "s3", name: "রাফি উদ্দিন", username: "rafi.guitar", type: "student", inst: "BRAC University", dept: "BBA", batch: "2024", skills: ["Guitar", "Drawing"], rating: 4.6, reviews: 19, credits: 9, swaps: 22, sample: true },
  { id: "s4", name: "মেহেদী হাসান", username: "mehedi.code", type: "student", inst: "BUET", dept: "CSE", batch: "2022", skills: ["C Programming"], rating: 4.7, reviews: 24, credits: 21, swaps: 30, sample: true },
  { id: "s6", name: "আরিফুল ইসলাম", username: "arif.excel", type: "general", profession: "চাকরিজীবী", district: "Dhaka", skills: ["Excel"], rating: 4.5, reviews: 16, credits: 11, swaps: 18, sample: true }
];
/* Referral code: নাম দিয়ে নয়, unique random professional code, যেমন SS-7K2PX9 */
function makeReferralCode() {
  var chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // গুলিয়ে যাওয়া অক্ষর (I, L, O, 0, 1) বাদ
  var code = "SS-";
  for (var i = 0; i < 6; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
  return code;
}
var SAMPLE_REFERRALS = ["SS-7K2PX9", "SS-4M8QRT", "SS-9BX3KD", "SS-2F6WZN", "SS-8H5JPL"];
SAMPLES.forEach(function (m, i) { m.referral = SAMPLE_REFERRALS[i]; m.photo = ""; });
/* নমুনা সদস্যদের Active status-ও নমুনা: কয়েকজন সক্রিয়, বাকিরা নয়। */
SAMPLES[0].lastSeen = Date.now(); SAMPLES[1].lastSeen = Date.now();
SAMPLES[2].lastSeen = Date.now() - 12 * 60 * 1000;      // ১২ মিনিট আগে (নমুনা)
SAMPLES[3].lastSeen = Date.now() - 2 * 60 * 60 * 1000;  // ২ ঘণ্টা আগে (নমুনা)
SAMPLES[4].lastSeen = Date.now() - 26 * 60 * 60 * 1000; // ১ দিন আগে (নমুনা)

var SAMPLE_POSTS = [
  { id: "p1", authorId: "s2", type: "teach", skill: "English Speaking", text: "প্রতিদিন সন্ধ্যায় ১ ঘণ্টা ইংরেজি বলা অনুশীলন করাতে পারি।", textEn: "I can run 1 hour of English speaking practice every evening.", time: Date.now() - 3600e3 * 5, sample: true },
  { id: "p4", authorId: "s4", type: "teach", skill: "C Programming", text: "সি প্রোগ্রামিংয়ের শুরু থেকে লুপ, অ্যারে পর্যন্ত শেখাতে পারি।", textEn: "I can teach C programming from the basics up to loops and arrays.", time: Date.now() - 3600e3 * 50, sample: true }
];

/* ---------- ভাষা (বাংলা / English) ---------- */
var I18N = {
  bn: { heroTag: "সময়ের বদলে সময়।", hero1: "শেখাও, শেখো", hero2: "শেখো → ক্রেডিট খরচ", hero3: "গোপন রেটিং", dashPoint1: "র‍্যাঙ্কিং — গড় রেটিং অনুযায়ী", dashPoint2: "ফিড — পছন্দের স্কিল বেছে নাও", dashPoint3: "কমিউনিটি — প্রতিটা স্কিলের জন্য একটা", dashPoint4: "ম্যাচ/গ্রহণ-এ ক্রেডিট কাটে না · চ্যাট শুরুতে যে শিখবে তার ক্রেডিট", dashPoint5: "গোপন রেটিং · অ্যাপ-এর ভিতরেই চ্যাট বাক্স", loginSub: "স্বাগতম", signup: "সাইন আপ", username: "ইউজারনেম", usernameOrMobile: "ইউজারনেম / মোবাইল নম্বর", password: "পাসওয়ার্ড", name: "নাম", institution: "প্রতিষ্ঠান", dept: "বিভাগ", batch: "ব্যাচ", mobile: "মোবাইল নম্বর", login: "লগইন", sendOtp: "OTP পাঠাও", demoHint: "আগে অ্যাকাউন্ট থাকলে লগইন করো, নতুন হলে সাইন আপ।", demoEnter: "▶ অতিথি হিসেবে ঢুকো — লগইন লাগবে না", demoNote: "এক চাপেই সব সুবিধা দেখা যাবে (নমুনা প্রোফাইল, ২০ ক্রেডিট)।", orAccount: "অথবা নিজের অ্যাকাউন্ট", createProfile: "প্রোফাইল তৈরি করো", updateProfile: "প্রোফাইল আপডেট করো", cp1: "নতুন অ্যাকাউন্টে ৫ ক্রেডিট ফ্রি", cp2: "রেফারেল কোড দিলে দুজনেই +৫ ক্রেডিট", cp3: "কথা হবে অ্যাপ-এর ভিতরের চ্যাট বাক্স-এ, নম্বর লাগবে না", addPhoto: "প্রোফাইল ছবি দাও", profession: "পেশা", district: "জেলা", mySkills: "আমার স্কিল", writeSkill: "নিজের স্কিল লেখো", addSkill: "+ স্কিল যোগ করো", referral: "রেফারেল কোড (থাকলে)", dashboard: "ড্যাশবোর্ড", profile: "প্রোফাইল", creditsWord: "ক্রেডিট", loggedIn: "লগইন:", you: "তুমি", swapCaption: "চ্যাট শুরুতে <b>যে শিখবে সে ক্রেডিট দেয়</b>", ranking: "র‍্যাঙ্কিং", post: "পোস্ট", feed: "ফিড", community: "কমিউনিটি", skillCommunity: "স্কিল কমিউনিটি", wallet: "ওয়ালেট", docs: "ডকস", settings: "সেটিংস", match: "ম্যাচ", skill: "স্কিল", studentProfile: "শিক্ষার্থী প্রোফাইল", generalProfile: "সাধারণ প্রোফাইল", mobileOtp: "মোবাইল OTP", otpCode: "OTP কোড", members: "সদস্য / ম্যাচ", sessions: "আমার সেশন", chat: "চ্যাট", myProfile: "আমার প্রোফাইল", logout: "লগআউট", overallRanking: "সার্বিক র‍্যাঙ্কিং", skillRanking: "স্কিল অনুযায়ী র‍্যাঙ্কিং", chooseSkill: "স্কিল বাছো", all: "সব", refresh: "রিফ্রেশ", postPlaceholder: "কী শেখাতে / শিখতে চাও, পোস্ট করো…", createPost: "পোস্ট তৈরি করো", postType: "পোস্টের ধরন", details: "বিস্তারিত", postBtn: "পোস্ট করো", wantLearn: "কোন স্কিল শিখতে চাও?", findMatch: "ম্যাচ খুঁজো", back: "পেছনে", notifications: "নোটিফিকেশন", myInterests: "আমার পাঠানো আগ্রহ", language: "ভাষা", themeColor: "রঙ", scheme: "আলো", editProfile: "প্রোফাইল বদলাও", forgot: "পাসওয়ার্ড ভুলে গেছো?", forgotTitle: "পাসওয়ার্ড বদলাও", newPassword: "নতুন পাসওয়ার্ড", newPasswordAgain: "আবার নতুন পাসওয়ার্ড", resetPassword: "পাসওয়ার্ড বদলাও", sampleBadge: "নমুনা", forgotNote: "এটা নমুনা পদ্ধতি, আসল OTP পরে আসবে।", backToLogin: "← লগইনে ফিরে যাও", membersHint: "খুঁজে প্রোফাইল দেখে বিস্তারিতসহ আগ্রহ পাঠাও — আমি শিখতে চাই / শেখাতে চাই / দুজনেই বিনিময় বেছে নাও।" },
  en: { heroTag: "Time for time.", hero1: "Teach and learn", hero2: "Learn → spend Credit", hero3: "Secret rating", loginSub: "Welcome", signup: "Sign up", username: "Username", usernameOrMobile: "Username / Mobile number", password: "Password", name: "Name", institution: "Institution", dept: "Department", batch: "Batch", mobile: "Mobile number", login: "Log in", sendOtp: "Send OTP", demoHint: "Already have an account? Log in. New here? Sign up.", demoEnter: "▶ Continue as Guest — no login needed", demoNote: "One tap to see every feature (sample profile, 20 credits).", orAccount: "or your own account", createProfile: "Create Profile", updateProfile: "Update Profile", cp1: "5 free credits with a new account", cp2: "Use a referral code — both of you get +5 credits", cp3: "You talk in the in-app chat box — no number needed", addPhoto: "Add Profile Photo", profession: "Profession", district: "District", mySkills: "My skills", writeSkill: "Write your skill", addSkill: "+ Add skill", referral: "Referral code (if any)", dashboard: "Dashboard", profile: "Profile", creditsWord: "credits", loggedIn: "Logged in:", you: "You", swapCaption: "When chat starts, <b>the learner pays Credit</b>", ranking: "Ranking", post: "Post", members: "Members / Match", sessions: "My Sessions", chat: "Chat", myProfile: "My Profile", logout: "Logout", overallRanking: "Overall Ranking", skillRanking: "Ranking by Skill", chooseSkill: "Choose a skill", all: "All", refresh: "Refresh", postPlaceholder: "Post what you can teach or want to learn…", createPost: "Create Post", postType: "Post type", details: "Details", postBtn: "Post", wantLearn: "Which skill do you want to learn?", findMatch: "Find match", back: "Back", notifications: "Notifications", myInterests: "Interests I sent", language: "Language", themeColor: "Colour", scheme: "Appearance", dashPoint1: "Ranking — by average rating", dashPoint2: "Feed — pick a skill you like", dashPoint3: "Community — one for every skill", dashPoint4: "No credit on match/accept · learner pays when chat starts", dashPoint5: "Secret rating · chat box inside the app", feed: "Feed", community: "Community", skillCommunity: "Skill Community", wallet: "Wallet", docs: "Docs", settings: "Settings", match: "Match", skill: "Skill", studentProfile: "Student Profile", generalProfile: "General Profile", mobileOtp: "Mobile OTP", otpCode: "OTP code", editProfile: "Edit Profile", forgot: "Forgot password?", forgotTitle: "Reset password", newPassword: "New password", newPasswordAgain: "New password again", resetPassword: "Change password", sampleBadge: "Sample", forgotNote: "This is a sample method; real OTP will come later.", backToLogin: "← Back to log in", membersHint: "Search, view a profile and send interest with details — choose I want to learn / I want to teach / exchange both ways." }
};
/* ছোট অনুবাদ-সাহায্যকারী: key দিলে চলতি ভাষার লেখা দেয়। */
function t(key) { return (I18N[state.lang] && I18N[state.lang][key]) || key; }
/* সংখ্যাও ভাষা অনুযায়ী দেখানো। */
function bnNum(n) { // বাংলায় বাংলা সংখ্যা, English-এ English সংখ্যা
  var s = String(n);
  if (state.lang !== "bn") return s;
  var d = "০১২৩৪৫৬৭৮৯";
  return s.replace(/[0-9]/g, function (c) { return d[+c]; }).replace(".", ".");
}
/* পর্দার সব স্থির লেখা বেছে নেওয়া ভাষায় বদলে দেওয়া। */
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
/* পেশার নাম ভাষা অনুযায়ী দেখানো, save করা মান বদলায় না। */
function profLabel(v) {
  if (!v) return "";
  if (state.lang === "bn") return v === "Freelancer" ? "ফ্রিল্যান্সার" : v === "Others" ? "অন্যান্য" : v;
  return PROF_DICT[v] && /[^\x00-\x7F]/.test(v) ? PROF_DICT[v] : v;
}
/* জেলার নাম ভাষা অনুযায়ী দেখানো। */
function districtLabel(v) {
  if (!v) return "";
  return state.lang === "bn" ? (DISTRICT_DICT[v] || v) : v;
}
/* Others ধরনের মান ভাষা অনুযায়ী দেখানো। */
function othersLabel(v) { // Others/School ধরনের value ভাষা অনুযায়ী
  if (v === "Others") return state.lang === "bn" ? "অন্যান্য" : "Others";
  if (v === "School") return state.lang === "bn" ? "স্কুল" : "School";
  return v || "";
}

/* ---------- State (localStorage-এ থাকে) ---------- */
var state = {
  lang: "bn", me: null, lastProfile: null, authMode: "login", loginType: "student", loginMethod: "pass",
  loginInfo: {}, otp: "", chosenSkills: [], photoData: "",
  myPosts: [], sessions: [], ledger: [], overrides: {}, chats: {}, chatMeta: {}, // নমুনা সদস্যের বদলে যাওয়া rating/credit
  remoteProfiles: [], remotePosts: [], interests: [], remoteInterests: [], appliedInterests: [],
  remoteRatings: [], myRatings: [], appliedChatPays: [], // গোপন rating event (কে দিলো থাকে না); chat credit কাটা একবারই বসবে
  settings: { theme: "green", scheme: "auto" },
  page: "dashboard", history: [], histIdx: -1, starFilter: 0, postCommunity: ""
};
/* সব তথ্য এই phone/browser-এ save রাখা (localStorage)। */
function save() {
  try {
    var isDemo = !!(state.me && state.me.demo);
    var keep = isDemo && state._realData ? state._realData : state; // demo চলাকালীন আসল account-এর local data আগের মতোই থাকে
    if (state.me && !isDemo) localStorage.setItem("skillswap_last_profile", JSON.stringify(state.me));
    localStorage.setItem("skillswap_v1", JSON.stringify({
      lang: state.lang, me: isDemo ? null : state.me,
      myPosts: keep.myPosts, sessions: keep.sessions, chats: keep.chats || {}, chatMeta: keep.chatMeta || {},
      ledger: keep.ledger, overrides: keep.overrides, settings: state.settings,
      interests: keep.interests, appliedInterests: keep.appliedInterests, myRatings: keep.myRatings,
      appliedChatPays: keep.appliedChatPays || []
    }));
  } catch (e) {}
}
/* আগের save করা তথ্য ফিরিয়ে আনা। */
function load() {
  try {
    var raw = localStorage.getItem("skillswap_v1");
    if (!raw) return;
    var d = JSON.parse(raw);
    state.lang = d.lang || "bn"; state.me = d.me && !d.me.demo ? d.me : null;
    try { state.lastProfile = JSON.parse(localStorage.getItem("skillswap_last_profile") || "null"); } catch (e2) {}
    state.myPosts = d.myPosts || []; state.sessions = d.sessions || []; state.chats = d.chats || {}; state.chatMeta = d.chatMeta || {};
    state.ledger = d.ledger || []; state.overrides = d.overrides || {};
    state.interests = d.interests || []; state.appliedInterests = d.appliedInterests || [];
    state.myRatings = d.myRatings || []; state.appliedChatPays = d.appliedChatPays || [];
    if (d.settings) state.settings = { theme: d.settings.theme || "green", scheme: d.settings.scheme || "auto" }; // আগের save করা layout বাদ — সবসময় normal
  } catch (e) {}
}

/* ---------- ছোট সাহায্যকারী ---------- */
function $(id) { return document.getElementById(id); }
/* User-এর লেখা নিরাপদ করা, যাতে লেখা ভেঙে page নষ্ট না হয়। */
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
/* নিচে ছোট বার্তা দেখানো (যেমন: হয়ে গেছে)। */
function toast(msg) {
  var el = $("toast"); el.textContent = msg; el.classList.remove("hidden");
  clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.add("hidden"); }, 3200);
}
/* Active status (Messenger-এর মতো): app-এ থাকলে সবুজ dot।
   হিসাবটা lastSeen দিয়ে — প্রতি ২ মিনিটে একবার cloud-এ সময় লেখা হয়,
   ৫ মিনিটের ভিতরে থাকলেই সক্রিয় ধরা হয় (quota বাঁচাতে ঘন ঘন নয়)। */
var ACTIVE_WINDOW = 5 * 60 * 1000;
function isActive(m) {
  if (!m) return false;
  if (state.me && m.username === state.me.username) return !document.hidden;
  if (m.presenceOff) return false; // logout করলে সঙ্গে সঙ্গে সক্রিয় নাই
  return !!(m.lastSeen && Date.now() - m.lastSeen < ACTIVE_WINDOW);
}
/* সক্রিয় লেখা ভাষা অনুযায়ী; সক্রিয় না থাকলে কত আগে ছিল তাও দেখায়
   (Messenger-এর মতো: ১২ মিনিট আগে / ২ ঘণ্টা আগে / ১ দিন আগে)। */
function presenceText(m) {
  var bn = state.lang === "bn";
  if (isActive(m)) return bn ? "সক্রিয় আছে" : "Active";
  if (!m || !m.lastSeen) return bn ? "সক্রিয় নাই" : "Not active";
  var mins = Math.max(1, Math.floor((Date.now() - m.lastSeen) / 60000));
  if (mins < 60) return bn ? bnNum(mins) + " মিনিট আগে সক্রিয় ছিল" : "Active " + mins + " min ago";
  var hrs = Math.floor(mins / 60);
  if (hrs < 24) return bn ? bnNum(hrs) + " ঘণ্টা আগে সক্রিয় ছিল" : "Active " + hrs + (hrs === 1 ? " hour ago" : " hours ago");
  var days = Math.floor(hrs / 24);
  return bn ? bnNum(days) + " দিন আগে সক্রিয় ছিল" : "Active " + days + (days === 1 ? " day ago" : " days ago");
}
function presenceLabel(m) {
  var on = isActive(m);
  return '<span class="presence-txt' + (on ? " on" : "") + '">' + presenceText(m) + "</span>";
}
/* Profile ছবি, না থাকলে নামের প্রথম অক্ষর। ছবির কোণে Active dot। */
function avatarHtml(m, cls) {
  var inner = m.photo
    ? '<img class="avatar ' + (cls || "") + '" src="' + esc(m.photo) + '" alt="">'
    : '<span class="avatar ' + (cls || "") + '" style="display:inline-flex;align-items:center;justify-content:center;background:var(--accent);color:#fff;font-weight:800;font-size:1.2rem">' + esc((m.name || "?").trim().charAt(0)) + "</span>";
  return '<span class="avatar-wrap">' + inner +
    '<span class="presence-dot' + (isActive(m) ? " on" : "") + '" title="' + presenceText(m) +
    '"></span></span>';
}
/* Credit নিয়ম (দলের সিদ্ধান্ত): match/accept-এ credit কাটে না।
   Chat শুরু হলেই যে শিখবে তার ৩ credit কাটে (১ ঘণ্টা), শেখালে কাটে না,
   দুজনেই শিখলে দুজনেরই ৩ করে কাটে। */
/* Credit-এর দশমিক দুই ঘরে গোল করা, যাতে হিসাব পরিষ্কার থাকে। */
function roundCredit(n) { return Math.round(n * 100) / 100; }
/* একটাই balance: সব পর্দা (উপরের pill, dashboard, profile, wallet, chat)
   এই এক জায়গা থেকেই পড়ে, তাই একই account-এ দুই রকম সংখ্যা হবে না।
   Balance বদলালেই সময়টা লিখে রাখা হয়, যাতে পুরনো cloud copy
   নতুন balance-কে পেছনে ফিরিয়ে দিতে না পারে। */
function myBalance() { return state.me ? roundCredit(Number(state.me.credits) || 0) : 0; }
function addMyBalance(delta) {
  if (!state.me) return 0;
  state.me.credits = roundCredit(myBalance() + delta);
  state.me.creditsUpdatedAt = Date.now();
  return state.me.credits;
}
/* Rating কোন star-এর দলে পড়ে তা বের করা। */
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
/* সদস্যের সঙ্গে তার গড় rating জুড়ে দেওয়া। */
function withRating(m, stats) {
  if (m.sample) return m; // নমুনা সদস্যের rating আগের মতোই
  var s = stats[m.username];
  var o = Object.assign({}, m);
  o.reviews = s ? s.count : 0;
  o.rating = s && s.count ? Math.round((s.sum / s.count) * 10) / 10 : 0;
  return o;
}
/* শুধু গড় rating দেখানো, কে দিল তা নয় — মনোমালিন্য এড়াতে। */
function ratingLabel(m) {
  if (!m.reviews) return state.lang === "bn" ? "নতুন" : "New";
  return "★ " + bnNum(Number(m.rating || 0).toFixed(1));
}

/* সব সদস্য একসাথে: নমুনা + Firestore থেকে আসা + আমি */
function allMembers() {
  var stats = ratingStats();
  var seen = {}, list = [];
  // আসল account আগে: Firestore-এর সব profile + আমি।
  // একই @username দুবার এলে একবারই দেখাবে।
  state.remoteProfiles.forEach(function (p) {
    if (!p || !p.username || seen[p.username]) return;
    if (state.me && p.username === state.me.username) return; // নিজেরটা নিচে যোগ হবে
    seen[p.username] = true;
    if (!Array.isArray(p.skills)) p.skills = [];
    list.push(withRating(p, stats));
  });
  if (state.me && !seen[state.me.username]) {
    seen[state.me.username] = true;
    var selfCopy = withRating(state.me, stats);
    selfCopy.credits = myBalance(); // নিজের কার্ডেও একই balance
    list.push(selfCopy);
  }
  // নমুনা সদস্য শেষে, আসল কারো সঙ্গে username মিললে নমুনাটা বাদ।
  SAMPLES.forEach(function (m) {
    if (seen[m.username]) return;
    seen[m.username] = true;
    var o = state.overrides[m.id] || {};
    list.push(Object.assign({}, m, o));
  });
  return list;
}
/* id দিয়ে সদস্য খোঁজা। */
function memberById(id) {
  var list = allMembers();
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}
/* @username দিয়ে সদস্য খোঁজা। */
function memberByUsername(username) {
  var list = allMembers();
  for (var i = 0; i < list.length; i++) if (list[i].username === username) return list[i];
  return null;
}
/* Ranking-এর নিয়ম: বেশি rating আগে, সমান হলে বেশি review আগে। */
function ranked(list) {
  return list.slice().sort(function (a, b) {
    var ar = a.reviews > 0 ? 1 : 0, br = b.reviews > 0 ? 1 : 0;
    return br - ar || b.rating - a.rating || (b.reviews || 0) - (a.reviews || 0) || (b.swaps || 0) - (a.swaps || 0);
  });
}
/* আমি ranking-এ কত নম্বরে আছি। */
function myRank() {
  var list = ranked(allMembers());
  for (var i = 0; i < list.length; i++) if (state.me && list[i].id === state.me.id) return i + 1;
  return "-";
}
/* যাদের সঙ্গে swap হয়েছে, শুধু তাদের সঙ্গেই যোগাযোগ খোলে। */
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
/* ভাষা বেছে পরের পর্দায় যাওয়া। */
function chooseLang(lang) { setLang(lang); showScreen(state.me ? "app" : "loginScreen"); if (state.me) enterApp(); }
/* ভাষা বদলে পুরো app আবার সাজানো। */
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
/* Sign up আর Log in tab বদলানো। */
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
/* নতুন password বসানো (নমুনা পদ্ধতি, আসল OTP পরে)। */
function doForgotPassword(ev) {
  ev.preventDefault();
  var bn = state.lang === "bn";
  var ident = $("forgotIdent").value.trim();
  var pass1 = $("forgotPass").value, pass2 = $("forgotPass2").value;
  if (pass1 !== pass2) {
    toast(bn ? "দুইটা পাসওয়ার্ড মেলেনি, আবার দেখো" : "The two passwords do not match");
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
    toast(bn ? "পাসওয়ার্ড বদলে গেছে, এখন লগইন করো" : "Password changed, now log in");
  }
  function notFound() {
    toast(bn ? "এই ইউজারনেম / মোবাইল নম্বরে অ্যাকাউন্ট নেই — নতুন হলে সাইন আপ করো"
             : "No account with this username / mobile number — sign up if you are new");
  }
  function reset(profile) {
    if (!db) { done(profile.username); return; }
    db.collection("profiles").doc(profile.username)
      .update({ passHash: hashPass(profile.username, pass1) })
      .then(function () { done(profile.username); })
      .catch(function () { toast(bn ? "ইন্টারনেট পাওয়া যাচ্ছে না, আবার চেষ্টা করো" : "No connection, try again"); });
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
    }).catch(function () { toast(bn ? "ইন্টারনেট পাওয়া যাচ্ছে না, আবার চেষ্টা করো" : "No connection, try again"); });
    return false;
  }
  db.collection("profiles").doc(username).get().then(function (doc) {
    if (doc.exists) reset(doc.data()); else notFound();
  }).catch(function () { toast(bn ? "ইন্টারনেট পাওয়া যাচ্ছে না, আবার চেষ্টা করো" : "No connection, try again"); });
  return false;
}
/* Login শেষে নিজের profile নিয়ে app-এ ঢোকা। */
function finishAccountLogin(profile, localPhoto) {
  var me = Object.assign({}, profile);
  me.id = "me-" + me.username;
  me.skills = me.skills || []; me.credits = me.credits != null ? me.credits : 5;
  /* একই laptop-এ আগের balance নতুন হলে ওটাই থাকবে — cloud-এ save
     ব্যর্থ হলে (quota/ইন্টারনেট) পুরনো cloud সংখ্যা balance বদলে দেবে না। */
  var localMe = state.lastProfile;
  if (localMe && localMe.username === me.username && localMe.credits != null &&
      (localMe.creditsUpdatedAt || 0) >= (me.creditsUpdatedAt || 0)) {
    me.credits = localMe.credits;
    me.creditsUpdatedAt = localMe.creditsUpdatedAt || me.creditsUpdatedAt || Date.now();
  }
  me.credits = roundCredit(Number(me.credits) || 0);
  me.rating = me.rating || 0; me.reviews = me.reviews || 0; me.swaps = me.swaps || 0;
  me.photo = localPhoto || me.photo || "";
  if (!me.referral) me.referral = makeReferralCode();
  state.me = me; save(); saveProfileToCloud(me); enterApp(); // cloud-ও একই balance-এ মিলিয়ে দাও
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
/* Mobile নম্বর একই রূপে আনা: +88, ফাঁক, বাংলা সংখ্যা সব মিলবে। */
function normMobile(s) {
  // বাংলা সংখ্যা, space, +88 — সব এক রূপে আনি: 01XXXXXXXXX
  var bnDigits = "০১২৩৪৫৬৭৮৯";
  var d = String(s || "").replace(/[০-৯]/g, function (c) { return bnDigits.indexOf(c); }).replace(/\D/g, "");
  if (d.length === 13 && d.indexOf("880") === 0) d = d.slice(2);
  if (d.length === 10 && d.indexOf("1") === 0) d = "0" + d;
  return d;
}
/* Mobile/@username + password মিলিয়ে login করা। */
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
      toast(bn ? "এই অ্যাকাউন্ট-এ পাসওয়ার্ড জমা নেই — সাইন আপ ট্যাব থেকে নতুন অ্যাকাউন্ট খোলো" : "This account has no saved password — create a new one from Sign up");
      return;
    }
    if (profile.passHash !== hashPass(profile.username, pass)) {
      toast(bn ? "পাসওয়ার্ড মেলেনি, আবার দেখো" : "Wrong password, check again");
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
      ? "এই ইউজারনেম / মোবাইল নম্বরে অ্যাকাউন্ট নেই — নতুন হলে সাইন আপ করো"
      : "No account with this username / mobile number — sign up if you are new");
  }
  if (!db) {
    if (!tryLocal()) toast(local
      ? (bn ? "পাসওয়ার্ড মেলেনি, আবার দেখো" : "Wrong password, check again")
      : (bn ? "এই ইউজারনেম / মোবাইল নম্বরে অ্যাকাউন্ট নেই — নতুন হলে সাইন আপ করো" : "No account with this username / mobile number — sign up if you are new"));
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
      if (!tryLocal()) toast(bn ? "ইন্টারনেট পাওয়া যাচ্ছে না, আবার চেষ্টা করো" : "No connection, try again");
    });
    return false;
  }
  db.collection("profiles").doc(username).get().then(function (doc) {
    if (!doc.exists) { notFound(); return; }
    verify(doc.data(), local ? local.photo : "");
  }).catch(function () {
    if (!tryLocal()) toast(bn ? "ইন্টারনেট পাওয়া যাচ্ছে না, আবার চেষ্টা করো" : "No connection, try again");
  });
  return false;
}
/* Student না General — login-এর ধরন বাছা। */
function setLoginType(type) {
  state.loginType = type;
  $("tabStudent").classList.toggle("active", type === "student");
  $("tabGeneral").classList.toggle("active", type === "general");
  updateLoginForms();
}
/* Password না OTP — কোনভাবে login হবে। */
function setLoginMethod(method) {
  state.loginMethod = method;
  $("tabPass").classList.toggle("active", method === "pass");
  $("tabOtp").classList.toggle("active", method === "otp");
  updateLoginForms();
}
/* বাছা ধরন অনুযায়ী form-এর ঘর দেখানো/লুকানো। */
function updateLoginForms() {
  $("studentForm").classList.toggle("hidden", !(state.loginMethod === "pass" && state.loginType === "student"));
  $("generalForm").classList.toggle("hidden", !(state.loginMethod === "pass" && state.loginType === "general"));
  $("otpForm").classList.toggle("hidden", state.loginMethod !== "otp");
}
/* Login form জমা হলে যাচাই করে ঢোকানো। */
function doLogin(ev) {
  ev.preventDefault();
  if (state.loginType === "student") {
    state.loginInfo = { type: "student", name: $("liName").value.trim(), inst: $("liInst").value, dept: deptValue("liDept","liDeptOther"), batch: $("liBatch").value, studentId: $("liId").value.trim(), pass: $("liPass").value };
  } else {
    var mob = normMobile($("lgMobile").value);
    if (!/^01\d{9}$/.test(mob)) { toast(state.lang === "bn" ? "সঠিক ১১ সংখ্যার মোবাইল নম্বর দাও" : "Enter a valid 11-digit mobile number"); return false; }
    state.loginInfo = { type: "general", name: "", mobile: mob, pass: $("lgPass").value };
  }
  gotoCreateProfile();
  return false;
}
/* OTP পাঠানো (নমুনা: code পর্দাতেই দেখায়)। */
function sendOtp() {
  var mob = normMobile($("otpMobile").value);
  if (!/^01\d{9}$/.test(mob)) { toast(state.lang === "bn" ? "আগে সঠিক মোবাইল নম্বর দাও" : "Enter a valid mobile number first"); return; }
  state.otp = String(Math.floor(100000 + Math.random() * 900000));
  var hint = $("otpHint");
  hint.classList.remove("hidden");
  hint.textContent = (state.lang === "bn" ? "নমুনা OTP · নমুনা — আসল SMS পাঠানো হয়নি। কোড: " : "Sample OTP · Demo — no real SMS sent. Code: ") + state.otp;
}
/* OTP মিললে login সম্পূর্ণ। */
function verifyOtp(ev) {
  ev.preventDefault();
  if (!state.otp) { toast(state.lang === "bn" ? "আগে OTP পাঠাও" : "Send the OTP first"); return false; }
  if ($("otpCode").value.trim() !== state.otp) { toast(state.lang === "bn" ? "ভুল কোড, আবার দেখো" : "Wrong code, check again"); return false; }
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
/* Profile তৈরির পর্দায় যাওয়া। */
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
/* ছবি ছোট করে save করা, যাতে cloud-এ জায়গা কম লাগে। */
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
/* বাছা ছবি সঙ্গে সঙ্গে দেখানো। */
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
/* Skill বাছলে Others কিনা দেখা। */
function skillSelectChanged() {
  $("otherSkillRow").classList.toggle("hidden", $("cpSkillSelect").value !== "__others");
}
/* একাধিক skill যোগ করা chip হিসেবে। */
function addSkillChip() {
  var sel = $("cpSkillSelect").value;
  var skill = sel === "__others" ? $("cpOtherSkill").value.trim() : sel;
  if (!skill) { toast(state.lang === "bn" ? "স্কিলের নাম লেখো" : "Write the skill name"); return; }
  if (state.chosenSkills.indexOf(skill) === -1) state.chosenSkills.push(skill);
  $("cpOtherSkill").value = "";
  renderChips();
}
/* যোগ করা skill বাদ দেওয়া। */
function removeChip(i) { state.chosenSkills.splice(i, 1); renderChips(); }
/* যোগ করা skill-গুলো chip আকারে দেখানো। */
function renderChips() {
  $("skillChips").innerHTML = state.chosenSkills.map(function (s, i) {
    return '<span class="chip">' + esc(skillLabel(s)) + ' <button type="button" onclick="removeChip(' + i + ')">✕</button></span>';
  }).join("");
}
/* নিজের profile বদলানো, আগের তথ্য ভরা থাকবে। */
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
/* Profile তৈরি: তথ্য যাচাই, username একক কিনা, referral যাচাই। */
function createProfile(ev) {
  ev.preventDefault();
  if (state.editing) { // profile বদলানো save
    if (!state.chosenSkills.length) addSkillChip();
    if (!/^01\d{9}$/.test(normMobile($("cpWhats").value))) {
      toast(state.lang === "bn" ? "সঠিক ১১ সংখ্যার মোবাইল নম্বর দাও" : "Enter a valid 11-digit mobile number");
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
    toast(state.lang === "bn" ? "প্রোফাইল বদলে গেছে ✓" : "Profile updated ✓");
    return false;
  }
  var username = $("cpUsername").value.trim().toLowerCase();
  var taken = allMembers().some(function (m) { return m.username === username; });
  if (taken) { toast(state.lang === "bn" ? "এই ইউজারনেম আগেই আছে — তোমার অ্যাকাউন্ট হলে লগইন করো" : "Username taken — log in if it is your account"); return false; }
  if (db) { // cloud-এও দেখো, অন্য phone থেকে খোলা account যেন ধরা পড়ে
    db.collection("profiles").doc(username).get().then(function (doc) {
      if (doc.exists) toast(state.lang === "bn" ? "এই ইউজারনেম আগেই আছে — তোমার অ্যাকাউন্ট হলে লগইন করো" : "Username taken — log in if it is your account");
      else finishCreateProfile(username);
    }).catch(function () { finishCreateProfile(username); });
    return false;
  }
  return finishCreateProfile(username);
}
/* Profile তৈরি শেষে ৫ free credit দিয়ে app-এ ঢোকা। */
function finishCreateProfile(username) {
  if (!state.chosenSkills.length) addSkillChip(); // বাছাই করা skill-টা ধরে নাও
  if (!state.chosenSkills.length) return false;
  var info = state.loginInfo;
  if (!/^01\d{9}$/.test(normMobile($("cpWhats").value))) {
    toast(state.lang === "bn" ? "সঠিক ১১ সংখ্যার মোবাইল নম্বর দাও" : "Enter a valid 11-digit mobile number");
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
      toast(state.lang === "bn" ? "রেফারেল কোড মেলেনি — ঠিক করে লেখো, নয়তো খালি রাখো" : "Referral code not found — fix it or leave it empty");
      return false;
    }
    if (referrer) {
      me.credits += 5; refBonus = true;
      if (referrer.sample) {
        var o = state.overrides[referrer.id] || {};
        o.credits = (o.credits != null ? o.credits : referrer.credits) + 5;
        state.overrides[referrer.id] = o;
      }
      state.ledger.unshift({ text: state.lang === "bn" ? "রেফারেল বোনাস" : "Referral bonus", amount: 5, time: Date.now() });
    }
  }
  state.ledger.unshift({ text: state.lang === "bn" ? "নতুন অ্যাকাউন্ট — ফ্রি ক্রেডিট" : "New account — free credits", amount: 5, time: Date.now() });
  state.me = me; save();
  saveProfileToCloud(me);
  enterApp();
  toast(refBonus
    ? (state.lang === "bn" ? "স্বাগতম! রেফারেল-এ দুজনেই +৫ ক্রেডিট পেয়েছো 🎉" : "Welcome! You both got +5 referral credits 🎉")
    : (state.lang === "bn" ? "স্বাগতম! ৫ ক্রেডিট ফ্রি পেয়েছো 🎉" : "Welcome! You got 5 free credits 🎉"));
  return false;
}
/* Password দেখা/লুকানো চোখের button। */
function togglePass(id, btn) {
  var inp = $(id);
  if (inp.type === "password") { inp.type = "text"; btn.textContent = "🙈"; }
  else { inp.type = "password"; btn.textContent = "👁"; }
}
/* Judges / অতিথি entry: sign up ছাড়াই নমুনা demo profile (Student, ২০ credit)।
   Demo profile cloud-এ save হয় না, আসল account-এর local data-ও বদলায় না। */
/* Guest হিসেবে ঢোকা: login ছাড়া, নমুনা profile, ২০ credit। */
function enterDemo() {
  state._realData = {
    myPosts: state.myPosts, sessions: state.sessions, ledger: state.ledger,
    overrides: state.overrides, interests: state.interests,
    appliedInterests: state.appliedInterests, myRatings: state.myRatings, appliedChatPays: state.appliedChatPays, chats: state.chats, chatMeta: state.chatMeta
  };
  state.myPosts = []; state.sessions = []; state.overrides = {}; state.chats = {}; state.chatMeta = {};
  state.interests = []; state.appliedInterests = []; state.myRatings = []; state.appliedChatPays = [];
  state.ledger = [{ text: state.lang === "bn" ? "অতিথি প্রোফাইল — নমুনা ক্রেডিট" : "Guest profile — sample credits", amount: 20, time: Date.now() }];
  var suffix = Math.random().toString(36).slice(2, 6);
  state.me = {
    id: "demo-" + suffix, name: "Guest User", username: "demo.judge." + suffix,
    type: "student", inst: "Southeast University", dept: "CSE", batch: "2024",
    profession: "", district: "", skills: ["Photography", "C Programming"],
    rating: 0, reviews: 0, credits: 20, swaps: 0,
    whatsapp: "01700000000", mobile: "01700000000", photo: "",
    referral: "SS-DEMO26", sample: true, demo: true
  };
  save(); enterApp();
  toast(state.lang === "bn"
    ? "অতিথি হিসেবে ঢুকেছো (নমুনা প্রোফাইল, ২০ ক্রেডিট) — লগইন ছাড়াই সব সুবিধা ব্যবহার করো"
    : "You are in as Guest (sample profile, 20 credits) — use every feature without logging in");
}
/* Logout করে login পর্দায় ফেরা। */
function logout() {
  if (typeof stopWatchMyInterests === "function") stopWatchMyInterests(); // বের হলে notification listener বন্ধ
  if (typeof stopWatchMyChats === "function") stopWatchMyChats(); // বের হলে chat listener-ও বন্ধ
  if (typeof markOffline === "function") markOffline(); // বের হলেই Active নাই দেখাবে
  if (state.me && state.me.demo && state._realData) { // demo শেষে আসল local data ফিরিয়ে দাও
    state.myPosts = state._realData.myPosts; state.sessions = state._realData.sessions; state.chats = state._realData.chats || {}; state.chatMeta = state._realData.chatMeta || {};
    state.ledger = state._realData.ledger; state.overrides = state._realData.overrides;
    state.interests = state._realData.interests; state.appliedInterests = state._realData.appliedInterests;
    state.myRatings = state._realData.myRatings; state.appliedChatPays = state._realData.appliedChatPays || []; state._realData = null;
  } else if (state.me) state.lastProfile = state.me;
  state.me = null; save(); setAuthMode("login"); showScreen("loginScreen");
}

