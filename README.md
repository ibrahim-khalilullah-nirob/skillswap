# SkillSwap

Time for time — teach to earn credits, spend credits to learn.

SkillSwap is a skill-exchange platform for Bangladesh. Learners spend credits, teachers earn credits, and when two people swap — teaching each other — the platform keeps 50% for connecting them. New accounts start with **5 free credits**; more credits can be bought in the Wallet — that is how the platform earns. A referral code gives both sides **+5 credits**.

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
- Unique @username, multiple skills (dropdown + Others), profile photo everyone can see; talking happens in the in-app chat box, no number needed
- Institute typed with 98 university/college suggestions (or type your own); department dropdown with Others to type your own (SSC/HSC included); batch typed freely
- Edit Profile from My Profile — the button says Update Profile when editing
- 5 free credits on sign-up; referral code gives both sides +5
- Dashboard with member/community/swap/average-rating stats, ranking, and name/@username search showing rank position
- Ranking by average rating, skill-wise ranking, 3/4/5-star filter, "New" badge for unrated users
- Feed with three post types (want to swap / want to learn / want to teach), refresh puts newest on top
- Skill communities with real cover photos (no emoji badge); posts inside a community also appear in the Feed
- Interest → notification → profile view → accept: credits are deducted only on accept, then the chat box opens
- Swap pricing by rating (3★=2, 4★=3, 5★=4 credits). The teacher's credits increase, the learner's decrease. In a swap both teach each other at the same time — I teach you one skill, you teach me another — and the app connected the two of us, so for making this connection the platform keeps 50% in between. Example: at 3★ the price is 2 credits; each side nets −1 (learning −2, teaching +1) and the platform earns 2. Full breakdown in the ledger
- After a swap finishes, you can swap with the same person again
- **Chat box inside the app:** members on the Dashboard can be sent interest directly; separate Chat page listing only people who accepted your swap (notification first, then chat; no sample people inside chat), most recent conversation on top, updating automatically as new messages arrive; tapping a profile opens its chat box directly. Taking a session deducts 3 credits for 1 hour of talking (20 minutes = 1 credit); taking a break deducts nothing, and it can be turned off anytime. Who learns is chosen first — **I learn / We both learn / I teach**; choosing one side fixes the other, so both sides cannot choose "I learn" (if one learns, the other teaches, or both learn together). **Once the session starts, this choice is locked** — turn it off to choose again in a new session. Whoever learns pays, teaching is free, and if both learn, both pay. Every deduction appears in the ledger with when, how much and why. When time ends: **Use credit** (3 credits deducted again for 1 extra hour) / **Wait 48 hours** (then 30 more minutes) / **Premium** (sample, no credit deducted). Sample speed in the demo: 1 second = 1 minute
- Secret ratings — only the average is visible, never who gave how many stars
- Wallet with credit packs, bKash/Nagad send-money steps + TrxID, card option (sample payment, labelled), ledger. **Student Profiles get a special student price — 20% off** credit packs; General Profiles pay the normal price
- The price of credits is not decided yet — wallet packs are assumed samples for now; the real price will be decided later
- Settings: language, theme colours, and Auto/Dark/Light appearance (one normal layout, balanced for everyone)
- Firebase Firestore saves profiles, posts, swaps, notifications and ratings across phones (2-minute auto-refresh), with localStorage fallback

## How to run
No install needed — open the live link. To run locally, open `index.html` in a browser.
Files: `index.html`, `style.css`, `script.js`, `docs.html` — plain HTML/CSS/JS, no framework.

**Easiest:** choose a language, then tap **"Continue as Guest"** on the Log in screen — you are straight inside with a sample Student profile and 20 credits. Or sign up and create your own profile; later log in with mobile number or @username + password. Full instructions are in docs.html.

## Test steps
1. Choose language → **Continue as Guest** (no login, 20 credits) — or Sign up → create profile (5 free credits)
2. Log out → log in again with mobile number + password
3. Search a @username on the Dashboard and see the rank position
4. Post in the Feed → Refresh → newest post on top
5. Tap Interested on a post → no credit deducted → accept on the other side → credit deducted, chat box opened
6. Chat page → tap a profile → chat box opens directly → start session, take a break (no credit deducted), at time-up choose Use credit / Wait 48 hours / Premium
7. Finish the session → give a secret rating → average changes on profile/ranking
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
