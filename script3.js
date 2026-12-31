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
   সময় শেষ হলে তিন option:
   Use credit (আবার ৬০ মিনিট) / Wait 48 hours (তারপর ৩০ মিনিট) / Premium (নমুনা)।
   নমুনা গতি: demo-তে ১ সেকেন্ড = ১ মিনিট, যাতে judges চোখে দেখতে পায়। */
var CHAT_TICK_MS = 1000;
/* প্রতিটা chat-এর হিসাব: বাকি সময়, বাকি credit, অবস্থা। */
function chatMetaFor(username) {
  if (!state.chatMeta) state.chatMeta = {};
  if (!state.chatMeta[username])
    state.chatMeta[username] = { minsLeft: 60, creditLeft: 3, talked: 0, status: "idle", learn: "both", partnerLearn: "both", waitUntil: 0, premium: false, sessionId: "", starter: "", updatedAt: 0, autoPostType: "" };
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
   "Swap চাই" → দুজনেই শিখবো। Chat শুরুর আগে বদলানো যাবে। */
function presetChatFromPost(username, postType, iAmAuthor, choice) {
  var meta = chatMetaFor(username);
  if (meta.status !== "idle" || (meta.waitUntil && meta.waitUntil > Date.now())) return;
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
    var actual = delta < 0 ? -Math.min(-delta, Math.max(0, state.me.credits)) : delta;
    state.me.credits = roundCredit(state.me.credits + actual);
    state.ledger.unshift({
      text: (state.lang === "bn" ? "Chat session — " : "Chat session — ") + (ev.fromName || ev.fromUsername) + " · " +
        (state.lang === "bn" ? ev.whyBn : ev.whyEn) +
        (actual !== delta ? (state.lang === "bn" ? " · credit কম ছিল, যত ছিল ততই কেটেছে" : " · balance was low, deducted what was available") : ""),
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
    toast(state.lang === "bn" ? "আগে Interested পাঠাও — ও accept করলেই chat খুলবে"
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
    ? "এখানে শুধু তারাই আছে, যারা তোমার swap accept করেছে। যার সঙ্গে শেষে কথা হয়েছে সে সবার উপরে। Profile-এ click করলেই direct chat box খুলবে। Match/accept-এ credit কাটে না। Chat শুরু হলেই যে শিখবে তার শুরুতে ৩ credit কাটে (১ ঘণ্টা), যে শেখাবে সে session শেষে ১.৫ পায়, platform ১.৫ রাখে; দুজন শিখলে দুজনেরই কেটে শেষে ১.৫ করে ফেরত। Extra ১ ঘণ্টা চাইলে Use credit-এ আবার একই হিসাব। প্রতিবার ledger-এ কখন, কত, কেন — সব দেখা যাবে। বিরতিতে কাটবে না।"
    : "Only people who accepted your swap are here. Whoever you talked to last is on top. Tap a profile to open its chat box directly. Match/accept deducts nothing. When the chat starts, the learner pays 3 credits at start (1 hour), the teacher earns 1.5 at session end and the platform keeps 1.5; if both learn, both pay 3 and get 1.5 back at the end. Use credit repeats the same for 1 extra hour. Every deduction shows in the ledger with when, how much and why. Breaks are free.") + "</p>" +
    (members.length ? "" : '<p class="muted">' + (bn
      ? "এখনো কোনো chat নেই। Feed থেকে কারো post-এ Interested দাও — ও accept করলেই এখানে chat আসবে।"
      : "No chats yet. Tap Interested on a Feed post — once they accept, the chat appears here.") + "</p>") +
    members.map(function (m) {
      var meta = state.chatMeta && state.chatMeta[m.username];
      var last = chatMsgs(m.username).slice(-1)[0];
      return '<button class="chat-row" onclick="openChat(\'' + esc(m.username) + '\')">' + avatarHtml(m) +
        '<span class="grow"><span class="name-line">' + esc(m.name) + ' <span class="username">@' + esc(m.username) + "</span>" +
        "</span>" +
        '<span class="muted">' + esc(last ? last.text : skillLabel((m.skills || [])[0] || "")) + "</span></span>" +
        (meta && meta.status === "running" ? '<span class="badge">● ' + (bn ? "চলছে" : "Live") + "</span>" : "") +
        '<span class="chat-open">' + (bn ? "চ্যাট খোলো" : "Open chat") + " ›</span></button>";
    }).join("");
  if (!state.chatWith) { box.innerHTML = ""; return; }
  var partner = memberByUsername(state.chatWith) ||
    { name: state.chatWith, username: state.chatWith, skills: [], photo: "", sample: false };
  var meta = chatMetaFor(partner.username);
  var inputVal = ($("chatInput") || {}).value || "";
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
    ? (bn ? "দুজনের বাছাই মিলছে না — একজন শিখলে আরেকজনকে শেখাতে হবে, নাহলে দুজনকেই “দুজনেই শিখবো” বাছতে হবে। একই বাছাই হলে session শুরু হবে না।"
          : "Your choices do not match — if one learns the other must teach, or both must choose “We both learn”. Same choice cannot start a session.")
    : meta.learn === "me"
    ? (bn ? "আমি শিখবো → ও শেখাবে · আমার শুরুতে ৩ credit কাটবে, ও session শেষে ১.৫ পাবে, platform ১.৫" : "I learn → partner teaches · I pay 3 at start, partner earns 1.5 at session end, platform 1.5")
    : meta.learn === "partner"
    ? (bn ? "আমি শেখাবো → ও শিখবে · ওর শুরুতে ৩ credit কাটবে, আমি session শেষে ১.৫ পাবো, platform ১.৫" : "I teach → partner learns · partner pays 3 at start, I earn 1.5 at session end, platform 1.5")
    : (bn ? "দুজনেই শিখবো → দুজনেরই শুরুতে ৩ করে কাটবে, session শেষে ১.৫ করে ফেরত, net −১.৫ করে" : "We both learn → both pay 3 at start, both get 1.5 back at session end, net −1.5 each");
  var controls = "";
  if (meta.status === "running") {
    controls = '<button class="ghost-btn" onclick="chatBreak(\'' + partner.username + '\')">⏸ ' + (bn ? "বিরতি নাও (credit কাটবে না)" : "Take a break (no credit deducted)") + "</button>" +
      '<button class="ghost-btn" onclick="chatOff(\'' + partner.username + '\')">⏹ ' + (bn ? "বন্ধ করো" : "Turn off") + "</button>";
  } else if (meta.status === "break") {
    controls = '<button class="primary-btn" onclick="chatResume(\'' + partner.username + '\')">▶ ' + (bn ? "আবার শুরু করো" : "Resume") + "</button>" +
      '<button class="ghost-btn" onclick="chatOff(\'' + partner.username + '\')">⏹ ' + (bn ? "বন্ধ করো" : "Turn off") + "</button>" +
      '<p class="hint">' + (bn ? "বিরতিতে আছো — credit কাটছে না, বাকি credit বেঁচে আছে।" : "On a break — no credit is being deducted, your remaining credit is safe.") + "</p>";
  } else if (meta.status === "wait" || (meta.status === "idle" && meta.waitUntil && meta.waitUntil > Date.now())) {
    /* অপেক্ষা off করলেও মুছে যায় না — হয় অপেক্ষা শেষ, নয় Use credit/Premium। */
    var hrs = Math.max(0, Math.ceil((meta.waitUntil - Date.now()) / 3600000));
    controls = '<div class="chat-end"><b>' + (bn ? "অপেক্ষা চলছে" : "Waiting") + "</b>" +
      '<p class="hint">' + (bn ? "আর " + bnNum(hrs) + " ঘণ্টা পর আবার ৩০ মিনিট কথা বলতে পারবে। বন্ধ করলেও এই অপেক্ষা থেকে যাবে।" : "In " + hrs + " hours you can talk again for 30 minutes. Turning off does not cancel this wait.") + "</p>" +
      '<div class="btn-row">' +
      '<button class="primary-btn" onclick="chatUseCredit(\'' + partner.username + '\')">🪙 ' + (bn ? "Use credit — এখনই extra ১ ঘণ্টা" : "Use credit — 1 extra hour now") + "</button>" +
      '<button class="ghost-btn" onclick="chatPremium(\'' + partner.username + '\')">⭐ ' + (bn ? "Premium (নমুনা) — credit কাটবে না" : "Premium (sample) — no credit deducted") + "</button>" +
      '<button class="ghost-btn" onclick="chatSkipWait(\'' + partner.username + '\')">' + (bn ? "নমুনা: ৪৮ ঘণ্টা পার করো → ৩০ মিনিট শুরু" : "Sample: skip 48 hours → start 30 minutes") + "</button>" +
      '<button class="ghost-btn" onclick="chatOff(\'' + partner.username + '\')">⏹ ' + (bn ? "বন্ধ করো" : "Turn off") + "</button>" +
      "</div></div>";
  } else if (meta.status === "ended") {
    controls = '<div class="chat-end"><b>' + (bn ? "সময় শেষ! এখন বাছো:" : "Time is up! Choose:") + "</b>" +
      '<div class="btn-row">' +
      '<button class="primary-btn" onclick="chatUseCredit(\'' + partner.username + '\')">🪙 ' + (bn
        ? (meta.learn === "partner" ? "Use credit — ওর আবার ৩ credit, extra ১ ঘণ্টা" : "Use credit — আবার ৩ credit, extra ১ ঘণ্টা")
        : (meta.learn === "partner" ? "Use credit — partner's 3 credits again, 1 extra hour" : "Use credit — 3 credits again, 1 extra hour")) + "</button>" +
      '<button class="ghost-btn" onclick="chatWait(\'' + partner.username + '\')">⏳ ' + (bn ? "Wait 48 hours — তারপর ৩০ মিনিট" : "Wait 48 hours — then 30 minutes") + "</button>" +
      '<button class="ghost-btn" onclick="chatPremium(\'' + partner.username + '\')">⭐ ' + (bn ? "Premium (নমুনা) — credit কাটবে না" : "Premium (sample) — no credit deducted") + "</button>" +
      '<button class="ghost-btn" onclick="chatOff(\'' + partner.username + '\')">⏹ ' + (bn ? "বন্ধ করো" : "Turn off") + "</button>" +
      "</div></div>";
  } else {
    controls = '<button class="primary-btn" onclick="chatStart(\'' + partner.username + '\')">▶ ' +
      (bn ? (meta.learn === "partner" ? "Chat শুরু করো (১ ঘণ্টা · ওর ৩ credit কাটবে, আমি session শেষে ১.৫ পাবো)" : meta.learn === "both" ? "Chat শুরু করো (১ ঘণ্টা · দুজনেরই ৩ করে কাটবে, session শেষে ১.৫ ফেরত)" : "Chat শুরু করো (১ ঘণ্টা · আমার ৩ credit কাটবে, ও session শেষে ১.৫ পাবে)")
          : (meta.learn === "partner" ? "Start chat (1 hour · partner pays 3, I earn 1.5 at session end)" : meta.learn === "both" ? "Start chat (1 hour · both pay 3, 1.5 back each at session end)" : "Start chat (1 hour · I pay 3, partner earns 1.5 at session end)")) + "</button>";
  }
  /* আগের scroll: নিচে থাকলে নতুন message-এ নিচেই, পুরনো পড়লে ওই জায়গাতেই। */
  var prevMsgs = $("chatMsgs");
  var keepScroll = prevMsgs && prevMsgs.scrollHeight - prevMsgs.scrollTop - prevMsgs.clientHeight > 60
    ? prevMsgs.scrollTop : null;
  box.innerHTML =
    '<div class="chat-head"><button class="chat-back" onclick="closeChat()" aria-label="' +
    (bn ? "সব chat-এ ফেরো" : "Back to all chats") + '">‹</button>' + avatarHtml(partner) +
    '<div class="grow"><div class="name-line">' + esc(partner.name) + ' <span class="username">@' + esc(partner.username) + "</span>" +
    "</div>" +
    '<div class="muted">' + esc(skillLabel((partner.skills || [])[0] || "")) + "</div></div></div>" +
    '<div class="chat-meter"><span>⏱ <b id="chatMins">' + bnNum(meta.minsLeft) + "</b> " + (bn ? "মিনিট বাকি" : "minutes left") + "</span>" +
    '<span>🪙 <b id="chatCredit">' + (meta.premium ? "∞" : bnNum(meta.creditLeft)) + "</b> credit " + (meta.premium ? (bn ? "Premium (নমুনা)" : "Premium (sample)") : (bn ? "বাকি" : "left")) + "</span>" +
    '<span>' + (bn ? "আমার balance" : "My balance") + ': <b id="chatBalance">' + bnNum(state.me.credits) + "</b></span></div>" +
    (meta.autoPostType ? "" :
    '<div class="seg small-seg chat-learn">' +
    learnBtn("me", bn ? "আমি শিখবো" : "I learn") +
    learnBtn("both", bn ? "দুজনেই শিখবো" : "We both learn") +
    learnBtn("partner", bn ? "আমি শেখাবো" : "I teach") + "</div>") +
    '<p class="hint"><b>' + pairLine + "</b><br>" +
      (bn ? "তুমি বেছেছো: <b>" + choiceLabel(meta.learn) + "</b> · ও বেছেছে: <b>" + choiceLabel(meta.partnerLearn) + "</b><br>"
          : "You chose: <b>" + choiceLabel(meta.learn) + "</b> · Partner chose: <b>" + choiceLabel(meta.partnerLearn) + "</b><br>") + (bn
      ? (meta.autoPostType === "profile" ? "Interested পাঠানোর সময়ই select করা হয়েছে — তাই এখানে আর select option নেই। " : meta.autoPostType ? "Post দেখেই auto বোঝা গেছে কে শিখবে, কে শেখাবে — তাই এখানে select option নেই। " : "এখানে select করে session শুরু করো। দুজনেই আলাদা করে বাছতে পারবে — কিন্তু একই বাছাই (দুজনেই শিখবো/দুজনেই শেখাবো) হবে না; একজন শিখলে আরেকজন শেখাবে, নাহলে দুজনেই “দুজনেই শিখবো”। ") + "Match/accept-এ credit কাটে না; chat শুরু হলেই যে শিখবে তার শুরুতে ৩ কাটে, শেখাবে সে session শেষে ১.৫ পায়, platform ১.৫ রাখে। " +
        (meta.autoPostType ? "আগের select/post অনুযায়ীই session চলবে।" : learnLocked ? "Session শুরু হয়ে গেছে, তাই এই বাছাই আর বদলানো যাবে না — বন্ধ করে নতুন session-এ আবার বাছা যাবে।" : "Session শুরু করলে এই বাছাই আর বদলানো যাবে না।") +
        " ২০ মিনিট কথা = ১ credit। Personal number/WhatsApp/Instagram share করা যাবে না।"
      : (meta.autoPostType === "profile" ? "Selected when the interest was sent — no select option here. " : meta.autoPostType ? "The post already says who learns and who teaches, so there is no select option here. " : "Select here and start the session. Both sides choose separately — but the same choice (both “I learn” or both “I teach”) is not allowed; if one learns the other teaches, or both choose “We both learn”. ") + "Match/accept deducts nothing; when the chat starts the learner pays 3 at start, the teacher earns 1.5 at session end and the platform keeps 1.5. " +
        (meta.autoPostType ? "The session follows the earlier selection/post." : learnLocked ? "The session has started, so this choice is locked — turn it off to choose again in a new session." : "Once the session starts, this choice cannot be changed.") +
        " 20 minutes of talking = 1 credit. Personal numbers/WhatsApp/Instagram cannot be shared.") + "</p>" +
    '<div class="chat-msgs" id="chatMsgs">' + (msgs.length ? msgs.map(function (msg) {
      return '<div class="chat-msg' + (msg.from === state.me.username ? " mine" : "") + '">' +
        (containsPersonalContact(msg.text) ? (bn ? "🚫 Personal contact share আটকানো হয়েছে" : "🚫 Personal contact sharing blocked") : esc(msg.text)) + "</div>";
    }).join("") : '<p class="muted">' + (bn ? "এখনো কোনো message নেই। Session শুরু করে কথা বলো।" : "No messages yet. Start the session and talk.") + "</p>") + "</div>" +
    '<form class="chat-form" onsubmit="return sendChatMsg(event,\'' + partner.username + '\')">' +
    '<input id="chatInput" placeholder="' + (meta.status === "running"
      ? (bn ? "Message লেখো…" : "Write a message…")
      : (bn ? "Chat session চললেই message পাঠানো যাবে" : "Messages open while the chat session runs")) + '" autocomplete="off"' +
    (meta.status === "running" ? "" : " disabled") + '>' +
    '<button class="primary-btn" type="submit"' + (meta.status === "running" ? "" : " disabled") + '>' + (bn ? "পাঠাও" : "Send") + "</button></form>" +
    '<div class="btn-row chat-controls">' + controls + "</div>";
  if (inputVal) $("chatInput").value = inputVal;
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
    toast(state.lang === "bn" ? "আগেই ঠিক হয়েছে — এখানে select করা যাবে না"
      : "Already decided — no selecting here");
    return;
  }
  if (meta.status !== "idle" || (meta.waitUntil && meta.waitUntil > Date.now())) {
    toast(state.lang === "bn" ? "Session শুরু হয়ে গেছে — কে শিখবে আর বদলানো যাবে না"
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
function payChatSession(username, meta, whyBn, whyEn) {
  var iLearn = meta.learn === "me" || meta.learn === "both";
  var partnerLearns = meta.learn === "partner" || meta.learn === "both";
  meta.paidSession = true; meta.earnSettled = false;
  if (iLearn) {
    state.me.credits = roundCredit(state.me.credits - 3);
    chatLedger(username, -3, whyBn + " · আমি শিখছি, শুরুতে আমার ৩ credit কেটেছে; ও session শেষে ১.৫ পাবে, platform ১.৫",
      whyEn + " · I learn, my 3 credits deducted at start; partner earns 1.5 at session end, platform 1.5");
  }
  if (partnerLearns) {
    partnerChatDelta(username, meta, -3, "pay", whyBn + " · তুমি শিখছো, শুরুতে তোমার ৩ credit কেটেছে",
      whyEn + " · you learn, your 3 credits deducted at start");
    if (meta.learn === "partner") {
      chatLedger(username, 0, whyBn + " · ও শিখছে, শুরুতে ওর ৩ কেটেছে; আমি session শেষে ১.৫ পাবো, platform ১.৫",
        whyEn + " · partner learns and paid 3 at start; I earn 1.5 at session end, platform 1.5");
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
    state.me.credits = roundCredit(state.me.credits + 1.5);
    chatLedger(username, 1.5, "Session শেষ · আমি শেখিয়েছি, ৫০% হিসেবে ১.৫ credit পেয়েছি (platform ১.৫)",
      "Session ended · I taught, earned 1.5 credits as 50% (platform 1.5)");
    saveProfileToCloud(state.me);
  }
  if (iLearn) {
    partnerChatDelta(username, meta, 1.5, "earn",
      "Session শেষ · তুমি শেখিয়েছো, ৫০% হিসেবে ১.৫ credit পেয়েছো (platform ১.৫)",
      "Session ended · you taught, earned 1.5 credits as 50% (platform 1.5)");
    if (meta.learn === "me") {
      chatLedger(username, 0, "Session শেষ · ও শেখিয়েছে বলে ও ১.৫ পেয়েছে, platform ১.৫ রেখেছে",
        "Session ended · partner taught and earned 1.5, platform kept 1.5");
    }
  }
}
/* Chat session শুরু: এই মুহূর্তেই credit কাটে, match/accept-এ নয়। */
function chatStart(username, extra) {
  var meta = chatMetaFor(username);
  if (!chatAccepted(username)) {
    toast(state.lang === "bn" ? "আগে Interested পাঠাও — ও accept করলেই chat খুলবে"
      : "Send interest first — chat opens only after they accept");
    return;
  }
  if (meta.status === "running" || meta.status === "break") return;
  /* অপেক্ষা চললে সাধারণ শুরু নয় — Use credit/Premium দিয়েই এগোনো যাবে। */
  if (meta.waitUntil && meta.waitUntil > Date.now() && !extra) {
    toast(state.lang === "bn" ? "৪৮ ঘণ্টা অপেক্ষা চলছে — বন্ধ করলেও যাবে না; Use credit বা Premium বাছো"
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
  if (iLearn && state.me.credits < 3) {
    toast(state.lang === "bn" ? "Credit কম — শিখতে ৩ credit লাগবে, ওয়ালেট থেকে কেনো" : "Not enough credits — learning needs 3, buy some in Wallet");
    showPage("wallet"); return;
  }
  if (partnerLearns && partner && partner.credits < 3) {
    toast(state.lang === "bn" ? "ওর credit কম — ও শিখলে ওর ৩ credit লাগবে"
      : "Partner has too few credits — learning costs them 3");
    return;
  }
  if (partner && !partner.sample && !state.me.demo && !db) {
    toast(state.lang === "bn" ? "Cloud সংযোগ নেই — আসল partner-এর credit হিসাবের জন্য internet লাগবে"
      : "No cloud connection — a real partner's credit needs internet");
    return;
  }
  function finishStart() {
    meta.sessionId = "chat-" + Date.now() + "-" + state.me.username;
    meta.starter = state.me.username;
    payChatSession(username, meta,
      extra ? "extra ১ ঘণ্টা chat, Use credit" : "১ ঘণ্টা chat শুরু",
      extra ? "extra 1-hour chat, Use credit" : "1-hour chat started");
    meta.minsLeft = 60; meta.creditLeft = 3; meta.talked = 0; meta.premium = false;
    meta.waitUntil = 0; meta.status = "running"; meta.updatedAt = Date.now();
    save(); saveProfileToCloud(state.me); publishChatSession(username); renderAll(); ensureChatTimer();
    toast(state.lang === "bn"
      ? (meta.learn === "partner" ? "Chat শুরু — ওর ৩ credit কেটেছে, তুমি session শেষে ১.৫ পাবে, platform ১.৫"
        : meta.learn === "both" ? "Chat শুরু — দুজনেরই ৩ করে কেটেছে, session শেষে ১.৫ করে ফেরত"
        : "Chat শুরু — তোমার ৩ credit কেটেছে, ও session শেষে ১.৫ পাবে, platform ১.৫")
      : (meta.learn === "partner" ? "Chat started — partner paid 3, you earn 1.5 at session end, platform 1.5"
        : meta.learn === "both" ? "Chat started — both paid 3, both get 1.5 back at session end"
        : "Chat started — you paid 3, partner earns 1.5 at session end, platform 1.5"));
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
        toast(state.lang === "bn" ? "ওপাশ থেকে chat session আগেই শুরু হয়েছে — ওইটাই চলছে, আবার credit কাটেনি"
          : "The chat session was already started from the other side — no double deduction");
        renderChat();
      } else {
        toast(state.lang === "bn" ? "Cloud-এ session শুরু করা গেলো না — credit কাটেনি, আবার চেষ্টা করো"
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
/* যেকোনো সময় chat বন্ধ করা যায় — কিন্তু ৪৮ ঘণ্টা অপেক্ষা মুছে যায় না। */
function chatOff(username) {
  var meta = chatMetaFor(username);
  if ((meta.status === "running" || meta.status === "break") && meta.talked > 0) settleTeacherEarn(username);
  meta.status = "idle"; save(); publishChatSession(username); renderChat();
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
  chatLedger(username, 0, "৪৮ ঘণ্টা অপেক্ষার পর ৩০ মিনিট, credit কাটেনি", "30 minutes after waiting 48 hours, no credit deducted");
  save(); publishChatSession(username); renderChat(); ensureChatTimer();
}
/* Premium (নমুনা): এই session-এ credit কাটবে না, meter-এ ∞। */
function chatPremium(username) {
  var meta = chatMetaFor(username);
  if (!(meta.status === "ended" || meta.status === "wait" || (meta.waitUntil && meta.waitUntil > Date.now()))) return;
  meta.minsLeft = 60; meta.creditLeft = 3; meta.talked = 0; meta.premium = true;
  meta.waitUntil = 0; meta.status = "running"; meta.starter = state.me.username; meta.paidSession = false;
  meta.sessionId = "chat-" + Date.now() + "-" + state.me.username;
  chatLedger(username, 0, "Premium session (নমুনা), credit কাটেনি", "Premium session (sample), no credit deducted");
  save(); publishChatSession(username); renderChat(); ensureChatTimer();
  toast(state.lang === "bn" ? "Premium (নমুনা) — এই session-এ credit কাটবে না" : "Premium (sample) — no credit deducted in this session");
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
      if ($("chatBalance")) $("chatBalance").textContent = bnNum(state.me.credits);
    }
    $("creditPill").innerHTML = '<span class="mini-coin">' + bnNum(state.me.credits) + '</span><span class="cc-word">' + t("creditsWord") + "</span>";
  }, CHAT_TICK_MS);
}
/* Chat-এ personal number/WhatsApp/Instagram share করা যাবে না — আটকানো হয়।
   কথা হবে app-এর ভিতরেই, যাতে credit হিসাব আর নিরাপত্তা ঠিক থাকে। */
function containsPersonalContact(text) {
  var raw = String(text || "");
  var bnDigits = "০১২৩৪৫৬৭৮৯";
  var norm = raw.replace(/[০-৯]/g, function (d) { return String(bnDigits.indexOf(d)); }).toLowerCase();
  if (/whatsapp|হোয়াটসঅ্যাপ|হোয়াটসাপ|instagram|ইনস্টাগ্রাম|ইনস্টা|wa\.me|instagram\.com|facebook\.com|fb\.com|messenger|t\.me\//.test(norm)) return true;
  if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/.test(norm)) return true;
  var digits = norm.replace(/[^0-9+]/g, "");
  if (/(\+?880|0)1[3-9][0-9]{8}/.test(digits)) return true;
  if (/[0-9][0-9\s-]{8,}[0-9]/.test(norm) && digits.replace(/\+/g, "").length >= 10) return true;
  return false;
}
/* Message পাঠানো, cloud-এও যায়। */
function sendChatMsg(ev, username) {
  ev.preventDefault();
  var meta = chatMetaFor(username);
  if (!chatAccepted(username) || meta.status !== "running") {
    toast(state.lang === "bn" ? "Chat session চললেই message পাঠানো যাবে — আগে session শুরু করো"
      : "Messages open only while the chat session runs — start the session first");
    return false;
  }
  var text = $("chatInput").value.trim();
  if (!text) return false;
  if (containsPersonalContact(text)) {
    toast(state.lang === "bn" ? "Personal number/WhatsApp/Instagram share করা যাবে না — কথা হবে app-এর chat-এই"
      : "Personal numbers/WhatsApp/Instagram cannot be shared — talk inside the app chat");
    return false;
  }
  var msg = { id: "chat-" + Date.now(), type: "chatmsg", from: state.me.username, to: username, text: text, time: Date.now() };
  chatMsgs(username).push(msg);
  save(); saveSwapToCloud(msg); renderChat();
  return false;
}
/* অন্য phone থেকে আসা message মেলানো। */
function mergeRemoteChats(docs) {
  if (!state.me) return;
  docs.filter(function (x) { return x.type === "learnchoice" && x.to === state.me.username; }).forEach(function (x) {
    var meta = chatMetaFor(x.from);
    if (meta.status === "idle" && x.choice) meta.partnerLearn = x.choice; // ওর বাছাই আমার পর্দায়
  });
  docs.filter(function (x) { return x.type === "chatmsg"; }).forEach(function (msg) {
    var other = msg.from === state.me.username ? msg.to : msg.to === state.me.username ? msg.from : "";
    if (!other) return;
    var arr = chatMsgs(other);
    if (!arr.some(function (m) { return m.id === msg.id; })) arr.push(msg);
  });
  Object.keys(state.chats || {}).forEach(function (k) {
    state.chats[k].sort(function (a, b) { return a.time - b.time; });
  });
}

