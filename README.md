# SkillSwap

সময়ের বদলে সময় — শেখাও, credit আয় করো, সেই credit দিয়ে শেখো।

SkillSwap is a skill-exchange platform for Bangladesh. Teach and learn with credits — learners spend credits, teachers earn credits, and the platform keeps 50% in between. New accounts start with **5 free credits**; more credits can be bought in the Wallet — that is how the platform earns. A referral code (e.g. `SS-7K2PX9`) gives both the referrer and the new user **+5 credits**.

- **Domain:** C — SDG 17: Partnerships for the Goals
- **UN Target:** 17.17
- **Live app:** https://ibrahim-khalilullah-nirob.github.io/skillswap/
- **Demo video:** (YouTube/Drive link বসবে)
- **Docs:** [docs.html](https://ibrahim-khalilullah-nirob.github.io/skillswap/docs.html)

## কাদের জন্য
Student (সব শিক্ষার্থী) আর General user (student ছাড়া সবাই) — যাদের skill আছে, আর যারা নতুন skill শিখতে চায়।

## Features
- বাংলা / English ভাষা বাছাই, Settings থেকে বদলানো যায়
- Student / General login, Mobile OTP option (নমুনা code পর্দায়)
- Unique username, profile photo, একাধিক skill (dropdown + Others লিখে add)
- নতুন account-এ ৫ credit free; referral code-এ দুজনেই +৫ credit
- Facebook-ধাঁচের Feed, তিন ধরনের post (swap / শিখতে চাই / শেখাতে চাই), refresh-এ শেষ post উপরে
- Skill community, ভেতরে post (Feed-এও যায়)
- Dashboard ranking (গড় rating অনুযায়ী), skill অনুযায়ী ranking, নাম/@username search, ৩/৪/৫ star filter
- Swap: rating অনুযায়ী দাম (3★=2, 4★=3, 5★=4 credit)। যে শিখবে তার credit কমবে, যে শেখাবে তার বাড়বে, platform ৫০% রাখে — দুজনেই শেখালে প্রত্যেকের net অর্ধেক কাটে
- গোপন rating — কে কত দিলো দেখা যায় না, শুধু গড় বদলায়
- WhatsApp নম্বর swap নিশ্চিত হওয়ার পরেই unlock
- Wallet-এ credit কেনা (বিকাশ/নগদ/কার্ড — নমুনা payment), ledger
- Settings: ভাষা, theme রঙ, Auto/Dark/Light, layout সাজ
- Firebase Firestore-এ profile/post/swap save; ব্যর্থ হলে localStorage fallback

## চালানোর নিয়ম
কোনো install লাগবে না। Live link খুললেই চলবে। নিজে চালাতে চাইলে `index.html` browser-এ খুললেই হবে।
ফাইল: `index.html`, `style.css`, `script.js`, `docs.html` — plain HTML/CSS/JS, কোনো framework নয়।

প্রথমবার Sign up, পরে শুধু username + password দিয়ে Log in (বিস্তারিত docs.html-এ)।

## Test করার ধাপ
1. ভাষা বাছো → Student login → username দিয়ে profile তৈরি করো (৫ credit free)
2. Feed-এ post করো → refresh দিয়ে উপরে দেখো
3. Ranking-এ @username search করো
4. নমুনা সদস্যের সাথে swap করো → credit কাটা আর WhatsApp unlock দেখো
5. Session শেষে rating দাও → গড় rating বদল দেখো
6. Wallet-এ credit কেনো → ledger update দেখো

## সীমাবদ্ধতা
- নমুনা সদস্য ও নমুনা post লেবেল দিয়ে দেওয়া — আসল মানুষ নয়।
- Payment নমুনা — আসল টাকা লেনদেন হয় না; merchant account পরে যোগ হবে।
- OTP নমুনা — আসল SMS যায় না, code পর্দায় দেখানো হয়।
- Password hash করে রাখা হয়, তবু demo পর্যায়ের ব্যবস্থা; আসল authentication পরে যোগ হবে।
- Firestore rules hackathon-এর জন্য অস্থায়ী; আসল login চালু হলে শক্ত করা হবে।

## AI / Third-party disclosure
এই project SEU CS SPARK 2026 Preliminary round-এ (30–31 Dec 2026) দল নিজে idea, design ও সিদ্ধান্ত নিয়ে বানিয়েছে। Generative AI (Muse) code লেখা, design সাজানো আর documentation-এ সাহায্য করেছে। কোন অংশে AI সাহায্য করেছে তা দল ব্যাখ্যা করতে পারবে।
Third-party: Firebase (Google) Firestore database, compat SDK CDN থেকে; project `skillswap-68d4a` (free Spark plan)।
নমুনা সদস্য, নমুনা data, নমুনা payment — সব লেবেল দেওয়া। কোনো আসল ব্যক্তিগত তথ্য ব্যবহার হয়নি।
