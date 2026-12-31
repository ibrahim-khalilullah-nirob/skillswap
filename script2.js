/* ============================================================
   SkillSwap — দ্বিতীয় অংশ: cloud, page, swap, wallet
   ------------------------------------------------------------
   এখানকার বড় নিয়মগুলো দলের সিদ্ধান্ত:
   - Match/accept-এ credit কাটে না, chat শুরু হলেই কাটে
   - যে শিখবে সে দেয়, যে শেখাবে তার কাটে না,
     দুজনেই শিখলে দুজনেরই কাটে
   - rating গোপন, শুধু গড় দেখা যায়
   - Student-দের credit-এ ২০% ছাড়
   ============================================================ */
/* ---------- Firestore-এ save/load (ব্যর্থ হলে চুপচাপ local) ---------- */
function saveProfileToCloud(me) {
  if (!db || !me || me.demo) return; // demo profile শুধু এই device-এ, cloud-এ নয়
  var data = Object.assign({}, me);
  // ছোট করা ছবি (256px JPEG) cloud-এ যাবে, সবাই দেখতে পাবে;
  // কোনোভাবে অতিরিক্ত বড় হলে শুধু ছবিটা বাদ, বাকি profile save আটকাবে না
  if (!data.photo || String(data.photo).length > 700000) delete data.photo;
  db.collection("profiles").doc(me.username).set(data).catch(function () {});
}
/* Post cloud-এ save করা। */
function savePostToCloud(post) {
  if (!db) return;
  db.collection("posts").doc(post.id).set(post).catch(function () {});
}
/* Swap/আগ্রহ/chat cloud-এ save করা। */
function saveSwapToCloud(swap) {
  if (!db) return;
  db.collection("swaps").doc(swap.id).set(swap).catch(function () {});
}
/* আগ্রহও swaps-এই থাকে, type দিয়ে আলাদা করা। */
function saveInterestToCloud(it) { saveSwapToCloud(it); } // rules-এ swaps collection খোলা, তাই আগ্রহও ওখানেই type:"interest"
/* Firebase free limit বাঁচাতে: ২ মিনিটের আগে আবার cloud পড়া নয়,
   tab লুকানো থাকলে refresh বন্ধ, শেষ data cache-এ থাকে।
   Limit শেষ/ইন্টারনেট না থাকলে cache + local data দিয়েই app চলবে। */
var CLOUD_CACHE_KEY = "skillswap_cloud_cache";
var CLOUD_MIN_GAP = 120000; // ২ মিনিট
/* Internet/limit সমস্যায় শেষ cache থেকে data দেখানো। */
function restoreCloudCache() {
  try {
    var c = JSON.parse(localStorage.getItem(CLOUD_CACHE_KEY) || "null");
    if (!c) return;
    if (!state.remoteProfiles.length && c.profiles) state.remoteProfiles = c.profiles;
    if (!state.remotePosts.length && c.posts) state.remotePosts = c.posts;
    if (!state.remoteInterests.length && c.interests) state.remoteInterests = c.interests;
    if (!(state.remoteRatings || []).length && c.ratings) state.remoteRatings = c.ratings;
    state._cloudAt = c.at || 0;
  } catch (e) {}
}
/* Cloud-এর data cache-এ রাখা, বারবার পড়া কমাতে। */
function saveCloudCache() {
  try {
    localStorage.setItem(CLOUD_CACHE_KEY, JSON.stringify({
      at: Date.now(), profiles: state.remoteProfiles, posts: state.remotePosts,
      interests: state.remoteInterests, ratings: state.remoteRatings || []
    }));
  } catch (e) { /* cache বড় হলে বাদ, app চলবে */ }
}
/* Cloud থেকে profile/post/আগ্রহ আনা, ২ মিনিটের আগে আবার নয়। */
function loadFromCloud(force) {
  if (!db) { restoreCloudCache(); return; }
  if (document.hidden && !force) return; // tab লুকানো থাকলে refresh নয়
  var now = Date.now();
  if (!force && state._cloudAt && now - state._cloudAt < CLOUD_MIN_GAP) return; // cache-এর data-ই চলবে
  if (state._cloudLoading) return;
  state._cloudLoading = true; state._cloudAt = now;
  var done = 0, profilesOk = false;
  function finish() {
    if (++done < 3) return;
    state._cloudLoading = false;
    if (profilesOk) saveCloudCache(); // সফল হলেই cache হালনাগাদ
    else state._cloudAt = Date.now() - CLOUD_MIN_GAP + 15000; // ব্যর্থ হলে ১৫ সেকেন্ড পর আবার চেষ্টা, খালি cache দিয়ে ভালো data মোছা নয়
  }
  // Firestore-এর সব profile আনা হয়, যাতে members পর্দায় সব account দেখা যায়।
  db.collection("profiles").limit(500).get().then(function (snap) {
    profilesOk = true;
    var seen = {};
    state.remoteProfiles = snap.docs.map(function (d) { var p = d.data(); p.id = "r-" + p.username; p.photo = p.photo || ""; if (!Array.isArray(p.skills)) p.skills = []; delete p.passHash; return p; })
      .filter(function (p) { if (!p.username || seen[p.username]) return false; seen[p.username] = true; return true; });
    /* নিজের cloud copy-তে পুরনো balance থাকলে সেটা পর্দায় আসবে না:
       একটাই balance (myBalance) সব জায়গায়, cloud-কেও ওটাই লিখে মেলানো হয়।
       অন্য device-এ পরে বদলে থাকলে (সময় নতুন) তবেই cloud-এরটা নেওয়া হয়। */
    if (state.me && !state.me.demo) {
      var ownCloud = state.remoteProfiles.filter(function (p) { return p.username === state.me.username; })[0];
      if (ownCloud && ownCloud.credits != null &&
          (ownCloud.creditsUpdatedAt || 0) > (state.me.creditsUpdatedAt || 0) &&
          roundCredit(Number(ownCloud.credits) || 0) !== myBalance()) {
        state.me.credits = roundCredit(Number(ownCloud.credits) || 0);
        state.me.creditsUpdatedAt = ownCloud.creditsUpdatedAt;
        save();
      } else if (ownCloud && roundCredit(Number(ownCloud.credits) || 0) !== myBalance()) {
        ownCloud.credits = myBalance();
        saveProfileToCloud(state.me);
      }
    }
    if (state.me) renderAll();
  }).catch(function () { restoreCloudCache(); if (state.me) renderAll(); }).then(finish, finish);
  db.collection("posts").orderBy("time", "desc").limit(50).get().then(function (snap) {
    state.remotePosts = snap.docs.map(function (d) { return d.data(); });
    if (state.me) renderFeed();
  }).catch(function () { restoreCloudCache(); if (state.me) renderFeed(); }).then(finish, finish);
  db.collection("swaps").limit(100).get().then(function (snap) {
    var docs = snap.docs.map(function (d) { return d.data(); });
    state.remoteInterests = docs.filter(function (x) { return x.type === "interest"; });
    state.remoteRatings = docs.filter(function (x) { return x.type === "rating"; });
    applyAcceptedInterests(); // accept আগে বসলে chat-এর দরজা ঠিকমতো খোলে
    mergeRemoteChats(docs);
    if (typeof mergeRemoteChatSessions === "function") mergeRemoteChatSessions(docs);
    if (typeof applyChatPayments === "function") applyChatPayments(docs);
    if (state.me) renderAll(); // rating/ranking/profile সব হালনাগাদ
  }).catch(function () { restoreCloudCache(); if (state.me) renderAll(); }).then(finish, finish);
}

/* ---------- আগ্রহের notification দ্রুত পৌঁছানো ----------
   নিয়ম: interest পাঠালে ৩০ সেকেন্ড–১ মিনিটের ভিতরে অন্যের কাছে
   notification যাবে। তাই পুরো data বারবার না পড়ে শুধু আমার কাছে
   আসা আর আমার পাঠানো interest-এর উপর real-time listener থাকে —
   নতুন interest এলেই সঙ্গে সঙ্গে (কয়েক সেকেন্ডে) bell badge আর
   notification পর্দা হালনাগাদ হয়। Quota বাঁচে, কারণ listener শুধু
   বদলানো document-টাই পড়ে; profile/post/chat-এর বড় refresh
   আগের মতোই ২ মিনিটে একবার। Listener কোনো কারণে না চললে
   ৪৫ সেকেন্ডে একবার শুধু নিজের interest দুটো ছোট query দিয়ে আনা হয়। */
function mergeMyInterests(docs, isFirst) {
  if (!state.me) return;
  var mine = docs.filter(function (x) { return x && x.type === "interest" && x.id; });
  var byId = {};
  state.remoteInterests.forEach(function (x) { if (x && x.id) byId[x.id] = x; });
  var changed = false, fresh = [];
  mine.forEach(function (x) {
    if (!byId[x.id] || JSON.stringify(byId[x.id]) !== JSON.stringify(x)) changed = true;
    if (!isFirst && x.toUsername === state.me.username && x.status === "pending" &&
        !(state._knownInterestIds || {})[x.id]) fresh.push(x);
    byId[x.id] = x;
    if (!state._knownInterestIds) state._knownInterestIds = {};
    state._knownInterestIds[x.id] = true;
  });
  if (!changed && !fresh.length) return;
  state.remoteInterests = Object.keys(byId).map(function (k) { return byId[k]; });
  applyAcceptedInterests(); // ওপাশ accept করলেও সঙ্গে সঙ্গে খবর আসে
  renderAll(); // bell badge + notification পর্দা তখনই হালনাগাদ
  if (fresh.length) toast(state.lang === "bn"
    ? "🔔 নতুন আগ্রহ এসেছে — নোটিফিকেশন দেখো"
    : "🔔 New interest — check Notifications");
}
/* শুধু নিজের interest আনা (listener না চললে ৪৫ সেকেন্ডের fallback)। */
function fetchMyInterests() {
  if (!db || !state.me || state.me.demo || document.hidden) return;
  if (Date.now() - (state._interestFetchAt || 0) < 20000) return; // quota বাঁচাতে ২০ সেকেন্ডে একবারের বেশি নয়
  state._interestFetchAt = Date.now();
  var me = state.me.username;
  ["toUsername", "fromUsername"].forEach(function (field) {
    db.collection("swaps").where(field, "==", me).get().then(function (snap) {
      if (state.me && state.me.username === me)
        mergeMyInterests(snap.docs.map(function (d) { return d.data(); }), false);
    }).catch(function () {});
  });
}
/* আমার interest-এর listener চালু করা; account বদলালে আগেরটা বন্ধ। */
function watchMyInterests() {
  if (!db || !state.me || state.me.demo) { stopWatchMyInterests(); return; }
  if (state._interestWatchUser === state.me.username) return;
  stopWatchMyInterests();
  var me = state.me.username;
  state._interestWatchUser = me;
  state._knownInterestIds = {};
  allInterests().forEach(function (x) { state._knownInterestIds[x.id] = true; });
  var first = { toUsername: true, fromUsername: true };
  try {
    state._interestUnsubs = ["toUsername", "fromUsername"].map(function (field) {
      return db.collection("swaps").where(field, "==", me).onSnapshot(function (snap) {
        if (!state.me || state.me.username !== me) return;
        mergeMyInterests(snap.docs.map(function (d) { return d.data(); }), first[field]);
        first[field] = false;
      }, function () {
        // Listener বন্ধ হলে ৪৫ সেকেন্ডে একবার ছোট query — তবু ১ মিনিটের ভিতরে খবর যাবে
        if (!state._interestPollTimer)
          state._interestPollTimer = setInterval(fetchMyInterests, 45000);
      });
    });
  } catch (e) {
    if (!state._interestPollTimer)
      state._interestPollTimer = setInterval(fetchMyInterests, 45000);
  }
}
/* Logout / account বদলালে listener আর fallback দুটোই বন্ধ। */
function stopWatchMyInterests() {
  (state._interestUnsubs || []).forEach(function (u) { try { u(); } catch (e) {} });
  state._interestUnsubs = [];
  if (state._interestPollTimer) { clearInterval(state._interestPollTimer); state._interestPollTimer = null; }
  state._interestWatchUser = "";
}

/* ---------- Active status: আমি app-এ আছি তা জানানো ----------
   Quota বাঁচাতে প্রতি ২ মিনিটে মাত্র একটা ছোট write (শুধু lastSeen),
   tab লুকানো থাকলে লেখা হয় না — ৫ মিনিট পার হলেই Active নাই দেখাবে।
   Guest/নমুনা profile cloud-এ যায় না। */
function pingPresence() {
  if (!db || !state.me || state.me.demo || document.hidden) return;
  state.me.lastSeen = Date.now(); state.me.presenceOff = false;
  db.collection("profiles").doc(state.me.username)
    .set({ lastSeen: state.me.lastSeen, presenceOff: false }, { merge: true }).catch(function () {});
}
/* Logout-এর সময় সঙ্গে সঙ্গে সক্রিয় নাই; lastSeen থাকে যাতে
   "এত মিনিট আগে সক্রিয় ছিল" হিসাবটা ঠিক থাকে। */
function markOffline() {
  if (!db || !state.me || state.me.demo) return;
  db.collection("profiles").doc(state.me.username)
    .set({ lastSeen: Date.now(), presenceOff: true }, { merge: true }).catch(function () {});
}
document.addEventListener("visibilitychange", function () {
  if (!document.hidden && state.me) { pingPresence(); watchMyInterests(); fetchMyInterests(); if (typeof watchMyChats === "function") watchMyChats(); if (typeof fetchMyChats === "function") fetchMyChats(); renderAll(); }
});
/* একই laptop-এর অন্য tab/window-এ balance বদলালে এই tab-এও সঙ্গে সঙ্গে
   একই সংখ্যা — দুই tab-এ দুই রকম balance দেখাবে না। */
window.addEventListener("storage", function (e) {
  if (e.key !== "skillswap_v1" || !e.newValue || !state.me || state.me.demo) return;
  try {
    var d = JSON.parse(e.newValue);
    if (!d.me || d.me.username !== state.me.username) return;
    state.me.credits = roundCredit(Number(d.me.credits) || 0);
    state.me.creditsUpdatedAt = d.me.creditsUpdatedAt || state.me.creditsUpdatedAt;
    if (d.ledger) state.ledger = d.ledger;
    renderAll();
  } catch (err) {}
});
/* Balance-এর সব জায়গা একসঙ্গে হালনাগাদ: উপরের pill আর chat-এর "আমার জমা"।
   বাকি পর্দা (dashboard/profile/wallet) renderAll-এ একই myBalance() পড়ে। */
function syncBalanceUI() {
  if (!state.me) return;
  var pill = $("creditPill");
  if (pill) pill.innerHTML = '<span class="mini-coin">' + bnNum(myBalance()) + '</span><span class="cc-word">' + t("creditsWord") + "</span>";
  var chatBal = $("chatBalance");
  if (chatBal) chatBal.textContent = bnNum(myBalance());
}

/* ---------- App-এ ঢোকা ও page বদলানো ---------- */
function enterApp() {
  showScreen("app");
  state.history = ["dashboard"]; state.histIdx = 0;
  showPage("dashboard", true);
  loadFromCloud();
  watchMyInterests(); // interest-এর notification কয়েক সেকেন্ডেই আসবে
  if (typeof watchMyChats === "function") watchMyChats(); // chat message-ও সাথে সাথে, refresh নয়
  pingPresence(); // ঢুকলেই আমি সক্রিয়
  if (!state.pollTimer) state.pollTimer = setInterval(function () { loadFromCloud(); pingPresence(); }, 120000) // ২ মিনিটে একবার;
}
/* এক page থেকে আরেক page-এ যাওয়া, পেছনে ফেরার ইতিহাসসহ। */
function showPage(page, skipHistory) {
  state.page = page;
  ["dashboard", "ranking", "feed", "post", "community", "members", "notifications", "sessions", "chat", "wallet", "profile"].forEach(function (p) {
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
/* আগের page-এ ফেরা। */
function goBack() { if (state.histIdx > 0) { state.histIdx--; showPage(state.history[state.histIdx], true); } }
/* পরের page-এ যাওয়া। */
function goForward() { if (state.histIdx < state.history.length - 1) { state.histIdx++; showPage(state.history[state.histIdx], true); } }
/* তিন-ডট menu খোলা/বন্ধ। */
function toggleMenu(ev) { ev.stopPropagation(); $("dotMenu").classList.toggle("hidden"); }
document.addEventListener("click", function () { var m = $("dotMenu"); if (m) m.classList.add("hidden"); });
/* সব page নতুন data দিয়ে আবার সাজানো। */
function renderAll() {
  if (!state.me) return;
  syncBalanceUI();
  $("loggedBadge").textContent = t("loggedIn") + " " + state.me.name + " (@" + state.me.username + ")";
  renderDashboard(); renderRanking(); renderFeed(); renderCommunity();
  renderMembers(); renderNotifications(); renderSessions(); renderChat(); renderWallet(); renderMyProfile();
}

/* ---------- সদস্যের card/সারি ---------- */
function memberMeta(m) {
  if (m.type === "general") return esc(profLabel(m.profession)) + (m.district ? " · " + esc(districtLabel(m.district)) : "");
  return esc(othersLabel(m.inst)) + (m.dept ? " · " + esc(othersLabel(m.dept)) : "") + (m.batch ? " · " + bnNum(m.batch) : "");
}
/* সদস্যের এক সারি card বানানো। */
function memberRow(m, rank) {
  var sampleBadge = m.sample ? ' <span class="badge sample">' + (state.lang === "bn" ? "নমুনা" : "Sample") + "</span>" : "";
  var typeBadge = ' <span class="badge">' + (m.type === "general" ? (state.lang === "bn" ? "সাধারণ" : "General") : (state.lang === "bn" ? "শিক্ষার্থী" : "Student")) + "</span>";
  var youBadge = state.me && m.username === state.me.username ? ' <span class="badge sample">' + (state.lang === "bn" ? "তুমি" : "You") + "</span>" : "";
  return '<div class="row-card">' +
    (rank ? '<div class="rank-num">#' + bnNum(rank) + "</div>" : "") +
    avatarHtml(m) +
    '<div class="grow"><div class="name-line">' + esc(m.name) + ' <span class="username">@' + esc(m.username) + "</span>" + sampleBadge + typeBadge + youBadge + "</div>" +
    '<div class="muted">' + memberMeta(m) + " · " + presenceLabel(m) + "</div>" +
    '<div class="chips">' + (m.skills || []).map(function (s) { return '<span class="chip soft">' + esc(skillLabel(s)) + "</span>"; }).join("") + "</div></div>" +
    '<div style="text-align:right"><div class="stars">' + ratingLabel(m) + '</div>' +
    '<div class="muted">' + (state.lang === "bn" ? "গড় রেটিং" : "Avg rating") + "</div>" +
    '<button class="ghost-btn" onclick="openProfile(\'' + m.id + '\')">' + (state.lang === "bn" ? "প্রোফাইল" : "Profile") + "</button>" +
    (state.me && m.username !== state.me.username ? interestButton(m, null) : "") + "</div></div>";
}

/* ---------- Search: নাম / @username / skill ----------
   Profile তৈরি হলেই search-এ আসবে: নিজেরটা সঙ্গে সঙ্গে (allMembers-এ আমি আছি),
   অন্য phone-এর নতুন profile cloud থেকে আসে। Skill বাংলা বা English —
   যেভাবেই লেখা হোক, দুই ভাষাতেই মিলবে (যেমন: ফটোগ্রাফি = Photography)। */
/* Search-এর লেখা পরিষ্কার করা: সামনের @ বাদ, ছোট হাতের, বাড়তি ফাঁক বাদ। */
function searchQuery(id) {
  return ($(id).value || "").trim().toLowerCase().replace(/^@/, "").replace(/\s+/g, " ");
}
/* একটা skill-এর সব নাম একসঙ্গে: যেমন লেখা আছে + বাংলা + English। */
function skillSearchText(skill) {
  var parts = [skill];
  SKILLS.forEach(function (s) {
    if (s.name === skill || s.bn === skill) parts.push(s.name, s.bn);
  });
  SKILL_DICT.forEach(function (pair) {
    if (pair[0] === skill || pair[1].toLowerCase() === String(skill).toLowerCase()) parts.push(pair[0], pair[1]);
  });
  return parts.join(" ").toLowerCase();
}
/* সদস্য search-এর লেখার সঙ্গে মেলে কিনা: নাম, @username, skill — তিনটাই। */
function memberMatches(m, q) {
  if (!q) return true;
  var hay = [m.name, m.username].concat((m.skills || []).map(skillSearchText)).join(" ").toLowerCase();
  return hay.indexOf(q) !== -1;
}
/* নতুন profile অন্য phone-এ তৈরি হলে cache-এর জন্য দেরি হতে পারে।
   পুরো @username লিখলে cloud থেকে শুধু ওই একটা profile এনে search-এ বসানো হয়
   (একবারে একটা read, লেখা থামার পর — quota বাঁচাতে)। */
var _usernameFetchAt = {};
function fetchProfileByUsername(q) {
  if (!db || !/^[a-z0-9._]{3,}$/.test(q)) return;
  if (allMembers().some(function (m) { return m.username === q; })) return;
  if (_usernameFetchAt[q] && Date.now() - _usernameFetchAt[q] < 60000) return;
  _usernameFetchAt[q] = Date.now();
  clearTimeout(fetchProfileByUsername._t);
  fetchProfileByUsername._t = setTimeout(function () {
    db.collection("profiles").doc(q).get().then(function (doc) {
      if (!doc.exists) return;
      var p = doc.data(); p.id = "r-" + p.username; p.photo = p.photo || ""; delete p.passHash;
      state.remoteProfiles = state.remoteProfiles.filter(function (x) { return x.username !== p.username; }).concat([p]);
      renderDashSearch(); renderRanking(); renderMembers();
    }).catch(function () {});
  }, 600);
}

/* ---------- Dashboard ---------- */
function renderDashSearch() {
  var q = searchQuery("dashSearch");
  var box = $("dashSearchResults");
  if (!q) { box.innerHTML = ""; return; }
  fetchProfileByUsername(q);
  var all = ranked(allMembers());
  var hits = all.filter(function (m) { return memberMatches(m, q); });
  box.innerHTML = hits.length
    ? hits.map(function (m) { return memberRow(m, all.indexOf(m) + 1); }).join("")
    : '<p class="muted">' + (state.lang === "bn" ? "কাউকে পাওয়া গেল না।" : "No one found.") + "</p>";
}
/* Dashboard: বৃত্ত, সংখ্যা, সেরা সদস্য — আসল data দিয়ে। */
function renderDashboard() {
  if (!state.me) return;
  var me = memberByUsername(state.me.username) || state.me;
  $("dashMe").innerHTML =
    '<div class="card"><div class="post-head">' + avatarHtml(me) +
    '<div><div class="name-line">' + esc(me.name) + ' <span class="username">@' + esc(me.username) + "</span></div>" +
    '<div class="muted">' + memberMeta(me) + "</div></div></div>" +
    '<div class="stat-row">' +
    '<div class="stat"><b>' + bnNum(myBalance()) + "</b>" + (state.lang === "bn" ? "Credit" : "Credits") + "</div>" +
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
  $("dashSearch").placeholder = state.lang === "bn" ? "নাম / @ইউজারনেম / স্কিল দিয়ে খুঁজো" : "Search by name / @username / skill";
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
/* Ranking তালিকা সাজানো। */
function renderRanking() {
  var q = searchQuery("rankSearch");
  if (q) fetchProfileByUsername(q);
  var list = ranked(allMembers());
  var withRank = list.map(function (m, i) { return { m: m, rank: i + 1 }; });
  var filtered = withRank.filter(function (x) {
    if (state.starFilter && bandOf(x.m.rating) !== state.starFilter) return false;
    if (q && !memberMatches(x.m, q)) return false;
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
/* Post-এর ধরন ভাষা অনুযায়ী: swap চাই/শিখতে চাই/শেখাতে চাই। */
function postTypeLabel(type) {
  var map = { swap: ["বিনিময় চাই", "Want to swap"], learn: ["শিখতে চাই", "Want to learn"], teach: ["শেখাতে চাই", "Want to teach"] };
  return map[type] ? map[type][state.lang === "bn" ? 0 : 1] : type;
}
/* তারিখ-সময় ভাষা অনুযায়ী: বাংলায় AM/PM নয়, ২৪ ঘণ্টার হিসাব। */
function formatDateTime(time, short) {
  var opts = short
    ? { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }
    : { day: "numeric", month: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit" };
  if (state.lang === "bn") opts.hour12 = false;
  return new Date(time).toLocaleString(state.lang === "bn" ? "bn-BD" : "en-GB", opts);
}
/* একটা post-এর card বানানো। */
function postCard(p) {
  var author = memberById(p.authorId) || memberByUsername(p.authorUsername) || { name: p.authorName || "?", username: p.authorUsername || "", skills: [], photo: "" };
  var sampleBadge = p.sample ? ' <span class="badge sample">' + (state.lang === "bn" ? "নমুনা" : "Sample") + "</span>" : "";
  var when = formatDateTime(p.time, true);
  return '<article class="card"><div class="post-head">' + avatarHtml(author) +
    '<div><div class="name-line">' + esc(author.name) + ' <span class="username">@' + esc(author.username) + "</span>" + sampleBadge + "</div>" +
    '<div class="muted">' + memberMeta(author) + " · " + when + "</div></div>" +
    '<span class="badge post-type">' + postTypeLabel(p.type) + "</span></div>" +
    '<p><span class="chip soft">' + esc(skillLabel(p.skill)) + "</span>" +
    (author.skills || []).map(function (sk) { return ' <span class="chip soft">' + esc(skillLabel(sk)) + "</span>"; }).join("") + "</p>" +
    '<p><b>' + (state.lang === "bn" ? "পুরো বিস্তারিত: " : "Full details: ") + "</b>" + esc(state.lang === "en" && p.textEn ? p.textEn : p.text) + "</p>" +
    '<p class="hint">' + (p.type === "teach"
      ? (state.lang === "bn" ? "পোস্ট অনুযায়ী নিজে থেকে: ও শেখাবে, তুমি শিখবে — বেছে নাও লাগবে না।" : "Automatic from the post: they teach, you learn — no selecting needed.")
      : p.type === "learn"
      ? (state.lang === "bn" ? "পোস্ট অনুযায়ী নিজে থেকে: ও শিখবে, তুমি শেখাবে — বেছে নাও লাগবে না।" : "Automatic from the post: they learn, you teach — no selecting needed.")
      : (state.lang === "bn" ? "পোস্ট অনুযায়ী নিজে থেকে: দুজনেই বিনিময় করে শিখবে/শেখাবে — বেছে নাও লাগবে না।" : "Automatic from the post: both exchange, learning and teaching — no selecting needed.")) +
    "<br>" + (state.lang === "bn"
      ? "নিচে নামো করে সব বিস্তারিত দেখে পছন্দের পোস্ট বেছে নাও করে আগ্রহী পাঠাও। আগ্রহ-এর সঙ্গে এই বিস্তারিত যাবে; ও বুঝে গ্রহণ করলে সরাসরি চ্যাট বাক্স। ম্যাচ/গ্রহণ-এ ক্রেডিট কাটবে না, চ্যাট সেশন শুরু হলেই ঘণ্টা হিসেবে যে শিখবে তার ৩, শেখাবে সে ১.৫, প্ল্যাটফর্ম ১.৫।"
      : "Scroll, read the full details, select the post you like and send interest. These details go with the interest; if they understand and accept, the chat box opens directly. Match/accept deducts nothing; at chat start the learner pays 3 per hour, teacher earns 1.5, platform 1.5.") + "</p>" +
    (author.id && author.username !== state.me.username
      ? '<div class="btn-row"><button class="ghost-btn" onclick="openProfile(\'' + author.id + '\')">' + (state.lang === "bn" ? "প্রোফাইল দেখো" : "View profile") + "</button>" +
        interestButton(author, p) + "</div>" : "") +
    "</article>";
}
/* Feed-এ সব post দেখানো। */
function renderFeed() {
  if (!state.me) return;
  $("feedAvatar").innerHTML = avatarHtml(state.me);
  $("feedList").innerHTML = allPosts().map(postCard).join("");
}
/* Feed নতুন করে আনা, নতুন post উপরে। */
function refreshFeed() {
  loadFromCloud(true);
  renderFeed();
  toast(state.lang === "bn" ? "ফিড রিফ্রেশ হয়েছে — শেষ পোস্ট সবার উপরে" : "Feed refreshed — newest post on top");
}
/* নিজের post দেওয়া, cloud-এও save হয়। */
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
/* একটা community খুলে সদস্য আর post দেখানো। */
function openCommunity(skill) {
  var meta = skillMeta(skill);
  var members = ranked(allMembers().filter(function (m) { return m.skills.indexOf(skill) !== -1; }));
  var posts = allPosts().filter(function (p) { return p.skill === skill || p.community === skill; });
  var box = $("communityDetail");
  box.classList.remove("hidden");
  box.innerHTML =
    '<div class="card">' + coverHtml(meta, ";border-radius:12px") +
    "<h3>" + esc(skillLabel(skill)) + (state.lang === "bn" ? " কমিউনিটি</h3>" : " Community</h3>") +
    '<p class="hint">' + (state.lang === "bn"
      ? "কমিউনিটি থেকে সদস্যের প্রোফাইল দেখে detailsসহ আগ্রহ পাঠানো যাবে, আবার পোস্ট দেখেও আগ্রহ পাঠানো যাবে।"
      : "From the community, send interest with full details from a member profile or from a post.") + "</p>" +
    '<button class="primary-btn" onclick="postInCommunity(\'' + skill + '\')">' +
    (state.lang === "bn" ? "এই কমিউনিটিতে পোস্ট করো" : "Post in this community") + "</button></div>" +
    "<h3>" + (state.lang === "bn" ? "সদস্য" : "Members") + "</h3>" +
    (members.length ? members.map(function (m, i) { return memberRow(m, i + 1); }).join("") : '<p class="muted">—</p>') +
    "<h3>" + (state.lang === "bn" ? "পোস্ট" : "Post") + "</h3>" +
    (posts.length ? posts.map(postCard).join("") : '<p class="muted">' + (state.lang === "bn" ? "এখনো পোস্ট নেই।" : "No posts yet.") + "</p>");
  box.scrollIntoView({ behavior: "smooth" });
}
/* Community-র ভিতরে post, Feed-এও যাবে। */
function postInCommunity(skill) {
  state.postCommunity = skill;
  $("postSkill").value = skill;
  var hint = $("postCommunityHint");
  hint.classList.remove("hidden");
  hint.textContent = (state.lang === "bn" ? "পোস্ট-টা " : "This post will go to the ") + skillLabel(skill) +
    (state.lang === "bn" ? " কমিউনিটি আর ফিড — দুই জায়গাতেই যাবে।" : " community and the Feed.");
  showPage("post");
}

/* ---------- সদস্য / Match / Swap ---------- */
function renderMembers() {
  var q = searchQuery("memberSearch");
  if (q) fetchProfileByUsername(q);
  // Cloud profile এখনো না এলে (quota/ইন্টারনেট) আবার আনার চেষ্টা,
  // তবে ২০ সেকেন্ডে একবারের বেশি নয় — quota বাঁচাতে।
  if (db && !state.remoteProfiles.length && !state._cloudLoading &&
      Date.now() - (state._membersFetchAt || 0) > 20000) {
    state._membersFetchAt = Date.now();
    loadFromCloud(true);
  }
  // Members পর্দায় সব account: Firestore-এর সবাই + আমি + নমুনা।
  var all = ranked(allMembers());
  var list = q ? all.filter(function (m) { return memberMatches(m, q); }) : all;
  var realCount = all.filter(function (m) { return !m.sample && !m.demo; }).length;
  var countEl = $("memberCount");
  if (countEl) countEl.textContent = state.lang === "bn"
    ? "মোট " + bnNum(all.length) + " জন সদস্য (আসল account " + bnNum(realCount) + " জন, নমুনা " + bnNum(all.length - realCount) + " জন)"
    : all.length + " members in total (" + realCount + " real accounts, " + (all.length - realCount) + " sample)";
  $("memberList").innerHTML = list.length
    ? list.map(function (m) { return memberRow(m); }).join("")
    : '<p class="muted">' + (state.lang === "bn" ? "কাউকে পাওয়া যায়নি।" : "No member found.") + "</p>";
}
/* দুই দিকের match খোঁজা: আমি যা চাই সে পারে, সে যা চায় আমি পারি। */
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
    (twoWay ? (state.lang === "bn" ? " — দুই দিকের বিনিময় হতে পারে!" : " — a two-way swap is possible!") : "") + "</div>" +
    matches.map(function (m) { return memberRow(m); }).join("");
}
/* সরাসরি match: তখনই credit কাটে না — chat শুরু হলেই যে শিখবে তার কাটবে। */
function requestSwap(partnerId) {
  var partner = memberById(partnerId);
  if (!partner || partner.id === state.me.id) return;
  var session = {
    id: "swap-" + Date.now(), partnerId: partner.id, partnerName: partner.name,
    partnerUsername: partner.username, skill: partner.skills[0] || "", cost: 3, postType: "",
    status: "active", time: Date.now(), rated: 0
  };
  state.sessions.unshift(session);
  if (typeof presetChatFromPost === "function") presetChatFromPost(partner.username, "", false);
  save(); saveSwapToCloud(session);
  closeProfile(); showPage("sessions");
  toast(state.lang === "bn"
    ? "ম্যাচ হয়েছে! এখনো ক্রেডিট কাটেনি — চ্যাট শুরু করলেই যে শিখবে তার ৩ ক্রেডিট কাটবে"
    : "Matched! No credit deducted yet — when the chat starts, the learner pays 3 credits");
}


/* ---------- আগ্রহ / Notification / Accept ----------
   নিয়ম: Interested/match/accept — কোনোটাতেই credit কাটে না।
   Profile দেখে accept হলে chat খোলে; chat শুরু হলেই যে শিখবে তার কাটে।
   Post-এর ধরন দেখে কে শিখবে auto বসে, chat শুরুর আগে বদলানো যায়। */
/* আসা আর পাঠানো সব আগ্রহ একসঙ্গে। */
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
/* আমি আগেই আগ্রহ পাঠিয়েছি কিনা দেখা। */
function mySentInterest(toUsername, postId) {
  // শুধু pending আগ্রহ duplicate আটকায়; আগের swap শেষ হলে আবার আগ্রহ পাঠানো যায়
  if (!state.me) return null;
  return allInterests().filter(function (x) {
    return x.fromUsername === state.me.username && x.toUsername === toUsername &&
      (postId ? x.postId === postId : true) && x.status === "pending";
  })[0] || null;
}
/* কারো সঙ্গে চলতি session আছে কিনা। */
function activeSessionWith(username) {
  // একই মানুষের সর্বশেষ session-টাই আসল অবস্থা: সেটা শেষ (done) হলে
  // পুরনো duplicate active record থাকলেও আবার Interested দেওয়া যাবে
  var mine = state.sessions.filter(function (s) { return s.partnerUsername === username; })
    .sort(function (a, b) { return b.time - a.time; });
  if (!mine.length || mine[0].status !== "active") return null;
  return mine[0];
}
/* আগ্রহী button: পাঠালে অপেক্ষা, accept হলে swap সম্পূর্ণ। */
function interestButton(author, post, wide) {
  var bn = state.lang === "bn";
  var sent = mySentInterest(author.username, post ? post.id : "");
  var style = wide ? ' style="width:100%"' : "";
  if (!sent && activeSessionWith(author.username))
    return '<button class="ghost-btn" disabled' + style + '>' + (bn ? "✓ বিনিময় চলছে" : "✓ Swap in progress") + "</button>";
  if (sent)
    return '<button class="ghost-btn" disabled' + style + '>' + (bn ? "⏳ আগ্রহ পাঠানো হয়েছে" : "⏳ Interest sent") + "</button>";
  if (post) {
    return '<button class="primary-btn" onclick="sendInterest(\'' + author.id + '\',\'' + post.id + '\')"' + style + '>' +
      (bn ? "🙋 আগ্রহী" : "🙋 Interested") + "</button>";
  }
  /* Profile থেকে হলে আগে profile খুলবে — সেখানে select করে তারপর interest যাবে। */
  return '<button class="primary-btn" onclick="openProfile(\'' + author.id + '\')"' + style + '>' +
    (bn ? "🙋 আগ্রহী" : "🙋 Interested") + "</button>";
}
/* Profile থেকে Interested: পাঠানোর সময়ই select — আমি শিখতে চাই /
   আমি শেখাতে চাই / দুজনেই exchange — আর দুটো skill-এর ঘর:
   কোন skill শেখাবো, কোন skill শিখবো — দুটোই লিখে বা বেছে নেওয়া যাবে।
   তারপর interest যাবে। */
function chooseInterestMode(id, mode) {
  var prev = state._interestChoice && state._interestChoice.id === id ? state._interestChoice : {};
  var teachEl = $("interestTeachSkill"), learnEl = $("interestLearnSkill"), reasonEl = $("interestReason");
  state._interestChoice = { id: id, mode: mode,
    teachSkill: teachEl ? teachEl.value : prev.teachSkill || "",
    learnSkill: learnEl ? learnEl.value : prev.learnSkill || "",
    reason: reasonEl ? reasonEl.value : prev.reason || "" };
  openProfile(id);
}
function sendProfileInterest(id) {
  var bn = state.lang === "bn";
  var saved = state._interestChoice && state._interestChoice.id === id ? state._interestChoice : {};
  var choice = saved.mode || "";
  var teachSkill = ((($("interestTeachSkill") || {}).value || saved.teachSkill || "")).trim();
  var learnSkill = ((($("interestLearnSkill") || {}).value || saved.learnSkill || "")).trim();
  var reason = (($("interestReason") || {}).value || saved.reason || "").trim();
  if (!choice) {
    toast(bn ? "আগে বেছে নাও করো: আমি শিখতে চাই / আমি শেখাতে চাই / দুজনেই বিনিময়"
      : "Select first: I want to learn / I want to teach / We both exchange");
    return;
  }
  /* যেদিকে exchange, সেদিকের skill লাগবেই: শিখতে চাইলে শিখবো-র skill,
     শেখাতে চাইলে শেখাবো-র skill, দুজনেই exchange হলে দুটোই। */
  if ((choice === "me" && !learnSkill) || (choice === "partner" && !teachSkill) ||
      (choice === "both" && (!teachSkill || !learnSkill))) {
    toast(bn ? "কোন স্কিল শেখাবো আর কোন স্কিল শিখবো — লিখে বা বেছে নাও"
      : "Type or select which skill you will teach and which you will learn");
    return;
  }
  if (!reason) {
    toast(bn ? "কেন চাও — পুরো বিস্তারিত লিখে পাঠাও, যাতে ও বুঝে গ্রহণ করতে পারে"
      : "Write why — full details, so they can understand before accepting");
    return;
  }
  var skill = choice === "partner" ? teachSkill : learnSkill;
  sendInterest(id, "", choice, skill, reason, teachSkill, learnSkill);
}
/* দুটো skill এক লাইনে: কে শেখাবে, কে শিখবে — notification/session-এ দেখানোর জন্য।
   fromMe হলে আমি পাঠিয়েছি, না হলে ও পাঠিয়েছে। */
function skillPairText(teachSkill, learnSkill, fromMe) {
  var bn = state.lang === "bn";
  var parts = [];
  if (teachSkill) parts.push((fromMe ? (bn ? "আমি শেখাবো: " : "I will teach: ") : (bn ? "ও শেখাবে: " : "They will teach: ")) + skillLabel(teachSkill));
  if (learnSkill) parts.push((fromMe ? (bn ? "আমি শিখবো: " : "I will learn: ") : (bn ? "ও শিখবে: " : "They will learn: ")) + skillLabel(learnSkill));
  return parts.join(" · ");
}
/* আগ্রহ পাঠানো — credit কাটে না; accept-এর পর chat শুরু হলেই কাটবে।
   Post হলে choice post থেকেই auto, profile হলে পাঠানোর সময় select করা। */
function sendInterest(partnerId, postId, choice, skill, reason, teachSkill, learnSkill) {
  var partner = memberById(partnerId);
  if (!partner || !state.me || partner.username === state.me.username) return;
  var post = postId ? allPosts().filter(function (x) { return x.id === postId; })[0] : null;
  if (mySentInterest(partner.username, postId) || activeSessionWith(partner.username)) return;
  if (!post && choice !== "me" && choice !== "partner" && choice !== "both") {
    openProfile(partnerId); return; // profile থেকে select ছাড়া interest যাবে না
  }
  var autoChoice = post ? (post.type === "teach" ? "me" : post.type === "learn" ? "partner" : "both") : choice;
  var finalSkill = post ? post.skill : (skill || partner.skills[0] || "");
  /* দুটো skill-ই interest-এর সঙ্গে যাবে: কোনটা শেখাবো, কোনটা শিখবো।
     Post হলে post থেকেই auto — শেখাতে চাই post মানে আমি শিখবো, উল্টোটাও। */
  var finalTeach = post ? (post.type === "learn" || post.type === "swap" ? post.skill : "") : (teachSkill || "");
  var finalLearn = post ? (post.type === "teach" || post.type === "swap" ? post.skill : "") : (learnSkill || "");
  /* Interest-এর সঙ্গে পুরো details যাবে: কি কারণে, কি শেখাবে/শিখবে —
     ওপাশ বুঝে তারপর accept করবে। */
  var finalReason = post
    ? (post.type === "teach"
      ? "তোমার “শেখাতে চাই” পোস্ট দেখে আগ্রহী — " + finalSkill + " শিখতে চাই। পোস্ট: " + post.text
      : post.type === "learn"
      ? "তোমার “শিখতে চাই” পোস্ট দেখে আগ্রহী — " + finalSkill + " শেখাতে চাই। পোস্ট: " + post.text
      : "তোমার “বিনিময় চাই” পোস্ট দেখে আগ্রহী — দুজনেই বিনিময় করে " + finalSkill + " শিখবো/শেখাবো। পোস্ট: " + post.text)
    : reason;
  var it = {
    id: "interest-" + Date.now(), type: "interest",
    fromUsername: state.me.username, fromName: state.me.name,
    toUsername: partner.username, toName: partner.name,
    postId: postId || "", postType: post ? post.type : "", choice: autoChoice, skill: finalSkill,
    teachSkill: finalTeach, learnSkill: finalLearn, reason: finalReason, postText: post ? post.text : "",
    status: "pending", time: Date.now(), sample: !!partner.sample
  };
  state.interests.unshift(it); save(); saveInterestToCloud(it);
  closeProfile(); renderAll();
  toast(state.lang === "bn"
    ? "আগ্রহ পাঠানো হয়েছে — " + partner.name + " প্রোফাইল দেখে গ্রহণ করলে চ্যাট খুলবে, ক্রেডিট কাটবে চ্যাট শুরুতে"
    : "Interest sent — if " + partner.name + " accepts after viewing your profile, the chat opens; credit is deducted when the chat starts");
  if (partner.sample) setTimeout(function () { sampleAccept(it.id); }, 3000); // নমুনা demo: নমুনা সদস্য নিজে accept করে
}
/* নমুনা সদস্য নিজে accept করে (নমুনা বলে লেখা আছে) — accept-এ credit কাটে না। */
function sampleAccept(id) {
  var it = state.interests.filter(function (x) { return x.id === id; })[0];
  if (!it || it.status !== "pending") return;
  var partner = memberByUsername(it.toUsername);
  if (!partner) return;
  it.status = "accepted"; it.cost = 3;
  if (state.appliedInterests.indexOf(it.id) === -1) state.appliedInterests.push(it.id);
  state.sessions.unshift({
    id: "swap-" + Date.now(), partnerId: partner.id, partnerName: partner.name,
    partnerUsername: partner.username, skill: it.skill, teachSkill: it.teachSkill || "", learnSkill: it.learnSkill || "", interestFrom: it.fromUsername, cost: 3, interestId: it.id, postType: it.postType || "",
    status: "active", time: Date.now(), rated: 0
  });
  if (typeof presetChatFromPost === "function") presetChatFromPost(partner.username, it.postType, false, it.choice);
  save(); saveInterestToCloud(it); renderAll();
  toast(state.lang === "bn"
    ? "🔔 " + partner.name + " (নমুনা) গ্রহণ করেছে! ক্রেডিট এখনো কাটেনি — চ্যাট শুরু করলেই ঘণ্টা হিসেবে যে শিখবে তার ৩ ক্রেডিট কাটবে"
    : "🔔 " + partner.name + " (Sample) accepted! No credit deducted yet — the learner pays 3 credits per hour when the chat starts");
  openChat(partner.username); // accept হলেই direct chat box
}
/* Profile দেখে accept: session তৈরি, chat খোলে — credit কাটে chat শুরুতে, এখন নয়। */
function acceptInterest(id) {
  var it = allInterests().filter(function (x) { return x.id === id; })[0];
  if (!it || it.status !== "pending" || it.toUsername !== state.me.username) return;
  var partner = memberByUsername(it.fromUsername) ||
    { id: "r-" + it.fromUsername, name: it.fromName, username: it.fromUsername, rating: 4, credits: 0, skills: [], photo: "" };
  it.status = "accepted"; it.cost = 3;
  if (state.appliedInterests.indexOf(it.id) === -1) state.appliedInterests.push(it.id);
  var local = state.interests.filter(function (x) { return x.id === id; })[0];
  if (local) { local.status = "accepted"; local.cost = 3; } else state.interests.unshift(it);
  state.sessions.unshift({
    id: "swap-" + Date.now(), partnerId: partner.id, partnerName: partner.name,
    partnerUsername: partner.username, skill: it.skill, teachSkill: it.teachSkill || "", learnSkill: it.learnSkill || "", interestFrom: it.fromUsername, cost: 3, interestId: it.id, postType: it.postType || "",
    status: "active", time: Date.now(), rated: 0
  });
  if (typeof presetChatFromPost === "function") presetChatFromPost(partner.username, it.postType, true, it.choice);
  save(); saveInterestToCloud(it); renderAll();
  toast(state.lang === "bn"
    ? "বিনিময় গ্রহণ হয়েছে! ক্রেডিট এখনো কাটেনি — চ্যাট শুরু করলেই ঘণ্টা হিসেবে যে শিখবে তার ৩ ক্রেডিট কাটবে"
    : "Swap accepted! No credit deducted yet — the learner pays 3 credits per hour when the chat starts");
  openChat(partner.username); // accept হলেই direct chat box
}
/* বাদ দিলে কোনো credit কাটে না। */
function declineInterest(id) {
  var it = allInterests().filter(function (x) { return x.id === id; })[0];
  if (!it || it.status !== "pending") return;
  it.status = "declined";
  var local = state.interests.filter(function (x) { return x.id === id; })[0];
  if (local) local.status = "declined"; else state.interests.unshift(it);
  save(); saveInterestToCloud(it); renderAll();
  toast(state.lang === "bn" ? "বাদ দেওয়া হয়েছে — কোনো ক্রেডিট কাটেনি" : "Declined — no credits deducted");
}
/* আমি আগ্রহ পাঠিয়েছিলাম, ওপাশ accept করেছে — session বসে, credit কাটে না */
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
    var partner = memberByUsername(it.toUsername) ||
      { id: "r-" + it.toUsername, name: it.toName, username: it.toUsername, skills: [], photo: "" };
    state.sessions.unshift({
      id: "swap-" + Date.now(), partnerId: partner.id, partnerName: partner.name,
      partnerUsername: partner.username, skill: it.skill, teachSkill: it.teachSkill || "", learnSkill: it.learnSkill || "", interestFrom: it.fromUsername, cost: 3, interestId: it.id, postType: it.postType || "",
      status: "active", time: Date.now(), rated: 0
    });
    if (typeof presetChatFromPost === "function") presetChatFromPost(partner.username, it.postType, false, it.choice);
    state.appliedInterests.push(it.id); changed = true;
    toast(state.lang === "bn"
      ? "🔔 " + partner.name + " গ্রহণ করেছে! ক্রেডিট এখনো কাটেনি — চ্যাট শুরু করলেই যে শিখবে তার ৩ ক্রেডিট কাটবে"
      : "🔔 " + partner.name + " accepted! No credit deducted yet — the learner pays 3 credits when the chat starts");
  });
  if (changed) { save(); if (state.me) renderAll(); }
}
/* Notification page: কে আগ্রহী, accept/বাদ button। */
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
    return '<div class="card"><div class="post-head">' + avatarHtml(from) +
      '<div><div class="name-line">' + esc(from.name) + ' <span class="username">@' + esc(from.username) + "</span>" +
      (it.sample ? ' <span class="badge sample">' + (bn ? "নমুনা" : "Sample") + "</span>" : "") + "</div>" +
      '<div class="muted">' + (it.postId ? (bn ? "তোমার পোস্টে আগ্রহী" : "Interested in your post")
        : it.choice === "me" ? (bn ? "তোমার কাছে শিখতে চায়" : "Wants to learn from you")
        : it.choice === "partner" ? (bn ? "তোমাকে শেখাতে চায়" : "Wants to teach you")
        : (bn ? "দুজনেই বিনিময় করতে চায়" : "Wants to exchange both ways")) +
      " · " + esc(skillLabel(it.skill)) + "</div></div></div>" +
      '<p class="hint"><b>' + (bn ? "কী চায়: " : "What they want: ") + "</b>" +
      (it.choice === "me" ? (bn ? "তোমার কাছে " + esc(skillLabel(it.skill)) + " শিখতে চায়" : "Learn " + esc(skillLabel(it.skill)) + " from you")
        : it.choice === "partner" ? (bn ? "তোমাকে " + esc(skillLabel(it.skill)) + " শেখাতে চায়" : "Teach you " + esc(skillLabel(it.skill)))
        : (bn ? "দুজনেই বিনিময় — " + esc(skillLabel(it.skill)) + " শিখবে/শেখাবে" : "Exchange both ways — learn/teach " + esc(skillLabel(it.skill)))) +
      ((it.teachSkill || it.learnSkill) ? "<br><b>" + esc(skillPairText(it.teachSkill, it.learnSkill, false)) + "</b>" : "") +
      (it.reason ? "<br><b>" + (bn ? "কারণ/বিস্তারিত: " : "Reason/details: ") + "</b>" + esc(it.reason) : "") +
      "<br>" + (bn
        ? "বুঝে ভালো লাগলে গ্রহণ করো — গ্রহণ হলেই সরাসরি চ্যাট বাক্স খুলবে। গ্রহণ-এ ক্রেডিট কাটবে না; চ্যাট সেশন শুরু হলেই ঘণ্টা হিসেবে যে শিখবে তার ৩ ক্রেডিট কাটবে, শেখাবে সে ১.৫ পাবে, প্ল্যাটফর্ম ১.৫।"
        : "Accept only if it makes sense — accepting opens the chat box directly. Accepting deducts nothing; when the chat session starts, the learner pays 3 credits per hour, the teacher earns 1.5, platform 1.5.") + "</p>" +
      '<div class="btn-row"><button class="ghost-btn" onclick="openProfile(\'' + from.id + '\')">' + (bn ? "প্রোফাইল দেখো" : "View profile") + "</button>" +
      '<button class="primary-btn" onclick="acceptInterest(\'' + it.id + '\')">' + (bn ? "✓ বিনিময় গ্রহণ করো" : "✓ Accept swap") + "</button>" +
      '<button class="ghost-btn" onclick="declineInterest(\'' + it.id + '\')">' + (bn ? "বাদ দাও" : "Decline") + "</button></div></div>";
  }).join("") : '<p class="muted">' + (bn ? "কোনো নোটিফিকেশন নেই। কেউ তোমার পোস্টে আগ্রহী হলে এখানে আসবে।"
    : "No notifications. When someone is interested in your post, it will appear here.") + "</p>";
  var statusLabel = { pending: bn ? "⏳ অপেক্ষায়" : "⏳ Pending", accepted: bn ? "✓ গ্রহণ হয়েছে" : "✓ Accepted", declined: bn ? "বাদ দেওয়া হয়েছে" : "Declined" };
  sentBox.innerHTML = sent.length ? sent.map(function (it) {
    return '<div class="card"><div class="name-line">' + esc(it.toName) + ' <span class="username">@' + esc(it.toUsername) + "</span>" +
      (it.sample ? ' <span class="badge sample">' + (bn ? "নমুনা" : "Sample") + "</span>" : "") + "</div>" +
      '<div class="muted">' + esc((it.teachSkill || it.learnSkill)
        ? skillPairText(it.teachSkill, it.learnSkill, true) : skillLabel(it.skill)) +
      " · " + (statusLabel[it.status] || it.status) + "</div>" +
      (it.reason ? '<p class="hint">' + esc(it.reason) + "</p>" : "") + "</div>";
  }).join("") : '<p class="muted">' + (bn ? "এখনো কাউকে আগ্রহ পাঠাওনি। ফিডের পোস্টে \"আগ্রহী\" চাপ দাও।"
    : "You have not sent any interest yet. Tap \"Interested\" on a Feed post.") + "</p>";
}

/* ---------- Session ও গোপন rating ---------- */
function renderSessions() {
  if (!state.sessions.length) {
    $("sessionList").innerHTML = '<p class="muted">' + (state.lang === "bn" ? "এখনো কোনো সেশন নেই। সদস্য পর্দা থেকে বিনিময় করো।" : "No sessions yet. Swap from the Members page.") + "</p>";
    return;
  }
  $("sessionList").innerHTML = state.sessions.map(function (s) {
    var partner = memberById(s.partnerId) || memberByUsername(s.partnerUsername) ||
      { name: s.partnerName, username: s.partnerUsername, whatsapp: "", skills: [], photo: "" };
    var wa = '<button class="ghost-btn" onclick="openChat(\'' + esc(partner.username) + '\')">💬 ' +
      (state.lang === "bn" ? "চ্যাট বাক্স খোলো" : "Open chat box") + "</button>";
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
      '<div class="muted">' + esc((s.teachSkill || s.learnSkill)
        ? skillPairText(s.teachSkill, s.learnSkill, s.interestFrom === state.me.username) : skillLabel(s.skill)) +
      " · " + bnNum(s.cost || 3) + " credit · " +
      (s.status === "active" ? (state.lang === "bn" ? "চলছে" : "Active") : (state.lang === "bn" ? "শেষ" : "Done")) + "</div></div></div>" +
      '<p>' + wa + "</p>" + action + "</div>";
  }).join("");
}
/* Session শেষ করা; credit আগেই কাটা, এখানে নতুন কাটে না।
   fromChat হলে chat-এর রেটিং পর্দাই দেখাবে, এখান থেকে toast নয়। */
function finishSession(id, fromChat) {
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
  if (!fromChat && typeof syncChatFinished === "function") syncChatFinished(s.partnerUsername);
  if (fromChat) return;
  renderAll();
  toast(state.lang === "bn" ? "সেশন শেষ! এখন রেটিং দিতে পারো" : "Session done! You can give a rating now");
}
/* গোপন rating দেওয়া, কে দিল দেখা যায় না। */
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
/* Profile থেকে Interested পাঠানোর select: আমি শিখতে চাই / আমি শেখাতে চাই /
   দুজনেই exchange — select করলেই তারপর interest পাঠানো যাবে। */
function profileInterestHtml(m) {
  var bn = state.lang === "bn";
  var sent = mySentInterest(m.username, "");
  if (!sent && activeSessionWith(m.username))
    return '<div class="btn-row"><button class="ghost-btn" disabled style="width:100%">' +
      (bn ? "✓ বিনিময় চলছে" : "✓ Swap in progress") + "</button></div>";
  if (sent)
    return '<div class="btn-row"><button class="ghost-btn" disabled style="width:100%">' +
      (bn ? "⏳ আগ্রহ পাঠানো হয়েছে" : "⏳ Interest sent") + "</button></div>";
  var saved = state._interestChoice && state._interestChoice.id === m.id ? state._interestChoice : {};
  var mode = saved.mode || "";
  /* দুটো skill-এর ঘরেই লিখে বা বেছে নেওয়া যাবে (datalist suggestion):
     শেখাবো-র ঘরে নিজের skill আগে, শিখবো-র ঘরে ওর skill আগে,
     তারপর সব পরিচিত skill — নিজের মতো লিখলেও চলবে। */
  var teachValue = saved.teachSkill != null ? saved.teachSkill : ((state.me.skills || [])[0] || "");
  var learnValue = saved.learnSkill != null ? saved.learnSkill : ((m.skills || [])[0] || "");
  var skillList = function (first) {
    var seen = {}, out = [];
    (first || []).concat(SKILLS.map(function (s) { return s.name; })).forEach(function (sk) {
      if (sk && !seen[sk]) { seen[sk] = true; out.push('<option value="' + esc(sk) + '">' + esc(skillLabel(sk)) + "</option>"); }
    });
    return out.join("");
  };
  var btn = function (value, label) {
    return '<button class="seg-btn' + (mode === value ? " active" : "") +
      '" onclick="chooseInterestMode(\'' + m.id + '\',\'' + value + '\')">' + label + "</button>";
  };
  return '<h4>' + (bn ? "কীভাবে বিনিময় করতে চাও?" : "How do you want to exchange?") + "</h4>" +
    '<div class="seg small-seg">' +
    btn("me", bn ? "আমি শিখতে চাই" : "I want to learn") +
    btn("partner", bn ? "আমি শেখাতে চাই" : "I want to teach") +
    btn("both", bn ? "দুজনেই বিনিময়" : "We both exchange") + "</div>" +
    '<label>' + (bn ? "কোন স্কিল শেখাবো?" : "Which skill will I teach?") +
    '<input id="interestTeachSkill" list="interestTeachList" value="' + esc(teachValue) +
    '" placeholder="' + (bn ? "লিখো বা বেছে নাও" : "Type or select") + '">' +
    '<datalist id="interestTeachList">' + skillList(state.me.skills) + "</datalist></label>" +
    '<label>' + (bn ? "কোন স্কিল শিখবো?" : "Which skill will I learn?") +
    '<input id="interestLearnSkill" list="interestLearnList" value="' + esc(learnValue) +
    '" placeholder="' + (bn ? "লিখো বা বেছে নাও" : "Type or select") + '">' +
    '<datalist id="interestLearnList">' + skillList(m.skills) + "</datalist></label>" +
    '<label>' + (bn ? "কেন চাও? পুরো বিস্তারিত লেখো" : "Why? Write the full details") +
    '<textarea id="interestReason" rows="3" placeholder="' +
    (bn ? "যেমন: পরীক্ষার আগে English speaking practice দরকার, সন্ধ্যায় ১ ঘণ্টা করে…" : "e.g. I need English speaking practice before my exam, 1 hour in the evening…") +
    '">' + esc(saved.reason || "") + "</textarea></label>" +
    '<div class="btn-row"><button class="primary-btn" style="width:100%" onclick="sendProfileInterest(\'' + m.id + '\')">' +
    (bn ? "🙋 আগ্রহ পাঠাও" : "🙋 Send interest") + "</button></div>" +
    '<p class="hint">' + (bn
      ? "বেছে নাও আর detailsসহ আগ্রহ যাবে — ও বুঝে গ্রহণ করলে সরাসরি চ্যাট বাক্স খুলবে। ম্যাচ/গ্রহণ-এ ক্রেডিট কাটবে না; চ্যাট সেশন শুরু হলেই ঘণ্টা হিসেবে যে শিখবে তার ৩ ক্রেডিট, শেখাবে সে ১.৫ পাবে, প্ল্যাটফর্ম ১.৫।"
      : "Your selection and full details go with the interest — if they understand and accept, the chat box opens directly. Match/accept deducts nothing; when the chat session starts, the learner pays 3 credits per hour, the teacher earns 1.5, platform 1.5.") + "</p>";
}
function openProfile(id) {
  var m = memberById(id);
  if (!m) return;
  var list = ranked(allMembers());
  var rank = list.findIndex(function (x) { return x.id === id; }) + 1;
  var unlocked = unlockedIds()[id] || (state.me && id === state.me.id);
  var history = state.sessions.filter(function (s) { return s.partnerId === id; });
  $("profileModalBody").innerHTML =
    '<div style="text-align:center">' + avatarHtml(m, "big-avatar") +
    "<h3>" + esc(m.name) + (m.sample ? ' <span class="badge sample">' + (state.lang === "bn" ? "নমুনা" : "Sample") + "</span>" : "") + "</h3>" +
    '<div class="muted">@' + esc(m.username) + " · " + (m.type === "general" ? (state.lang === "bn" ? "সাধারণ" : "General") : (state.lang === "bn" ? "শিক্ষার্থী" : "Student")) + "</div>" +
    '<div class="muted">' + memberMeta(m) + '</div><div>' + presenceLabel(m) + "</div></div>" +
    '<div class="stat-row">' +
    '<div class="stat"><b>' + ratingLabel(m) + "</b>" + (state.lang === "bn" ? "গড় রেটিং" : "Avg rating") + "</div>" +
    '<div class="stat"><b>#' + bnNum(rank) + "</b>Ranking</div>" +
    '<div class="stat"><b>' + bnNum(m.swaps) + "</b>" + (state.lang === "bn" ? "মোট সোয়াপ" : "Total swaps") + "</div></div>" +
    "<h4>" + (state.lang === "bn" ? "স্কিল" : "Skill") + "</h4><div class=\"chips\">" + (m.skills || []).map(function (s) { return '<span class="chip soft">' + esc(skillLabel(s)) + "</span>"; }).join("") + "</div>" +
    "<h4>" + (state.lang === "bn" ? "আমার সাথে বিনিময়-এর ইতিহাস" : "Swap history with me") + "</h4>" +
    (history.length
      ? history.map(function (s) { return '<div class="ledger-item"><span>' + esc(skillLabel(s.skill)) + "</span><span>" + bnNum(s.cost || 3) + " credit</span></div>"; }).join("")
      : '<p class="muted">' + (state.lang === "bn" ? "এখনো বিনিময় হয়নি।" : "No swaps yet.") + "</p>") +
    (state.me && id !== state.me.id && history.length
      ? '<p><button class="ghost-btn" onclick="openChat(\'' + esc(m.username) + '\')">💬 ' +
        (state.lang === "bn" ? "চ্যাট বাক্স খোলো" : "Open chat box") + "</button></p>"
      : "") +
    (state.me && id !== state.me.id ? profileInterestHtml(m) : "");
  $("profileModal").classList.remove("hidden");
}
/* Profile বন্ধ করা। */
function closeProfile() { $("profileModal").classList.add("hidden"); }

/* ---------- Wallet: credit কেনা (নমুনা payment) ---------- */
var PACKS = [
  { credits: 10, price: 90 }, { credits: 25, price: 199 }, { credits: 60, price: 399 }
];
var walletSel = { pack: 0, method: "bkash" };
/* শিক্ষার্থীদের জন্য credit কেনায় ২০% ছাড়, সাধারণ profile-এ normal দাম */
function isStudent() { return !!(state.me && state.me.type !== "general"); }
/* Student হলে ২০% ছাড়ে দাম, General হলে সাধারণ দাম। */
function packPrice(pack) { return isStudent() ? Math.round(pack.price * 0.8) : pack.price; }
/* Wallet: credit pack, দাম, ledger। */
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
      '<label>TrxID<input id="payTrx" placeholder="' + (bn ? "যেমন: 9HX7K2LMNP" : "e.g. 9HX7K2LMNP") + '"></label>';
  }
  $("walletBox").innerHTML =
    '<div class="card"><div class="stat-row">' +
    '<div class="stat"><b>' + bnNum(myBalance()) + "</b>" + (bn ? "আমার ক্রেডিট" : "My Credits") + "</div>" +
    '<div class="stat"><b>' + bnNum(state.ledger.filter(function (l) { return l.amount > 0; }).reduce(function (a, l) { return a + l.amount; }, 0)) + "</b>" + (bn ? "মোট আয়" : "Total earned") + "</div>" +
    '<div class="stat"><b>' + bnNum(state.sessions.length) + "</b>" + (bn ? "বিনিময়" : "Swaps") + "</div></div>" +
    "<h4>" + (bn ? "ক্রেডিট প্যাক বেছে নাও" : "Choose a credit pack") + "</h4>" +
    (student ? '<p class="student-price">🎓 ' + (bn ? "শিক্ষার্থীদের জন্য বিশেষ দাম — ২০% ছাড়" : "Special student price — 20% off") + "</p>" : "") +
    '<div class="pack-row">' + packs + "</div>" +
    "<h4>" + (bn ? "পেমেন্ট মাধ্যম" : "Payment method") + '</h4><div class="seg">' +
    '<button class="seg-btn' + (walletSel.method === "bkash" ? " active" : "") + '" onclick="selectMethod(\'bkash\')">' + (bn ? "বিকাশ" : "bKash") + "</button>" +
    '<button class="seg-btn' + (walletSel.method === "nagad" ? " active" : "") + '" onclick="selectMethod(\'nagad\')">' + (bn ? "নগদ" : "Nagad") + "</button>" +
    '<button class="seg-btn' + (walletSel.method === "card" ? " active" : "") + '" onclick="selectMethod(\'card\')">' + (bn ? "কার্ড" : "Card") + "</button></div>" +
    '<form class="form" onsubmit="return confirmPayment(event)">' + methodFields +
    '<p class="hint">⚠ ' + (bn ? "নমুনা পেমেন্ট — আসল টাকা লেনদেন হবে না।" : "Sample payment — no real money moves.") + "</p>" +
    '<button class="primary-btn" type="submit">' + (bn ? "পেমেন্ট নিশ্চিত করো" : "Confirm payment") + "</button></form></div>" +
    '<div class="card"><h4>' + (bn ? "হিসাবের খাতা" : "Ledger") + "</h4>" +
    (state.ledger.length ? state.ledger.map(function (l) {
      return '<div class="ledger-item"><span>' + esc(l.text) + '<br><span class="muted">' +
        formatDateTime(l.time) + '</span></span>' +
        '<span class="' + (l.amount >= 0 ? "plus" : "minus") + '">' + (l.amount >= 0 ? "+" : "") + bnNum(l.amount) + "</span></div>";
    }).join("") : '<p class="muted">—</p>') + "</div>";
  Object.keys(keep).forEach(function (id) { var el = $(id); if (el) el.value = keep[id]; });
}
/* কোন pack কিনবে বাছা। */
function selectPack(i) { walletSel.pack = i; renderWallet(); }
/* bKash/Nagad/card বাছা। */
function selectMethod(m) { walletSel.method = m; renderWallet(); }
/* Payment নিশ্চিত (নমুনা): balance বাড়ে, ledger-এ method+TrxID। */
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
    if (!/^01\d{9}$/.test($("payMobile").value.trim())) { toast(bn ? "সঠিক মোবাইল নম্বর দাও" : "Enter a valid mobile number"); return false; }
    if (!$("payTrx").value.trim()) { toast(bn ? "TrxID দাও" : "Enter the TrxID"); return false; }
    detail = methodName + " Send Money · TrxID " + $("payTrx").value.trim();
  }
  addMyBalance(pack.credits);
  state.ledger.unshift({
    text: detail + " · " + pack.credits + " credit " + (bn ? "কেনা" : "bought") + " (" + packPrice(pack) + "৳" +
      (isStudent() ? (bn ? ", শিক্ষার্থী ছাড় ২০%" : ", student discount 20%") : "") + ") · " + (bn ? "নমুনা পেমেন্ট" : "Sample payment"),
    amount: pack.credits, time: Date.now()
  });
  save(); saveProfileToCloud(state.me); renderAll();
  toast(bn ? "পেমেন্ট হয়েছে! +" + bnNum(pack.credits) + " ক্রেডিট যোগ হয়েছে" : "Payment done! +" + pack.credits + " credits added");
  return false;
}

/* ---------- আমার Profile ---------- */
function renderMyProfile() {
  if (!state.me) return;
  var me = memberByUsername(state.me.username) || state.me, bn = state.lang === "bn";
  $("myProfileBox").innerHTML =
    '<div class="card"><div style="text-align:center">' + avatarHtml(me, "big-avatar") +
    "<h3>" + esc(me.name) + (me.sample ? ' <span class="badge sample">' + (bn ? "নমুনা" : "Sample") + "</span>" : "") + '</h3><div class="muted">@' + esc(me.username) + " · " + (me.type === "general" ? (bn ? "সাধারণ" : "General") : (bn ? "শিক্ষার্থী" : "Student")) + "</div>" +
    '<div class="muted">' + memberMeta(me) + "</div></div>" +
    '<div class="stat-row">' +
    '<div class="stat"><b>' + ratingLabel(me) + "</b>" + (bn ? "আমার রেটিং" : "My Rating") + "</div>" +
    '<div class="stat"><b>#' + bnNum(myRank()) + "</b>" + (bn ? "আমার র‍্যাঙ্কিং" : "My Ranking") + "</div>" +
    '<div class="stat"><b>' + bnNum(myBalance()) + "</b>Credit</div></div>" +
    "<h4>" + (state.lang === "bn" ? "স্কিল" : "Skill") + "</h4><div class=\"chips\">" + me.skills.map(function (s) { return '<span class="chip soft">' + esc(skillLabel(s)) + "</span>"; }).join("") + "</div>" +
    "<h4>" + (bn ? "আমার রেফারেল কোড" : "My referral code") + "</h4>" +
    '<div class="toolbar"><input id="myReferral" readonly value="' + esc(me.referral) + '">' +
    '<button class="ghost-btn" onclick="copyReferral()">' + (bn ? "কপি করো" : "Copy") + "</button></div>" +
    '<p class="hint">' + (bn ? "বন্ধু এই কোড দিয়ে অ্যাকাউন্ট খুললে দুজনেই +৫ ক্রেডিট পাবে।" : "When a friend joins with this code, you both get +5 credits.") + "</p>" +
    '<p class="muted">' + (bn ? "মোবাইল: " : "Mobile: ") + esc(me.mobile || me.whatsapp || "") + "</p>" +
    '<div class="toolbar"><button class="primary-btn" onclick="editProfile()">' + (bn ? "প্রোফাইল বদলাও" : "Edit Profile") + '</button>' +
    '<button class="ghost-btn" onclick="logout()">' + t("logout") + "</button></div></div>";
}
/* Referral code copy করা। */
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
/* রঙ আর dark/light বসানো। */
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
/* Settings: শুধু ভাষা, রঙ, dark/light — দলের সিদ্ধান্ত। */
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
/* Settings খোলা। */
function openSettings() { renderSettings(); $("settingsModal").classList.remove("hidden"); }
/* Settings বন্ধ করা। */
function closeSettings() { $("settingsModal").classList.add("hidden"); }
/* রঙ বদলানো। */
function setTheme(id) { state.settings.theme = id; save(); applySettings(); renderSettings(); }
/* Dark/light বদলানো। */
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
restoreCloudCache();
loadFromCloud();

wireDeptOther("liDept", "liDeptOther");
wireDeptOther("cpDept", "cpDeptOther");
