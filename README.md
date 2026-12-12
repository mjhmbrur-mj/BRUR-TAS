# BRUR-TAS v3.12 — Begum Rokeya University Teachers Assessment System
> **Teacher photo is public (since v3.4):** when a teacher changes their photo on their Profile page, the new photo is now saved to a public photo list as well as their private profile, so EVERYONE sees the new photo on the teacher's card (Home, All Teachers, department pages, Top 10) and on their profile page. If a teacher has not uploaded a photo, their default photo from the official BRUR website shows (159 of 216 real teachers, since v3.11 — see below); teachers with no BRUR photo show initials. Student photos stay private. **You must publish the new `firestore.rules` from this zip again in Firebase**, because the rules now allow everyone to read teacher photos and only the owning teacher to change their own photo.
> **Student Google sign-in fix (since v3.3):** the old version used a Google *redirect*, which reloaded the page and lost the saved student information, so the information form appeared again instead of the dashboard. v3.3 and later use a Google *popup* instead: the page never reloads, the saved information is still there, and sign-in finishes on the same page and opens the student dashboard. If a previous attempt already finished the Google step, just fill in the form once more and submit — the site will now finish that sign-in instead of asking you to start over.
> **TEST TEACHER (still present in v3.12, for testing only):** Md. Junaed Hossen Mizi, Finance and Banking, Lecturer, has been added as a test teacher with the email junaed.12220017@student.brur.ac.bd. He is NOT a real BRUR teacher. Use him only to test student sign-in, teacher sign-in and rating. **Before the final public launch, hide this test teacher from the Admin Panel (Teachers tab → open the test teacher → Hide teacher) — visitors will then see 216 teachers. You can also remove him permanently by deleting the `finance-test-junaed` entry from data.js.** The site now shows 217 teachers and 11 Finance teachers while the test entry is present.

Students rate only their own department's teachers, 1–10, with anonymous
written feedback. Teachers see only their own feedback — never who gave it.
Best Teacher per department + University Top 10. **Free: GitHub Pages +
Firebase Spark plan ($0/month). No SQL, no other database, no server, no
paid service.**

## What is new in v3.12 — photo fix, readable department headline, home slideshow, Developer profile, security fix

> **⚠️ Publish the rules from THIS zip before testing — one single
> publish:** `firestore.rules` in v3.12 is **unchanged from v3.11**,
> so if you already published the v3.11 rules you do not need to
> publish again. If you have not published yet, this is still the
> same **one single publish step**: Firebase → Firestore → Rules →
> paste the full text of `firestore.rules` from this zip → Publish.
>
> **Firebase limit work is still deferred** by your decision. v3.12
> does not fix that.

### Teacher photos in every department (fixed)

159 of the 216 real teachers have a default photo from the official
BRUR website, across **all 22 departments** (for example Bangla
10 of 11, English 4 of 10, Finance and Banking 9 of 11, CSE 8 of
11, Chemistry 10 of 12). The other 57 had only a placeholder on
brur.ac.bd, so initials show for them. In v3.12 the first rows of
teacher cards load their photos immediately, initials sit behind
each photo while it loads so a card never looks blank, and the app
cache was bumped so an old cached copy cannot hide the photos.

**⚠️ Upload the WHOLE folder to GitHub, including the
`default-teacher-photos/` folder with all 159 photos.** On GitHub,
use "Add file → Upload files" and drag in **all the contents of the
unzipped folder** (including the `default-teacher-photos` folder
itself). If only some files are uploaded, the missing photos will
show initials instead.

### Department headline is readable now (fixed)

Each department page banner is now dark navy tinted with that
department's accent colour, with a clear white headline, faculty,
teacher count and Best Teacher text. (Before, light banner colours
sat under white text, so the headline was hard to see.)

### Home campus slideshow (3 images, changes every 3 seconds)

The Home page now shows three Begum Rokeya University images that
change automatically every **3 seconds** with a smooth fade: the
main gate in daytime, the academic building, and the main gate at
night. There are dots and ‹ › arrows to change manually, it pauses
when you hover, touch or focus it, you can swipe on a phone, and it
does not auto-change for users who prefer reduced motion.

### Developer profile

Footer → **Developer profile** opens a profile page for the
developer, Md. Junaed Hossen Mizi (BBA, Finance and Banking, BRUR),
with a **"Visit my portfolio website"** button linking to
https://mdjunaed.blogspot.com/ and an email contact button.

### Security fix before GitHub upload (important)

- **No admin passcode in the public code any more.** Before, the
  passcode was written inside `app.js`; on public GitHub anyone
  could read it and mark their own device as an "admin device" to
  bypass one-account-per-device. Now there is no passcode at all:
  footer → **Developer Admin** → **Sign in as Admin with Google**
  as **mjhmbrur@gmail.com** is the only way in, and only that
  verified sign-in marks a device as the admin device (multiple
  accounts allowed). Turning the allowance OFF in the Admin Panel
  still works as before.
- **`teachers.csv` and `teachers.json` are removed** from this
  package. The website never used them; uploading them would have
  published all teacher emails and mobile numbers in downloadable
  files.
- **Teacher mobile numbers are removed** from the public `data.js`.
  The site never displayed them. Official teacher emails remain in
  `data.js` only to prefill/check teacher sign-in; those 133 emails
  are already public on brur.ac.bd, and they are never displayed on
  the site. Emails you add in the Admin Panel stay private as
  before.


## What is new in v3.11 — default teacher photos + department themes

> **⚠️ Publish the rules from THIS zip before testing — one single
> publish:** the `firestore.rules` in v3.11 is the v3.10 rules plus
> one small addition (the admin **Hide default photo** flag). Those
> rules are still unpublished, so this is still **one single publish
> step** covering batch + teacher photo + device lock + admin panel +
> teacher emails + suspend + hide-default-photo: Firebase →
> Firestore → Rules → paste the full text of `firestore.rules` from
> this zip → Publish. Do that before testing sign-in, rating, photo
> change, suspend, the device lock, or the admin panel.
>
> **Firebase limit work is deferred:** by your decision, the
> Firebase free-limit / summary fix will be worked on later. v3.11
> does **not** fix that — the audit report next to this folder
> (`../BRUR-TAS-Future-Problems-and-Solutions.md`) still stands.

### Department themes — a unique look for every department

Every one of the **22 departments** now has its own premium look,
built on the same navy blue + white + gold identity: one tasteful
accent colour, a relevant icon, and a subtle animated pattern. For
example, **Finance and Banking** looks like the stock market —
candlestick chart, a rising trading line that gently draws itself,
and a ৳ coin. Physics has an atom with orbiting electrons,
Chemistry a flask with rising bubbles, Computer Science code
brackets, Marketing a megaphone, Geography a globe, Bangla an open
book with অ, and so on for all 22.

You will see the theme on department cards (Home and All
Departments), as a large animated banner at the top of each
department page (with faculty, teacher count and Best Teacher), and
as a small department chip on teacher cards and profiles. A teacher
you add in the Admin Panel automatically gets their department's
theme.

**Fast by design:** this is pure CSS + inline SVG icons only — **no
new image files, no libraries, no extra fonts**, so it adds no
loading weight. Animations are gentle (transform/opacity only),
mobile-friendly with no sideways scrolling, and they stop for users
who prefer reduced motion.

### Where the photos came from

On **12 December 2026** the teacher photos were collected from the
**official Begum Rokeya University website (brur.ac.bd)**, matched to
each teacher by their official profile. **159 of the 216 real
teachers** had a real photo there. Each photo was resized and
compressed (256px, about 10 KB each, 1.63 MB in total) into the
`default-teacher-photos/` folder in this zip, so cards load fast on
mobile and photos load lazily (only when they scroll into view).
The other **57 teachers** had only a blank placeholder image on the
BRUR website, so no photo was taken for them — their card shows
premium initials, exactly as before, until they or you add a photo.
The TEST teacher has no default photo. Custom teachers you add in
the Admin Panel have no default photo unless you upload one for them.

**Upload note:** when you upload to GitHub, upload the **whole
folder including `default-teacher-photos/`** with all 159 photos, or
the default photos will not show (initials will show instead — the
site will not break).

### Which photo shows (in this order)

1. **Teacher-changed photo** — if the teacher (or you as admin)
   uploaded a photo, that photo shows for everyone, everywhere:
   Home, Departments, All Teachers, search, Top 10, teacher profile,
   dashboards and the Admin Panel.
2. **Default photo hidden by admin** — initials show (see below).
3. **Default BRUR photo** — the photo from the BRUR website.
4. **Initials** — if there is no photo at all.

### Teacher: change or remove your photo

Sign in as a teacher → **Profile**. Your BRUR website photo is shown
by default. Choose a new photo and it will show for everyone. Tap
**Remove my photo** and your default BRUR photo comes back (or
initials, if you have no default photo).

### Admin: hide a default photo / reset to default

Admin Panel → **Teachers**. The header now shows the photo coverage
(how many of the real teachers have a BRUR photo, how many do not,
and how many have a changed photo), and each teacher row shows a
photo badge (BRUR photo / Changed photo / No photo / Default photo
hidden). Open a teacher's dashboard to see which photo is showing,
then:

- **🙈 Hide default photo** — use this if a teacher objects to their
  BRUR website photo. Visitors will see initials instead (a changed
  photo still wins). Tap **👁️ Show default photo** to bring it back.
- **↩️ Reset to default photo** — shown when a changed photo exists.
  It removes the changed photo, so the default BRUR photo shows
  again (or initials, if there is no default / it is hidden).

Honest limit: these are local copies, so if BRUR updates a teacher's
photo on their website later, our copy will not change automatically
— the teacher can change their own photo here any time, or you can
upload a newer one for them from the Admin Panel.

## What is new in v3.10 — suspend teacher/student + safe scale fixes

> **⚠️ Publish the rules from THIS zip before testing — one single
> publish:** the `firestore.rules` in v3.10 adds suspend (student +
> teacher), the private teacher-suspension reason storage, the
> eligible-batch setting, and a stronger rating rule, on top of
> everything from v3.5–v3.9. Those rules are still unpublished, so
> this is still **one single publish step** covering batch + teacher
> photo + device lock + admin panel + teacher emails + suspend:
> Firebase → Firestore → Rules → paste the full text of
> `firestore.rules` from this zip → Publish. Do that before testing
> suspend, sign-in, rating, photo, the device lock, the admin panel,
> adding a teacher email, or adding a teacher. Without the new
> rules, suspending will fail and the admin panel may say the rules
> blocked the admin data.
>
> A separate audit of future problems and solutions is kept next to
> this folder at `../BRUR-TAS-Future-Problems-and-Solutions.md`
> (it is not inside this zip).

### Suspend a student (step by step)

1. Admin Panel → **Students** tab. Find the student (search works)
   and tap **⛔ Suspend** — or open their dashboard and tap
   **⛔ Suspend student** there.
2. Optionally write a **reason** (the student will see it), and
   decide about the checkbox **"Also delete all ratings given by
   this student"** (it starts unticked — normally leave it unticked
   so their ratings stay).
3. Tap **⛔ Suspend this student**.

What happens: the student is signed out and cannot sign in, open
their dashboard, rate, or update a rating while suspended. They see
exactly: *"Your account has been suspended by the developer. You
cannot rate teachers while suspended. If you think this is a
mistake, contact the developer."* — plus your reason, if you wrote
one. Firebase rules also block their ratings directly, and the
student cannot unsuspend themselves. The **⛔ Suspended** filter
button at the top of the Students tab shows only suspended students,
with a count. Tap **✅ Unsuspend** to restore access (the reason is
cleared). The admin account itself can never be suspended. A
*pending* registration has no account yet, so it cannot be suspended
— delete the pending registration instead if it should not continue.

### Suspend a teacher (step by step)

1. Admin Panel → **Teachers** tab. Find the teacher and tap
   **⛔ Suspend** — or open their dashboard and tap
   **⛔ Suspend teacher**.
2. Optionally write a **private reason** and tap
   **⛔ Suspend this teacher**.

What happens: students cannot rate this teacher (no Rate button),
they are **excluded from Top 10, Best Teacher and featured
teachers**, their card/profile shows a red **Suspended** badge, and
they cannot claim or sign in — they see: *"Your teacher account has
been suspended by the developer. If you think this is a mistake,
contact the developer."* plus your reason. **The reason is private:**
it is stored separately where only you and that teacher can read it,
never on the public teacher list. Their existing ratings are
**preserved** and count again when you tap **✅ Unsuspend**. The
**⛔ Suspended** filter button shows only suspended teachers, with a
count (the 3 teachers already marked Suspended in the BRUR list are
included and behave the same). Setting **Status = Suspended** in the
edit form also suspends, and setting it back to **Active**
unsuspends — the two stay in sync.

### Safe scale fixes (nothing for you to do)

- **Photo compression:** a normal phone photo (up to 10 MB) is now
  accepted and compressed in the browser to a small 512×512 JPEG
  before saving — for profile photos, teacher photos, and photos
  you add in the Admin Panel. Pages load faster and the free quota
  lasts longer. If a photo cannot be compressed in that browser and
  is too large, the site asks for a smaller photo instead of saving
  a huge one.
- **5-minute public cache:** ratings, teacher photos, teacher
  changes and site settings are remembered in the visitor's browser
  for 5 minutes, so repeat visits skip those database reads. Any
  change made on that device (rating, admin edit, settings,
  suspend/unsuspend) clears the cache immediately. Honest
  trade-off: a change made by someone else can take up to 5 minutes
  to appear on a device that already visited.
- **Admin list pagination:** Students, Ratings, Devices (and
  Teachers) show 50 rows at a time with a **Show more** button, so
  the panel stays fast as accounts grow. Search and filters still
  cover everyone, and the counts stay correct.
- **Eligible batch setting:** Admin Panel → **Site Settings** →
  **Eligible student batches** (default **12th–18th**). Next year
  you can move the range (for example 13–19) and the student form
  will offer the extra batch automatically. **⚠️ Rules warning:**
  Firebase rules still enforce 12th–18th, so if you save a different
  range, registrations outside 12th–18th will be rejected by
  Firebase until `firestore.rules` is updated and re-published. The
  settings page warns you about this before saving. Keep 12–18 for
  now.
- **Security (XSS) check:** every place where user-written text
  (feedback, names, emails, student IDs, reasons, announcement,
  search text) is shown was checked and is escaped; a few gaps were
  fixed (feedback Report buttons, teacher links, score/year display,
  and profile links now only allow http/https addresses).
- The app cache was bumped to `brur-tas-v3.10`, so installed apps
  pick up this version automatically.

## What is new in v3.9 — add missing teacher emails + add teachers, no code

83 of the 216 real BRUR teachers have **no email listed** on
brur.ac.bd, so they cannot sign in or claim their account yet. From
v3.9 you can fix that yourself in the Admin Panel when a teacher
contacts you — **no code, no GitHub, no file editing**. Adding a
brand-new teacher is also one form in the same place.

### A teacher contacts you with their email (step by step)

1. Open the **Admin Panel** (footer → Developer Admin →
   Sign in as Admin with Google as **mjhmbrur@gmail.com**).
2. Open the **Teachers** tab. At the top you will see the counts:
   total teachers, **how many have no email yet**, how many have an
   email, and how many are hidden.
3. Tap the gold **📧 Missing email** button. Now only teachers with
   no email are shown, each with a **📧 No email yet** badge. You can
   still search by name or department inside this list.
4. Find the teacher and tap **📧 Add email**.
5. Type the email **the teacher themselves gave you** and tap
   **💾 Save email**. It can be their official @brur.ac.bd address
   **or a personal email such as Gmail** — because you approved it,
   it will work for claiming their account.
6. You will see: *"Email saved. [Teacher name] can now sign in as a
   teacher with this email."* The Missing email count goes down by
   one immediately.
7. Tell the teacher: open the website → **Sign in → Teacher** →
   select their department and name → enter **that exact email** →
   **Continue with Google** using that account. Their teacher
   dashboard will open.

Teachers who already have an email show **✏️ Update email** instead.
If you save an email that already belongs to another teacher, the
site **blocks it and tells you which teacher has it** — one email
can belong to only one teacher. If you added an email by mistake,
open **Update email** and tap **Remove the email I added**; the
teacher goes back to "No email yet" (or to their originally listed
email, if they had one).

### Add a new teacher (step by step, no code)

1. Admin Panel → **Teachers** tab → the **➕ Add a new teacher** form
   at the top.
2. Fill in **Full name**, **Designation** (or type another
   designation), **Department**, and **Status**.
3. Add the teacher's **email** if they gave you one, so they can sign
   in. You can also add it later from **Missing email**.
4. Optionally choose a **photo** (a normal phone photo is fine — it is compressed automatically; see v3.10 below). If you skip
   it, the teacher can add their own photo after signing in, or you
   can add it later from their dashboard.
5. Tap **➕ Add new teacher**. They appear immediately on Home,
   Departments, All Teachers and search, current students
   (12th–18th Batch) of their department can rate them, and the
   teacher counts update automatically. You can edit or delete an
   added teacher any time from their dashboard in the Teachers tab.
   If an added teacher already has ratings and you delete them, the
   site warns you first: those ratings stay in the database but will
   no longer show anywhere.

### Safety — please read

- **Only add an email the teacher themselves gave you.** That email
  becomes their account key: whoever signs in with Google using it
  becomes that teacher on the site. If a stranger gives you an email
  for someone else's name, do not add it.
- **Teacher emails are never shown publicly** — not on cards, not on
  teacher pages, not in search. An email you add is stored in a
  private, admin-only list in Firestore. It is **not** stored in the
  public teacher-changes list, so visitors (even technical ones
  reading the database) cannot read it. The website only keeps a
  scrambled (SHA-256 hashed) check so the right teacher can claim
  with the exact email you approved, without the email itself being
  readable or listable.
- Honest limit: the 133 emails already listed on brur.ac.bd are
  public information from the university website, and they are in
  the site's teacher list file, as before. Only emails **you** add
  get the private storage described above. A teacher's email is
  shown to you in the Admin Panel only.
- A personal email works **only** for the exact teacher you added it
  to. Another person entering a personal email for a different
  teacher will be rejected, in the website and in the Firebase
  rules.

**⚠️ Publish the rules from THIS zip before testing:** the
`firestore.rules` in v3.9 adds the private teacher-email storage and
the rule that an admin-approved email may claim its teacher, on top
of the admin panel, device lock, University Batch (12th–18th only)
and public teacher-photo rules. You have not published the
v3.5/v3.6/v3.7/v3.8 rules yet, so this is still **one single publish
step** covering batch + teacher photo + device lock + admin panel +
teacher emails: Firebase → Firestore → Rules → paste the full text
of `firestore.rules` from this zip → Publish. Do that before testing
sign-in, rating, photo, the device lock, the admin panel, adding a
teacher email, or adding a teacher. Without the new rules, the
admin panel will say the rules blocked the admin data, and an
admin-added email cannot claim a teacher.

## What is new in v3.8 — full secure Admin Panel

From the Admin Panel you can now **see everything and change any
information on the website**, live, without editing files or uploading
the site again.

### How to open the Admin Panel (step by step)

1. Open the website and click **Developer Admin** in the footer
   (you can also open `#/admin`).
2. Click **Sign in as Admin with Google** and choose
   **mjhmbrur@gmail.com**. Only this Google account is the admin.
   Firebase itself checks this verified email before giving any admin
   data. (Since v3.12 there is no passcode step.) A verified admin
   sign-in also marks this device as your admin device (multiple
   accounts allowed here, as in v3.7). If you sign in with any
   other Google account, you will see "This Google account is not the
   admin account." and no admin data will load.
3. The Admin Panel opens with six tabs: **Overview, Teachers,
   Students, Ratings, Devices, Site Settings**.

> ⚠️ Signing in as admin **switches the current signed-in account on
> this browser** to the admin Google account. If you were testing a
> student or teacher account here, sign back in to it afterwards.
> Use **Sign out admin** in the panel when you finish.

### What you can see and change in each tab

- **📊 Overview:** registered students, claimed teacher accounts,
  total ratings, average score, devices claimed, pending student
  registrations, your admin-device allowance, reported feedback,
  export and cache tools.
- **👩‍🏫 Teachers:** search all teachers and open any teacher's admin
  dashboard — photo, designation, department, status, official email
  (admin only), average, rating count, distribution, department rank,
  Top 10 position, Best Teacher status, and **all feedback that
  teacher received, with the student who gave it** (name, email,
  batch, department). You can edit or delete any rating from there.
  You can also edit the teacher's name, designation, department,
  status (Active / On Study Leave / On Leave / Suspended), official
  email and photo, **hide/unhide** a teacher, **add a brand-new
  teacher**, delete a teacher you added, or reset a teacher back to
  the original BRUR information. Changes appear live for every
  visitor; hidden teachers disappear from Home, Departments, Teachers,
  Top 10 and search and cannot be rated; added teachers appear
  everywhere and can be rated by their department's students; the
  teacher counts on the site update automatically.
- **🎓 Students:** search all registered students and open any
  student's admin dashboard — name, email, department, student ID,
  year, semester, batch, device claim, and **all ratings they gave**
  (teacher, score, feedback, date), with edit/delete per rating. You
  can edit student information (batch must stay 12th–18th), delete a
  pending registration, and delete a student's whole account data
  (profile + their ratings + device claim + registration information)
  after a strong confirmation.
- **⭐ Ratings:** every rating/feedback in one list, searchable and
  filterable by teacher, student, department, score and feedback
  text. Edit the score and feedback, or delete a rating (with
  confirmation).
- **📱 Devices:** every claimed device, with the account that claimed
  it. **Free this device** helps a shared-device student without
  opening the Firebase console.
- **⚙️ Site Settings:** change the announcement bar text, the Home
  hero headline and subtitle, and the Student / Teacher / General
  guideline lists (one rule per line). Save, and visitors see the new
  text on their next page load. Reset brings back the original text.

### Safety warnings — please read

- **Never share the admin Google account (mjhmbrur@gmail.com) or its
  password with anyone.** Whoever signs in with it is the admin and
  can see and change everything.
- Students are anonymous **to teachers** — that promise still holds,
  and teachers can never see who rated them. Only you, the admin, can
  see who gave which feedback, for corrections and reports. Use that
  power carefully and fairly.
- **Deleting is permanent.** Deleted ratings, students, pending
  registrations and devices cannot be brought back.
- **Changing a teacher's official email changes which Google account
  can claim that teacher.** Use an official @brur.ac.bd address (a
  department address such as @ban.brur.ac.bd also works). A teacher
  who already claimed their profile keeps their account; the new
  email matters for a future claim.
- To hide the TEST teacher before the final public launch, use
  Teachers tab → open the test teacher → **Hide teacher**. Visitors
  will then see 216 teachers.

### Honest limits of the Admin Panel

- Deleting a student's account data deletes their **BRUR-TAS data
  only**. It cannot delete their Google account itself, and you
  cannot change any user's Google email or password — only Google
  can do that.
- The original BRUR teacher list file (`data.js`) still exists
  underneath. Your admin changes are saved on top of it in Firestore
  (`teacher-overrides`) and shown to everyone; "Reset to original"
  removes your changes for that teacher. Site text changes live in
  Firestore (`site-settings/public`) the same way. If Firestore
  cannot be reached, visitors simply see the original list and text.
- A teacher you add can be rated immediately. *(Updated in v3.9:)*
  for that teacher to claim their account, the email you added for
  them works even if it is a personal email, because you approved
  it. See "What is new in v3.9" above.

**⚠️ Publish the rules from THIS zip before testing:** the
`firestore.rules` in v3.8 adds the admin panel security (only
mjhmbrur@gmail.com can read all profiles/student information/devices
or write teacher overrides and site settings) on top of the device
lock, University Batch (12th–18th only) and public teacher-photo
rules. You have not published the v3.5/v3.6/v3.7 rules yet, so this
is still **one single publish step** covering batch + teacher photo +
device lock + admin panel: Firebase → Firestore → Rules → paste the
full text of `firestore.rules` from this zip → Publish. Do that
before testing sign-in, rating, photo, the device lock or the admin
panel. Without the new rules, the admin panel will say the rules
blocked the admin data.

## What is new in v3.7

1. **One account per device.** From one phone or computer, only **one**
   account can be opened. The first student or teacher account opened
   on a device claims that device. If someone then tries to open a
   second account on the same device — student or teacher — it is
   blocked, they are signed out cleanly, and they see exactly:
   "An account has already been opened from this device. Only one
   account is allowed per device. If this is your own account, sign in
   with that account. If you need help, contact the developer."
   The message never says whose account it is. Signing back in with
   the **same** account on the same device always works normally.
   Existing users who sign in for the first time after this update
   claim the device they are using, if it is still free.
2. **You do NOT need to provide any device information.** No IMEI, no
   serial number, no phone model — nothing. Browsers cannot read a
   true hardware ID (that is blocked for privacy). Instead, the site
   creates a random device ID inside that browser and remembers which
   account opened there. Only a scrambled (SHA-256 hashed) version of
   that ID is saved in Firestore, in a new `devices` collection, with
   only the account ID, its role (student/teacher) and timestamps —
   no email, no name, no IP address, no hardware information.
3. **Only the admin's device may open multiple accounts.** To make a
   device your admin device, open **Developer Admin** in the footer
   and sign in as Admin with Google once. That browser is then allowed
   multiple accounts, so you can open and test student and teacher
   accounts there. The admin page shows this clearly and has a button
   to turn the admin-device allowance **OFF** again on that device
   (and back ON). This allowance lives in that browser only: if you
   clear browser data, use Incognito, or use another browser or
   phone, just sign in as Admin with Google once there.
4. **Your own emails are exempt.** junaed.12220017@student.brur.ac.bd
   (your test teacher) and mjhmbrur@gmail.com are never blocked by the
   device rule and never claim a device. One small note: to open a
   brand-new **student** account with an exempt email on a device that
   is already claimed by someone else, sign in as Admin with Google on that
   device first — the site only learns the email after Google sign-in,
   and the device check for a new student form happens before that.
5. **Order of the checks (students).** University Batch eligibility is
   still checked first, exactly as in v3.5: 1st–11th Batch sees the
   eligibility message and nothing is saved. Only after that does the
   device check run — and it runs **before** any student information
   is saved, so a device-blocked attempt leaves no half-finished
   registration behind. Teacher accounts are device-checked before
   the teacher profile is created.

> **Honest limits of the device lock:** this is a strong casual lock,
> not a perfect one. Clearing browser data, using an Incognito /
> Private window, a different browser, or a different phone/computer
> looks like a new device, so a determined person can get around it.
> Also think about **shared devices**: if two real students share one
> phone or computer, the second student will be blocked. That is the
> rule working as requested — only one account per device.
>
> **How the admin frees a device:** in Firebase, go to Firestore →
> Data → the `devices` collection, and delete that device's document.
> The document names are scrambled hashes (for privacy), so you
> cannot tell which document belongs to which student just by looking
> — the practical way is: delete the document(s), then ask the student
> to try again; their account will claim the device fresh. Deleting
> **all** documents in `devices` resets everyone (each person's next
> sign-in claims their device again). Nobody can delete a device
> claim from the website itself — only you, in the Firebase console.

**⚠️ Publish the rules from THIS zip before testing:** the
`firestore.rules` in v3.7 adds the new `devices` rule on top of the
University Batch (12th–18th only) and public teacher-photo rules.
You have not published the v3.5/v3.6 rules yet, so this is still
**one single publish step** covering batch + teacher photo + device
lock: Firebase → Firestore → Rules → paste the full text of
`firestore.rules` from this zip → Publish. Do that before testing
sign-in, rating, photo or the device lock.

## What is new in v3.6

1. **Download BRUR-TAS as an app — mobile and PC.** The website is now
   an installable app (a PWA). On Android and on a PC, Chrome/Edge can
   install it with one tap: it gets its own BRUR-TAS icon on the Home
   Screen / desktop and opens full-screen in its own window, like a
   real app — no Play Store, no cost. On iPhone/iPad, Safari installs
   it with Share → "Add to Home Screen". The app shell is also saved
   on the device, so the site opens fast and still shows its pages
   when the internet is weak or off (sign-in and ratings still need
   internet, as before).
2. **Warm welcome on the first visit.** The first time someone opens
   the site, after about a second they get a warm welcome pop-up:
   "Welcome to BRUR-TAS!", a short line about the Begum Rokeya
   University, Rangpur Teachers Assessment System, and the question —
   would they like to install BRUR-TAS as an app for future use?
   **"Yes, install the app"** starts the install (or shows simple
   step-by-step instructions on iPhone/iPad and other browsers without
   an automatic install button). **"Not now"** closes it. The welcome
   is shown **only once** — whichever button they choose, it never
   pops up again on later visits, and it never appears inside the
   installed app.
3. **"Install app" button for later.** Anyone who said "Not now" can
   still install any time from the gold **📲 Install app** button in
   the menu (including the mobile menu) or the footer. Once the app
   is installed, those buttons hide themselves.
4. **Faster header.** The header, footer and browser-tab icon now use
   the new small app icon (`icon-192.png`, 13 KB) instead of the
   1.1 MB logo file, so every page loads faster, especially on mobile
   data. Your original logo files are still in the zip, unchanged.

> **Honest note about installing:** the real one-tap install prompt
> only works on the live HTTPS website (GitHub Pages). On localhost
> you can test the welcome pop-up, and Chrome may allow install
> testing, but the true test is after you upload to GitHub Pages and
> open https://mjhmbrur-mj.github.io/BRUR--tas/ on a phone and a PC.
> Installing does not work from a `file://` page opened from a folder.
> iPhone/iPad Safari has no automatic install prompt (Apple does not
> allow one), so iPhone users who tap "Yes" see the short
> Share → "Add to Home Screen" instructions instead — that is normal.

**Rules note for v3.6 (superseded by v3.7):** v3.6 did not change
`firestore.rules` from v3.5. In v3.7 the rules also add the device
lock, so publish the `firestore.rules` from this v3.7 zip (Step 3
below) — one publish covers University Batch, teacher photo and
one-account-per-device. The welcome pop-up and app install do not
need Firebase.

## What is new in v3.5

1. **Begum Rokeya University identity on Home.** The Home hero now shows a
   large photo of the Begum Rokeya University, Rangpur main gate
   (`brur-campus.jpg`, a local file in this zip — not hotlinked), with a
   navy gradient and caption, so students and teachers immediately know
   this site is for BRUR. The headline, search bar and actions are still
   there, and the BRUR-TAS logo is still in the header.
2. **Only current students can register and rate — University Batch
   instead of Session.** The student form no longer asks for Session. It
   asks for **University Batch** (1st Batch to 18th Batch). The form does
   not say which batches are eligible while the student is choosing.
   After they submit: **12th to 18th Batch are eligible** and continue to
   Google sign-in as before; **1st to 11th Batch are not eligible** —
   nothing is saved, no Google button is shown, and the student sees
   exactly: "You are not eligible for the rating. Only current student
   can rate their Teachers." The Firestore rules enforce the same
   12th–18th rule, so it cannot be bypassed. Old student profiles that
   still have a Session instead of a Batch still open their dashboard.
3. **Colourful premium boxes everywhere.** One consistent combination —
   deep navy + gold + soft sky/teal tints — is used for every box:
   Home cards, department cards, teacher cards, Top 10, Rules &
   Guidelines boxes, dashboard stat cards and profile cards. No plain
   white boxes any more, and not a different colour per box. Boxes have
   a soft gradient, a gold top accent, a shadow, and lift gently with a
   gradient shift when you hover or tap.
4. **Student dashboard and Profile are more dynamic.** Navy/gold stat
   cards with animated numbers, staggered card reveal, animated rating
   bars, and your University Batch shown in the welcome and profile.
5. **Teacher dashboard and Profile get the same treatment.** Navy/gold
   stat cards (average, total ratings, department rank, Top 10 rank),
   animated distribution bars, anonymous feedback in the same premium
   box style, and your public photo. Teachers still have no Rate
   buttons and still see only their own feedback.
6. **Stylish dynamic menu bar.** Sticky navy gradient menu with a glass
   effect, gold active page pill, animated gold underline, matching
   Sign in / Dashboard / Profile / Log out buttons, and a slide-in
   mobile menu with large tap targets that closes after you choose a page.
7. **Fast and mobile friendly.** No new libraries and no large new
   files — the campus photo (148 KB) is the only new image, and it is
   local with its size set so the page does not jump. The page is shown
   immediately while ratings and teacher photos load from Firestore in
   parallel. Everything is one-column and readable on a phone, with no
   sideways scrolling and tap targets of at least 44px.

**⚠️ Re-publish the rules before testing:** the `firestore.rules`
in this zip must be published in Firebase (Step 3 below) before
you test sign-in, rating or teacher photo, because the student rules
use University Batch (only 12th–18th Batch allowed) and the public
teacher-photo rule. If you test with older rules, new student
registration will be blocked.

## What v3 fixes (compared with the live site)

1. **Student sign-in now works with the NEW Firebase project.** The old
   project `brur-ats` was shut down, and its database was Enterprise
   edition with MongoDB compatibility, which the Firestore API cannot use
   at all — that is why the student form always said "cannot reach Cloud
   Firestore". v3 uses the new project `brur-tas-f3f04`. See the big
   warning in "Set up Firebase" below.
2. **Ratings are now shared, in Firestore.** Before, a rating was saved
   only in the visitor's own browser, so every device had its own Top 10
   and nothing was shared. Now ratings are saved in the Firestore
   collection `ratings`, so Top 10 and Best Teacher are the same for
   everyone. A copy is kept in the browser only so the page can still
   show averages while Firestore is loading.
3. **Teacher emails are in the site.** 133 verified emails from
   brur.ac.bd are in the teacher data, used only to prefill/check
   teacher sign-in and never displayed. (Teacher mobile numbers were
   removed from the public data in v3.12 — the site never showed
   them.) Teachers with no listed email enter their own @brur.ac.bd
   address, or the exact email you approved in the Admin Panel.
4. **No teacher OTP in v3.** OTP is future work. In v3, a teacher is
   verified by Google sign-in with the exact official email listed for
   them (or, if none is listed, an @brur.ac.bd / BRUR-subdomain email
   they enter and then sign in with through Google).
5. **No admin passcode any more (v3.12).** Developer Admin opens
   only with Google sign-in as mjhmbrur@gmail.com, checked by
   Firebase itself. See "Step 5" below.
6. **Your personal student email is removed from the footer.** It is no
   longer published on every page.
7. **Teachers on leave cannot be rated.** Teachers marked Suspended,
   On Leave or On Study Leave show their status and have no Rate button.
8. **Near-identical names are easier to tell apart.** Cards and search
   results show designation + department next to every name.
9. **Small bugs fixed:** the "sign in as a Student" link in the rating
   pop-up now opens the student form directly; the empty-form error
   "Please complete all fields" now shows once, not twice; pages no
   longer fade in from almost white for a second; a wrong department
   address now shows "Department not found" instead of silently loading
   the department list.
10. **Better error messages.** If saving fails, the site now logs the
    real Firebase error (code + message) in the browser console, and the
    message on screen tells you whether it is the database being
    unreachable, the rules blocking it, or a sign-in provider being off.

## What is new in v3.1

1. **Animations, but fast and subtle.** The 22 / 6 / 217 totals count up when the hero appears, cards slide in one after another as you scroll, the logo floats gently, rating-distribution bars fill up, and buttons and cards lift a little when you hover. Nothing is slow — pages never go blank or pale while loading, and all animation turns off if your device is set to reduce motion.
2. **Guidelines, rewritten to the exact rules.** The Home page Rules & Guidelines now has all three groups: Student Guidelines (9 rules), Teacher Guidelines (8 rules) and General Platform Guidelines (6 rules). The footer link "Student, teacher & visitor rules" scrolls straight to them.
3. **Dynamic dashboards after login.** After signing in, you land on your own dashboard instead of a plain profile page:
   - **Student dashboard:** your name, department, year, semester and University Batch; live cards for teachers in your department, ratings you gave in 2026, teachers left to rate, and your average score given; your ratings list with an **Update** button; a list of your teachers to rate (only your own department); and your department's Best Teacher and top teachers.
   - **Teacher dashboard:** your average /10, total ratings in 2026, your rank in your department and in the University Top 10, Best Teacher status, your rating-distribution bars, and your anonymous feedback only — no student names or emails anywhere, and no Rate buttons.
   - If you open a dashboard while signed out, you get a clear "Please sign in" page with a Sign in button, not a silent jump back to Home.
4. **You can update a rating later in the year.** On your student dashboard, or on a teacher page you already rated, use **Update my rating** to change your score and feedback for that teacher in 2026. It replaces your earlier rating — it never creates a second one. The Firestore rules were updated to allow only you to update your own rating (same teacher, same year, score 1–10). **Re-publish `firestore.rules` in Firebase (Step 3) if you already published the v3 rules.**
5. **Footer fixed.** The bottom line is now short and wraps cleanly on a phone. Your personal student email is still nowhere on the site.

## ⚠️ WARNING — read this before you create the database

The old failure happened because the old database was created as
**Enterprise edition with MongoDB compatibility**. That mode cannot be
used by the Firestore API your website uses, and **the mode cannot be
changed afterwards** — the only fix is a new database.

When you create the database in Step 2 below, choose:
- **Standard edition** (not Enterprise)
- **Firestore in Native mode** (not MongoDB compatibility)
- Location **asia-south1**
- **Start in production mode**

If you pick Enterprise / MongoDB compatibility again, the student form
will fail with the same "cannot reach Cloud Firestore" error, and you
will have to delete the database and start again.

## Set up Firebase — step by step (do it in this order)

Do this on your PC, in Chrome. Sign in with the same Google account
every time.

### Step 1 — Create the Firestore database (Standard / Native mode)

1. Go to https://console.firebase.google.com/ and open project
   **brur-tas-f3f04**.
2. On the left menu, click **Firestore** (under Project shortcuts).
3. Click **Create database**.
4. Choose **Standard edition**. Do **NOT** choose Enterprise.
5. Choose **Firestore in Native mode**. Do **NOT** choose MongoDB
   compatibility.
6. Location: choose **asia-south1 (Mumbai)**. You cannot change this later.
7. Choose **Start in production mode**, then click **Create**.
8. Wait 1–2 minutes until the empty database page appears.

### Step 2 — Turn on Anonymous and Google sign-in

1. On the left menu, click **Authentication**.
2. Click the **Sign-in method** tab at the top.
3. **Anonymous**: if it says Disabled, click it, turn on **Enable**,
   click **Save**.
4. **Google**: if it says Disabled, click it, turn on **Enable**,
   choose a support email, click **Save**.
5. Still in Authentication, click **Settings**, then **Authorized
   domains**. Make sure **mjhmbrur-mj.github.io** is in the list.
   If it is not, click **Add domain**, type
   `mjhmbrur-mj.github.io`, and click **Add**.

### Step 3 — Publish the Firestore rules

The file `firestore.rules` in this zip does nothing until you put it in
Firebase.

1. Go back to **Firestore** on the left menu.
2. Click the **Rules** tab at the top.
3. Delete everything in that box, and paste the full text from
   `firestore.rules` in this zip.
4. Click **Publish**. Wait until it says the rules were published.

These rules allow: a signed-in current student (12th–18th Batch only)
to save their own information and profile; a signed-in student to save
one rating per teacher per year, only for their own department, score
1–10 only; anyone to read ratings (a rating has no student name or
email in it, only an anonymous ID, a score and anonymous feedback);
anyone to read teacher photos, while only the owning teacher can
change their own photo; a signed-in account to claim one device
for itself (the `devices` collection — only an account ID, role and
timestamps); and, from v3.8, only the admin Google account
(mjhmbrur@gmail.com, verified) to read all profiles, student
information and devices, edit/delete ratings, free devices, and write
teacher overrides and site settings (which everyone can read, so
admin changes appear live). Everything else is denied. **Publish the rules from this zip
before testing** — older rules still expect Session instead of
University Batch, without the `devices` rule the
one-account-per-device check cannot work, and without the v3.8 admin
rules the Admin Panel cannot load or save anything.

### Step 4 — Web app config (already done in this zip)

The real web-app config for project `brur-tas-f3f04` is **already
filled in** in `firebase-auth.js` in this zip — you do not need to
paste anything. If you ever create a different web app, open
`firebase-auth.js` and replace the values in `firebaseConfig` with
the ones from Firebase: Project settings (gear icon) > Your apps >
Web app. Do **not** paste the old `brur-ats` values.

### Step 5 — Admin Google account (already set, no passcode)

The admin Google account is **mjhmbrur@gmail.com**. There is **no
admin passcode** since v3.12 — nothing secret sits in the public
code. To open the Admin Panel: footer → **Developer Admin** →
**Sign in as Admin with Google** → choose mjhmbrur@gmail.com.
Firebase protects the admin data with that account; any other
Google account is denied and sees no admin data. A verified admin
sign-in also marks that browser as your admin device (multiple
accounts allowed). Do not share the admin Google account with
anyone, and turn on 2-Step Verification for it.

### Step 6 — Upload to GitHub

1. Go to your GitHub repository **mjhmbrur-mj/BRUR--tas**.
2. Upload all the files from this zip, replacing the old files with
   the same names. Keep the file names and folder layout exactly as
   they are in the zip — the site expects `index.html`, `app.js`,
   `styles.css`, `data.js`, `firebase-auth.js`, `firestore.rules`,
   `brur-campus.jpg`, `brur-building.jpg`, `brur-gate-night.jpg` and
   the logo files
   at the top level. **Upload the new app files too** —
   `manifest.webmanifest`, `service-worker.js`, `icon-192.png`,
   `icon-512.png`, `icon-maskable-512.png` and `apple-touch-icon.png`
   must sit at the top level next to `index.html`, or the app install
   will not work. **Also upload the whole `default-teacher-photos/`
   folder** (159 small teacher photos, since v3.11) keeping that
   folder name — without it, default teacher photos will not show.
3. Wait 1–2 minutes for GitHub Pages to publish the new version.
4. Open https://mjhmbrur-mj.github.io/BRUR--tas/ and hard-refresh
   with **Ctrl + Shift + R**.

## How to test (do this after uploading)

1. **Student form saves (eligible batch):** Sign in as a Student, fill
   in Full Name, Department, Student ID, Current Year, Current
   Semester and University Batch (use 12th Batch or above for this
   test), click Submit. It should say "Information saved" and offer
   "Continue with Google". In Firebase, Firestore > Data, you should
   now see a `students info` collection with your document, with a
   `batch` field and no `session` field.
2. **Google login works:** Click Continue with Google, choose your
   Google account. You should land on your student dashboard, with your
   department shown.
3. **Rate your own department:** Go to your department's page and rate
   a teacher 1–10 with feedback. It should say your rating was
   submitted, and the teacher's average and count should change.
4. **Another department is blocked:** Open a teacher from a different
   department. You should see "Department locked" and no rating form.
5. **Once per year:** Try to rate the same teacher again. You should
   see "You already rated this teacher in 2026." (with an Update button
   to change your rating).
6. **Teacher login:** Sign out, sign in as a Teacher, pick your
   department and name. If the teacher has a listed email, it is
   pre-filled — sign in with Google using that exact email. You should
   see your own feedback only.
7. **Top 10 is shared:** Open the site in a different browser or on
   your phone. The same Top 10 and the same averages should appear.
8. **On-leave teachers:** A teacher marked Suspended or On Study
   Leave has no Rate button.
9. **Dashboards:** After student login you land on your student
   dashboard with your department, your ratings and teachers left to
   rate. After teacher login you land on your teacher dashboard with
   your average, your rank and only your own anonymous feedback.
   Opening a dashboard while signed out shows "Please sign in".
10. **Update a rating:** On your student dashboard, click Update on
    a rating you gave, change the score, and save. Your old rating
    must be replaced, not counted twice.

11. **Home campus image:** Open Home. You should see the Begum Rokeya
    University, Rangpur main-gate photo in the hero, with the headline
    and search still working. On a phone it should be full-width below
    the headline, with no sideways scrolling.
12. **Ineligible batch is blocked:** Sign out, sign in as a Student,
    fill in every field with **11th Batch**, and submit. You should see
    exactly "You are not eligible for the rating. Only current student
    can rate their Teachers." — with no Google button, and nothing new
    saved in Firestore. The form must not warn you about eligibility
    while you are choosing the batch.
13. **Eligible batch is allowed:** Repeat with **12th Batch**. It should
    save, offer Continue with Google, and land on the student dashboard
    showing your batch.
14. **Colourful premium boxes:** Check Home, All Departments, All
    Teachers, Top 10 and the Rules & Guidelines boxes. Every box should
    use the same navy/gold/sky-teal gradient style — no plain white
    boxes, and not a different colour for each box.
15. **Dashboards and menu:** Student and teacher dashboards and
    Profile pages should show navy/gold stat cards and animations.
    On a phone, tap the menu button: the navy menu should slide in,
    every item should be easy to tap, and it should close after you
    choose a page.
16. **Teacher photo is public:** Sign in as a Teacher (your test
    teacher), change the photo on the Profile page, then log out and
    open that teacher as a guest. The new photo should appear on the
    teacher card and profile page for everyone.

17. **First-visit welcome:** Open the site in a fresh Incognito /
    Private window. After about a second, the warm welcome pop-up
    should appear once, with "Yes, install the app" and "Not now".
    Click "Not now", then reload the page — the welcome must **not**
    appear again.
18. **Yes means install:** In another fresh Incognito window, click
    "Yes, install the app". On Android/PC Chrome or Edge the real
    install prompt should appear (on the live GitHub Pages site); on
    iPhone/iPad or Firefox you should see the step-by-step install
    instructions for your device, with a "Got it" button.
19. **Install later:** After saying "Not now", use the gold
    **📲 Install app** button in the menu (on a phone, open the ☰
    menu first) or the footer link. The same install flow should
    start.
20. **Install on Android:** After uploading to GitHub Pages, open
    https://mjhmbrur-mj.github.io/BRUR--tas/ in Chrome on an Android
    phone and install. The BRUR-TAS icon should appear on the Home
    Screen and open the site full-screen, like an app.
21. **Install on PC:** Open the live site in Chrome or Edge on a
    computer and install (address-bar install icon, or the Install
    app button). BRUR-TAS should open in its own window with the
    BRUR-TAS icon.
22. **Install on iPhone:** Open the live site in Safari, tap
    Share → "Add to Home Screen" → Add. The BRUR-TAS icon should
    appear and open full-screen. Inside the installed app, the
    welcome pop-up and Install app buttons must not appear.
23. **Normal website still works:** In a normal browser tab (not
    installed), Home, departments, teachers, sign-in, rating and
    dashboards must all work exactly as before.

24. **One account per device (second account blocked):** In a normal
    browser window (not Incognito, and NOT a device where you have
    unlocked Developer Admin), register/sign in as student A and reach
    the dashboard. Log out. Now try to open a different account B in
    the same browser — a new student registration, an existing student
    sign-in, or a teacher sign-in. It must be blocked with exactly:
    "An account has already been opened from this device. Only one
    account is allowed per device. If this is your own account, sign
    in with that account. If you need help, contact the developer."
    No dashboard for B, and no new student information saved for B.
25. **Same account still works:** In that same browser, sign back in
    as student A. It must work normally and open A's dashboard.
26. **Admin device allows multiple accounts:** On that device, open
    Developer Admin in the footer and sign in as Admin with Google
    (mjhmbrur@gmail.com). You should see that this device is now
    allowed multiple accounts. Log out of
    A and open account B — it must now be allowed.
27. **Turn admin-device OFF:** In Developer Admin, turn the
    admin-device allowance OFF, log out, and try account B again in
    that browser (while the device is claimed by A). The block must
    return. (Turn it back ON while signed in as admin, to
    keep testing with multiple accounts.)
28. **Welcome/install still work:** In a fresh Incognito window the
    first-visit welcome should still appear once, "Yes, install the
    app" should still start the install flow, and the Install app
    button should still be in the menu. Note: Incognito looks like a
    new device, so do the device tests (24–27) in a normal window.

29. **Wrong Google email is denied:** Open Developer Admin in the
    footer, click Sign in as Admin with Google,
    and choose a Google account that is **not** mjhmbrur@gmail.com.
    You must see "This Google account is not the admin account." and
    no admin data. (This switches the signed-in account on this
    browser — sign back in to your test account afterwards if needed.)
30. **Admin email sees everything:** Repeat with
    **mjhmbrur@gmail.com**. The Admin Panel must open with Overview,
    Teachers, Students, Ratings, Devices and Site Settings, and the
    Overview numbers must match your test accounts and ratings.
31. **Teacher dashboard + feedback with student identity:** In the
    Teachers tab, open your test teacher. You must see their average,
    distribution, rank, and every feedback with the student who gave
    it. Edit one rating's score, save, and check the average changes.
32. **Edit teacher information live:** Change a teacher's designation
    or status in the Admin Panel, save, then open that teacher as a
    guest (log out or use another browser). The change must be
    visible. Use "Reset to original" to undo it.
33. **Hide/unhide + add teacher:** Hide the TEST teacher — Home,
    Teachers and search must show 216 teachers and the test teacher
    must be gone. Unhide him — 217 again. Then add a new test teacher
    in Finance and Banking, check he appears and a Finance student
    can rate him, then delete the added teacher.
34. **Student dashboard + given feedback:** In the Students tab, open
    a student who rated someone. You must see their information,
    device status, and every rating they gave. Edit their batch
    (12th–18th only) and save. Delete a pending registration if one
    exists.
35. **Ratings tab:** Search by teacher or student name, filter by
    department and score, edit a rating, then delete a test rating
    and confirm the teacher average changes.
36. **Free a device:** In the Devices tab, free a claimed device.
    The next account that signs in on that device must be allowed and
    claim it again.
37. **Site Settings live:** Change the announcement text and one
    guideline line, save, then reload Home as a guest. The new
    announcement and guideline must appear. Reset to original text
    and reload — the original must come back.
38. **Non-admin cannot open admin data:** As a normal student (or
    guest), open `#/admin`. You must not see any admin data — only
    the Google sign-in step. Teachers must still never see
    who rated them.
39. **Missing email count and filter:** In the Admin Panel Teachers
    tab, check the counts at the top. Before you add any email, it
    must show 217 teachers in total, **83 with no email yet**, 134
    with an email, 0 hidden. Tap **📧 Missing email** — only
    teachers with a **📧 No email yet** badge must show, and search
    must still work inside that list.
40. **Add a missing teacher email and claim:** Pick a missing-email
    teacher (use a test email you control, for example your own
    Gmail, only for this test). Tap **Add email**, save it, and
    check the success message and that the missing count goes down
    by one. Sign out of admin, then sign in as that Teacher: select
    their department and name, enter that exact email, Continue with
    Google — their teacher dashboard must open. Afterwards, remove
    the test email again from the Admin Panel (Update email → Remove
    the email I added) so the real teacher is back to "No email yet".
41. **Duplicate email is blocked:** Try to add an email that already
    belongs to another teacher. It must be blocked with a message
    naming that teacher, and nothing must be saved. Also try a wrong
    email with spaces — it must be rejected.
42. **Add a new teacher, no code:** In Teachers → **➕ Add a new
    teacher**, add a test teacher with an email you control. As a
    guest, check they appear on Home/Departments/All Teachers/search
    with the count increased, a current student of that department
    can rate them, and the teacher can sign in with the email you
    added. Then delete the added test teacher from the Admin Panel.
43. **Teacher emails stay private:** As a guest, open teacher cards
    and pages — no teacher email must be shown anywhere. In the
    Admin Panel, the email you added must show as "Added by admin".
44. **Suspend a student:** In Admin Panel → Students, suspend a test
    student with a reason (leave the delete-ratings box unticked).
    Sign in as that student — you must see the suspended message
    with the reason, no dashboard, and rating must be impossible.
    Their old ratings must still count. Then unsuspend them and
    check sign-in and rating work again. Repeat once with the
    delete-ratings box ticked on a throwaway test student and check
    their ratings are gone.
45. **Suspend a teacher:** In Admin Panel → Teachers, suspend your
    TEST teacher with a reason. As a guest: red Suspended badge, no
    Rate button, and the teacher must be out of Top 10 / Best
    Teacher. Sign in as that teacher — you must see the teacher
    suspended message with the reason. Unsuspend, and check rating,
    rankings and teacher sign-in all return. Also check the
    **⛔ Suspended** filter counts in both Teachers and Students.
46. **Big photo compresses:** Change a teacher photo using a normal
    large phone photo (several MB). It must save successfully and
    appear small and clear on the card for a guest.
47. **Admin pagination + batch setting:** In Students/Ratings/
    Devices, lists show 50 at a time with **Show more** when there
    are more. In Site Settings, eligible batches show **12** and
    **18**; do not change them unless you also update the rules
    (the warning must appear if you try).
48. **Default BRUR photos as guest:** Sign out. On Home, All
    Teachers, a department page, Top 10 (after ratings exist) and a
    teacher profile, most teachers must show their real photo from
    the BRUR website. Find a teacher with no BRUR photo (Admin Panel
    → Teachers shows the coverage counts and a **📷 No photo**
    badge) — their card must show initials, never a blank or broken
    image. On a phone, photos must load as you scroll, without
    slowing the page.
49. **Teacher changes photo → overrides default:** Sign in as your
    TEST teacher (or a teacher with a default photo), Profile →
    change photo. As a guest in another browser, the new photo must
    show everywhere. Then Profile → **Remove my photo** — the
    default BRUR photo must come back for the guest (initials for
    the TEST teacher, who has no default).
50. **Admin hide / reset default photo:** Admin Panel → Teachers →
    open a teacher with a **📷 BRUR photo** badge → **🙈 Hide
    default photo**. As a guest, that teacher must show initials.
    Tap **👁️ Show default photo** and the BRUR photo must return.
    Then upload a changed photo for that teacher, tap **↩️ Reset to
    default photo**, and check the BRUR photo shows again as guest.
51. **Department themes:** Open All Departments — every card must
    have its own icon and accent colour. Open **Finance and
    Banking**: the banner must clearly look like the stock market
    (candlesticks, rising line, ৳ coin). Also check Physics,
    Chemistry, Computer Science and Bangla pages, and teacher cards
    (small department chip). On your phone there must be no sideways
    scrolling and scrolling must stay smooth.

52. **Photos in every department (v3.12):** Open several department
    pages (for example CSE, Chemistry, English, Finance and
    Banking). Teachers who have a BRUR photo must show it on their
    cards; teachers without one show initials. Check All Teachers
    and Top 10 too.
53. **Department headline readable (v3.12):** On each department
    page, the department name, faculty, teacher count and Best
    Teacher text must be clearly readable on the dark banner.
54. **Home slideshow (v3.12):** On Home, the campus image must
    change automatically about every 3 seconds (day gate → academic
    building → gate at night), dots and arrows must work, and
    hovering/touching must pause it.
55. **Developer profile (v3.12):** Footer → Developer profile must
    show Md. Junaed Hossen Mizi, and "Visit my portfolio website"
    must open https://mdjunaed.blogspot.com/ in a new tab.
56. **Admin entry without passcode (v3.12):** Footer → Developer
    Admin must go straight to Google sign-in (no passcode box).
    A wrong Google email is denied; mjhmbrur@gmail.com opens the
    panel and marks the device as the admin device.

If a step fails, press **F12** in the browser, click the **Console**
tab, and look for a red line starting with `BRUR-TAS`. Send that line
to the developer — it has the real Firebase error code.

## What is inside

| File | What it is |
|---|---|
| `index.html` | The whole site — Home, All Departments, All Teachers, Top 10, teacher pages, Profile |
| `styles.css` | Navy, gold and sky/teal premium design, responsive for mobile / tablet / PC |
| `default-teacher-photos/` | 159 compressed default teacher photos from the official BRUR website (256px, ~10 KB each, 1.63 MB total). Upload this whole folder. |
| `brur-campus.jpg` | BRUR main gate in daytime — Home slideshow image 1 (148 KB) |
| `brur-building.jpg` | BRUR academic building — Home slideshow image 2 (~107 KB) |
| `brur-gate-night.jpg` | BRUR main gate at night — Home slideshow image 3 (~61 KB) |
| `app.js` | All logic: sign-in, one-account-per-device lock, Firestore ratings, ranking, privacy rules, full Admin Panel (only mjhmbrur@gmail.com), missing-email workflow, Add Teacher with no code, suspend teacher/student, photo compression, 5-minute public cache, admin pagination, eligible-batch setting, and default BRUR teacher photos with admin hide/reset |
| `firebase-auth.js` | Firebase student registration, Google sign-in, Firestore profiles and ratings. Web-app config for `brur-tas-f3f04` is already filled in. |
| `firestore.rules` | Rules for profiles, student information (University Batch, 12th–18th only), ratings, public teacher photos, one-account-per-device (`devices`), and the Admin Panel (only mjhmbrur@gmail.com can read all accounts/devices or write `teacher-overrides` and `site-settings`, which everyone can read; admin-added teacher emails live in the private admin-only `teacher-emails` list with a hashed claim index, and only that exact approved email may claim that teacher; suspended students cannot rate or update ratings and must have a real student profile, a suspended teacher cannot claim an account, and teacher suspension reasons live in the private `teacher-suspensions` list readable only by the admin and that teacher). **Publish this in Firebase (Step 3).** |
| `data.js` | 217 teachers (216 real + 1 TEST teacher, Md. Junaed Hossen Mizi — remove before final launch), 22 departments, 6 faculties, with 134 official emails (133 verified + 1 test, used only for teacher sign-in, never shown publicly; mobile numbers removed in v3.12) |
| `manifest.webmanifest` | App install information (name, icons, colours) for mobile and PC |
| `service-worker.js` | Saves the app shell on the device for fast opening and offline pages; never caches Firebase/Google sign-in |
| `icon-192.png` / `icon-512.png` | BRUR-TAS app icons (also used in the header, footer and browser tab) |
| `icon-maskable-512.png` | App icon version for Android adaptive icon shapes |
| `apple-touch-icon.png` | Home Screen icon for iPhone/iPad |
| `deploy.yml` | Optional GitHub Pages workflow (the normal Pages setting is enough) |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are |
| `BRUR _TAS _ logo.png` / `logo.png` | Your BRUR-TAS logo |

## Cost

$0. GitHub Pages is free for a public site. Firebase Spark plan is
free within its quotas (sign-in, Firestore reads/writes/storage). Do
not turn on billing and do not click Upgrade to Blaze. No SQL database
and no other service is needed — Firestore inside Firebase is the
database.

## Teacher data

216 names + designations are real, from brur.ac.bd. Verified
2026-12-10 from all 216 profile pages: 133 teachers have an official
email listed (106 exact @brur.ac.bd, 27 BRUR department subdomains
such as @ban.brur.ac.bd). Where the website lists nothing, the
field is blank — nothing was invented. Teacher mobile numbers are
not included in the public site files (removed in v3.12).
