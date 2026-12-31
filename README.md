# SkillSwap

Time for time — teach to earn credits, spend credits to learn.

SkillSwap is a skill-exchange platform for Bangladesh. Match/accept deducts nothing — when the chat starts, the learner pays 3 credits, the teacher earns 50% (1.5) at session end and the platform keeps 50% (1.5). New accounts start with **5 free credits**; more credits can be bought in the Wallet — that is how the platform earns. A referral code gives both sides **+5 credits**.

- **Domain:** C — SDG 17: Partnerships for the Goals
- **UN Target:** 17.17
- **Live app:** https://ibrahim-khalilullah-nirob.github.io/skillswap/
- **Docs:** https://ibrahim-khalilullah-nirob.github.io/skillswap/docs.html
- **Demo video:** (link to be added)

## Who it is for
- **Student Profile** — all students (school, college, university)
- **General Profile** — everyone else (employees, businessmen, freelancers…)

## Features
- Bangla / English language choice; everything follows the chosen language, including skill names (রং করা → Painting) and professions (ব্যবসায়ী → Businessman)
- **Guest mode — no login needed:** on the Log in screen, the big yellow "Continue as Guest" button opens the app instantly, free to use without logging in, with a labelled sample Student profile (20 credits), so judges can use every feature without a personal sign-up. The guest profile stays on that device only
- Sign up once with full details, then log in from any phone with mobile number or @username + password; password eye toggle; forgot password (sample flow)
- Mobile OTP login option (sample code shown on screen)
- Unique @username, multiple skills (dropdown + Others), profile photo everyone can see; talking happens in the in-app chat box, no number needed; Active status like Messenger — green dot + Active when inside the app; otherwise how long ago they were active ("Active 12 min ago" / "2 hours ago" / "1 day ago") (presence written once every 2 minutes to save quota)
- Institute typed with 98 university/college suggestions (or type your own); department dropdown with Others to type your own (SSC/HSC included); batch typed freely
- Edit Profile from My Profile — the button says Update Profile when editing
- 5 free credits on sign-up; referral code gives both sides +5
- Dashboard with member/community/swap/average-rating stats, ranking, and name/@username/skill search (skill matches in Bangla or English; a newly created profile is searchable right away) showing rank position
- Ranking by average rating, skill-wise ranking, 3/4/5-star filter, "New" badge for unrated users
- Feed with three post types (want to swap / want to learn / want to teach), refresh puts newest on top
- Skill communities with real cover photos (no emoji badge); posts inside a community also appear in the Feed
- Search, Feed and Community: send interest with full details from everywhere — profile selection+details from search/community, post details automatically from feed/community posts
- Feed: scroll through every post with full details (who, which skill, why, who learns/teaches), select the post you like and send interest
- Three post types: **Want to learn / Want to teach / Want to swap**. From a post, who learns/teaches is automatic in the chat box — no select option. From a profile, you select I want to learn / I want to teach / We both exchange when sending the interest, with two skill fields — which skill I will teach and which skill I will learn, both typed or selected — and full reason/details, then it is sent
- Interest with full details (why, what they will learn/teach) → notification reaches the other person within seconds (30 seconds–1 minute; a real-time listener on only your own interests, so quota is saved) → understand and accept: match/accept deducts nothing, the chat box opens directly; credit is deducted only when the chat starts
- Credit split at chat start only (never on match/accept, never twice): learner pays 3 credits for 1 hour, teacher earns 50% (1.5), platform keeps 50% (1.5). If both learn, both pay 3 and get 1.5 back — net −1.5 each, platform 3. Every line is in the ledger. One single balance per account — the top pill, dashboard, profile, wallet and chat all read the same balance, so the number never differs between screens or tabs
- After a swap finishes, you can swap with the same person again
- **Chat box inside the app:** separate Chat page listing only people who accepted, most recent on top; tapping a profile opens its chat box directly, and messages can be sent only while the session runs. From a post there is no teach/learn select option — the post decides automatically (Want to teach → author teaches; Want to learn → author learns; Want to swap → both learn). From a profile you select when sending the interest; the chat then has no select option. Taking a break deducts nothing, and you can resume after a break. **End session works at any time** — even before the full hour — and ending immediately asks for a secret rating; after rating you exit the chat. The other side sees the session has ended right away and can also rate and exit. If a stale cache shows the partner with too few credits, their real balance is re-checked fresh from the cloud before blocking — with enough credit, the session starts. When time ends: **Use credit** (same split again, 1 extra hour) / **Wait 48 hours** (then 30 minutes; turning off does not cancel the wait) / **Premium** (sample, no deduction, ∞ meter). The timer runs in real time — 1 hour means a real hour, counting down one minute per minute. Personal numbers/WhatsApp/Instagram cannot be shared — sending is blocked and it is never shown, even spaced, dotted or written in words; Bangla mode is all Bangla, English mode is all English.
- Secret ratings — only the average is visible, never who gave how many stars
- Wallet with credit packs, bKash/Nagad send-money steps + TrxID, card option (sample payment, labelled), ledger. **Student Profiles get a special student price — 20% off** credit packs; General Profiles pay the normal price
- The price of credits is not decided yet — wallet packs are assumed samples for now; the real price will be decided later
- Settings: language, theme colours, and Auto/Dark/Light appearance (one normal layout, balanced for everyone)
- Firebase Firestore saves profiles, posts, swaps, notifications and ratings across phones (interest notifications and chat messages in seconds via targeted real-time listeners, no refresh needed; other data on a 2-minute auto-refresh to save quota), with localStorage fallback

## How to run
No install needed — open the live link. To run locally, open `index.html` in a browser.
Files: `index.html`, `style.css`, `script.js`, `script2.js`, `script3.js`, `docs.html` — plain HTML/CSS/JS, no framework.

**Easiest:** choose a language, then tap **"Continue as Guest"** on the Log in screen — you are straight inside with a sample Student profile and 20 credits. Or sign up and create your own profile; later log in with mobile number or @username + password. Full instructions are in docs.html.

## Test steps
1. Choose language → **Continue as Guest** (no login, 20 credits) — or Sign up → create profile (5 free credits)
2. Log out → log in again with mobile number + password
3. Search a name, @username or skill (Bangla or English) on the Dashboard and see the rank position
4. Post in the Feed → Refresh → newest post on top
5. Tap Interested on a post → match/accept deducts nothing → chat box opened, teach/learn automatic from the post (no select option)
6. Chat page → tap a profile → chat box opens directly → start the chat (learner −3, teacher +1.5, platform 1.5; from a profile, the selection and both skills — which I will teach and which I will learn, typed or selected — were chosen when sending interest), take a break (no deduction) or end the session at any time, even before 1 hour
7. Ending the session → give a secret rating → you exit the chat and the average changes on profile/ranking; at time-up you can instead choose Use credit / Wait 48 hours / Premium
7. Send Interested to the same person again
8. Post inside a community → it also appears in the Feed
9. Buy credits in the Wallet (sample) → balance and ledger update
10. Change language, colour and dark/light appearance in Settings
11. Reset the password via Forgot password and log in with the new one

## Limitations
- 5 sample members and sample posts, labelled Sample everywhere — only for demonstration, not real people. **But real new users can sign up, create a profile and truly connect with each other** — posts, Interested, notifications, accept, swap and rating all happen between real users, and data stays in Firebase, visible from other phones too.
- Payment is a labelled sample — no real bKash/Nagad/card transaction; merchant account comes later.
- OTP and forgot password are sample flows — no real SMS is sent.
- Passwords are stored as a simple hash — demo-level; real authentication (Firebase Auth) comes later.
- Profile photos are shrunk (256px JPEG) and saved to Firestore, so everyone can see them on profile/feed/ranking/community from any phone. No photo means a letter avatar.
- Firestore rules are temporary for the hackathon (profiles/posts/swaps open); they will be tightened with real auth.

## AI / Third-party disclosure
Built during the SEU CS SPARK 2026 Preliminary round (30–31 Dec 2026). The team made every idea, design and product decision. Generative AI (Muse) helped with writing code, arranging the design and documentation; every team member can explain the solution.
Third-party: Firebase (Google) Firestore via compat SDK CDN, project `skillswap-68d4a` (free Spark plan); community cover photos from Unsplash.
All sample data is labelled; no real personal data is used.
