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
   যে শিখবে তার credit, শেখালে কাটবে না, দুজন শিখলে দুজনেরই।
   সময় শেষ হলে তিন option:
   Use credit (আবার ৬০ মিনিট) / Wait 48 hours (তারপর ৩০ মিনিট) / Premium (নমুনা)।
   নমুনা গতি: demo-তে ১ সেকেন্ড = ১ মিনিট, যাতে judges চোখে দেখতে পায়। */
var CHAT_TICK_MS = 1000;
/* প্রতিটা chat-এর হিসাব: বাকি সময়, বাকি credit, অবস্থা। */
function chatMetaFor(username) {
  if (!state.chatMeta) state.chatMeta = {};
  if (!state.chatMeta[username])
    state.chatMeta[username] = { minsLeft: 60, creditLeft: 3, talked: 0, status: "idle", learn: "both", partnerLearn: "both", waitUntil: 0, premium: false };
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
  /* Chat শুধু accept হওয়ার পর — accept না হলে chat খুলবে না। */
  var accepted = state.sessions.some(function (s) { return s.partnerUsername === username; });
  if (!accepted) {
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
    ? "এখানে শুধু তারাই আছে, যারা তোমার swap accept করেছে। যার সঙ্গে শেষে কথা হয়েছে সে সবার উপরে। Profile-এ click করলেই direct chat box খুলবে। Session নেওয়ার সময় ৩ credit কাটে, ১ ঘণ্টা কথা; extra ১ ঘণ্টা চাইলে Use credit-এ আবার ৩ কাটে। প্রতিবার ledger-এ কখন, কত, কেন — সব দেখা যাবে। বিরতিতে কাটবে না।"
    : "Only people who accepted your swap are here. Whoever you talked to last is on top. Tap a profile to open its chat box directly. Taking a session deducts 3 credits for 1 hour of talking; Use credit deducts 3 again for 1 extra hour. Every deduction shows in the ledger with when, how much and why. Breaks are free.") + "</p>" +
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
  var learnLocked = meta.status !== "idle";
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
    ? (bn ? "আমি শিখবো → ও শেখাবে · আমার ৩ credit কাটবে" : "I learn → partner teaches · my 3 credits")
    : meta.learn === "partner"
    ? (bn ? "আমি শেখাবো → ও শিখবে · ওর ৩ credit কাটবে, আমার নয়" : "I teach → partner learns · partner's 3 credits, not mine")
    : (bn ? "দুজনেই শিখবো → দুজনেরই ৩ credit কাটবে" : "We both learn → 3 credits from both sides");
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
      '<button class="ghost-btn" onclick="chatOff(\'' + partner.username + '\')">⏹ ' + (bn ? "বন্ধ করো" : "Turn off") + "</button></div>";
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
      (bn ? (meta.learn === "partner" ? "Session নাও (১ ঘণ্টা · ওর ৩ credit কাটবে)" : "Session নাও (১ ঘণ্টা · এখনই ৩ credit কাটবে)")
          : (meta.learn === "partner" ? "Take session (1 hour · partner's 3 credits)" : "Take session (1 hour · 3 credits deducted now)")) + "</button>";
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
    '<span>🪙 <b id="chatCredit">' + bnNum(meta.creditLeft) + "</b> credit " + (bn ? "বাকি" : "left") + "</span>" +
    '<span>' + (bn ? "আমার balance" : "My balance") + ': <b id="chatBalance">' + bnNum(state.me.credits) + "</b></span></div>" +
    '<div class="seg small-seg chat-learn">' +
    learnBtn("me", bn ? "আমি শিখবো" : "I learn") +
    learnBtn("both", bn ? "দুজনেই শিখবো" : "We both learn") +
    learnBtn("partner", bn ? "আমি শেখাবো" : "I teach") + "</div>" +
    '<p class="hint"><b>' + pairLine + "</b><br>" +
      (bn ? "তুমি বেছেছো: <b>" + choiceLabel(meta.learn) + "</b> · ও বেছেছে: <b>" + choiceLabel(meta.partnerLearn) + "</b><br>"
          : "You chose: <b>" + choiceLabel(meta.learn) + "</b> · Partner chose: <b>" + choiceLabel(meta.partnerLearn) + "</b><br>") + (bn
      ? "দুজনেই আলাদা করে বাছতে পারবে — কিন্তু একই বাছাই (দুজনেই শিখবো/দুজনেই শেখাবো) হবে না; একজন শিখলে আরেকজন শেখাবে, নাহলে দুজনেই “দুজনেই শিখবো”। যে শিখবে তার credit কাটবে, শেখালে কাটবে না। " +
        (learnLocked ? "Session শুরু হয়ে গেছে, তাই এই বাছাই আর বদলানো যাবে না — বন্ধ করে নতুন session-এ আবার বাছা যাবে।" : "Session শুরু করলে এই বাছাই আর বদলানো যাবে না।") +
        " ২০ মিনিট কথা = ১ credit।"
      : "Both sides choose separately — but the same choice (both “I learn” or both “I teach”) is not allowed; if one learns the other teaches, or both choose “We both learn”. Whoever learns pays; teaching is free. " +
        (learnLocked ? "The session has started, so this choice is locked — turn it off to choose again in a new session." : "Once the session starts, this choice cannot be changed.") +
        " 20 minutes of talking = 1 credit.") + "</p>" +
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
/* কে শিখবে বাছা: আমি শিখবো/দুজনেই/আমি শেখাবো — একটা বাছলেই
   অন্যদিক ঠিক হয়ে যায়, দুজনেই একই দিকে হতে পারে না।
   Session শুরু হলে বাছাই lock, আর বদলানো যাবে না। */
function setChatLearn(username, mode) {
  var meta = chatMetaFor(username);
  if (meta.status !== "idle") {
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
/* Session-এর credit কাটা, যে শিখবে তার থেকে।
   আমি শিখলে আমার, আমি শেখালে ওর, দুজনেই শিখলে দুজনেরই —
   শেখালে নিজের credit কাটে না, সেটা ledger-এও লেখা থাকে। */
function payChatSession(username, meta, credits, whyBn, whyEn) {
  var partner = memberByUsername(username);
  if (meta.learn === "me" || meta.learn === "both") {
    state.me.credits = Math.max(0, roundCredit(state.me.credits - credits));
    chatLedger(username, -credits,
      whyBn + (meta.learn === "both" ? " · দুজনেই শিখছি, দুজনেরই কেটেছে" : " · আমি শিখছি, ও শেখাচ্ছে"),
      whyEn + (meta.learn === "both" ? " · both learning, both paid" : " · I learn, partner teaches"));
  } else {
    chatLedger(username, 0,
      whyBn + " · আমি শেখাচ্ছি, ও শিখছে — ওর " + bnNum(credits) + " credit কেটেছে, আমার কাটেনি",
      whyEn + " · I teach, partner learns — partner paid " + credits + " credits, mine untouched");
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
  /* চলমান session আবার শুরু করা যাবে না — বাছাইও lock থাকবে। */
  if (meta.status === "running" || meta.status === "break") return;
  /* দুজনের বাছাই মিলতে হবে — একই বাছাই হলে session শুরু হবে না। */
  if (!meta.partnerLearn) meta.partnerLearn = "both";
  var pairOk = (meta.learn === "me" && meta.partnerLearn === "partner") ||
    (meta.learn === "partner" && meta.partnerLearn === "me") ||
    (meta.learn === "both" && meta.partnerLearn === "both");
  if (!pairOk) {
    toast(state.lang === "bn" ? "দুজনের বাছাই একই হয়ে গেছে — একজন শিখলে আরেকজন শেখাবে, নাহলে দুজনেই “দুজনেই শিখবো” বাছো"
      : "Both chose the same — if one learns the other must teach, or both choose “We both learn”");
    return;
  }
  if ((meta.learn === "me" || meta.learn === "both") && state.me.credits < 3) {
    toast(state.lang === "bn" ? "Credit কম — ওয়ালেট থেকে credit কেনো" : "Not enough credits — buy some in Wallet");
    showPage("wallet"); return;
  }
  /* ও শিখলে ওর credit লাগবে — credit না থাকলে ফ্রি session হবে না। */
  var partner = memberByUsername(username);
  if ((meta.learn === "partner" || meta.learn === "both") && partner && partner.sample && partner.credits < 3) {
    toast(state.lang === "bn" ? "ওর credit কম — ও শিখলে ওর ৩ credit লাগবে, অন্য কাউকে বাছো"
      : "Partner has too few credits — learning costs them 3, pick someone else");
    return;
  }
  // Session নেওয়ার সময়ই ৩ credit কাটে; extra ১ ঘণ্টা চাইলে Use credit-এ আবার ৩ কাটে
  payChatSession(username, meta, 3,
    extra ? "extra ১ ঘণ্টা session, Use credit" : "১ ঘণ্টা session নেওয়া",
    extra ? "extra 1-hour session, Use credit" : "1-hour session taken");
  meta.minsLeft = 60; meta.creditLeft = 3; meta.talked = 0; meta.premium = false; meta.status = "running";
  save(); saveProfileToCloud(state.me); renderAll(); ensureChatTimer();
  toast(state.lang === "bn"
    ? (meta.learn === "partner" ? "Session শুরু — তুমি শেখাচ্ছো, ওর ৩ credit কেটেছে, তোমার কাটেনি। কে শিখবে আর বদলানো যাবে না"
      : meta.learn === "both" ? "Session শুরু — দুজনেই শিখছো, দুজনেরই ৩ credit কেটেছে। কে শিখবে আর বদলানো যাবে না"
      : "Session শুরু — তুমি শিখছো, তোমার ৩ credit কেটেছে। কে শিখবে আর বদলানো যাবে না")
    : (meta.learn === "partner" ? "Session started — you teach, partner paid 3 credits, yours untouched. Who learns is now locked"
      : meta.learn === "both" ? "Session started — both learning, 3 credits from both sides. Who learns is now locked"
      : "Session started — you learn, your 3 credits deducted. Who learns is now locked"));
}
/* বিরতি: credit কাটে না, বাকি বেঁচে থাকে। */
function chatBreak(username) { chatMetaFor(username).status = "break"; save(); renderChat(); }
/* বিরতির পর আবার কথা শুরু। */
function chatResume(username) { chatMetaFor(username).status = "running"; save(); renderChat(); ensureChatTimer(); }
/* যেকোনো সময় chat বন্ধ করা যায় — বন্ধ হলেই lock খোলে,
   নতুন session-এ কে শিখবে আবার বাছা যায়। */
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

