/* ============================================================
   SkillSwap — তৃতীয় অংশ: chat box
   ------------------------------------------------------------
   দলের সিদ্ধান্ত: WhatsApp নয়, app-এর ভিতরেই chat।
   কথা বললেই credit কাটে, বিরতিতে কাটে না — যাতে
   সময় নষ্ট না হয়, credit বেঁচে থাকে।
   ============================================================ */
/* ---------- Chat box (app-এর ভিতরে, WhatsApp নয়) ----------
   নিয়ম: session ৬০ মিনিট, বাজেট ৩ credit, ২০ মিনিট কথা = ১ credit।
   কথা বললেই কাটে; বিরতি (take a break) নিলে কাটে না, যেকোনো সময় off করা যায়।
   কে শিখবে একবার বাছলেই দুই দিক ঠিক হয়ে যায়: আমি শিখলে ও শেখাবে,
   আমি শেখালে ও শিখবে, দুজনেই শিখলে দুজনেই — দুজনেই "আমি শিখবো" বা
   দুজনেই "আমি শেখাবো" হতে পারবে না। Session শুরু হলে এই বাছাই আর
   বদলানো যাবে না (বন্ধ করে নতুন session-এ আবার বাছা যাবে)।
   Match/accept-এ credit কাটে না, chat শুরু হলেই কাটে:
   যে শিখবে তার শুরুতে ৩ credit কাটে, যে শেখাবে সে session শেষে
   ৫০% (১.৫) পায়, platform ৫০% (১.৫) রাখে। দুজন শিখলে দুজনেরই
   শুরুতে ৩ করে কাটে, শেষে দুজনেই ১.৫ করে ফেরত — net −১.৫ করে।
   Post থেকে match হলে select option থাকে না, post থেকেই auto বোঝা যায়;
   profile দেখে Interested পাঠানোর সময়ই select, তারপর interest যায়।
   যেকোনো সময় সেশন শেষ করা যায় — ১ ঘণ্টা শেষ হওয়ার আগেও;
   শেষ করলেই গোপন রেটিং দিয়ে চ্যাট থেকে বের হয়ে যাবে।
   সময় শেষ হলে তিন option:
   Use credit (আবার ৬০ মিনিট) / Wait 48 hours (তারপর ৩০ মিনিট) / Premium (নমুনা)।
   Timer আসল সময়ের: ১ ঘণ্টা মানে আসল ১ ঘণ্টা — প্রতি আসল
   ১ মিনিটে (৬০,০০০ ms) বাকি সময় ১ মিনিট করে কমে। */
var CHAT_TICK_MS = 60000;
/* প্রতিটা chat-এর হিসাব: বাকি সময়, বাকি credit, অবস্থা। */
function chatMetaFor(username) {
  if (!state.chatMeta) state.chatMeta = {};
  if (!state.chatMeta[username])
    state.chatMeta[username] = { minsLeft: 60, creditLeft: 3, talked: 0, status: "idle", learn: "both", partnerLearn: "both", waitUntil: 0, premium: false, sessionId: "", starter: "", updatedAt: 0, autoPostType: "", reviewPending: false, reviewSessionId: "", reviewedSessionId: "", endedBy: "" };
  return state.chatMeta[username];
}
/* কারো সঙ্গে সব message-এর তালিকা। */
function chatMsgs(username) {
  if (!state.chats) state.chats = {};
  if (!state.chats[username]) state.chats[username] = [];
  return state.chats[username];
}
/* Chat শুধু accept হওয়ার পর — accept করা session না থাকলে দরজা বন্ধ। */
function chatAccepted(username) {
  return !!(state.me && state.sessions.some(function (x) { return x.partnerUsername === username; }));
}
/* Post-এর ধরন দেখে কে শিখবে auto বসানো (select option থাকবে না):
   "শেখাতে চাই" post → লেখক শেখাবে, আগ্রহী শিখবে।
   "শিখতে চাই" post → লেখক শিখবে, আগ্রহী শেখাবে।
   "বিনিময় চাই" → দুজনেই শিখবো। Chat শুরুর আগে বদলানো যাবে। */
function presetChatFromPost(username, postType, iAmAuthor, choice) {
  var meta = chatMetaFor(username);
  /* আগের সেশন শেষ+রেটিং হয়ে থাকলে নতুন accept-এ আবার নতুন করে শুরু। */
  if (meta.status === "finished" && !(meta.waitUntil && meta.waitUntil > Date.now())) {
    meta.status = "idle"; meta.minsLeft = 60; meta.creditLeft = 3; meta.talked = 0;
    meta.premium = false; meta.sessionId = ""; meta.starter = ""; meta.reviewPending = false;
    meta.reviewSessionId = ""; meta.endedBy = "";
  }
  if (meta.status !== "idle" || (meta.waitUntil && meta.waitUntil > Date.now())) return;
  meta.reviewPending = false;
  if (!postType && choice) {
    /* Profile থেকে Interested পাঠানোর সময় select করা — chat-এ আর select নেই।
       choice পাঠানো মানুষের দিক থেকে: me = সে শিখবে, partner = সে শেখাবে। */
    meta.autoPostType = "profile";
    meta.learn = iAmAuthor ? (choice === "me" ? "partner" : choice === "partner" ? "me" : "both") : choice;
  } else {
    meta.autoPostType = postType || "";
    if (postType === "teach") { meta.learn = iAmAuthor ? "partner" : "me"; }
    else if (postType === "learn") { meta.learn = iAmAuthor ? "me" : "partner"; }
    else { meta.learn = "both"; }
  }
  meta.partnerLearn = meta.learn === "me" ? "partner" : meta.learn === "partner" ? "me" : "both";
}
/* দুজনের chat session cloud-এ একটাই হিসাব: কে শিখবে, অবস্থা, অপেক্ষা —
   দুই phone-এই একই নিয়ম, একজন বাছলেই অন্যদিক ঠিক হয়ে যায়। */
function chatPairId(username) {
  return "chatsession-" + [state.me.username, username].sort().join("__");
}
function chatModeFromStarter(meta) {
  if (!meta.starter || meta.starter === state.me.username || meta.learn === "both") return meta.learn;
  return meta.learn === "me" ? "partner" : "me";
}
function publishChatSession(username) {
  var meta = chatMetaFor(username), partner = memberByUsername(username);
  if (!db || !state.me || state.me.demo || (partner && partner.sample)) return;
  meta.updatedAt = Date.now();
  saveSwapToCloud({
    id: chatPairId(username), type: "chatsession",
    users: [state.me.username, username].sort(),
    starter: meta.starter || state.me.username, learnMode: chatModeFromStarter(meta),
    status: meta.status, minsLeft: meta.minsLeft, creditLeft: meta.creditLeft,
    talked: meta.talked, premium: !!meta.premium, waitUntil: meta.waitUntil || 0,
    reviewPending: !!meta.reviewPending, endedBy: meta.endedBy || "",
    sessionId: meta.sessionId || "", updatedAt: meta.updatedAt, time: meta.updatedAt
  });
}
/* অন্য phone থেকে আসা chat session মেলানো: বাছাই উল্টো দিক থেকে পড়া হয়,
   যাতে একজন "আমি শিখবো" বাছলে আরেকজনের কাছে "আমি শেখাবো" দেখায়। */
function mergeRemoteChatSessions(docs) {
  if (!state.me || state.me.demo) return;
  var changed = false;
  docs.filter(function (x) { return x.type === "chatsession" && x.users && x.users.indexOf(state.me.username) !== -1; })
  .forEach(function (doc) {
    var other = doc.users[0] === state.me.username ? doc.users[1] : doc.users[0];
    if (!other || !chatAccepted(other)) return;
    var meta = chatMetaFor(other);
    if ((doc.updatedAt || 0) <= (meta.updatedAt || 0)) return;
    meta.learn = doc.starter === state.me.username || doc.learnMode === "both" ? doc.learnMode
      : doc.learnMode === "me" ? "partner" : "me";
    meta.partnerLearn = meta.learn === "me" ? "partner" : meta.learn === "partner" ? "me" : "both";
    meta.status = doc.status || "idle"; meta.minsLeft = doc.minsLeft != null ? doc.minsLeft : 60;
    meta.creditLeft = doc.creditLeft != null ? doc.creditLeft : 3; meta.talked = doc.talked || 0;
    meta.premium = !!doc.premium; meta.waitUntil = doc.waitUntil || 0;
    meta.sessionId = doc.sessionId || ""; meta.starter = doc.starter || "";
    meta.endedBy = doc.endedBy || "";
    /* ওপাশ সেশন শেষ করলে এপাশেও রেটিং দিয়ে বের হওয়ার সুযোগ আসবে;
       নিজে আগেই রেটিং/বাদ দিয়ে থাকলে আবার আসবে না। */
    var swap = latestChatSwap(other);
    meta.reviewPending = !!doc.reviewPending && meta.reviewedSessionId !== meta.sessionId &&
      !!(swap && !swap.rated);
    if (meta.reviewPending) meta.reviewSessionId = swap.id;
    meta.updatedAt = doc.updatedAt || 0; changed = true;
    if (meta.status === "running") ensureChatTimer();
  });
  if (changed) { save(); if (state.page === "chat") renderChat(); }
}
/* Partner-এর credit হিসাব তার নিজের device-এ বসে: শিখলে −৩, শেখালে +১.৫।
   হিসাবটা cloud-এ যায়, ওর app খুললেই balance বদলে ledger-এ সত্যি লেখা ওঠে, একবারই। */
function applyChatPayments(docs) {
  if (!state.me || state.me.demo) return;
  if (!state.appliedChatPays) state.appliedChatPays = [];
  var changed = false;
  docs.filter(function (x) { return x.type === "chatpay" && x.toUsername === state.me.username; })
  .forEach(function (ev) {
    if (state.appliedChatPays.indexOf(ev.id) !== -1) return;
    var delta = ev.delta != null ? ev.delta : -(ev.amount || 3);
    var actual = delta < 0 ? -Math.min(-delta, Math.max(0, myBalance())) : delta;
    addMyBalance(actual);
    state.ledger.unshift({
      text: (state.lang === "bn" ? "চ্যাট সেশন — " : "Chat session — ") + (ev.fromName || ev.fromUsername) + " · " +
        (state.lang === "bn" ? ev.whyBn : ev.whyEn) +
        (actual !== delta ? (state.lang === "bn" ? " · ক্রেডিট কম ছিল, যত ছিল ততই কেটেছে" : " · balance was low, deducted what was available") : ""),
      amount: actual, time: Date.now()
    });
    state.appliedChatPays.push(ev.id); changed = true;
  });
  if (changed) { save(); saveProfileToCloud(state.me); renderAll(); }
}
/* Profile-এ click করলেই direct সেই chat box — শুধু ওই chat-ই দেখা যাবে,
   তালিকা/অন্য chat নয়, Messenger-এর মতো। */
function openChat(username) {
  if (!chatAccepted(username)) {
    toast(state.lang === "bn" ? "আগে আগ্রহী পাঠাও — ও গ্রহণ করলেই চ্যাট খুলবে"
      : "Send interest first — chat opens only after they accept");
    return;
  }
  closeProfile();
  state.chatWith = username;
  showPage("chat");
}
/* Chat থেকে তালিকায় ফেরা। */
function closeChat() { state.chatWith = null; renderChat(); window.scrollTo(0, 0); }
/* Menu/Dashboard থেকে Chat-এ গেলে প্রথমে তালিকা। */
function openChatList() { state.chatWith = null; showPage("chat"); }
/* Chat page: profile অনুযায়ী তালিকা আর খোলা chat box। */
function renderChat() {
  purgeBlockedChats(); // আটকানো বার্তা কোথাও দেখা যাবে না
  var list = $("chatList"), box = $("chatBox");
  if (!list || !box || !state.me) return;
  var bn = state.lang === "bn";
  if (state.chatWith && !chatAccepted(state.chatWith)) state.chatWith = null; // accept ছাড়া chat নয়
  /* একটা chat খোলা থাকলে শুধু ওইটাই — তালিকা লুকানো, বাইরের chat দেখা যাবে না। */
  list.style.display = state.chatWith ? "none" : "";
  box.style.display = state.chatWith ? "" : "none";
  /* Chat তালিকায় শুধু তারাই, যারা accept করেছে (session হয়েছে)।
     যার সঙ্গে শেষে কথা হয়েছে, সে সবার উপরে — Messenger-এর মতো।
     নতুন message এলে auto-refresh-এ তালিকা নিজেই হালনাগাদ হয়। */
  var partnerAt = {};
  state.sessions.forEach(function (s) {
    if (!partnerAt[s.partnerUsername] || s.time > partnerAt[s.partnerUsername])
      partnerAt[s.partnerUsername] = s.time || 0;
  });
  var lastAt = function (username) {
    var last = chatMsgs(username).slice(-1)[0];
    return Math.max(last ? last.time || 0 : 0, partnerAt[username] || 0);
  };
  var members = allMembers().filter(function (m) {
      return m.username !== state.me.username && partnerAt[m.username] != null;
    })
    .sort(function (a, b) { return lastAt(b.username) - lastAt(a.username); });
  list.innerHTML = '<p class="hint">' + (bn
    ? "এখানে শুধু তারাই আছে, যারা তোমার বিনিময় গ্রহণ করেছে। যার সঙ্গে শেষে কথা হয়েছে সে সবার উপরে। প্রোফাইল-এ চাপ দিলেই সরাসরি চ্যাট বাক্স খুলবে। ম্যাচ/গ্রহণ-এ ক্রেডিট কাটে না। চ্যাট শুরু হলেই যে শিখবে তার শুরুতে ৩ ক্রেডিট কাটে (১ ঘণ্টা), যে শেখাবে সে সেশন শেষে ১.৫ পায়, প্ল্যাটফর্ম ১.৫ রাখে; দুজন শিখলে দুজনেরই কেটে শেষে ১.৫ করে ফেরত। অতিরিক্ত ১ ঘণ্টা চাইলে ক্রেডিট ব্যবহারে আবার একই হিসাব। প্রতিবার হিসাবের খাতা-এ কখন, কত, কেন — সব দেখা যাবে। বিরতিতে কাটবে না।"
    : "Only people who accepted your swap are here. Whoever you talked to last is on top. Tap a profile to open its chat box directly. Match/accept deducts nothing. When the chat starts, the learner pays 3 credits at start (1 hour), the teacher earns 1.5 at session end and the platform keeps 1.5; if both learn, both pay 3 and get 1.5 back at the end. Use credit repeats the same for 1 extra hour. Every deduction shows in the ledger with when, how much and why. Breaks are free.") + "</p>" +
    (members.length ? "" : '<p class="muted">' + (bn
      ? "এখনো কোনো চ্যাট নেই। ফিড থেকে কারো পোস্ট-এ আগ্রহী দাও — ও গ্রহণ করলেই এখানে চ্যাট আসবে।"
      : "No chats yet. Tap Interested on a Feed post — once they accept, the chat appears here.") + "</p>") +
    members.map(function (m) {
      var meta = state.chatMeta && state.chatMeta[m.username];
      var last = chatMsgs(m.username).slice(-1)[0];
      return '<button class="chat-row" onclick="openChat(\'' + esc(m.username) + '\')">' + avatarHtml(m) +
        '<span class="grow"><span class="name-line">' + esc(m.name) + ' <span class="username">@' + esc(m.username) + "</span>" +
        "</span>" +
        '<span class="muted">' + esc(last && !containsPersonalContact(last.text) ? last.text : skillLabel((m.skills || [])[0] || "")) + "</span>" +
        presenceLabel(m) + "</span>" +
        (meta && meta.status === "running" ? '<span class="badge">● ' + (bn ? "চলছে" : "Live") + "</span>" : "") +
        '<span class="chat-open">' + (bn ? "চ্যাট খোলো" : "Open chat") + " ›</span></button>";
    }).join("");
  if (!state.chatWith) { box.innerHTML = ""; return; }
  var partner = memberByUsername(state.chatWith) ||
    { name: state.chatWith, username: state.chatWith, skills: [], photo: "", sample: false };
  var meta = chatMetaFor(partner.username);
  var inputVal = ($("chatInput") || {}).value || "";
  /* লিখতে লিখতে নতুন message এলে লেখা আর cursor দুটোই থাকবে। */
  var inputFocused = document.activeElement && document.activeElement.id === "chatInput";
  var msgs = chatMsgs(partner.username);
  /* Session শুরু হয়ে গেলে কে শিখবে আর বদলানো যাবে না — button বন্ধ। */
  var learnLocked = meta.status !== "idle" || (meta.waitUntil && meta.waitUntil > Date.now()) || !!meta.autoPostType;
  var learnBtn = function (mode, label) {
    return '<button class="seg-btn' + (meta.learn === mode ? " active" : "") + '"' +
      (learnLocked ? " disabled" : "") +
      ' onclick="setChatLearn(\'' + partner.username + '\',\'' + mode + '\')">' + label + "</button>";
  };
  /* একদিক বাছলেই অন্যদিক ঠিক: দুজনেই শিখবো/শেখাবো হতে পারবে না। */
  if (!meta.partnerLearn) meta.partnerLearn = "both";
  var choiceLabel = function (mode) {
    return mode === "me" ? (bn ? "আমি শিখবো" : "I learn")
      : mode === "partner" ? (bn ? "আমি শেখাবো" : "I teach")
      : (bn ? "দুজনেই শিখবো" : "We both learn");
  };
  var pairValid = (meta.learn === "me" && meta.partnerLearn === "partner") ||
    (meta.learn === "partner" && meta.partnerLearn === "me") ||
    (meta.learn === "both" && meta.partnerLearn === "both");
  var pairLine = !pairValid
    ? (bn ? "দুজনের বাছাই মিলছে না — একজন শিখলে আরেকজনকে শেখাতে হবে, নাহলে দুজনকেই “দুজনেই শিখবো” বাছতে হবে। একই বাছাই হলে সেশন শুরু হবে না।"
          : "Your choices do not match — if one learns the other must teach, or both must choose “We both learn”. Same choice cannot start a session.")
    : meta.learn === "me"
    ? (bn ? "আমি শিখবো → ও শেখাবে · আমার শুরুতে ৩ ক্রেডিট কাটবে, ও সেশন শেষে ১.৫ পাবে, প্ল্যাটফর্ম ১.৫" : "I learn → partner teaches · I pay 3 at start, partner earns 1.5 at session end, platform 1.5")
    : meta.learn === "partner"
    ? (bn ? "আমি শেখাবো → ও শিখবে · ওর শুরুতে ৩ ক্রেডিট কাটবে, আমি সেশন শেষে ১.৫ পাবো, প্ল্যাটফর্ম ১.৫" : "I teach → partner learns · partner pays 3 at start, I earn 1.5 at session end, platform 1.5")
    : (bn ? "দুজনেই শিখবো → দুজনেরই শুরুতে ৩ করে কাটবে, সেশন শেষে ১.৫ করে ফেরত, শেষে −১.৫ করে" : "We both learn → both pay 3 at start, both get 1.5 back at session end, net −1.5 each");
  var controls = "";
  var endBtn = '<button class="ghost-btn" onclick="endChatSession(\'' + partner.username + '\')">⏹ ' +
    (bn ? "সেশন শেষ করো" : "End session") + "</button>";
  if (meta.reviewPending) {
    /* সেশন শেষ — রেটিং দিলেই চ্যাট থেকে বের হয়ে তালিকায় ফিরবে। */
    controls = '<div class="chat-end"><b>' + (bn ? "সেশন শেষ হয়েছে। রেটিং দাও:" : "Session ended. Give a rating:") + "</b>" +
      '<p class="hint">' + (bn ? "রেটিং গোপন থাকবে, শুধু গড় বদলাবে। রেটিং দিলেই বের হয়ে যাবে।"
        : "Your rating stays secret; only the average changes. You will exit after rating.") + "</p>" +
      '<div class="rate-row">' + [1, 2, 3, 4, 5].map(function (n) {
        return '<button onclick="rateChatSession(\'' + partner.username + '\',' + n + ')" aria-label="' +
          (bn ? bnNum(n) + " তারা" : n + (n === 1 ? " star" : " stars")) + '">★</button>';
      }).join("") + "</div>" +
      '<div class="btn-row"><button class="ghost-btn" onclick="skipChatReview(\'' + partner.username + '\')">' +
      (bn ? "রেটিং ছাড়াই বের হও" : "Exit without rating") + "</button></div></div>";
  } else if (meta.status === "running") {
    controls = '<button class="ghost-btn" onclick="chatBreak(\'' + partner.username + '\')">⏸ ' +
      (bn ? "বিরতি নাও" : "Take a break") + "</button>" + endBtn;
  } else if (meta.status === "break") {
    controls = '<button class="primary-btn" onclick="chatResume(\'' + partner.username + '\')">▶ ' + (bn ? "আবার শুরু করো" : "Start again") + "</button>" + endBtn;
  } else if (meta.status === "wait" || (meta.status === "idle" && meta.waitUntil && meta.waitUntil > Date.now())) {
    /* অপেক্ষা off করলেও মুছে যায় না — হয় অপেক্ষা শেষ, নয় Use credit/Premium। */
    var hrs = Math.max(0, Math.ceil((meta.waitUntil - Date.now()) / 3600000));
    controls = '<div class="chat-end"><b>' + (bn ? "অপেক্ষা চলছে" : "Waiting") + "</b>" +
      '<p class="hint">' + (bn ? "আর " + bnNum(hrs) + " ঘণ্টা পর আবার ৩০ মিনিট কথা বলতে পারবে। বন্ধ করলেও এই অপেক্ষা থেকে যাবে।" : "In " + hrs + " hours you can talk again for 30 minutes. Turning off does not cancel this wait.") + "</p>" +
      '<div class="btn-row">' +
      '<button class="primary-btn" onclick="chatUseCredit(\'' + partner.username + '\')">🪙 ' + (bn ? "ক্রেডিট ব্যবহার করো — এখনই অতিরিক্ত ১ ঘণ্টা" : "Use credit — 1 extra hour now") + "</button>" +
      '<button class="ghost-btn" onclick="chatPremium(\'' + partner.username + '\')">⭐ ' + (bn ? "প্রিমিয়াম (নমুনা) — ক্রেডিট কাটবে না" : "Premium (sample) — no credit deducted") + "</button>" +
      '<button class="ghost-btn" onclick="chatSkipWait(\'' + partner.username + '\')">' + (bn ? "নমুনা: ৪৮ ঘণ্টা পার করো → ৩০ মিনিট শুরু" : "Sample: skip 48 hours → start 30 minutes") + "</button>" +
      endBtn +
      "</div></div>";
  } else if (meta.status === "ended") {
    controls = '<div class="chat-end"><b>' + (bn ? "সময় শেষ! এখন বাছো:" : "Time is up! Choose:") + "</b>" +
      '<div class="btn-row">' +
      '<button class="primary-btn" onclick="chatUseCredit(\'' + partner.username + '\')">🪙 ' + (bn
        ? (meta.learn === "partner" ? "ক্রেডিট ব্যবহার করো — ওর আবার ৩ ক্রেডিট, অতিরিক্ত ১ ঘণ্টা" : "ক্রেডিট ব্যবহার করো — আবার ৩ ক্রেডিট, অতিরিক্ত ১ ঘণ্টা")
        : (meta.learn === "partner" ? "Use credit — partner's 3 credits again, 1 extra hour" : "Use credit — 3 credits again, 1 extra hour")) + "</button>" +
      '<button class="ghost-btn" onclick="chatWait(\'' + partner.username + '\')">⏳ ' + (bn ? "৪৮ ঘণ্টা অপেক্ষা করো — তারপর ৩০ মিনিট" : "Wait 48 hours — then 30 minutes") + "</button>" +
      '<button class="ghost-btn" onclick="chatPremium(\'' + partner.username + '\')">⭐ ' + (bn ? "প্রিমিয়াম (নমুনা) — ক্রেডিট কাটবে না" : "Premium (sample) — no credit deducted") + "</button>" +
      endBtn +
      "</div></div>";
  } else if (meta.status === "finished") {
    controls = '<div class="chat-end"><b>' + (bn ? "সেশন শেষ হয়েছে।" : "Session ended.") + "</b>" +
      '<div class="btn-row"><button class="ghost-btn" onclick="closeChat()">' +
      (bn ? "সব চ্যাট-এ ফেরো" : "Back to all chats") + "</button></div></div>";
  } else {
    var pr = chatPrices(partner.username, meta);
    var payTxt = meta.learn === "partner" ? (bn ? "ওর " + bnNum(pr.partners) + " ক্রেডিট" : "partner pays " + pr.partners)
      : meta.learn === "both" ? (bn ? "দুজনেরই ক্রেডিট" : "both pay credits")
      : (bn ? "আমার " + bnNum(pr.mine) + " ক্রেডিট" : "I pay " + pr.mine + " credits");
    controls = '<button class="primary-btn" onclick="chatStart(\'' + partner.username + '\')">▶ ' +
      (bn ? "চ্যাট শুরু করো" : "Start chat") + " · ১ ঘণ্টা · " + payTxt + "</button>";
    if (!bn) controls = controls.replace("১ ঘণ্টা", "1 hour");
  }
  /* আগের scroll: নিচে থাকলে নতুন message-এ নিচেই, পুরনো পড়লে ওই জায়গাতেই। */
  var prevMsgs = $("chatMsgs");
  var keepScroll = prevMsgs && prevMsgs.scrollHeight - prevMsgs.scrollTop - prevMsgs.clientHeight > 60
    ? prevMsgs.scrollTop : null;
  box.innerHTML =
    '<div class="chat-head"><button class="chat-back" onclick="closeChat()" aria-label="' +
    (bn ? "সব চ্যাট-এ ফেরো" : "Back to all chats") + '">‹</button>' + avatarHtml(partner) +
    '<div class="grow"><div class="name-line">' + esc(partner.name) + ' <span class="username">@' + esc(partner.username) + "</span>" +
    "</div>" +
    '<div class="muted">' + esc(skillLabel((partner.skills || [])[0] || "")) + " · " + presenceLabel(partner) + "</div></div></div>" +
    '<div class="chat-meter"><span>⏱ <b id="chatMins">' + bnNum(meta.minsLeft) + "</b> " + (bn ? "মিনিট বাকি" : "minutes left") + "</span>" +
    '<span>🪙 <b id="chatCredit">' + (meta.premium ? "∞" : bnNum(meta.creditLeft)) + "</b> " + (bn ? "ক্রেডিট" : "credit") + " " + (meta.premium ? (bn ? "প্রিমিয়াম (নমুনা)" : "Premium (sample)") : (bn ? "বাকি" : "left")) + "</span>" +
    '<span>' + (bn ? "আমার জমা" : "My balance") + ': <b id="chatBalance">' + bnNum(myBalance()) + "</b></span></div>" +
    '<div class="chat-msgs" id="chatMsgs">' + (msgs.length ? msgs.map(function (msg) {
      return '<div class="chat-msg' + (msg.from === state.me.username ? " mine" : "") + '">' +
        esc(msg.text) + "</div>";
    }).join("") : '<p class="muted">' + (bn ? "এখনো কোনো বার্তা নেই। সেশন শুরু করে কথা বলো।" : "No messages yet. Start the session and talk.") + "</p>") + "</div>" +
    '<form class="chat-form" onsubmit="return sendChatMsg(event,\'' + partner.username + '\')">' +
    '<input id="chatInput" placeholder="' + (meta.status === "running"
      ? (bn ? "বার্তা লেখো…" : "Write a message…")
      : (bn ? "চ্যাট সেশন চললেই বার্তা পাঠানো যাবে" : "Messages open while the chat session runs")) + '" autocomplete="off"' +
    (meta.status === "running" ? "" : " disabled") + '>' +
    '<button class="primary-btn" type="submit"' + (meta.status === "running" ? "" : " disabled") + '>' + (bn ? "পাঠাও" : "Send") + "</button></form>" +
    '<div class="btn-row chat-controls">' + controls + "</div>";
  if (inputVal) $("chatInput").value = inputVal;
  if (inputFocused && $("chatInput") && !$("chatInput").disabled) $("chatInput").focus();
  /* Messenger-এর মতো: খুললেই/নতুন message-এ একদম নিচে, এর বেশি নিচে যাবে না। */
  var msgsEl = $("chatMsgs");
  if (msgsEl) msgsEl.scrollTop = keepScroll != null ? keepScroll : msgsEl.scrollHeight;
}
/* কে শিখবে বাছা: আমি শিখবো/দুজনেই/আমি শেখাবো — একটা বাছলেই
   অন্যদিক ঠিক হয়ে যায়, দুজনেই একই দিকে হতে পারে না।
   Session শুরু হলে বাছাই lock, আর বদলানো যাবে না। */
function setChatLearn(username, mode) {
  var meta = chatMetaFor(username);
  if (meta.autoPostType) {
    toast(state.lang === "bn" ? "আগেই ঠিক হয়েছে — এখানে বেছে নাও করা যাবে না"
      : "Already decided — no selecting here");
    return;
  }
  if (meta.status !== "idle" || (meta.waitUntil && meta.waitUntil > Date.now())) {
    toast(state.lang === "bn" ? "সেশন শুরু হয়ে গেছে — কে শিখবে আর বদলানো যাবে না"
      : "Session already started — who learns cannot be changed now");
    return;
  }
  if (mode !== "me" && mode !== "both" && mode !== "partner") return;
  meta.learn = mode;
  var partner = memberByUsername(username);
  if (partner && partner.sample) {
    /* ওপাশের বাছাইও দেখা যাবে — মিলিয়ে বাছে, একই বাছাই নয়। */
    meta.partnerLearn = mode === "me" ? "partner" : mode === "partner" ? "me" : "both";
  } else {
    /* আসল মানুষ: আমার বাছাই cloud-এ যাবে, ওর পর্দায় দেখা যাবে। */
    saveSwapToCloud({ id: "learn-" + state.me.username + "-" + username, type: "learnchoice",
      from: state.me.username, to: username, choice: mode, time: Date.now() });
  }
  save(); renderChat();
}
/* Chat-এর credit কাটা ledger-এ লেখা: কখন, কত, কেন। */
function chatLedger(username, amount, whyBn, whyEn) {
  var partner = memberByUsername(username);
  state.ledger.unshift({ text: (state.lang === "bn" ? "Chat session — " : "Chat session — ") +
    (partner ? partner.name : username) + " · " + (state.lang === "bn" ? whyBn : whyEn),
    amount: amount, time: Date.now() });
}
/* Chat শুরুর credit: যে শিখবে তার শুরুতে ৩ কাটে।
   যে শেখাবে সে session শেষে ৫০% (১.৫) পাবে, platform ৫০% (১.৫)।
   Partner আসল মানুষ হলে তার হিসাব cloud event হয়ে ওর device-এ বসে। */
function partnerChatDelta(username, meta, delta, kind, textBn, textEn) {
  var partner = memberByUsername(username);
  if (!partner) return;
  if (partner.sample) {
    var o = state.overrides[partner.id] || {};
    o.credits = Math.max(0, roundCredit((o.credits != null ? o.credits : partner.credits) + delta));
    state.overrides[partner.id] = o;
  } else if (db && !state.me.demo) {
    saveSwapToCloud({ id: (meta.sessionId || "chat") + "-" + kind + "-" + partner.username, type: "chatpay",
      fromUsername: state.me.username, fromName: state.me.name, toUsername: partner.username,
      delta: delta, whyBn: textBn, whyEn: textEn, time: Date.now() });
  }
}
/* দাম rating অনুযায়ী: 3★=২, 4★=৩, 5★=৪ ক্রেডিট (শেখানো মানুষের rating)।
   শিখবে সে শুরুতে পুরো দাম দেয়, শেখাবে সে শেষে অর্ধেক পায়, প্ল্যাটফর্ম অর্ধেক।
   দুজন শিখলে দুজনেরই দাম কেটে অর্ধেক ফেরত — শেষে অর্ধেক করে খরচ। */
function ratingPrice(rating) { var r = Math.round(rating || 3); return r >= 5 ? 4 : r === 4 ? 3 : 2; }
function chatPrices(username, meta) {
  var partner = memberByUsername(username) || {};
  /* আমার দামও আসল গড় rating থেকে — পুরনো state.me.rating দিয়ে নয়,
     নাহলে star অনুযায়ী দাম ভুল হয়ে session আটকে যেতে পারে। */
  var me = memberByUsername(state.me.username) || state.me;
  return { mine: ratingPrice(partner.rating), partners: ratingPrice(me.rating) };
}
/* Cache save ব্যর্থ হলেও session আটকাবে না। */
function saveCloudCacheSafe() { try { if (typeof saveCloudCache === "function") saveCloudCache(); } catch (e) {} }
function payChatSession(username, meta, whyBn, whyEn) {
  var iLearn = meta.learn === "me" || meta.learn === "both";
  var partnerLearns = meta.learn === "partner" || meta.learn === "both";
  var price = chatPrices(username, meta);
  meta.paidSession = true; meta.earnSettled = false;
  meta.myPrice = iLearn ? price.mine : 0; meta.partnerPrice = partnerLearns ? price.partners : 0;
  if (iLearn) {
    addMyBalance(-price.mine);
    chatLedger(username, -price.mine, whyBn + " · আমি শিখছি, শুরুতে আমার " + bnNum(price.mine) + " ক্রেডিট কেটেছে; ও সেশন শেষে " + bnNum(price.mine / 2) + " পাবে, প্ল্যাটফর্ম " + bnNum(price.mine / 2),
      whyEn + " · I learn, my " + price.mine + " credits deducted at start; partner earns " + (price.mine / 2) + " at session end, platform " + (price.mine / 2));
  }
  if (partnerLearns) {
    partnerChatDelta(username, meta, -price.partners, "pay", whyBn + " · তুমি শিখছো, শুরুতে তোমার " + price.partners + " ক্রেডিট কেটেছে",
      whyEn + " · you learn, your " + price.partners + " credits deducted at start");
    if (meta.learn === "partner") {
      chatLedger(username, 0, whyBn + " · ও শিখছে, শুরুতে ওর " + bnNum(price.partners) + " কেটেছে; আমি সেশন শেষে " + bnNum(price.partners / 2) + " পাবো, প্ল্যাটফর্ম " + bnNum(price.partners / 2),
        whyEn + " · partner learns and paid " + price.partners + " at start; I earn " + (price.partners / 2) + " at session end, platform " + (price.partners / 2));
    }
  }
}
/* Session শেষে শেখানো মানুষের ১.৫ credit — একবারই, premium/wait ফ্রি session-এ নয়। */
function settleTeacherEarn(username) {
  var meta = chatMetaFor(username);
  if (!meta.paidSession || meta.earnSettled || meta.premium) return;
  meta.earnSettled = true;
  var iLearn = meta.learn === "me" || meta.learn === "both";
  var partnerLearns = meta.learn === "partner" || meta.learn === "both";
  if (partnerLearns) {
    var earnMine = (meta.partnerPrice || 3) / 2; addMyBalance(earnMine);
    chatLedger(username, earnMine, "সেশন শেষ · আমি শেখিয়েছি, ৫০% হিসেবে " + bnNum(earnMine) + " ক্রেডিট পেয়েছি (প্ল্যাটফর্ম " + bnNum(earnMine) + ")",
      "Session ended · I taught, earned " + earnMine + " credits as 50% (platform " + earnMine + ")");
    saveProfileToCloud(state.me);
  }
  if (iLearn) {
    var earnPartner = (meta.myPrice || 3) / 2; partnerChatDelta(username, meta, earnPartner, "earn",
      "সেশন শেষ · তুমি শেখিয়েছো, ৫০% হিসেবে " + earnPartner + " ক্রেডিট পেয়েছো (প্ল্যাটফর্ম " + earnPartner + ")",
      "Session ended · you taught, earned " + earnPartner + " credits as 50% (platform " + earnPartner + ")");
    if (meta.learn === "me") {
      chatLedger(username, 0, "সেশন শেষ · ও শেখিয়েছে বলে ও " + bnNum(earnPartner) + " পেয়েছে, প্ল্যাটফর্ম " + bnNum(earnPartner) + " রেখেছে",
        "Session ended · partner taught and earned " + earnPartner + ", platform kept " + earnPartner);
    }
  }
}
/* Chat session শুরু: এই মুহূর্তেই credit কাটে, match/accept-এ নয়। */
function chatStart(username, extra, skipPartnerCreditCheck) {
  var meta = chatMetaFor(username);
  if (!chatAccepted(username)) {
    toast(state.lang === "bn" ? "আগে আগ্রহী পাঠাও — ও গ্রহণ করলেই চ্যাট খুলবে"
      : "Send interest first — chat opens only after they accept");
    return;
  }
  if (meta.status === "running" || meta.status === "break") return;
  if (meta.reviewPending || meta.status === "finished") {
    toast(state.lang === "bn" ? "সেশন শেষ হয়েছে — আবার কথা বলতে নতুন করে আগ্রহ পাঠাও"
      : "Session ended — send a new interest to talk again");
    renderChat(); return;
  }
  /* অপেক্ষা চললে সাধারণ শুরু নয় — Use credit/Premium দিয়েই এগোনো যাবে। */
  if (meta.waitUntil && meta.waitUntil > Date.now() && !extra) {
    toast(state.lang === "bn" ? "৪৮ ঘণ্টা অপেক্ষা চলছে — বন্ধ করলেও যাবে না; ক্রেডিট ব্যবহার করো বা প্রিমিয়াম বাছো"
      : "The 48-hour wait is running — turning off does not cancel it; choose Use credit or Premium");
    renderChat(); return;
  }
  if (!meta.partnerLearn) meta.partnerLearn = "both";
  var pairOk = (meta.learn === "me" && meta.partnerLearn === "partner") ||
    (meta.learn === "partner" && meta.partnerLearn === "me") ||
    (meta.learn === "both" && meta.partnerLearn === "both");
  if (!pairOk) {
    toast(state.lang === "bn" ? "দুজনের বাছাই একই হয়ে গেছে — একজন শিখলে আরেকজন শেখাবে, নাহলে দুজনেই “দুজনেই শিখবো” বাছো"
      : "Both chose the same — if one learns the other must teach, or both choose “We both learn”");
    return;
  }
  var partner = memberByUsername(username);
  var iLearn = meta.learn === "me" || meta.learn === "both";
  var partnerLearns = meta.learn === "partner" || meta.learn === "both";
  var price = chatPrices(username, meta);
  if (iLearn && myBalance() < price.mine) {
    toast(state.lang === "bn" ? "ক্রেডিট কম — শিখতে " + bnNum(price.mine) + " ক্রেডিট লাগবে, ওয়ালেট থেকে কেনো" : "Not enough credits — learning needs " + price.mine + ", buy some in Wallet");
    showPage("wallet"); return;
  }
  /* Partner-এর credit পুরনো cache থেকে পড়ে session আটকানো যাবে না:
     cache-এ কম দেখালে আগে cloud থেকে ওর আসল balance fresh এনে
     আবার যাচাই হয়। Fresh আনতে না পারলেও পুরনো সংখ্যা দিয়ে
     আটকানো হয় না — আসল কাটা ওর নিজের device-এই হিসাব হয়। */
  if (partnerLearns && partner && !skipPartnerCreditCheck &&
      Number(partner.credits || 0) < price.partners) {
    var lowToast = function (have) {
      toast(state.lang === "bn"
        ? "ওর ক্রেডিট কম — ওর আছে " + bnNum(have) + ", শিখতে লাগবে " + bnNum(price.partners) + " ক্রেডিট"
        : "Partner has too few credits — they have " + have + ", learning costs them " + price.partners);
    };
    if (partner.sample || state.me.demo || !db) { lowToast(Number(partner.credits || 0)); return; }
    var fetchFresh;
    try { fetchFresh = db.collection("profiles").doc(username).get(); }
    catch (e) { chatStart(username, extra, true); return; }
    fetchFresh.then(function (snap) {
      var fresh = snap && snap.exists ? snap.data() : null;
      if (fresh) {
        delete fresh.passHash; fresh.id = "r-" + username;
        var idx = state.remoteProfiles.findIndex(function (x) { return x.username === username; });
        if (idx >= 0) state.remoteProfiles[idx] = Object.assign({}, state.remoteProfiles[idx], fresh);
        else state.remoteProfiles.push(fresh);
        saveCloudCacheSafe();
        if (Number(fresh.credits || 0) < price.partners) { lowToast(Number(fresh.credits || 0)); return; }
      }
      chatStart(username, extra, true); // fresh balance ঠিক আছে — session শুরু
    }, function () { chatStart(username, extra, true); }); // পুরনো cache দিয়ে আটকানো নয়
    return;
  }
  if (partner && !partner.sample && !state.me.demo && !db) {
    toast(state.lang === "bn" ? "ক্লাউড সংযোগ নেই — আসল সঙ্গী-এর ক্রেডিট হিসাবের জন্য ইন্টারনেট লাগবে"
      : "No cloud connection — a real partner's credit needs internet");
    return;
  }
  function finishStart() {
    meta.sessionId = "chat-" + Date.now() + "-" + state.me.username;
    meta.starter = state.me.username;
    payChatSession(username, meta,
      extra ? "অতিরিক্ত ১ ঘণ্টা চ্যাট, ক্রেডিট ব্যবহার করো" : "১ ঘণ্টা চ্যাট শুরু",
      extra ? "extra 1-hour chat, Use credit" : "1-hour chat started");
    meta.minsLeft = 60; meta.creditLeft = iLearn ? price.mine : price.partners; meta.talked = 0; meta.premium = false;
    meta.waitUntil = 0; meta.status = "running"; meta.updatedAt = Date.now();
    save(); saveProfileToCloud(state.me); publishChatSession(username); renderAll(); ensureChatTimer();
    toast(state.lang === "bn"
      ? (meta.learn === "partner" ? "চ্যাট শুরু — ওর " + bnNum(price.partners) + " ক্রেডিট কেটেছে, তুমি সেশন শেষে " + bnNum(price.partners / 2) + " পাবে, প্ল্যাটফর্ম " + bnNum(price.partners / 2)
        : meta.learn === "both" ? "চ্যাট শুরু — আমার " + bnNum(price.mine) + ", ওর " + bnNum(price.partners) + " ক্রেডিট কেটেছে, সেশন শেষে অর্ধেক করে ফেরত"
        : "চ্যাট শুরু — তোমার " + bnNum(price.mine) + " ক্রেডিট কেটেছে, ও সেশন শেষে " + bnNum(price.mine / 2) + " পাবে, প্ল্যাটফর্ম " + bnNum(price.mine / 2))
      : (meta.learn === "partner" ? "Chat started — partner paid " + price.partners + ", you earn " + (price.partners / 2) + " at session end, platform " + (price.partners / 2)
        : meta.learn === "both" ? "Chat started — I paid " + price.mine + ", partner paid " + price.partners + ", both get half back at session end"
        : "Chat started — you paid " + price.mine + ", partner earns " + (price.mine / 2) + " at session end, platform " + (price.mine / 2)));
  }
  /* আসল partner: cloud-এ একটাই session দখল করা হয়, যাতে দুই phone থেকে
     একই সঙ্গে দুটো session/দুবার কাটা না হয়। */
  if (partner && !partner.sample && !state.me.demo && db && db.runTransaction) {
    var ref = db.collection("swaps").doc(chatPairId(username));
    db.runTransaction(function (tx) {
      return tx.get(ref).then(function (snap) {
        var cur = snap.exists ? snap.data() : null;
        if (cur && (cur.status === "running" || cur.status === "break") &&
            cur.sessionId && cur.sessionId !== meta.sessionId) {
          var err = new Error("busy"); err.doc = cur; throw err;
        }
        tx.set(ref, { id: chatPairId(username), type: "chatsession",
          users: [state.me.username, username].sort(), starter: state.me.username,
          learnMode: meta.learn, status: "running", minsLeft: 60, creditLeft: 3,
          talked: 0, premium: false, waitUntil: 0,
          sessionId: "chat-" + Date.now() + "-" + state.me.username,
          updatedAt: Date.now(), time: Date.now() });
      });
    }).then(finishStart).catch(function (err) {
      if (err && err.doc) {
        mergeRemoteChatSessions([err.doc]);
        toast(state.lang === "bn" ? "ওপাশ থেকে চ্যাট সেশন আগেই শুরু হয়েছে — ওইটাই চলছে, আবার ক্রেডিট কাটেনি"
          : "The chat session was already started from the other side — no double deduction");
        renderChat();
      } else {
        toast(state.lang === "bn" ? "ক্লাউড-এ সেশন শুরু করা গেলো না — ক্রেডিট কাটেনি, আবার চেষ্টা করো"
          : "Could not start the session in the cloud — no credit deducted, try again");
      }
    });
    return;
  }
  finishStart();
}
/* বিরতি: credit কাটে না, বাকি বেঁচে থাকে। */
function chatBreak(username) {
  var meta = chatMetaFor(username);
  if (meta.status !== "running") return;
  meta.status = "break"; save(); publishChatSession(username); renderChat();
}
/* বিরতির পর আবার কথা শুরু। */
function chatResume(username) {
  var meta = chatMetaFor(username);
  if (meta.status !== "break") return;
  meta.status = "running"; save(); publishChatSession(username); renderChat(); ensureChatTimer();
}
/* এই মানুষের সর্বশেষ বিনিময়/session record। */
function latestChatSwap(username) {
  return state.sessions.filter(function (x) { return x.partnerUsername === username; })
    .sort(function (a, b) { return b.time - a.time; })[0] || null;
}
/* যেকোনো সময় সেশন শেষ করা যায় — ১ ঘণ্টা কথা বলতে না চাইলেও।
   শেষ করলেই গোপন রেটিং আসবে, রেটিং দিলেই চ্যাট থেকে বের হয়ে যাবে।
   ৪৮ ঘণ্টা অপেক্ষা থাকলে সেটা মুছে যায় না। ওপাশেও শেষের খবর
   সঙ্গে সঙ্গে যাবে, ও-ও রেটিং দিয়ে বের হতে পারবে। */
function endChatSession(username) {
  var meta = chatMetaFor(username);
  if (meta.reviewPending) { renderChat(); return; }
  var waiting = meta.waitUntil && meta.waitUntil > Date.now();
  if (meta.status !== "running" && meta.status !== "break" &&
      meta.status !== "ended" && meta.status !== "wait" && !waiting) return;
  if ((meta.status === "running" || meta.status === "break") && meta.talked > 0) settleTeacherEarn(username);
  var swap = latestChatSwap(username);
  var canReview = !!(swap && !swap.rated);
  if (swap && swap.status === "active" && typeof finishSession === "function") finishSession(swap.id, true);
  meta.status = waiting ? "wait" : "finished";
  meta.reviewPending = canReview;
  meta.reviewSessionId = swap ? swap.id : "";
  meta.endedBy = state.me.username;
  save(); publishChatSession(username);
  renderAll(); // session শেষে পাওয়া credit সব পর্দায় একই সঙ্গে দেখাবে
  toast(state.lang === "bn"
    ? (canReview ? "সেশন শেষ — রেটিং দিয়ে বের হও" : "সেশন শেষ হয়েছে")
    : (canReview ? "Session ended — give a rating to exit" : "Session ended"));
  if (!canReview) closeChat();
}
/* পুরনো নাম — এখন মানেই সেশন শেষ করে রেটিং। */
function chatOff(username) { endChatSession(username); }
/* রেটিং দিলেই বের হয়ে সব চ্যাট-এর তালিকায় ফেরা। */
function rateChatSession(username, stars) {
  var meta = chatMetaFor(username);
  var swap = state.sessions.filter(function (x) { return x.id === meta.reviewSessionId; })[0] || latestChatSwap(username);
  meta.reviewPending = false;
  meta.reviewedSessionId = meta.sessionId || (swap ? swap.id : "");
  if (swap && swap.status === "active" && typeof finishSession === "function") finishSession(swap.id, true);
  save();
  if (swap && !swap.rated && typeof rateSession === "function") rateSession(swap.id, stars);
  closeChat();
}
/* রেটিং না দিয়েও বের হওয়া যাবে — আটকে থাকবে না। */
function skipChatReview(username) {
  var meta = chatMetaFor(username);
  var swap = state.sessions.filter(function (x) { return x.id === meta.reviewSessionId; })[0] || latestChatSwap(username);
  meta.reviewPending = false;
  meta.reviewedSessionId = meta.sessionId || (swap ? swap.id : "");
  if (swap && swap.status === "active" && typeof finishSession === "function") finishSession(swap.id, true);
  save(); closeChat();
  toast(state.lang === "bn" ? "সেশন শেষ হয়েছে" : "Session ended");
}
/* আমার সেশন পর্দা থেকে শেষ করলেও chat-এর timer/অবস্থা সঙ্গে সঙ্গে থামবে;
   রেটিং ওই পর্দাতেই দেওয়া যায় বলে chat-এ আবার চাইবে না। */
function syncChatFinished(username) {
  var meta = chatMetaFor(username);
  if ((meta.status === "running" || meta.status === "break") && meta.talked > 0) settleTeacherEarn(username);
  meta.status = meta.waitUntil && meta.waitUntil > Date.now() ? "wait" : "finished";
  meta.reviewPending = false; meta.endedBy = state.me.username;
  save(); publishChatSession(username);
}
/* Extra ১ ঘণ্টা: আবার একই credit ভাগ। */
function chatUseCredit(username) { chatStart(username, true); }
/* ৪৮ ঘণ্টা অপেক্ষা বাছা, তারপর আবার ৩০ মিনিট। */
function chatWait(username) {
  var meta = chatMetaFor(username);
  if (meta.status !== "ended") return;
  meta.status = "wait"; meta.waitUntil = Date.now() + 48 * 3600000;
  save(); publishChatSession(username); renderChat();
  toast(state.lang === "bn" ? "৪৮ ঘণ্টা অপেক্ষা — তারপর আবার ৩০ মিনিট কথা বলতে পারবে" : "Wait 48 hours — then you can talk again for 30 minutes");
}
/* নমুনা: demo-তে ৪৮ ঘণ্টা পার করে দেখানো; আসল অপেক্ষা শেষ হলেও এখান থেকেই ৩০ মিনিট। */
function chatSkipWait(username) {
  var meta = chatMetaFor(username);
  if (!(meta.status === "wait" || (meta.waitUntil && meta.waitUntil > Date.now()))) return;
  meta.minsLeft = 30; meta.creditLeft = 2; meta.talked = 0; meta.premium = false;
  meta.waitUntil = 0; meta.status = "running"; meta.starter = state.me.username; meta.paidSession = false;
  meta.sessionId = "chat-" + Date.now() + "-" + state.me.username;
  chatLedger(username, 0, "৪৮ ঘণ্টা অপেক্ষার পর ৩০ মিনিট, ক্রেডিট কাটেনি", "30 minutes after waiting 48 hours, no credit deducted");
  save(); publishChatSession(username); renderChat(); ensureChatTimer();
}
/* Premium (নমুনা): এই session-এ credit কাটবে না, meter-এ ∞। */
function chatPremium(username) {
  var meta = chatMetaFor(username);
  if (!(meta.status === "ended" || meta.status === "wait" || (meta.waitUntil && meta.waitUntil > Date.now()))) return;
  meta.minsLeft = 60; meta.creditLeft = 3; meta.talked = 0; meta.premium = true;
  meta.waitUntil = 0; meta.status = "running"; meta.starter = state.me.username; meta.paidSession = false;
  meta.sessionId = "chat-" + Date.now() + "-" + state.me.username;
  chatLedger(username, 0, "প্রিমিয়াম সেশন (নমুনা), ক্রেডিট কাটেনি", "Premium session (sample), no credit deducted");
  save(); publishChatSession(username); renderChat(); ensureChatTimer();
  toast(state.lang === "bn" ? "প্রিমিয়াম (নমুনা) — এই সেশন-এ ক্রেডিট কাটবে না" : "Premium (sample) — no credit deducted in this session");
}
/* কথা বলার সময় গোনা; শুধু সংখ্যা বদলায়, পর্দা কাঁপে না। */
function ensureChatTimer() {
  if (state.chatTimer) return;
  state.chatTimer = setInterval(function () {
    if (!state.me || !state.chatMeta) return;
    var changed = false, ended = false, endedUsers = [];
    Object.keys(state.chatMeta).forEach(function (username) {
      var meta = state.chatMeta[username];
      if (meta.status !== "running") return;
      meta.minsLeft -= 1; meta.talked += 1; changed = true;
      if (!meta.premium && meta.talked % 20 === 0 && meta.creditLeft > 0)
        meta.creditLeft -= 1; // session নেওয়ার সময় কাটা ৩ credit থেকে হিসাব কমে, balance থেকে আর নয়
      if (meta.minsLeft <= 0 || (!meta.premium && meta.creditLeft <= 0)) {
        meta.minsLeft = Math.max(0, meta.minsLeft);
        meta.status = "ended"; ended = true; endedUsers.push(username);
      }
    });
    if (!changed) return;
    save(); // প্রতি সেকেন্ডে cloud write নয় — quota বাঁচে, credit আগেই কাটা
    if (ended) {
      endedUsers.forEach(function (u) { settleTeacherEarn(u); publishChatSession(u); });
      renderAll(); return;
    }
    // শুধু সংখ্যা বদলায়, পুরো পর্দা নয় — যাতে ঝাপসা/কাঁপা না হয়
    if (state.page === "chat" && state.chatWith && state.chatMeta[state.chatWith]) {
      var meta = state.chatMeta[state.chatWith];
      if ($("chatMins")) $("chatMins").textContent = bnNum(meta.minsLeft);
      if ($("chatCredit")) $("chatCredit").textContent = meta.premium ? "∞" : bnNum(meta.creditLeft);
    }
    syncBalanceUI(); // pill আর chat-এর জমা সবসময় একই সংখ্যা
  }, CHAT_TICK_MS);
}
/* Chat-এ personal number/WhatsApp/Instagram share করা যাবে না — আটকানো হয়।
   কথা হবে app-এর ভিতরেই, যাতে credit হিসাব আর নিরাপত্তা ঠিক থাকে। */
function containsPersonalContact(text) {
  var raw = String(text || "");
  var bnDigits = "০১২৩৪৫৬৭৮৯";
  var norm = raw.replace(/[০-৯]/g, function (d) { return String(bnDigits.indexOf(d)); }).toLowerCase();
  /* WhatsApp/Instagram/Facebook/Telegram/ইমেইল/লিংক — সব আটকানো। */
  if (/whatsapp|হোয়াটসঅ্যাপ|হোয়াটসাপ|instagram|\binsta\b|ইনস্টাগ্রাম|ইনস্টা|facebook|ফেসবুক|messenger|মেসেঞ্জার|telegram|টেলিগ্রাম|imo|signal|discord|wa\.me|t\.me\/|fb\.com|instagram\.com|https?:\/\/|www\./.test(norm)) return true;
  if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/.test(norm)) return true;
  /* সংখ্যা যেভাবেই লিখুক — ফাঁক, ডট, হাইফেন, স্ল্যাশ, বন্ধনী দিয়ে
     আলাদা করলেও ধরা পড়বে: পরপর ৭টা বা বেশি সংখ্যা হলেই আটকানো।
     (সাধারণ ছোট সংখ্যা — ৩ ক্রেডিট, ২০২৪ ব্যাচ — আটকায় না।) */
  if (/[0-9](?:[\s.\-\/,_(+)]*[0-9]){6,}/.test(norm)) return true;
  /* কথায় লেখা সংখ্যাও: zero one seven… / শূন্য এক সাত… পরপর ৭টা হলেই আটকানো। */
  var words = norm.replace(/[^a-z\u0980-\u09FF\s]/g, " ").split(/\s+/);
  var digitWords = { zero:1, one:1, two:1, three:1, four:1, five:1, six:1, seven:1, eight:1, nine:1,
    "শূন্য":1, "এক":1, "দুই":1, "তিন":1, "চার":1, "পাঁচ":1, "ছয়":1, "সাত":1, "আট":1, "নয়":1 };
  var run = 0;
  for (var i = 0; i < words.length; i++) {
    run = digitWords[words[i]] ? run + 1 : 0;
    if (run >= 7) return true;
  }
  return false;
}
/* আটকানো বার্তা পুরোপুরি মুছে ফেলা: পর্দায়ও নয়, তালিকার preview-তেও নয়,
   জমা থাকলেও নয় — যাতে নম্বর কোনোভাবেই দেখা না যায়। */
function purgeBlockedChats() {
  if (!state.chats) return;
  Object.keys(state.chats).forEach(function (k) {
    state.chats[k] = state.chats[k].filter(function (m) { return !containsPersonalContact(m.text); });
  });
}
/* Message পাঠানো, cloud-এও যায়। */
function sendChatMsg(ev, username) {
  ev.preventDefault();
  var meta = chatMetaFor(username);
  if (!chatAccepted(username) || meta.status !== "running") {
    toast(state.lang === "bn" ? "চ্যাট সেশন চললেই বার্তা পাঠানো যাবে — আগে সেশন শুরু করো"
      : "Messages open only while the chat session runs — start the session first");
    return false;
  }
  var text = $("chatInput").value.trim();
  if (!text) return false;
  if (containsPersonalContact(text)) {
    $("chatInput").value = ""; // নম্বর লেখার বাক্সেও থাকবে না, পাঠানোও হবে না
    toast(state.lang === "bn" ? "ব্যক্তিগত নম্বর/WhatsApp/Instagram ভাগ করা যাবে না — কথা হবে অ্যাপ-এর চ্যাট-এই"
      : "Personal numbers/WhatsApp/Instagram cannot be shared — talk inside the app chat");
    return false;
  }
  var msg = { id: "chat-" + Date.now(), type: "chatmsg", from: state.me.username, to: username, text: text, time: Date.now() };
  chatMsgs(username).push(msg);
  /* পাঠানোর সঙ্গে সঙ্গে লেখার বাক্স খালি — renderChat আগের লেখা
     ফিরিয়ে বসায় (draft বাঁচাতে), তাই render-এর আগেই মুছতে হবে।
     Enter হোক বা Send বোতাম, দুটোতেই বাক্স খালি হবে। */
  $("chatInput").value = "";
  save(); saveSwapToCloud(msg); renderChat();
  var box = $("chatInput"); if (box) box.focus(); // আবার লিখতে তৈরি
  return false;
}
/* অন্য phone থেকে আসা message মেলানো। নতুন message এলে true ফেরত,
   যাতে পর্দা সঙ্গে সঙ্গে হালনাগাদ হয় — refresh লাগবে না। */
function mergeRemoteChats(docs) {
  if (!state.me) return false;
  var changed = false;
  docs.filter(function (x) { return x.type === "learnchoice" && x.to === state.me.username; }).forEach(function (x) {
    var meta = chatMetaFor(x.from);
    if (meta.status === "idle" && x.choice) meta.partnerLearn = x.choice; // ওর বাছাই আমার পর্দায়
  });
  docs.filter(function (x) { return x.type === "chatmsg"; }).forEach(function (msg) {
    var other = msg.from === state.me.username ? msg.to : msg.to === state.me.username ? msg.from : "";
    if (!other) return;
    if (containsPersonalContact(msg.text)) return; // ওপাশ থেকে এলেও দেখা যাবে না
    var arr = chatMsgs(other);
    if (!arr.some(function (m) { return m.id === msg.id; })) { arr.push(msg); changed = true; }
  });
  Object.keys(state.chats || {}).forEach(function (k) {
    state.chats[k].sort(function (a, b) { return a.time - b.time; });
  });
  return changed;
}

/* ---------- Chat message সাথে সাথে পৌঁছানো ----------
   নিয়ম: message পাঠালে refresh ছাড়াই সঙ্গে সঙ্গে অন্যের পর্দায়
   দেখাবে। তাই শুধু আমার কাছে আসা/আমার পাঠানো message আর আমার
   chat session-এর উপর real-time listener থাকে — নতুন message
   এলেই কয়েক সেকেন্ডে chat তালিকা আর খোলা chat box হালনাগাদ হয়।
   Quota বাঁচে, কারণ listener শুধু বদলানো document-টাই পড়ে;
   পুরো data-র বড় refresh আগের মতোই ২ মিনিটে একবার।
   Listener না চললে ৪৫ সেকেন্ডে একবার শুধু নিজের message আনা হয়। */
function fetchMyChats() {
  if (!db || !state.me || state.me.demo || document.hidden) return;
  if (Date.now() - (state._chatFetchAt || 0) < 20000) return; // quota বাঁচাতে ২০ সেকেন্ডে একবারের বেশি নয়
  state._chatFetchAt = Date.now();
  var me = state.me.username;
  ["to", "from"].forEach(function (field) {
    db.collection("swaps").where(field, "==", me).get().then(function (snap) {
      if (!state.me || state.me.username !== me) return;
      if (mergeRemoteChats(snap.docs.map(function (d) { return d.data(); }))) { save(); renderChat(); }
    }).catch(function () {});
  });
}
/* আমার chat-এর listener চালু করা; account বদলালে আগেরটা বন্ধ। */
function watchMyChats() {
  if (!db || !state.me || state.me.demo) { stopWatchMyChats(); return; }
  if (state._chatWatchUser === state.me.username) return;
  stopWatchMyChats();
  var me = state.me.username;
  state._chatWatchUser = me;
  function fallback() {
    if (!state._chatPollTimer) state._chatPollTimer = setInterval(fetchMyChats, 45000);
  }
  try {
    state._chatUnsubs = ["to", "from"].map(function (field) {
      return db.collection("swaps").where(field, "==", me).onSnapshot(function (snap) {
        if (!state.me || state.me.username !== me) return;
        if (mergeRemoteChats(snap.docs.map(function (d) { return d.data(); }))) {
          save(); renderChat(); // নতুন message সঙ্গে সঙ্গে পর্দায়, refresh নয়
        }
      }, fallback);
    });
    /* Session শুরু/বন্ধও সাথে সাথে অন্য পাশে — যাতে ও তখনই লিখতে পারে। */
    state._chatUnsubs.push(db.collection("swaps").where("users", "array-contains", me)
      .onSnapshot(function (snap) {
        if (!state.me || state.me.username !== me) return;
        mergeRemoteChatSessions(snap.docs.map(function (d) { return d.data(); }));
      }, fallback));
  } catch (e) { fallback(); }
}
/* Logout / account বদলালে chat listener আর fallback দুটোই বন্ধ। */
function stopWatchMyChats() {
  (state._chatUnsubs || []).forEach(function (u) { try { u(); } catch (e) {} });
  state._chatUnsubs = [];
  if (state._chatPollTimer) { clearInterval(state._chatPollTimer); state._chatPollTimer = null; }
  state._chatWatchUser = "";
}

