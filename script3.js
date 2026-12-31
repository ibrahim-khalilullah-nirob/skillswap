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
   যে শিখবে তার credit, দুজন শিখলে দুজনেরই। সময় শেষ হলে তিন option:
   Use credit (আবার ৬০ মিনিট) / Wait 48 hours (তারপর ৩০ মিনিট) / Premium (নমুনা)।
   নমুনা গতি: demo-তে ১ সেকেন্ড = ১ মিনিট, যাতে judges চোখে দেখতে পায়। */
var CHAT_TICK_MS = 1000;
/* প্রতিটা chat-এর হিসাব: বাকি সময়, বাকি credit, অবস্থা। */
function chatMetaFor(username) {
  if (!state.chatMeta) state.chatMeta = {};
  if (!state.chatMeta[username])
    state.chatMeta[username] = { minsLeft: 60, creditLeft: 3, talked: 0, status: "idle", learn: "both", waitUntil: 0, premium: false };
  return state.chatMeta[username];
}
/* কারো সঙ্গে সব message-এর তালিকা। */
function chatMsgs(username) {
  if (!state.chats) state.chats = {};
  if (!state.chats[username]) state.chats[username] = [];
  return state.chats[username];
}
/* Profile-এ click করলেই direct সেই chat box — শুধু ওই chat-ই দেখা যাবে,
   তালিকা/অন্য chat নয়, Messenger-এর মতো। */
function openChat(username) {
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
  /* একটা chat খোলা থাকলে শুধু ওইটাই — তালিকা লুকানো, বাইরের chat দেখা যাবে না। */
  list.style.display = state.chatWith ? "none" : "";
  box.style.display = state.chatWith ? "" : "none";
  var partners = {};
  state.sessions.forEach(function (s) { partners[s.partnerUsername] = true; });
  var members = allMembers().filter(function (m) { return m.username !== state.me.username; })
    .sort(function (a, b) { return (partners[b.username] ? 1 : 0) - (partners[a.username] ? 1 : 0); });
  list.innerHTML = '<p class="hint">' + (bn
    ? "Profile-এ click করলেই direct chat box খুলবে। Session নেওয়ার সময় ৩ credit কাটে, ১ ঘণ্টা কথা; extra ১ ঘণ্টা চাইলে Use credit-এ আবার ৩ কাটে। প্রতিবার ledger-এ কখন, কত, কেন — সব দেখা যাবে। বিরতিতে কাটবে না। (নমুনা গতি: ১ সেকেন্ড = ১ মিনিট)"
    : "Tap a profile to open its chat box directly. Taking a session deducts 3 credits for 1 hour of talking; Use credit deducts 3 again for 1 extra hour. Every deduction shows in the ledger with when, how much and why. Breaks are free. (Sample speed: 1 second = 1 minute)") + "</p>" +
    members.map(function (m) {
      var meta = state.chatMeta && state.chatMeta[m.username];
      var last = chatMsgs(m.username).slice(-1)[0];
      return '<button class="chat-row" onclick="openChat(\'' + esc(m.username) + '\')">' + avatarHtml(m) +
        '<span class="grow"><span class="name-line">' + esc(m.name) + ' <span class="username">@' + esc(m.username) + "</span>" +
        (m.sample ? ' <span class="badge sample">' + (bn ? "নমুনা" : "Sample") + "</span>" : "") + "</span>" +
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
  var learnBtn = function (mode, label) {
    return '<button class="seg-btn' + (meta.learn === mode ? " active" : "") + '" onclick="setChatLearn(\'' + partner.username + '\',\'' + mode + '\')">' + label + "</button>";
  };
  var controls = "";
  if (meta.status === "running") {
    controls = '<button class="ghost-btn" onclick="chatBreak(\'' + partner.username + '\')">⏸ ' + (bn ? "বিরতি নাও (credit কাটবে না)" : "Take a break (no credit deducted)") + "</button>" +
      '<button class="ghost-btn" onclick="chatOff(\'' + partner.username + '\')">⏹ ' + (bn ? "বন্ধ করো" : "Turn off") + "</button>";
  } else if (meta.status === "break") {
    controls = '<button class="primary-btn" onclick="chatResume(\'' + partner.username + '\')">▶ ' + (bn ? "আবার শুরু করো" : "Resume") + "</button>" +
      '<button class="ghost-btn" onclick="chatOff(\'' + partner.username + '\')">⏹ ' + (bn ? "বন্ধ করো" : "Turn off") + "</button>" +
      '<p class="hint">' + (bn ? "বিরতিতে আছো — credit কাটছে না, বাকি credit বেঁচে আছে।" : "On a break — no credit is being deducted, your remaining credit is safe.") + "</p>";
  } else if (meta.status === "wait") {
    var hrs = Math.max(0, Math.ceil((meta.waitUntil - Date.now()) / 3600000));
    controls = '<div class="chat-end"><b>' + (bn ? "অপেক্ষা চলছে" : "Waiting") + "</b>" +
      '<p class="hint">' + (bn ? "আর " + bnNum(hrs) + " ঘণ্টা পর আবার ৩০ মিনিট কথা বলতে পারবে।" : "In " + hrs + " hours you can talk again for 30 minutes.") + "</p>" +
      '<button class="ghost-btn" onclick="chatSkipWait(\'' + partner.username + '\')">' + (bn ? "নমুনা: ৪৮ ঘণ্টা পার করো → ৩০ মিনিট শুরু" : "Sample: skip 48 hours → start 30 minutes") + "</button></div>";
  } else if (meta.status === "ended") {
    controls = '<div class="chat-end"><b>' + (bn ? "সময় শেষ! এখন বাছো:" : "Time is up! Choose:") + "</b>" +
      '<div class="btn-row">' +
      '<button class="primary-btn" onclick="chatUseCredit(\'' + partner.username + '\')">🪙 ' + (bn ? "Use credit — আবার ৩ credit, extra ১ ঘণ্টা" : "Use credit — 3 credits again, 1 extra hour") + "</button>" +
      '<button class="ghost-btn" onclick="chatWait(\'' + partner.username + '\')">⏳ ' + (bn ? "Wait 48 hours — তারপর ৩০ মিনিট" : "Wait 48 hours — then 30 minutes") + "</button>" +
      '<button class="ghost-btn" onclick="chatPremium(\'' + partner.username + '\')">⭐ ' + (bn ? "Premium (নমুনা) — credit কাটবে না" : "Premium (sample) — no credit deducted") + "</button>" +
      "</div></div>";
  } else {
    controls = '<button class="primary-btn" onclick="chatStart(\'' + partner.username + '\')">▶ ' +
      (bn ? "Session নাও (১ ঘণ্টা · এখনই ৩ credit কাটবে)" : "Take session (1 hour · 3 credits deducted now)") + "</button>";
  }
  /* আগের scroll: নিচে থাকলে নতুন message-এ নিচেই, পুরনো পড়লে ওই জায়গাতেই। */
  var prevMsgs = $("chatMsgs");
  var keepScroll = prevMsgs && prevMsgs.scrollHeight - prevMsgs.scrollTop - prevMsgs.clientHeight > 60
    ? prevMsgs.scrollTop : null;
  box.innerHTML =
    '<div class="chat-head"><button class="chat-back" onclick="closeChat()" aria-label="' +
    (bn ? "সব chat-এ ফেরো" : "Back to all chats") + '">‹</button>' + avatarHtml(partner) +
    '<div class="grow"><div class="name-line">' + esc(partner.name) + ' <span class="username">@' + esc(partner.username) + "</span>" +
    (partner.sample ? ' <span class="badge sample">' + (bn ? "নমুনা" : "Sample") + "</span>" : "") + "</div>" +
    '<div class="muted">' + esc(skillLabel((partner.skills || [])[0] || "")) + "</div></div></div>" +
    '<div class="chat-meter"><span>⏱ <b id="chatMins">' + bnNum(meta.minsLeft) + "</b> " + (bn ? "মিনিট বাকি" : "minutes left") + "</span>" +
    '<span>🪙 <b id="chatCredit">' + bnNum(meta.creditLeft) + "</b> credit " + (bn ? "বাকি" : "left") + "</span>" +
    '<span>' + (bn ? "আমার balance" : "My balance") + ': <b id="chatBalance">' + bnNum(state.me.credits) + "</b></span></div>" +
    '<div class="seg small-seg chat-learn">' +
    learnBtn("me", bn ? "আমি শিখবো" : "I learn") +
    learnBtn("both", bn ? "দুজনেই শিখবো" : "We both learn") +
    learnBtn("partner", bn ? "আমি শেখাবো" : "I teach") + "</div>" +
    '<p class="hint">' + (bn ? "যে শিখবে তার credit কাটবে, দুজন শিখলে দুজনেরই। ২০ মিনিট কথা = ১ credit।"
      : "Whoever learns pays; if both learn, both pay. 20 minutes of talking = 1 credit.") + "</p>" +
    '<div class="chat-msgs" id="chatMsgs">' + (msgs.length ? msgs.map(function (msg) {
      return '<div class="chat-msg' + (msg.from === state.me.username ? " mine" : "") + '">' + esc(msg.text) + "</div>";
    }).join("") : '<p class="muted">' + (bn ? "এখনো কোনো message নেই। Session শুরু করে কথা বলো।" : "No messages yet. Start the session and talk.") + "</p>") + "</div>" +
    '<form class="chat-form" onsubmit="return sendChatMsg(event,\'' + partner.username + '\')">' +
    '<input id="chatInput" placeholder="' + (bn ? "Message লেখো…" : "Write a message…") + '" autocomplete="off">' +
    '<button class="primary-btn" type="submit">' + (bn ? "পাঠাও" : "Send") + "</button></form>" +
    '<div class="btn-row chat-controls">' + controls + "</div>";
  if (inputVal) $("chatInput").value = inputVal;
  /* Messenger-এর মতো: খুললেই/নতুন message-এ একদম নিচে, এর বেশি নিচে যাবে না। */
  var msgsEl = $("chatMsgs");
  if (msgsEl) msgsEl.scrollTop = keepScroll != null ? keepScroll : msgsEl.scrollHeight;
}
/* কে শিখবে বাছা: আমি/দুজনেই/আমি শেখাবো। */
function setChatLearn(username, mode) { chatMetaFor(username).learn = mode; save(); renderChat(); }
/* Chat-এর credit কাটা ledger-এ লেখা: কখন, কত, কেন। */
function chatLedger(username, amount, whyBn, whyEn) {
  var partner = memberByUsername(username);
  state.ledger.unshift({ text: (state.lang === "bn" ? "Chat session — " : "Chat session — ") +
    (partner ? partner.name : username) + " · " + (state.lang === "bn" ? whyBn : whyEn),
    amount: amount, time: Date.now() });
}
/* Session-এর credit কাটা, যে শিখবে তার থেকে। */
function payChatSession(username, meta, credits, whyBn, whyEn) {
  var partner = memberByUsername(username);
  if (meta.learn === "me" || meta.learn === "both") {
    state.me.credits = Math.max(0, roundCredit(state.me.credits - credits));
    chatLedger(username, -credits, whyBn, whyEn);
  }
  if ((meta.learn === "partner" || meta.learn === "both") && partner && partner.sample) {
    var o = state.overrides[partner.id] || {};
    o.credits = Math.max(0, roundCredit((o.credits != null ? o.credits : partner.credits) - credits));
    state.overrides[partner.id] = o;
  }
}
/* Session শুরু: ৩ credit, ১ ঘণ্টা কথা। */
function chatStart(username, extra) {
  var meta = chatMetaFor(username);
  if ((meta.learn === "me" || meta.learn === "both") && state.me.credits < 3) {
    toast(state.lang === "bn" ? "Credit কম — ওয়ালেট থেকে credit কেনো" : "Not enough credits — buy some in Wallet");
    showPage("wallet"); return;
  }
  // Session নেওয়ার সময়ই ৩ credit কাটে; extra ১ ঘণ্টা চাইলে Use credit-এ আবার ৩ কাটে
  payChatSession(username, meta, 3,
    extra ? "extra ১ ঘণ্টা session, Use credit" : "১ ঘণ্টা session নেওয়া",
    extra ? "extra 1-hour session, Use credit" : "1-hour session taken");
  meta.minsLeft = 60; meta.creditLeft = 3; meta.talked = 0; meta.premium = false; meta.status = "running";
  save(); saveProfileToCloud(state.me); renderAll(); ensureChatTimer();
  toast(state.lang === "bn" ? "Session শুরু — ৩ credit কেটেছে, ledger-এ হিসাব আছে। বিরতিতে আর কাটবে না"
    : "Session started — 3 credits deducted, see the ledger. Breaks deduct nothing more");
}
/* বিরতি: credit কাটে না, বাকি বেঁচে থাকে। */
function chatBreak(username) { chatMetaFor(username).status = "break"; save(); renderChat(); }
/* বিরতির পর আবার কথা শুরু। */
function chatResume(username) { chatMetaFor(username).status = "running"; save(); renderChat(); ensureChatTimer(); }
/* যেকোনো সময় chat বন্ধ করা যায়। */
function chatOff(username) { chatMetaFor(username).status = "idle"; save(); renderChat(); }
/* Extra ১ ঘণ্টা: আবার ৩ credit কাটবে। */
function chatUseCredit(username) { chatStart(username, true); } // extra ১ ঘণ্টা: আবার ৩ credit কাটবে
/* ৪৮ ঘণ্টা অপেক্ষা বাছা, তারপর আবার ৩০ মিনিট। */
function chatWait(username) {
  var meta = chatMetaFor(username);
  meta.status = "wait"; meta.waitUntil = Date.now() + 48 * 3600000;
  save(); renderChat();
  toast(state.lang === "bn" ? "৪৮ ঘণ্টা অপেক্ষা — তারপর আবার ৩০ মিনিট কথা বলতে পারবে" : "Wait 48 hours — then you can talk again for 30 minutes");
}
/* নমুনা: demo-তে ৪৮ ঘণ্টা পার করে দেখানো। */
function chatSkipWait(username) { // নমুনা: demo-তে ৪৮ ঘণ্টা পার করে দেখানো
  var meta = chatMetaFor(username);
  meta.minsLeft = 30; meta.creditLeft = 2; meta.talked = 0; meta.premium = false; meta.status = "running";
  chatLedger(username, 0, "৪৮ ঘণ্টা অপেক্ষার পর ৩০ মিনিট, credit কাটেনি", "30 minutes after waiting 48 hours, no credit deducted");
  save(); renderChat(); ensureChatTimer();
}
/* Premium (নমুনা): এই session-এ credit কাটবে না। */
function chatPremium(username) {
  var meta = chatMetaFor(username);
  meta.minsLeft = 60; meta.talked = 0; meta.premium = true; meta.status = "running";
  chatLedger(username, 0, "Premium session (নমুনা), credit কাটেনি", "Premium session (sample), no credit deducted");
  save(); renderChat(); ensureChatTimer();
  toast(state.lang === "bn" ? "Premium (নমুনা) — এই session-এ credit কাটবে না" : "Premium (sample) — no credit deducted in this session");
}
/* কথা বলার সময় গোনা; শুধু সংখ্যা বদলায়, পর্দা কাঁপে না। */
function ensureChatTimer() {
  if (state.chatTimer) return;
  state.chatTimer = setInterval(function () {
    if (!state.me || !state.chatMeta) return;
    var changed = false, ended = false;
    Object.keys(state.chatMeta).forEach(function (username) {
      var meta = state.chatMeta[username];
      if (meta.status !== "running") return;
      meta.minsLeft -= 1; meta.talked += 1; changed = true;
      if (!meta.premium && meta.talked % 20 === 0 && meta.creditLeft > 0)
        meta.creditLeft -= 1; // session নেওয়ার সময় কাটা ৩ credit থেকে হিসাব কমে, balance থেকে আর নয়
      if (meta.minsLeft <= 0 || (!meta.premium && meta.creditLeft <= 0)) {
        meta.minsLeft = Math.max(0, meta.minsLeft);
        meta.status = "ended"; ended = true;
      }
    });
    if (!changed) return;
    save(); saveProfileToCloud(state.me);
    if (ended) { renderAll(); return; }
    // শুধু সংখ্যা বদলায়, পুরো পর্দা নয় — যাতে ঝাপসা/কাঁপা না হয়
    if (state.page === "chat" && state.chatWith && state.chatMeta[state.chatWith]) {
      var meta = state.chatMeta[state.chatWith];
      if ($("chatMins")) $("chatMins").textContent = bnNum(meta.minsLeft);
      if ($("chatCredit")) $("chatCredit").textContent = bnNum(meta.creditLeft);
      if ($("chatBalance")) $("chatBalance").textContent = bnNum(state.me.credits);
    }
    $("creditPill").innerHTML = '<span class="mini-coin">' + bnNum(state.me.credits) + '</span><span class="cc-word">' + t("creditsWord") + "</span>";
  }, CHAT_TICK_MS);
}
/* Message পাঠানো, cloud-এও যায়। */
function sendChatMsg(ev, username) {
  ev.preventDefault();
  var text = $("chatInput").value.trim();
  if (!text) return false;
  var msg = { id: "chat-" + Date.now(), type: "chatmsg", from: state.me.username, to: username, text: text, time: Date.now() };
  chatMsgs(username).push(msg);
  save(); saveSwapToCloud(msg); renderChat();
  var partner = memberByUsername(username);
  if (partner && partner.sample) setTimeout(function () {
    chatMsgs(username).push({ id: "chat-r" + Date.now(), type: "chatmsg", from: username, to: state.me.username,
      text: state.lang === "bn" ? "ঠিক আছে, শুরু করি! (নমুনা উত্তর)" : "Okay, let us start! (sample reply)", time: Date.now() });
    save(); if (state.page === "chat") renderChat();
  }, 1200);
  return false;
}
/* অন্য phone থেকে আসা message মেলানো। */
function mergeRemoteChats(docs) {
  if (!state.me) return;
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

