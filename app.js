/* BRUR-TAS v3 — free GitHub Pages build.
   Firebase project: brur-tas-f3f04 (Spark plan, $0).
   Firebase handles sign-in and profiles; ratings are stored in Firestore
   (collection 'ratings') and shared across all devices. A local copy is
   kept only as a display fallback when Firestore cannot be reached.
*/
const YEAR = 2026;
// v3.12 security: there is NO admin passcode in the public code any
// more (anyone could read it on GitHub and mark their device as an
// admin device). Developer Admin entry is Google sign-in only.
// v3.8: the ONE admin Google account. Real admin protection is Firebase
// Auth + firestore.rules isAdmin() checking this exact verified email.
// Since v3.12 that Google sign-in is also the ONLY way to mark a
// device as the admin device (multiple accounts allowed there).
const ADMIN_EMAIL = 'mjhmbrur@gmail.com';
const LS = { users:'brurTasUsersV1', session:'brurTasSessionV1', ratings:'brurTasRatingsV1', claims:'brurTasTeacherClaimsV1', flags:'brurTasFlagsV1', admin:'brurTasAdminV1' };
localStorage.removeItem('brurTasUseSeedV1');

/* ---------- utils ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function hashStr(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function initials(name){ return name.replace(/^(Prof\.|Dr\.|Md\.|Mst\.|Most|Mr\.|Mrs\.)\s*/i,'').split(/[\s.]+/).filter(Boolean).slice(0,2).map(w=>w[0].toUpperCase()).join('') || 'BR'; }
function stars(avg){ const f=Math.round(avg/2); return '★'.repeat(f)+'☆'.repeat(5-f); }
function fmtAvg(n){ return (Math.round(n*10)/10).toFixed(1); }
function googleLogo(){
  return `<svg class="google-logo" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.94 31.658 29.313 35 24 35c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.045 5.053 29.268 3 24 3 12.955 3 4 11.955 4 23s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"/>
    <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.462 15.108 18.825 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.045 5.053 29.268 3 24 3c-7.682 0-14.344 4.337-17.694 10.691z"/>
    <path fill="#4CAF50" d="M24 43c5.166 0 9.86-1.977 13.409-5.197l-6.19-5.238C29.143 34.21 26.715 35 24 35c-5.166 0-9.529-3.108-11.123-7.49l-6.571 5.08C9.656 38.663 16.318 43 24 43z"/>
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.779 2.216-2.231 4.095-4.084 5.383l6.19 5.238C41.089 35.251 44 29.494 44 23c0-1.341-.138-2.65-.389-3.917z"/>
  </svg>`;
}
function load(k, fb){ try{ const v=JSON.parse(localStorage.getItem(k)); return v==null?fb:v; }catch(e){ return fb; } }
function save(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){ /* storage full/unavailable: display fallback only */ } }
// v3.10 XSS hardening: a value placed inside an inline onclick="fn('...')"
// must be a JSON string literal, HTML-escaped for the attribute. esc()
// alone is NOT enough there, because the browser decodes &#39; back to a
// quote before the JavaScript runs. jsArg() is safe for any id/value.
const jsArg = v => esc(JSON.stringify(String(v ?? '')));
// Only http(s) links may be rendered as hrefs (blocks javascript: etc.).
function safeHttpUrl(url){
  const u=String(url||'').trim();
  return /^https?:\/\//i.test(u) ? u : 'https://brur.ac.bd/';
}
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.hidden=false; setTimeout(()=>t.hidden=true, 3200); }
function studentKey(email){ return 's'+hashStr(email.toLowerCase().trim()).toString(36); }
/* ---------- University Batch (v3.5) ---------- */
// Only current students may register and rate. The batch choices are shown
// without any hint about which batches are eligible; eligibility is checked
// only after the student submits the form.
// [v3.10-helpers]
const INELIGIBLE_BATCH_MESSAGE='You are not eligible for the rating. Only current student can rate their Teachers.';
const STUDENT_SUSPENDED_MESSAGE='Your account has been suspended by the developer. You cannot rate teachers while suspended. If you think this is a mistake, contact the developer.';
const TEACHER_SUSPENDED_MESSAGE='Your teacher account has been suspended by the developer. If you think this is a mistake, contact the developer.';
function suspendedMessage(base, reason){
  const r=String(reason||'').trim();
  return r ? base+' Reason: '+r : base;
}
// Eligible batch range (v3.10): admin setting, defaults 12th-18th. Before
// site settings load from Firestore these defaults apply. NOTE: the
// Firestore rules still enforce 12th-18th (see README) — changing this
// range in the Admin Panel warns the admin that the rules must also be
// updated before registrations outside 12th-18th can succeed.
let eligibleBatchRange={min:12, max:18};
function batchNumber(batch){ const n=parseInt(String(batch||''),10); return Number.isFinite(n)?n:0; }
function isEligibleBatchNumber(n, min, max){ return Number.isInteger(n) && n>=min && n<=max; }
function isEligibleBatch(batch){ return isEligibleBatchNumber(batchNumber(batch), eligibleBatchRange.min, eligibleBatchRange.max); }
function ordinalSuffix(n){
  const mod100=n%100;
  if(mod100>=11 && mod100<=13) return 'th';
  return {1:'st',2:'nd',3:'rd'}[n%10] || 'th';
}
function batchLabel(n){ return n+ordinalSuffix(n)+' Batch'; }
// Dropdown always shows 1st..18th; if the admin raises the eligible max
// above 18, the extra batches appear too. No eligibility hint is shown.
function makeBatchOptions(eligibleMax){
  const top=Math.max(18, Number.isInteger(eligibleMax)?eligibleMax:18);
  return Array.from({length:top}, (_,i)=>batchLabel(i+1));
}
function batchOptions(){ return makeBatchOptions(eligibleBatchRange.max); }
const BATCH_OPTIONS=makeBatchOptions(18);
// A teacher is suspended when the admin suspend flag is set OR their
// status is 'Suspended' (the 3 teachers already marked Suspended in the
// BRUR list behave exactly the same as an admin suspension).
function isTeacherSuspended(t){ return !!t && (t.suspended===true || t.status==='Suspended'); }
function excludeSuspendedTeachers(list){ return (list||[]).filter(t=>!isTeacherSuspended(t)); }
// Public-data cache freshness (v3.10): 5-minute TTL.
const PUBLIC_CACHE_TTL_MS=5*60*1000;
function isPublicCacheFresh(entry, now, ttl){
  return !!entry && typeof entry.savedAt==='number' && (now-entry.savedAt)>=0 && (now-entry.savedAt)<(ttl||PUBLIC_CACHE_TTL_MS);
}
// Photo compression target size: fit inside maxDim x maxDim, keep ratio,
// never upscale.
function photoTargetSize(width, height, maxDim){
  const limit=maxDim||512;
  const w=Math.max(1, Math.round(width||1)), h=Math.max(1, Math.round(height||1));
  const scale=Math.min(1, limit/Math.max(w,h));
  return { width:Math.max(1, Math.round(w*scale)), height:Math.max(1, Math.round(h*scale)) };
}
// [/v3.10-helpers]
// Old profiles (before v3.5) may have 'session' and no 'batch'. Reading them
// must not crash: show batch when present, otherwise fall back to session.
function studentBatchLabel(u){ if(u?.batch) return u.batch; if(u?.session) return 'Session '+u.session; return ''; }

/* ---------- photo compression (v3.10, safe scale fix) ---------- */
// Photos used to be stored exactly as uploaded (up to 500 KB each), so
// every visitor downloaded every teacher photo at full size and the
// free Firestore quota filled quickly. Now a photo up to 10 MB is
// accepted and compressed in the browser to a max 512x512 JPEG
// (usually 20-60 KB) before saving. If compression is not possible in
// this browser, the original file is used only when it is already
// small (< ~150 KB as text); otherwise the user is asked for a
// smaller photo. Rules still allow up to 700000 chars, unchanged.
const PHOTO_MAX_ORIGINAL_BYTES=10*1024*1024;
const PHOTO_MAX_STORED_CHARS=150000;
function readFileAsDataUrl(file){
  return new Promise((resolve,reject)=>{
    const rd=new FileReader();
    rd.onload=()=>resolve(rd.result); rd.onerror=()=>reject(new Error('Could not read that photo file.'));
    rd.readAsDataURL(file);
  });
}
async function compressImageFile(file, maxDim=512, quality=0.8){
  if(!file) throw new Error('Please choose a photo first.');
  if(file.type && !file.type.startsWith('image/')) throw new Error('Please choose an image file (JPG or PNG).');
  if(file.size>PHOTO_MAX_ORIGINAL_BYTES) throw new Error('Please choose a photo smaller than 10 MB.');
  try{
    const objectUrl=URL.createObjectURL(file);
    try{
      const img=await new Promise((resolve,reject)=>{
        const image=new Image();
        image.onload=()=>resolve(image);
        image.onerror=()=>reject(new Error('image load failed'));
        image.src=objectUrl;
      });
      // Shrink in steps until the stored text is small enough.
      const attempts=[[maxDim,quality],[384,0.75],[256,0.7]];
      for(const [dim,q] of attempts){
        const size=photoTargetSize(img.naturalWidth||img.width, img.naturalHeight||img.height, dim);
        const canvas=document.createElement('canvas');
        canvas.width=size.width; canvas.height=size.height;
        const ctx=canvas.getContext('2d');
        if(!ctx) throw new Error('canvas unavailable');
        ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,size.width,size.height);
        ctx.drawImage(img,0,0,size.width,size.height);
        const dataUrl=canvas.toDataURL('image/jpeg', q);
        if(dataUrl.length<=PHOTO_MAX_STORED_CHARS) return dataUrl;
      }
      throw new Error('That photo is still too large after compression. Please choose a smaller photo.');
    }finally{ URL.revokeObjectURL(objectUrl); }
  }catch(error){
    if(/too large after compression/.test(error?.message||'')) throw error;
    // Fallback: original file, only if already small enough to store.
    const dataUrl=await readFileAsDataUrl(file);
    if(typeof dataUrl==='string' && dataUrl.length<=PHOTO_MAX_STORED_CHARS) return dataUrl;
    throw new Error('That photo could not be compressed in this browser and is too large. Please choose a smaller photo (under 100 KB).');
  }
}

/* ---------- one account per device (v3.7) ---------- */
// Only ONE account may be opened from one device. The admin's device is
// the only exception (multiple accounts allowed there).
//
// How it works, honestly: browsers cannot read a true hardware ID (no
// IMEI, no serial number — that is blocked for privacy, and the developer
// never needs to provide any device information). Instead, this browser
// creates a random device ID and keeps it in localStorage. Only a SHA-256
// hash of that ID is sent to Firestore (collection 'devices'), together
// with the account uid and role — no email, name, IP or hardware info.
// The raw device ID is never shown on the site and never stored in the
// database.
//
// This is a strong casual lock, not a perfect one: clearing browser data,
// using Incognito, a different browser, or a different phone/computer
// looks like a new device. The admin can free a device in the Firebase
// console (see README).
const DEVICE_ID_KEY = 'brur_tas_device_id';
const ADMIN_DEVICE_KEY = 'brur_tas_admin_device';
const DEVICE_BLOCK_MESSAGE = 'An account has already been opened from this device. Only one account is allowed per device. If this is your own account, sign in with that account. If you need help, contact the developer.';
// The developer's own emails are exempt from the device block and never
// claim a device. Change this list if the developer's emails change.
const ADMIN_EXEMPT_EMAILS = [
  'junaed.12220017@student.brur.ac.bd',
  'mjhmbrur@gmail.com'
];
function isAdminDevice(){
  try{ return localStorage.getItem(ADMIN_DEVICE_KEY) === '1'; }catch(e){ return false; }
}
function isDeviceExemptEmail(email){
  return ADMIN_EXEMPT_EMAILS.includes(String(email || '').trim().toLowerCase());
}
function getOrCreateDeviceId(){
  try{
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if(id) return id;
    if(window.crypto?.randomUUID){
      id = window.crypto.randomUUID();
    }else if(window.crypto?.getRandomValues){
      const bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      id = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
    }else{
      id = 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    }
    localStorage.setItem(DEVICE_ID_KEY, id);
    return id;
  }catch(e){
    // localStorage unavailable (rare): a per-page ID still lets sign-in
    // work, it just cannot remember the device between visits.
    return 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  }
}
async function deviceHash(){
  const id = getOrCreateDeviceId();
  if(window.crypto?.subtle?.digest && window.TextEncoder){
    const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(id));
    return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback for non-secure contexts where crypto.subtle is unavailable
  // (localhost and the live HTTPS site are secure contexts, so the real
  // SHA-256 above is used there). This weaker fallback hash only exists
  // so sign-in never breaks; note it produces a different document ID
  // than SHA-256, so such a browser looks like a new device later.
  let out = '';
  for(let seed = 0; seed < 8; seed++){
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for(let i = 0; i < id.length; i++){
      const ch = id.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    out += (h2 >>> 0).toString(16).padStart(8, '0');
  }
  return out;
}
// Check (and, when claim=true and the device is free, claim) this device
// for an account. Returns {allowed:true} or {allowed:false}.
// Admin devices and the developer's exempt emails are always allowed and
// never claim or overwrite the device document.
async function checkDeviceForAccount(identity, role, options = {}){
  const claim = options.claim !== false;
  if(isAdminDevice()) return { allowed:true, adminDevice:true };
  if(identity?.email && isDeviceExemptEmail(identity.email)) return { allowed:true, exempt:true };
  if(!window.brurFirestoreApi) throw new Error('Firebase is still loading. Please try again.');
  const hash = await deviceHash();
  const existing = await window.brurFirestoreApi.getDeviceClaim(hash);
  if(!existing){
    if(claim){
      try{
        await window.brurFirestoreApi.createDeviceClaim(hash, identity.uid, role);
      }catch(error){
        // Someone may have claimed this device in the same moment. The
        // rules stop a second account overwriting the claim, so re-read:
        // same account = allowed, different account = blocked.
        const nowClaimed = await window.brurFirestoreApi.getDeviceClaim(hash).catch(() => null);
        if(nowClaimed && nowClaimed.uid !== identity.uid) return { allowed:false };
        if(!nowClaimed) throw error;
      }
    }
    return { allowed:true };
  }
  if(existing.uid === identity.uid){
    // Same account, same device — normal. Refresh the timestamp quietly.
    if(claim) window.brurFirestoreApi.touchDeviceClaim(hash).catch(() => {});
    return { allowed:true };
  }
  return { allowed:false };
}
function showDeviceBlocked(){
  const body = $('#authBody');
  if(!body){ toast(DEVICE_BLOCK_MESSAGE); return; }
  body.innerHTML = `<h2>🔒 One account per device</h2>
  <div class="notice amber" role="alert" style="font-size:15px;line-height:1.65">${esc(DEVICE_BLOCK_MESSAGE)}</div>
  <div style="margin-top:16px;display:grid;gap:10px">
    <button class="btn block" onclick="openAuth()">Sign in with your account</button>
    <button class="btn block soft" onclick="closeAuth()">Back to browsing</button>
  </div>`;
  $('#authModal').hidden = false;
}
async function blockDeviceAttempt(){
  // Sign the blocked attempt out cleanly so nobody is left half-logged-in,
  // then show the clear message. Whose account claimed the device is
  // never revealed.
  cloudUser = null;
  localStorage.removeItem(LS.session);
  try{ await window.brurFirebaseAuth?.signOut(); }catch(e){}
  showDeviceBlocked();
  render();
}

let cloudUser=null;
let adminIdentity=null;   // set only after Google sign-in as ADMIN_EMAIL (v3.8)
let revealObserver=null;

/* ---------- real data ---------- */
/* ---------- shared Firestore ratings (v3) ---------- */
let cloudRatings=[];    // ratings loaded from Firestore, shared across devices
let ratingsLoaded=false;
function getRatings(){
  // Use Firestore ratings once loaded; before that, use the local cache so
  // the directory still shows averages while Firestore is loading.
  return ratingsLoaded ? cloudRatings : load(LS.ratings, []);
}
/* ---------- public data cache (v3.10, safe scale fix) ---------- */
// Ratings (current year), teacher photos, teacher overrides and site
// settings are public data read by every visitor on every page load.
// They are cached in localStorage for 5 minutes, so repeat visits in
// that window skip those Firestore reads entirely (fewer reads = the
// free Spark quota lasts much longer as the site grows). The cache is
// invalidated whenever this browser changes that data: own rating
// submit/update, any admin write (rating edit/delete, teacher
// edit/hide/add/email/photo, settings save, suspend/unsuspend).
// Trade-off, honestly: another visitor's change can take up to
// 5 minutes to appear here. localStorage is only ~5 MB, so every
// write is wrapped in try/catch — if photos are too big to cache they
// are simply fetched fresh each time, exactly as before.
const PUBLIC_CACHE_PREFIX='brurTasPublicCacheV311:';
function readPublicCache(name){
  try{
    const entry=JSON.parse(localStorage.getItem(PUBLIC_CACHE_PREFIX+name));
    return isPublicCacheFresh(entry, Date.now()) ? entry.data : null;
  }catch(e){ return null; }
}
function writePublicCache(name, data){
  try{
    localStorage.setItem(PUBLIC_CACHE_PREFIX+name, JSON.stringify({savedAt:Date.now(), data}));
  }catch(e){
    try{ localStorage.removeItem(PUBLIC_CACHE_PREFIX+name); }catch(_){}
  }
}
function invalidatePublicCache(...names){
  const all=['ratings','teacherPhotos','teacherOverrides','siteSettings'];
  (names.length?names:all).forEach(name=>{
    try{ localStorage.removeItem(PUBLIC_CACHE_PREFIX+name); }catch(e){}
  });
}
async function loadCloudRatings(){
  try{
    const cached=readPublicCache('ratings');
    if(Array.isArray(cached)){
      cloudRatings=cached; ratingsLoaded=true;
      save(LS.ratings, cached);
      return true;
    }
    if(!window.brurFirestoreApi) return false;
    const list=await window.brurFirestoreApi.getRatings(YEAR);
    cloudRatings=list; ratingsLoaded=true;
    save(LS.ratings, list);
    writePublicCache('ratings', list);
    return true;
  }catch(error){
    console.error('BRUR-TAS: could not load ratings from Firestore', error?.code, error?.message);
    ratingsLoaded=false;
    return false;
  }
}
/* ---------- public teacher photos (v3.4) ---------- */
// Photos teachers upload are stored in the public 'teacher-photos'
// collection, so everyone sees them. Loaded once at start; if Firestore
// cannot be reached, teacher cards simply show initials as before.
let teacherPhotos={};
function teacherPhoto(t){ return teacherPhotos[t.id] || null; }
// v3.11 default BRUR photos: 159 of 216 real teachers have a compressed
// copy of their official brur.ac.bd profile photo in
// default-teacher-photos/<id>.jpg (t.defaultPhoto in data.js). 57 had
// only a placeholder on the BRUR site, so they keep initials.
// Precedence everywhere: 1) teacher-changed public photo, 2) admin
// hide-default flag -> initials, 3) default BRUR photo, 4) initials.
// [teacher-photo-helpers]
function teacherPhotoState(t){
  if(!t) return {kind:'none', src:null};
  const changed=teacherPhotos[t.id] || null;
  if(changed) return {kind:'changed', src:changed};
  if(t.hideDefaultPhoto===true && t.defaultPhoto) return {kind:'hidden-default', src:null};
  if(t.defaultPhoto) return {kind:'default', src:t.defaultPhoto};
  return {kind:'none', src:null};
}
function defaultPhotoCoverage(list){
  const real=(list||[]).filter(t=>!t.isTest && !t.isCustom);
  const withPhoto=real.filter(t=>!!t.defaultPhoto).length;
  return {total:real.length, withPhoto, withoutPhoto:real.length-withPhoto};
}
// [/teacher-photo-helpers]
function avatarHtml(t, sizeClass, opts={}){
  const state=teacherPhotoState(t);
  const cls=sizeClass?`avatar ${sizeClass}`:'avatar';
  const ini=initials(t.name);
  // v3.12: initials sit BEHIND the photo, so an avatar never looks
  // blank while the photo loads, and a failed photo simply removes
  // itself and reveals the initials. First visible rows load eagerly
  // (opts.eager) so department pages show photos immediately instead
  // of waiting for lazy-load scroll triggers.
  return state.src
    ? `<div class="${cls} has-photo"><span aria-hidden="true">${esc(ini)}</span><img src="${esc(state.src)}" alt="" width="256" height="256" loading="${opts.eager?'eager':'lazy'}" decoding="async" onerror="this.remove()"></div>`
    : `<div class="${cls}">${esc(ini)}</div>`;
}
async function loadTeacherPhotos(){
  try{
    const cached=readPublicCache('teacherPhotos');
    if(cached && typeof cached==='object' && !Array.isArray(cached)){
      teacherPhotos=cached;
      return true;
    }
    if(!window.brurFirestoreApi) return false;
    teacherPhotos=await window.brurFirestoreApi.getTeacherPhotos();
    writePublicCache('teacherPhotos', teacherPhotos);
    return true;
  }catch(error){
    console.error('BRUR-TAS: could not load teacher photos from Firestore', error?.code, error?.message);
    teacherPhotos={};
    return false;
  }
}

/* ---------- admin live information: teacher overrides + site settings (v3.8) ---------- */
// The static teacher list in data.js is still the base. From v3.8 the
// admin can change teacher information live from the Admin Panel: those
// changes are saved in Firestore 'teacher-overrides/{teacherId}' and
// merged over the static list for EVERY visitor, so they appear without
// re-uploading the site. An override can rename a teacher, change
// designation/department/status/official email, hide a teacher, or be a
// brand-new custom teacher added by the admin (isCustom). If Firestore
// cannot be reached, the site simply shows the static list as before.
// Site settings (announcement, hero text, guidelines) work the same way
// from 'site-settings/public', with the built-in defaults below as the
// fallback. Only the admin Google account can write either collection —
// enforced by firestore.rules, not by this code.
let teacherOverrides={};   // teacherId -> override document
let overridesLoaded=false;
// v3.9: emails the admin adds/updates for a teacher (for example a
// personal email a teacher gives the admin because brur.ac.bd lists
// none) are NOT stored in the public teacher-overrides document. They
// live in the admin-only 'teacher-emails' collection, so visitors and
// technical users cannot read them. A separate 'teacher-email-index'
// document keyed by the SHA-256 hash of the email lets the claim flow
// check "is this exact email approved for this teacher?" without
// exposing the email itself. This map is only filled after admin
// Google sign-in; it is empty for everyone else.
let adminTeacherEmails={}; // teacherId -> admin-set email (admin only)
const DEFAULT_SITE_SETTINGS={
  eligibleBatchMin:12,
  eligibleBatchMax:18,
  announcement:'',
  heroHeadline:'Discover the people shaping BRUR.',
  heroSubtitle:'Explore teachers and departments, or help improve teaching with thoughtful student feedback.',
  guidelinesStudent:[
    'Rate only teachers who taught you.',
    'One rating per teacher per year.',
    'Rate honestly on teaching, clarity, fairness and support.',
    'You can update your rating later in the year.',
    'Keep feedback respectful and constructive, no personal attacks.',
    'Do not write names of other students.',
    'Rating and feedback stays anonymous to teachers.',
    'Misuse, spam or false reports can remove your access.',
    'Follow university rules and be kind in every review.'
  ],
  guidelinesTeacher:[
    'Claim your profile with official BRUR information.',
    'Do not ask students to rate you in a particular way.',
    'You cannot rate yourself or other teachers.',
    'Your average rating is visible to everyone.',
    'You can respond politely to feedback on your profile.',
    'Do not try to identify students who left feedback.',
    'Keep your profile information accurate and current.',
    'Contact the developer if your profile information is wrong.'
  ],
  guidelinesGeneral:[
    'This platform is for BRUR students, teachers and visitors.',
    'All information should be accurate and respectful.',
    'Do not use the platform to harass, spam or mislead.',
    'Report wrong information through the contact links.',
    'Ratings are based on teaching quality, not personal matters.',
    'The developer may update these rules when needed.'
  ]
};
let siteSettings={...DEFAULT_SITE_SETTINGS};
function mergeSiteSettings(saved){
  const out={...DEFAULT_SITE_SETTINGS};
  if(!saved){ eligibleBatchRange={min:out.eligibleBatchMin, max:out.eligibleBatchMax}; return out; }
  for(const k of ['announcement','heroHeadline','heroSubtitle']){
    if(typeof saved[k]==='string' && saved[k].trim()) out[k]=saved[k];
    else if(k==='announcement' && typeof saved[k]==='string') out[k]='';
  }
  for(const k of ['guidelinesStudent','guidelinesTeacher','guidelinesGeneral']){
    if(Array.isArray(saved[k]) && saved[k].length && saved[k].every(x=>typeof x==='string')) out[k]=saved[k];
  }
  // v3.10 eligible batch range: only a sane 1-30, min<=max pair is used;
  // anything else falls back to the 12th-18th defaults.
  const bMin=saved.eligibleBatchMin, bMax=saved.eligibleBatchMax;
  if(Number.isInteger(bMin) && Number.isInteger(bMax) && bMin>=1 && bMax<=30 && bMin<=bMax){
    out.eligibleBatchMin=bMin; out.eligibleBatchMax=bMax;
  }
  eligibleBatchRange={min:out.eligibleBatchMin, max:out.eligibleBatchMax};
  return out;
}
async function loadSiteSettings(){
  try{
    const cached=readPublicCache('siteSettings');
    if(cached && typeof cached==='object'){
      siteSettings=mergeSiteSettings(cached);
      applySiteSettings();
      return true;
    }
    if(!window.brurFirestoreApi?.getSiteSettings) return false;
    const saved=await window.brurFirestoreApi.getSiteSettings();
    siteSettings=mergeSiteSettings(saved);
    if(saved) writePublicCache('siteSettings', saved);
    applySiteSettings();
    return true;
  }catch(error){
    console.error('BRUR-TAS: could not load site settings from Firestore', error?.code, error?.message);
    siteSettings={...DEFAULT_SITE_SETTINGS};
    return false;
  }
}
let originalAnnouncementBar=null;
function applySiteSettings(){
  const bar=$('#announcementBar');
  if(bar){
    if(originalAnnouncementBar===null) originalAnnouncementBar=bar.innerHTML;
    bar.innerHTML=siteSettings.announcement
      ? `<span>📢 ${esc(siteSettings.announcement)}</span><span class="eval-right">🔒 Student feedback is anonymous</span>`
      : originalAnnouncementBar;
  }
  updateFooterCounts();
}
function updateFooterCounts(){
  const el=$('#footerCounts');
  if(el) el.textContent=`${visibleTeachers().length} teachers · ${DEPARTMENTS.length} departments · ${new Set(DEPARTMENTS.map(d=>d.faculty)).size} faculties`;
}
function applyOverrideToTeacher(t, o){
  if(!o) return t;
  const out={...t, hasOverride:true};
  if(typeof o.name==='string' && o.name.trim()) out.name=o.name;
  if(typeof o.designation==='string' && o.designation.trim()) out.designation=o.designation;
  if(typeof o.departmentId==='string' && deptById(o.departmentId)){
    out.departmentId=o.departmentId;
    out.department=deptById(o.departmentId).name;
    out.faculty=deptById(o.departmentId).faculty;
  }
  if('status' in o) out.status=o.status ? o.status : null;
  if('officialEmail' in o) out.officialEmail=o.officialEmail ? o.officialEmail : null;
  out.hidden=o.hidden===true;
  // v3.10 suspend: public override carries only the flag/status (the
  // reason is private, in 'teacher-suspensions' — see firestore.rules).
  out.suspended=o.suspended===true || out.status==='Suspended';
  out.suspendedAt=typeof o.suspendedAt==='number' ? o.suspendedAt : null;
  // v3.11: admin can hide the default BRUR photo (teacher objection).
  out.hideDefaultPhoto=o.hideDefaultPhoto===true;
  return out;
}
function mergeTeachers(staticList, overrides){
  const map=overrides||{};
  const merged=staticList.map(t=>applyOverrideToTeacher(t, map[t.id]));
  const staticIds=new Set(staticList.map(t=>t.id));
  for(const o of Object.values(map)){
    if(!o || staticIds.has(o.id) || o.isCustom!==true) continue;
    const dept=deptById(o.departmentId) || DEPARTMENTS[0];
    merged.push({
      id:o.id,
      name:o.name||'Unnamed teacher',
      designation:o.designation||'Lecturer',
      departmentId:dept.id,
      department:dept.name,
      faculty:dept.faculty,
      officialEmail:o.officialEmail||null,
      status:o.status?o.status:null,
      suspended:o.suspended===true || o.status==='Suspended',
      suspendedAt:typeof o.suspendedAt==='number' ? o.suspendedAt : null,
      defaultPhoto:null,
      hideDefaultPhoto:o.hideDefaultPhoto===true,
      profileUrl:o.profileUrl||'https://brur.ac.bd/',
      isTest:false,
      isCustom:true,
      hasOverride:true,
      hidden:o.hidden===true
    });
  }
  return merged;
}
function allTeachers(){ return mergeTeachers(TEACHERS, teacherOverrides); }
function visibleTeachers(){ return allTeachers().filter(t=>!t.hidden); }
/* ---------- teacher emails (v3.9) ---------- */
// [teacher-email-helpers]
function normalizeTeacherEmail(email){ return String(email||'').trim().toLowerCase(); }
function isValidTeacherEmail(email){
  const e=normalizeTeacherEmail(email);
  return e.length<=120 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
}
function isBrurTeacherEmail(email){
  return /^[^@\s]+@([a-z0-9-]+\.)*brur\.ac\.bd$/.test(normalizeTeacherEmail(email));
}
// The email the admin should see for a teacher: an admin-set email wins,
// otherwise the email already listed for them (static BRUR list or a
// legacy v3.8 override). Empty string means missing — that teacher
// cannot claim their account until the admin adds an email.
function adminTeacherEmail(t, adminEmails){
  const map=adminEmails||adminTeacherEmails;
  return normalizeTeacherEmail(map?.[t.id] || t.officialEmail || '');
}
function teacherHasEmail(t, adminEmails){ return !!adminTeacherEmail(t, adminEmails); }
function missingEmailTeachers(list, adminEmails){
  return (list||[]).filter(t=>!teacherHasEmail(t, adminEmails));
}
function findTeacherWithEmail(list, adminEmails, email, excludeTeacherId){
  const e=normalizeTeacherEmail(email);
  if(!e) return null;
  return (list||[]).find(t=>t.id!==excludeTeacherId && adminTeacherEmail(t, adminEmails)===e) || null;
}
// May this entered email be used to claim this teacher? Yes only when:
//  - it is exactly the email already on record for this teacher, or
//  - the admin approved exactly this email for this teacher (the hashed
//    index lookup returned this teacher's id), or
//  - no email is on record and it is an official @brur.ac.bd address
//    (the original rule for the 83 teachers with no listed email).
// A personal email the admin did not approve is never accepted.
function claimEmailAccepted(teacher, enteredEmail, indexTeacherId){
  const e=normalizeTeacherEmail(enteredEmail);
  if(!teacher || !isValidTeacherEmail(e)) return false;
  const listed=normalizeTeacherEmail(teacher.officialEmail||'');
  if(listed) return e===listed;
  if(indexTeacherId && indexTeacherId===teacher.id) return true;
  return isBrurTeacherEmail(e);
}
// [/teacher-email-helpers]
async function sha256Hex(text){
  const value=String(text||'');
  if(window.crypto?.subtle?.digest && window.TextEncoder){
    const digest=await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
    return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
  }
  // Fallback only for non-secure contexts (localhost + live HTTPS use
  // real SHA-256). It must match the fallback used when the admin saved
  // the email, which is why both sides call this one function.
  let out='';
  for(let seed=0; seed<8; seed++){
    let h1=0xdeadbeef^seed, h2=0x41c6ce57^seed;
    for(let i=0;i<value.length;i++){
      const ch=value.charCodeAt(i);
      h1=Math.imul(h1^ch,2654435761); h2=Math.imul(h2^ch,1597334677);
    }
    h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
    h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
    out+=(h2>>>0).toString(16).padStart(8,'0');
  }
  return out;
}
async function loadTeacherOverrides(){
  try{
    const cached=readPublicCache('teacherOverrides');
    if(cached && typeof cached==='object' && !Array.isArray(cached)){
      teacherOverrides=cached;
      overridesLoaded=true;
      updateFooterCounts();
      return true;
    }
    if(!window.brurFirestoreApi?.getTeacherOverrides) return false;
    teacherOverrides=await window.brurFirestoreApi.getTeacherOverrides();
    writePublicCache('teacherOverrides', teacherOverrides);
    overridesLoaded=true;
    updateFooterCounts();
    return true;
  }catch(error){
    console.error('BRUR-TAS: could not load teacher overrides from Firestore', error?.code, error?.message);
    teacherOverrides={}; overridesLoaded=false;
    return false;
  }
}

function getUsers(){ return load(LS.users, []); }
function getClaims(){ return load(LS.claims, {}); }
function currentUser(){ return cloudUser; }
function getStats(t){
  let count=0, sum=0, dist={1:0,2:0,3:0,4:0,5:0,6:0,7:0,8:0,9:0,10:0}, first=Infinity;
  for(const r of getRatings()){
    if(r.teacherId!==t.id || r.year!==YEAR) continue;
    count++; sum+=r.score; dist[r.score]=(dist[r.score]||0)+1; first=Math.min(first, r.createdAt);
  }
  return { count, avg: count? sum/count : 0, dist, first: first===Infinity? null : first };
}
function getFeedbackFor(t){
  const list=[];
  for(const r of getRatings()){
    if(r.teacherId===t.id && r.year===YEAR) list.push({ id:r.id, teacherId:t.id, score:r.score, positive:r.positive, negative:r.negative, improvement:r.improvement, createdAt:r.createdAt, anon:'Anonymous student' });
  }
  const flags=load(LS.flags, []);
  return list.filter(f=>!flags.includes(f.id)).sort((a,b)=>b.createdAt-a.createdAt);
}
function teacherById(id){ return allTeachers().find(t=>t.id===id); }
function deptById(id){ return DEPARTMENTS.find(d=>d.id===id); }
function teachersOf(deptId){ return visibleTeachers().filter(t=>t.departmentId===deptId); }
/* ---------- department themes (v3.11) ---------- */
// Every department gets ONE tasteful accent colour + a relevant inline
// SVG icon + a gentle CSS animation, on the same navy/white/gold
// premium base. No image files, no libraries, no extra fonts — pure
// CSS + inline SVG, transform/opacity animations only, so loading
// stays fast on mobile. Icons are decorative (aria-hidden); the
// department name is always shown in text. An admin-added teacher
// automatically gets their department's theme.
// [dept-theme-helpers]
function deptSvg(inner){
  return `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;
}
const DEPT_THEMES={
  'bangla':{accent:'#b45309',accent2:'#c9a227',icon:deptSvg('<path d="M9 11c5-2.4 10-2.4 15 .6v25c-5-3-10-3-15-.6z"/><path d="M39 11c-5-2.4-10-2.4-15 .6v25c5-3 10-3 15-.6z"/><text x="24" y="29" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor" stroke="none">অ</text>')},
  'english':{accent:'#7c3aed',accent2:'#c9a227',icon:deptSvg('<path d="M9 11c5-2.4 10-2.4 15 .6v25c-5-3-10-3-15-.6z"/><path d="M39 11c-5-2.4-10-2.4-15 .6v25c5-3 10-3 15-.6z"/><text x="24" y="30" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor" stroke="none">A</text>')},
  'history':{accent:'#92400e',accent2:'#b45309',icon:deptSvg('<path d="M8 14h32M10 38h28M14 18v16M24 18v16M34 18v16"/><path class="a-draw" d="M8 43h32"/><circle cx="14" cy="43" r="1.8" fill="currentColor" stroke="none"/><circle cx="24" cy="43" r="1.8" fill="currentColor" stroke="none"/><circle cx="34" cy="43" r="1.8" fill="currentColor" stroke="none"/>')},
  'economics':{accent:'#047857',accent2:'#c9a227',icon:deptSvg('<path d="M9 8v31h31"/><path class="a-draw" d="M13 33l8-9 6 5 10-13"/><path d="M31 15h7v7"/>')},
  'sociology':{accent:'#be185d',accent2:'#7c3aed',icon:deptSvg('<path d="M16 17l14-4M18 20l6 12M35 17l-6 13"/><circle class="a-pulse" cx="14" cy="18" r="5"/><circle class="a-pulse" cx="35" cy="14" r="5"/><circle class="a-pulse" cx="26" cy="36" r="5"/>')},
  'political-science':{accent:'#1d4ed8',accent2:'#c9a227',icon:deptSvg('<path d="M7 18L24 8l17 10"/><path d="M10 22h28M14 26v10M24 26v10M34 26v10M9 40h30"/>')},
  'gender':{accent:'#c026d3',accent2:'#0f766e',icon:deptSvg('<path class="a-wave" d="M10 14a16 10 0 0 1 28 0"/><circle cx="17" cy="24" r="4"/><circle cx="32" cy="24" r="4"/><path d="M11 40c1-6 4-9 6-9s5 3 6 9M26 40c1-6 4-9 6-9s5 3 6 9M21 33h7M21 37h7"/>')},
  'mcj':{accent:'#dc2626',accent2:'#1d4ed8',icon:deptSvg('<rect x="8" y="12" width="24" height="27" rx="2"/><path d="M13 19h14M13 25h14M13 31h9"/><path class="a-wave" d="M36 17a8 8 0 0 1 0 12M40 13a13 13 0 0 1 0 20"/>')},
  'public-admin':{accent:'#334155',accent2:'#c9a227',icon:deptSvg('<path d="M14 18a10 8 0 0 1 20 0"/><path d="M24 6v4M9 22h30M13 26v11M24 26v11M35 26v11M8 41h32"/>')},
  'ais':{accent:'#0f766e',accent2:'#c9a227',icon:deptSvg('<rect x="13" y="7" width="22" height="34" rx="3"/><path d="M18 14h12"/><circle cx="19" cy="23" r="1.6" fill="currentColor" stroke="none"/><circle cx="24" cy="23" r="1.6" fill="currentColor" stroke="none"/><circle cx="29" cy="23" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="30" r="1.6" fill="currentColor" stroke="none"/><circle cx="24" cy="30" r="1.6" fill="currentColor" stroke="none"/><circle cx="29" cy="30" r="1.6" fill="currentColor" stroke="none"/>')},
  'management':{accent:'#9a3412',accent2:'#1d4ed8',icon:deptSvg('<rect x="8" y="17" width="32" height="21" rx="3"/><path d="M18 17v-4a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v4M8 27h32"/><circle class="a-pulse" cx="24" cy="27" r="3"/>')},
  'marketing':{accent:'#ea580c',accent2:'#dc2626',icon:deptSvg('<path d="M9 27V20l22-9v25L9 27z"/><path d="M14 28v8a3 3 0 0 0 6 0v-6"/><path class="a-wave" d="M36 19a8 8 0 0 1 0 10"/>')},
  'finance':{accent:'#059669',accent2:'#c9a227',icon:deptSvg('<path d="M8 8v32h33"/><path d="M16 20v12M13 24h6v8h-6zM25 14v14M22 18h6v8h-6zM34 22v10M31 25h6v6h-6z"/><path class="a-draw" d="M12 34l8-8 7 4 11-14"/><circle class="a-pulse" cx="38" cy="10" r="6"/><text x="38" y="14" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor" stroke="none">৳</text>')},
  'mis':{accent:'#2563eb',accent2:'#0891b2',icon:deptSvg('<ellipse cx="20" cy="12" rx="10" ry="4"/><path d="M10 12v20c0 2.4 4.5 4 10 4s10-1.6 10-4V12M10 22c0 2.4 4.5 4 10 4s10-1.6 10-4"/><path d="M30 30l7-5"/><circle class="a-pulse" cx="39" cy="23" r="4"/>')},
  'mathematics':{accent:'#6d28d9',accent2:'#2563eb',icon:deptSvg('<text x="24" y="34" text-anchor="middle" font-size="26" font-weight="700" fill="currentColor" stroke="none">π</text><path class="a-float" d="M10 14h7M13.5 10.5v7"/><path class="a-float" d="M33 12h6M36 9v6"/>')},
  'statistics':{accent:'#0891b2',accent2:'#2563eb',icon:deptSvg('<path d="M9 40h32"/><path d="M15 40V28M24 40V20M33 40V25"/><path class="a-draw" d="M10 34c6 0 7-16 14-16s8 16 14 16"/>')},
  'physics':{accent:'#4f46e5',accent2:'#0891b2',icon:deptSvg('<circle cx="24" cy="24" r="3" fill="currentColor" stroke="none"/><g class="a-orbit"><ellipse cx="24" cy="24" rx="17" ry="7"/><circle cx="41" cy="24" r="2.4" fill="currentColor" stroke="none"/></g><ellipse cx="24" cy="24" rx="17" ry="7" transform="rotate(60 24 24)"/><ellipse cx="24" cy="24" rx="17" ry="7" transform="rotate(120 24 24)"/>')},
  'chemistry':{accent:'#16a34a',accent2:'#0891b2',icon:deptSvg('<path d="M20 7h8M22 7v11L12 37a3 3 0 0 0 3 4h18a3 3 0 0 0 3-4L26 18V7"/><path d="M16 31h16"/><circle class="a-rise" cx="21" cy="35" r="2"/><circle class="a-rise" cx="28" cy="37" r="1.6"/>')},
  'cse':{accent:'#0284c7',accent2:'#16a34a',icon:deptSvg('<path d="M17 15L8 24l9 9M31 15l9 9-9 9M27 11l-6 26"/><circle class="a-pulse" cx="8" cy="10" r="2"/><path d="M10 12l4 4M40 38l-4-4"/><circle class="a-pulse" cx="40" cy="40" r="2"/>')},
  'eee':{accent:'#d97706',accent2:'#dc2626',icon:deptSvg('<path class="a-pulse" d="M27 5L13 27h9l-3 16 16-24h-10z" fill="currentColor" stroke="none"/><path class="a-draw" d="M6 43c5-5 9 3 14-2s9 3 14-2"/>')},
  'ges':{accent:'#15803d',accent2:'#0891b2',icon:deptSvg('<circle cx="21" cy="24" r="15"/><path d="M6 24h30M21 9c5 5 5 25 0 30M21 9c-5 5-5 25 0 30"/><path class="a-float" d="M36 34c5-1 7-5 7-10-5 0-9 2-10 7"/>')},
  'dsm':{accent:'#b91c1c',accent2:'#d97706',icon:deptSvg('<path d="M24 6l14 5v12c0 9-6 15-14 19C16 38 10 32 10 23V11z"/><path class="a-wave" d="M16 27c3-4 5 3 8-1s5 3 8-1"/><path d="M24 14v7"/><circle cx="24" cy="25" r="1.4" fill="currentColor" stroke="none"/>')}
};
function deptTheme(id){ return DEPT_THEMES[id] || {accent:'#0b2a5b',accent2:'#c9a227',icon:deptSvg('<circle cx="24" cy="24" r="14"/>')}; }
function deptThemeStyle(id){ const th=deptTheme(id); return `--dept-accent:${th.accent};--dept-accent2:${th.accent2}`; }
function deptIconHtml(id, cls){ return `<span class="${cls||'dept-icon'}" style="${deptThemeStyle(id)}" aria-hidden="true">${deptTheme(id).icon}</span>`; }
function deptChipHtml(t){
  return `<span class="dept-chip" style="${deptThemeStyle(t.departmentId)}">${deptIconHtml(t.departmentId,'dept-icon-mini')}<span>${esc(t.department)}</span></span>`;
}
// [/dept-theme-helpers]


function rankTeachers(list){
  // v3.10: suspended teachers are excluded from every ranking — Top 10,
  // Best Teacher, featured teachers and department ranks — while their
  // ratings are preserved and return when they are unsuspended.
  return list.map(t=>({ t, s:getStats(t) }))
    .filter(x=>x.s.count>0 && !isTeacherSuspended(x.t))
    .sort((a,b)=> b.s.avg-a.s.avg || b.s.count-a.s.count || (a.s.first||0)-(b.s.first||0));
}
function top10(){
  return rankTeachers(visibleTeachers()).slice(0,10);
}
function bestTeachersOf(deptId){
  const ranked=rankTeachers(teachersOf(deptId));
  if(!ranked.length) return [];
  const top=ranked[0];
  // joint winners only when avg (2dp) AND count are both exactly equal
  return ranked.filter(x=> Math.round(x.s.avg*100)===Math.round(top.s.avg*100) && x.s.count===top.s.count);
}

/* ---------- shared bits ---------- */
function teacherCard(x, opts={}){
  const t=x.t||x, s=x.s||getStats(t);
  const suspended=isTeacherSuspended(t);
  const best=!suspended && bestTeachersOf(t.departmentId).some(b=>b.t.id===t.id);
  return `<article class="card teacher-card page-reveal">
    <div class="t-head">${avatarHtml(t,'',{eager:!!opts.eager})}
      <div class="who"><div class="t-name"><a href="#/teacher/${esc(t.id)}">${esc(t.name)}</a>${t.isTest?` <span class="badge gold">TEST</span>`:''}${suspended?` <span class="badge red">Suspended</span>`:t.status?` <span class="badge grey">${esc(t.status)}</span>`:''}</div>
      <div class="t-desig">${esc(t.designation)}</div>
      <div>${deptChipHtml(t)}</div>
      <div class="small muted">${esc(t.faculty)}</div></div>
      ${opts.rank?`<div class="rank-no">#${opts.rank}</div>`:''}
    </div>
    <div class="rating-line"><span class="score">${s.count?fmtAvg(s.avg):'—'}<small>/10</small></span><span class="stars">${s.count?stars(s.avg):'☆☆☆☆☆'}</span><span class="small muted">${s.count} rating${s.count===1?'':'s'} in ${YEAR}</span></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">${best?'<span class="badge gold">🏆 Best Teacher · '+esc(t.department)+'</span>':''}<a class="btn soft sm" href="#/teacher/${esc(t.id)}">View profile</a>${(t.status||suspended)?'':`<a class="btn sm" href="#/teacher/${esc(t.id)}">Rate</a>`}</div>
  </article>`;
}
function distHtml(s){
  let h='';
  for(let v=10; v>=1; v--){ const c=s.dist[v]||0, pct=s.count? Math.round(c/s.count*100):0;
    h+=`<div class="dist-row"><span>${v} ★</span><div class="dist-bar"><i data-pct="${pct}" style="width:0%"></i></div><span>${c} (${pct}%)</span></div>`; }
  return h;
}
function renderTopActions(){
  const u=currentUser();
  if(adminIdentity && !u){
    $('#topActions').innerHTML=`<span class="small top-user-name" style="font-weight:700">🛡️ Admin</span><a class="btn gold sm" href="#/admin">Admin Panel</a><button class="btn ghost sm" onclick="adminSignOut()">Sign out admin</button>`;
    return;
  }
  $('#topActions').innerHTML = u
    ? `<span class="small top-user-name" style="font-weight:700">${esc(u.role==='teacher'?'👩‍🏫':'🎓')} ${esc(u.fullName.split(' ')[0])}</span><a class="btn soft sm" href="#/${u.role==='teacher'?'teacher-dashboard':'student-dashboard'}">Dashboard</a><a class="btn soft sm" href="#/profile">Profile</a><button class="btn ghost sm" onclick="logout()">Log out</button>`
    : `<button class="btn sm" onclick="openAuth()">Sign in</button>`;
}
async function logout(){
  localStorage.removeItem(LS.session);
  cloudUser=null;
  try{ if(window.brurFirebaseAuth) await window.brurFirebaseAuth.signOut(); }
  catch(error){ toast('Signed out here, but Firebase sign-out failed: '+authErrorMessage(error)); }
  toast('Logged out.'); location.hash='#/home'; render();
}
window.logout=logout;


/* ---------- installable app + first-visit welcome (v3.6) ---------- */
// BRUR-TAS can be installed as an app on mobile and PC (PWA: manifest +
// service worker). On the very first visit a warm welcome pop-up offers
// the install; after that, the "Install app" button in the menu/footer
// does the same job. Everything here fails silently — installing is a
// bonus, never a requirement, and the website works without it.
const WELCOME_SEEN_KEY = 'brur_tas_welcome_seen';
const APP_INSTALLED_KEY = 'brur_tas_app_installed';
let deferredInstallPrompt = null;

function pwaStorageGet(key){ try{ return localStorage.getItem(key); }catch(e){ return null; } }
function pwaStorageSet(key, value){ try{ localStorage.setItem(key, value); }catch(e){} }
function isStandaloneApp(){
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
    || window.navigator.standalone === true; // iPhone/iPad home-screen app
}
function isAppInstalled(){
  return isStandaloneApp() || pwaStorageGet(APP_INSTALLED_KEY) === '1';
}
function updateInstallButtons(){
  const hide = isAppInstalled();
  document.querySelectorAll('[data-install-btn]').forEach(btn => { btn.hidden = hide; });
}
function markWelcomeSeen(){ pwaStorageSet(WELCOME_SEEN_KEY, '1'); }

function installDeviceKind(){
  const ua = navigator.userAgent || '';
  const isIOS = /iphone|ipad|ipod/i.test(ua)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';
  if (/android/i.test(ua)) return 'android';
  if (/mobi|tablet/i.test(ua)) return 'android';
  return 'pc';
}
function installInstructions(){
  const kind = installDeviceKind();
  if (kind === 'ios') return {
    title: 'Install BRUR-TAS on your iPhone / iPad',
    intro: 'Apple does not allow an automatic install button, but it takes only a few seconds in Safari:',
    steps: [
      'Tap the <strong>Share</strong> button (the square with an arrow pointing up) at the bottom of Safari.',
      'Scroll down and tap <strong>“Add to Home Screen”</strong>.',
      'Tap <strong>Add</strong> in the top-right corner.',
      'Done — the <strong>BRUR-TAS</strong> icon is now on your Home Screen, like a real app.'
    ]
  };
  if (kind === 'android') return {
    title: 'Install BRUR-TAS on your phone',
    intro: 'It takes only a few seconds in Chrome:',
    steps: [
      'Tap the <strong>⋮ menu</strong> in the top-right corner of Chrome.',
      'Tap <strong>“Install app”</strong> (on some phones it says “Add to Home screen”).',
      'Tap <strong>Install</strong> to confirm.',
      'Done — the <strong>BRUR-TAS</strong> icon is now on your Home Screen, like a real app.'
    ]
  };
  return {
    title: 'Install BRUR-TAS on your computer',
    intro: 'It takes only a few seconds in Chrome or Edge:',
    steps: [
      'Click the <strong>install icon</strong> at the right end of the address bar (a small monitor with a down arrow).',
      'If you do not see it, open the browser <strong>⋮ / … menu</strong> and choose <strong>“Install BRUR-TAS”</strong> (in Edge: Apps → “Install this site as an app”).',
      'Click <strong>Install</strong> to confirm.',
      'Done — <strong>BRUR-TAS</strong> now opens in its own window, like a real app.'
    ]
  };
}
function openWelcomeModal(showSteps){
  const modal = $('#welcomeModal'); if (!modal) return;
  $('#welcomeMain').hidden = !!showSteps;
  $('#welcomeSteps').hidden = !showSteps;
  modal.hidden = false;
  const focusTarget = showSteps ? $('#welcomeGotIt') : $('#welcomeYes');
  if (focusTarget) setTimeout(() => focusTarget.focus(), 60);
}
function closeWelcomeModal(){
  const modal = $('#welcomeModal'); if (modal) modal.hidden = true;
  markWelcomeSeen(); // whichever button they chose, never auto-show again
}
function showInstallSteps(){
  const info = installInstructions();
  $('#welcomeStepsTitle').textContent = info.title;
  $('#welcomeStepsIntro').textContent = info.intro;
  $('#welcomeStepsList').innerHTML = info.steps.map(step => `<li>${step}</li>`).join('');
  openWelcomeModal(true);
}
async function promptInstall(){
  markWelcomeSeen();
  if (deferredInstallPrompt) {
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      closeWelcomeModal();
      if (choice && choice.outcome === 'accepted') {
        toast('Installing BRUR-TAS… welcome aboard! 🎉');
      } else {
        toast('No problem — you can install BRUR-TAS later from the menu.');
      }
      return;
    } catch (error) {
      // Fall through to the step-by-step instructions below.
    }
  }
  // No automatic prompt on this browser (iPhone/iPad Safari, Firefox,
  // or the browser is not ready yet): show friendly instructions.
  showInstallSteps();
}
function maybeShowWelcome(){
  if (isAppInstalled()) return;                       // already an app
  if (pwaStorageGet(WELCOME_SEEN_KEY) === '1') return; // not first visit
  setTimeout(() => {
    if (isAppInstalled()) return;
    if (pwaStorageGet(WELCOME_SEEN_KEY) === '1') return;
    // Do not interrupt sign-in or another pop-up.
    if (!$('#authModal')?.hidden || !$('#genericModal')?.hidden) return;
    openWelcomeModal(false);
  }, 1000);
}
function initPwa(){
  // Capture the browser install prompt so our own "Yes" button can use it.
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredInstallPrompt = event;
    updateInstallButtons();
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    pwaStorageSet(APP_INSTALLED_KEY, '1');
    markWelcomeSeen();
    updateInstallButtons();
    const modal = $('#welcomeModal'); if (modal) modal.hidden = true;
    toast('BRUR-TAS app installed. Welcome aboard! 🎉');
  });

  document.querySelectorAll('[data-install-btn]').forEach(btn => {
    btn.addEventListener('click', () => {
      $('#mainNav')?.classList.remove('open');
      $('#menuBtn')?.setAttribute('aria-expanded', 'false');
      promptInstall();
    });
  });
  $('#welcomeYes')?.addEventListener('click', promptInstall);
  $('#welcomeNo')?.addEventListener('click', () => {
    closeWelcomeModal();
    toast('Welcome to BRUR-TAS! You can install the app later from the menu.');
  });
  $('#welcomeClose')?.addEventListener('click', closeWelcomeModal);
  $('#welcomeGotIt')?.addEventListener('click', closeWelcomeModal);
  $('#welcomeModal')?.addEventListener('click', event => {
    if (event.target === event.currentTarget) closeWelcomeModal();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('#welcomeModal')?.hidden) closeWelcomeModal();
  });

  updateInstallButtons();
  maybeShowWelcome();

  // Register the service worker (relative path — GitHub Pages subpath).
  // Fail silently on file:// or any browser without support.
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('service-worker.js').catch(() => {});
  }
}
initPwa();

/* ---------- router ---------- */
window.addEventListener('hashchange', render);
document.addEventListener('DOMContentLoaded', async ()=>{
  $('#menuBtn').onclick=()=>{
    const isOpen=$('#mainNav').classList.toggle('open');
    $('#menuBtn').setAttribute('aria-expanded',String(isOpen));
  };
  $('#authClose').onclick=closeAuth;
  $('#genericClose').onclick=()=>{ $('#genericModal').hidden=true; };
  $('#adminBtn').onclick=openAdmin;
  // Close the mobile menu after choosing a page (even the current page).
  document.addEventListener('click', event=>{
    if(event.target.closest('.mainnav a, .top-actions a')){
      $('#mainNav')?.classList.remove('open');
      $('#menuBtn')?.setAttribute('aria-expanded','false');
    }
  });
  // Fast first paint: show the page immediately, then fill in the signed-in
  // user, ratings and teacher photos when Firestore answers.
  render();
  const pendingStudentRedirectMode=window.brurFirebaseAuth?.getPendingStudentRedirectMode();
  try{
    if(pendingStudentRedirectMode){
      const identity=await window.brurFirebaseAuth.consumeStudentRedirectIdentity();
      if(identity&&pendingStudentRedirectMode==='existing') await completeExistingStudentSignIn(identity);
      else if(identity) await completeStudentSignIn(identity);
      else{
        openAuth('student');
        showAuthFailure('Google sign-in failed',new Error('Google did not return a completed sign-in. Please try again.'));
      }
    }else{
      const identity=await window.brurFirebaseAuth.getCurrentIdentity();
      if(identity && identity.email===ADMIN_EMAIL && identity.emailVerified) adminIdentity=identity;
      if(identity){
        const existing=await window.brurFirestoreApi.getProfile(identity.uid);
        if(existing && identity.email!==ADMIN_EMAIL && existing.role==='student' && existing.suspended===true){
          // v3.10: suspended student — no session restore, no dashboard.
          await blockSuspendedAccount(suspendedMessage(STUDENT_SUSPENDED_MESSAGE, existing.suspendedReason));
        }else if(existing && identity.email!==ADMIN_EMAIL && existing.role==='teacher'){
          // v3.10: check the teacher's current status fresh (not the
          // 5-minute public cache) before restoring their session.
          invalidatePublicCache('teacherOverrides');
          await loadTeacherOverrides();
          const mergedTeacher=teacherById(existing.teacherId);
          if(isTeacherSuspended(mergedTeacher)){
            await blockSuspendedAccount(suspendedMessage(TEACHER_SUSPENDED_MESSAGE, await fetchTeacherSuspensionReason(existing.teacherId)));
          }else{
            const device=await checkDeviceForAccount(identity, existing.role);
            if(!device.allowed){ await blockDeviceAttempt(); }
            else cloudUser=existing;
          }
        }else if(existing){
          // v3.7: one account per device. An existing user signing in on
          // a device for the first time after this update claims it; a
          // device already claimed by a different account blocks them.
          const device=await checkDeviceForAccount(identity, existing.role);
          if(!device.allowed){ await blockDeviceAttempt(); }
          else{
          cloudUser=existing;
          if(existing.role==='student'){
            const studentInfo=await window.brurFirestoreApi.getStudentInfo(identity.uid);
            if(studentInfo?.status==='pending_google' && isEligibleBatch(studentInfo.batch)){
              await window.brurFirestoreApi.completeStudentInfo(identity.uid,identity.email);
            }
          }
          }
        }else{
          const studentInfo=await window.brurFirestoreApi.getStudentInfo(identity.uid);
          if(studentInfo&&(studentInfo.status==='pending_google'||studentInfo.status==='registered')){
            await completeStudentSignIn(identity,existing,studentInfo);
          }
        }
      }
    }
  }catch(error){
    console.error('Unable to load the Firebase profile.', error);
    if(pendingStudentRedirectMode){
      if(pendingStudentRedirectMode==='link'&&error?.code==='auth/credential-already-in-use'){
        renderStudentGoogle();
      }else{
        openAuth('student');
      }
      showAuthFailure('Google sign-in failed',error);
    }else{
      toast('Could not load your profile from Firestore. Check the Firestore security rules.');
    }
  }
  await Promise.all([loadCloudRatings(), loadTeacherPhotos(), loadTeacherOverrides(), loadSiteSettings()]);
  render();
});
function closeAuth(){ $('#authModal').hidden=true; }
function openModal(html){ $('#genericBody').innerHTML=html; $('#genericModal').hidden=false; }
function setActive(route){ document.querySelectorAll('[data-route]').forEach(a=>a.classList.toggle('active', a.dataset.route===route)); }

function render(){
  stopHomeSlideshow();
  if(revealObserver){ revealObserver.disconnect(); revealObserver=null; }
  const mainNav=$('#mainNav');
  if(mainNav) mainNav.classList.remove('open');
  $('#menuBtn')?.setAttribute('aria-expanded','false');
  renderTopActions();
  updateFooterCounts();
  const raw=(location.hash||'#/home').replace(/^#\//,'');
  const [path, query]=raw.split('?');
  const parts=path.split('/');
  const params=new URLSearchParams(query||'');
  const app=$('#app');
  if(parts[0]===''||parts[0]==='home'){ setActive('home'); app.innerHTML=viewHome(); bindHome(); }
  else if(parts[0]==='departments'){
    setActive('departments');
    app.innerHTML = parts[1]
      ? '<section class="section"><h1>Department not found</h1><p>The department address you opened does not exist.</p><p><a href="#/departments">Back to all departments</a></p></section>'
      : viewDepartments(params.get('q')||'');
  }
  else if(parts[0]==='department'&&parts[1]){ setActive('departments'); app.innerHTML=viewDepartment(parts[1], params.get('q')||''); }
  else if(parts[0]==='teachers'){ setActive('teachers'); app.innerHTML=viewTeachers(params); }
  else if(parts[0]==='top10'){ setActive('teachers'); app.innerHTML=viewTeachers(new URLSearchParams('view=top10')); }
  else if(parts[0]==='teacher'&&parts[1]){ setActive('teachers'); app.innerHTML=viewTeacher(parts[1], params.get('edit')==='1'); bindTeacher(parts[1]); }
  else if(parts[0]==='student-dashboard'){ setActive(''); app.innerHTML=viewStudentDashboard(); }
  else if(parts[0]==='teacher-dashboard'){ setActive(''); app.innerHTML=viewTeacherDashboard(); }
  else if(parts[0]==='profile'){ setActive(''); app.innerHTML=viewProfile(); bindProfile(); }
  else if(parts[0]==='developer'){ setActive(''); app.innerHTML=viewDeveloper(); }
  else if(parts[0]==='admin'){ app.innerHTML=viewAdmin(); bindAdmin(); }
  else { setActive(''); app.innerHTML='<section class="section"><h1>Page not found</h1><p>The page you opened does not exist.</p><p><a href="#/home">Back to Home</a></p></section>'; }
  bindPageInteractions();
  bindRevealAnimations();
  const section=params.get('section');
  if(section){
    requestAnimationFrame(()=>{
      const target=document.getElementById(section);
      if(target) target.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    });
  }else window.scrollTo({top:0});
}

/* ---------- views ---------- */
function viewHome(){
  const featuredTeachers=top10().slice(0,3);
  const featuredDepartments=[...DEPARTMENTS]
    .sort((a,b)=>teachersOf(b.id).length-teachersOf(a.id).length)
    .slice(0,4);
  const facultyCount=new Set(DEPARTMENTS.map(d=>d.faculty)).size;
  return `
  <section class="home-hero home-reveal">
    <div class="home-copy">
      <span class="home-eyebrow">Begum Rokeya University · Rangpur</span>
      <h1>${esc(siteSettings.heroHeadline)}</h1>
      <p class="home-lead">${esc(siteSettings.heroSubtitle)}</p>
      <div class="search-big home-search">
        <input id="homeSearch" placeholder="Search a teacher or department" aria-label="Search teachers and departments" autocomplete="off">
        <button class="btn" onclick="doHomeSearch()">Search</button>
      </div>
      <div id="homeResults" class="home-results" aria-live="polite"></div>
      <div class="home-actions">
        <a class="btn" href="#/teachers">Explore teachers <span aria-hidden="true">→</span></a>
        <a class="btn home-btn-ghost" href="#/departments">Browse departments</a>
        <button class="linklike home-signin" onclick="openAuth()">Sign in to rate</button>
      </div>
    </div>
    <figure class="home-visual home-campus home-slideshow" id="homeSlideshow" tabindex="0" role="group" aria-roledescription="carousel" aria-label="Begum Rokeya University, Rangpur campus photos">
      <div class="home-slide is-active"><img src="brur-campus.jpg" width="900" height="506" alt="Begum Rokeya University, Rangpur — main gate in daytime" decoding="async" fetchpriority="high">
        <figcaption class="home-campus-caption"><strong>Begum Rokeya University, Rangpur</strong><span>Main gate · Teachers Assessment System</span></figcaption></div>
      <div class="home-slide" aria-hidden="true"><img src="brur-building.jpg" width="1200" height="482" alt="Begum Rokeya University, Rangpur — academic building" loading="lazy" decoding="async">
        <figcaption class="home-campus-caption"><strong>Begum Rokeya University, Rangpur</strong><span>Academic building · Teachers Assessment System</span></figcaption></div>
      <div class="home-slide" aria-hidden="true"><img src="brur-gate-night.jpg" width="1200" height="482" alt="Begum Rokeya University, Rangpur — main gate at night" loading="lazy" decoding="async">
        <figcaption class="home-campus-caption"><strong>Begum Rokeya University, Rangpur</strong><span>Main gate at night · Teachers Assessment System</span></figcaption></div>
      <button type="button" class="home-slide-btn prev" onclick="homeSlideStep(-1)" aria-label="Previous campus photo">‹</button>
      <button type="button" class="home-slide-btn next" onclick="homeSlideStep(1)" aria-label="Next campus photo">›</button>
      <div class="home-slide-dots" role="tablist" aria-label="Choose campus photo">${[0,1,2].map(i=>`<button type="button" class="home-slide-dot${i===0?' is-active':''}" onclick="homeSlideGo(${i})" aria-label="Campus photo ${i+1} of 3"></button>`).join('')}</div>
    </figure>
  </section>

  <div class="home-stats home-reveal" aria-label="University directory totals">
    <div class="home-stat"><strong class="count-up" data-count="${DEPARTMENTS.length}">0</strong><span>Departments</span></div>
    <div class="home-stat"><strong class="count-up" data-count="${facultyCount}">0</strong><span>Faculties</span></div>
    <div class="home-stat"><strong class="count-up" data-count="${visibleTeachers().length}">0</strong><span>Teachers listed</span></div>
  </div>

  <section class="section home-section home-reveal">
    <div class="section-head">
      <div><span class="home-section-kicker">University ranking · ${YEAR}</span><h2>University Top 10</h2></div>
      <a href="#/top10">See full ranking <span aria-hidden="true">→</span></a>
    </div>
    <div class="grid teachers home-teachers">${featuredTeachers.map((x,i)=>teacherCard(x,{rank:i+1,eager:true})).join('')||'<p class="empty-state">No ratings yet this year.</p>'}</div>
  </section>

  <section class="section home-section home-reveal">
    <div class="section-head">
      <div><span class="home-section-kicker">Find your community</span><h2>Explore departments</h2></div>
      <a href="#/departments">All 22 departments <span aria-hidden="true">→</span></a>
    </div>
    <div class="home-dept-grid">${featuredDepartments.map(d=>`
      <a class="home-dept-card dept-theme" style="${deptThemeStyle(d.id)}" href="#/department/${esc(d.id)}">
        <span class="dept-card-top">${deptIconHtml(d.id)}<span>${esc(d.faculty)}</span></span>
        <strong>${esc(d.name)}</strong>
        <small>${teachersOf(d.id).length} teachers <span aria-hidden="true">↗</span></small>
      </a>`).join('')}</div>
  </section>

  <section class="home-how home-reveal">
    <div><span class="home-section-kicker">Simple and focused</span><h2>Make every rating useful.</h2></div>
    <div class="home-step-grid">
      <div class="home-step"><span>01</span><p>Submit your student information, then connect Google.</p></div>
      <div class="home-step"><span>02</span><p>Choose a teacher in your department.</p></div>
      <div class="home-step"><span>03</span><p>Share a rating and constructive feedback.</p></div>
    </div>
  </section>

  <section class="home-guidelines home-reveal" id="rules" aria-labelledby="guidelinesTitle">
    <header class="guidelines-heading">
      <div><span class="home-section-kicker">Clear, fair, respectful</span><h2 id="guidelinesTitle">Rules &amp; Guidelines</h2>
      <p>Open a section to see the expectations for each type of user.</p></div>
      <span class="guidelines-hint">Choose a guideline group <span aria-hidden="true">↓</span></span>
    </header>
    <div class="guideline-grid">
      <details class="guideline-card">
        <summary><span class="guideline-icon" aria-hidden="true">🎓</span><span class="guideline-summary-copy"><strong>Student Guidelines</strong><small>${siteSettings.guidelinesStudent.length} rules for fair student feedback</small></span><span class="guideline-chevron" aria-hidden="true"></span></summary>
        <div class="guideline-body"><ol>${siteSettings.guidelinesStudent.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>
      </details>
      <details class="guideline-card">
        <summary><span class="guideline-icon" aria-hidden="true">👩‍🏫</span><span class="guideline-summary-copy"><strong>Teacher Guidelines</strong><small>${siteSettings.guidelinesTeacher.length} rules for teacher accounts and feedback</small></span><span class="guideline-chevron" aria-hidden="true"></span></summary>
        <div class="guideline-body"><ol>${siteSettings.guidelinesTeacher.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>
      </details>
      <details class="guideline-card guideline-general">
        <summary><span class="guideline-icon" aria-hidden="true">🌐</span><span class="guideline-summary-copy"><strong>General Platform Guidelines</strong><small>${siteSettings.guidelinesGeneral.length} expectations for all visitors</small></span><span class="guideline-chevron" aria-hidden="true"></span></summary>
        <div class="guideline-body"><ol>${siteSettings.guidelinesGeneral.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>
      </details>
    </div>
  </section>`;
}
/* ---------- home campus slideshow (v3.12) ----------
   Three BRUR images crossfade automatically every 3 seconds.
   Pauses on hover / touch / keyboard focus, respects
   prefers-reduced-motion (no auto-advance), supports swipe and
   dots/arrows, and the timer is always cleaned up on route change
   so returning Home never stacks intervals. */
let homeSlideTimer=null, homeSlideIndex=0, homeSlidePaused=false;
function stopHomeSlideshow(){ if(homeSlideTimer){ clearInterval(homeSlideTimer); homeSlideTimer=null; } }
function showHomeSlide(i){
  const box=$('#homeSlideshow'); if(!box) return;
  const slides=[...box.querySelectorAll('.home-slide')];
  if(!slides.length) return;
  homeSlideIndex=((i%slides.length)+slides.length)%slides.length;
  slides.forEach((s,j)=>{ s.classList.toggle('is-active',j===homeSlideIndex); s.setAttribute('aria-hidden',String(j!==homeSlideIndex)); });
  box.querySelectorAll('.home-slide-dot').forEach((d,j)=>d.classList.toggle('is-active',j===homeSlideIndex));
}
function startHomeSlideshow(){
  stopHomeSlideshow();
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  homeSlideTimer=setInterval(()=>{ if(!homeSlidePaused && !document.hidden) showHomeSlide(homeSlideIndex+1); },3000);
}
window.homeSlideGo=function(i){ showHomeSlide(i); startHomeSlideshow(); };
window.homeSlideStep=function(d){ showHomeSlide(homeSlideIndex+d); startHomeSlideshow(); };
function initHomeSlideshow(){
  const box=$('#homeSlideshow'); if(!box) return;
  homeSlideIndex=0; homeSlidePaused=false; showHomeSlide(0);
  const pause=()=>{ homeSlidePaused=true; }, resume=()=>{ homeSlidePaused=false; };
  box.addEventListener('mouseenter',pause); box.addEventListener('mouseleave',resume);
  box.addEventListener('focusin',pause); box.addEventListener('focusout',resume);
  let touchX=null;
  box.addEventListener('touchstart',e=>{ pause(); touchX=e.touches[0]?.clientX??null; },{passive:true});
  box.addEventListener('touchend',e=>{
    const x=e.changedTouches[0]?.clientX;
    if(touchX!=null && x!=null && Math.abs(x-touchX)>40) showHomeSlide(homeSlideIndex+(x<touchX?1:-1));
    touchX=null; resume();
  },{passive:true});
  box.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'){ e.preventDefault(); homeSlideStep(-1); }
    if(e.key==='ArrowRight'){ e.preventDefault(); homeSlideStep(1); }
  });
  startHomeSlideshow();
}

/* ---------- developer profile (v3.12) ---------- */
function viewDeveloper(){
  return `<section class="section page-section">
    <header class="page-intro page-reveal"><div><span class="page-kicker">Meet the developer</span><h1>Developer Profile</h1>
    <p>The student who built BRUR-TAS for Begum Rokeya University, Rangpur.</p></div></header>
    <div class="card developer-card page-reveal">
      <div class="developer-head">
        <div class="avatar lg developer-avatar" aria-hidden="true">MJ</div>
        <div>
          <h2>Md. Junaed Hossen Mizi</h2>
          <p class="developer-role">Developer of BRUR-TAS · Teachers Assessment System</p>
          <p class="muted">BBA student, Department of Finance and Banking,<br>Begum Rokeya University, Rangpur (BRUR).</p>
        </div>
      </div>
      <p>BRUR-TAS was built so BRUR students can rate their own department's teachers fairly and anonymously, teachers can see their own feedback, and everyone can see the Best Teacher of each department and the university Top 10.</p>
      <div class="developer-actions">
        <a class="btn gold" href="https://mdjunaed.blogspot.com/" target="_blank" rel="noopener">Visit my portfolio website ↗</a>
        <a class="btn soft" href="mailto:mjhmbrur@gmail.com">Email the developer</a>
      </div>
    </div>
  </section>`;
}

function bindHome(){
  initHomeSlideshow();
  const inp=$('#homeSearch'); if(!inp) return;
  inp.addEventListener('keydown', e=>{ if(e.key==='Enter') doHomeSearch(); });
  inp.addEventListener('input', doHomeSearch);
}
function animateCountUps(){
  const els=[...document.querySelectorAll('.count-up')];
  if(!els.length) return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  els.forEach(el=>{
    const target=+el.dataset.count||0;
    if(reduced){ el.textContent=target; return; }
    const start=performance.now(), dur=900;
    (function tick(now){
      const p=Math.min(1,(now-start)/dur), eased=1-Math.pow(1-p,3);
      el.textContent=Math.round(target*eased);
      if(p<1) requestAnimationFrame(tick);
    })(start);
  });
}
function animateDistBars(){
  document.querySelectorAll('.dist-bar i[data-pct]').forEach(bar=>{
    requestAnimationFrame(()=>{ setTimeout(()=>{ bar.style.width=bar.dataset.pct+'%'; }, 80); });
  });
}
let dashRefreshTried=false;
function bindRevealAnimations(){
  animateCountUps();
  animateDistBars();
  const targets=[...new Set(document.querySelectorAll('#app .home-reveal, #app .page-reveal, #app section.section'))];
  // Stagger cards inside the same grid so they arrive one after another.
  document.querySelectorAll('#app .grid, #app .home-dept-grid, #app .home-step-grid, #app .dash-grid').forEach(grid=>{
    [...grid.children].forEach((child,i)=>{ child.style.transitionDelay=Math.min(i*70,280)+'ms'; });
  });
  if(!targets.length) return;
  if(!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    document.body.classList.remove('motion-ready');
    targets.forEach(el=>el.classList.add('is-visible'));
    return;
  }
  document.body.classList.add('motion-ready');
  revealObserver=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },{threshold:0});
  targets.forEach(el=>revealObserver.observe(el));
}
function bindPageInteractions(){
  ['deptSearch','tSearch','allSearch'].forEach(id=>{
    const input=$('#'+id);
    if(!input) return;
    input.addEventListener('keydown',event=>{
      if(event.key==='Enter'){
        event.preventDefault();
        input.closest('.toolbar')?.querySelector('button')?.click();
      }
    });
  });
  const departmentFilter=$('#deptFilter');
  if(departmentFilter) departmentFilter.addEventListener('change',applyTeacherFilter);
}
window.doHomeSearch=function(){
  const q=($('#homeSearch').value||'').trim().toLowerCase();
  const box=$('#homeResults'); if(!box) return;
  if(q.length<2){ box.innerHTML=''; return; }
  const departments=DEPARTMENTS.filter(d=>d.name.toLowerCase().includes(q)||d.faculty.toLowerCase().includes(q)).slice(0,4);
  const teachers=visibleTeachers().filter(t=>t.name.toLowerCase().includes(q)||t.department.toLowerCase().includes(q)).slice(0,5);
  if(!departments.length&&!teachers.length){
    box.innerHTML='<div class="home-search-results">No matches yet. Try a teacher name or department.</div>';
    return;
  }
  box.innerHTML=`<div class="home-search-results">
    ${departments.length?`<div class="home-result-group"><strong>Departments</strong>${departments.map(d=>`<a href="#/department/${esc(d.id)}">${esc(d.name)} <span aria-hidden="true">→</span></a>`).join('')}</div>`:''}
    ${teachers.length?`<div class="home-result-group"><strong>Teachers</strong>${teachers.map(t=>`<a href="#/teacher/${esc(t.id)}">${esc(t.name)} <small>${esc(t.designation)} · ${esc(t.department)}</small></a>`).join('')}</div>`:''}
    <a class="home-result-all" href="#/teachers?q=${encodeURIComponent(q)}">See all results <span aria-hidden="true">→</span></a>
  </div>`;
};

function viewDepartments(q=''){
  const query=q.toLowerCase();
  const groups={};
  DEPARTMENTS.forEach(d=>{ (groups[d.faculty]=groups[d.faculty]||[]).push(d); });
  let html=`<section class="section page-section">
  <header class="page-intro page-reveal">
    <div><span class="page-kicker">BRUR directory</span><h1>Explore departments</h1>
    <p>Find your faculty and discover the teachers in each department.</p></div>
    <div class="page-count"><strong>${DEPARTMENTS.length}</strong><span>departments · ${new Set(DEPARTMENTS.map(d=>d.faculty)).size} faculties</span></div>
  </header>
  <div class="toolbar directory-toolbar page-reveal">
    <input id="deptSearch" aria-label="Search departments" placeholder="Search departments or faculties…" value="${esc(q)}">
    <button class="btn" onclick="location.hash='#/departments?q='+encodeURIComponent(document.getElementById('deptSearch').value)">Search</button>
  </div>`;
  let hasResults=false;
  for(const fac of Object.keys(groups)){
    const list=groups[fac].filter(d=>!query||d.name.toLowerCase().includes(query)||fac.toLowerCase().includes(query));
    if(!list.length) continue;
    hasResults=true;
    html+=`<div class="faculty-heading page-reveal"><h2>${esc(fac)}</h2><span>${list.length} department${list.length===1?'':'s'}</span></div><div class="grid depts">`;
    for(const d of list){
      const ts=teachersOf(d.id);
      html+=`<a class="card dept-card dept-theme page-reveal" style="${deptThemeStyle(d.id)}" href="#/department/${esc(d.id)}">
        <div class="dept-card-top">${deptIconHtml(d.id)}<div class="faculty-tag">${esc(fac)}</div></div><h3>${esc(d.name)}</h3>
        <p class="muted">${ts.length} teachers</p>
        <span class="btn soft sm">Explore department <span aria-hidden="true">→</span></span></a>`;
    }
    html+='</div>';
  }
  if(!hasResults) html+='<p class="empty-state">No departments match that search. Try another name or faculty.</p>';
  return html+'</section>';
}

function viewDepartment(deptId, q=''){
  const d=deptById(deptId); if(!d) return '<section class="section"><h1>Department not found</h1><p><a href="#/departments">Back to all departments</a></p></section>';
  const query=q.toLowerCase();
  let list=teachersOf(deptId).filter(t=>!query||t.name.toLowerCase().includes(query)||t.designation.toLowerCase().includes(query));
  const ranked=rankTeachers(list);
  const ratedIds=new Set(ranked.map(x=>x.t.id));
  const directory=[...ranked.map(x=>x.t), ...list.filter(t=>!ratedIds.has(t.id)).sort((a,b)=>a.name.localeCompare(b.name))];
  const best=bestTeachersOf(deptId);
  const u=currentUser();
  return `<section class="section page-section">
    <header class="page-intro dept-hero dept-theme page-reveal" style="${deptThemeStyle(deptId)}">
      <div class="dept-hero-copy"><p class="page-breadcrumb"><a href="#/departments">All Departments</a> <span aria-hidden="true">/</span> ${esc(d.faculty)}</p>
      <span class="page-kicker">${esc(d.faculty)}</span><h1>${esc(d.name)}</h1>
      <p>Browse the department's teachers and their public ratings.</p>
      ${best.length?`<p class="dept-hero-best">🏆 Best Teacher ${YEAR}${best.length>1?' (Joint)':''}: ${best.map(b=>`<a href="#/teacher/${esc(b.t.id)}">${esc(b.t.name)}</a>`).join(' · ')}</p>`:''}</div>
      <div class="dept-hero-side">${deptIconHtml(deptId,'dept-hero-icon')}
      <div class="page-count"><strong>${teachersOf(deptId).length}</strong><span>teachers</span></div></div>
    </header>
    ${best.length?`<div class="notice amber best-banner page-reveal">🏆 <strong>Best Teacher ${YEAR}${best.length>1?' (Joint)':''}:</strong> ${best.map(b=>`<a href="#/teacher/${esc(b.t.id)}">${esc(b.t.name)}</a>`).join(' · ')}</div>`:''}
    ${u&&u.role==='student'&&u.departmentId!==deptId?`<div class="notice red">You are a ${esc(deptById(u.departmentId)?.name||'')} student. You can browse this department, but you can only rate teachers of your own department.</div>`:''}
    ${u&&u.role==='student'&&u.departmentId===deptId?`<div class="notice green">You are signed in as a ${esc(d.name)} student — you can rate these teachers.</div>`:''}
    <div class="toolbar directory-toolbar page-reveal"><input id="tSearch" aria-label="Search teachers in this department" placeholder="Search teachers…" value="${esc(q)}"><button class="btn" onclick="location.hash='#/department/'+${jsArg(deptId)}+'?q='+encodeURIComponent(document.getElementById('tSearch').value)">Search</button></div>
    <p class="results-meta">${list.length} teacher${list.length===1?'':'s'} · rated teachers first</p>
    <div class="grid teachers">${directory.map((t,i)=>teacherCard(t,{eager:i<12})).join('')||'<p class="empty-state">No teachers match that search.</p>'}</div>
  </section>`;
}

function viewTeachers(params){
  const q=(params.get('q')||'').toLowerCase();
  const dept=params.get('dept')||'';
  let list=visibleTeachers().filter(t=>(!q||t.name.toLowerCase().includes(q)||t.department.toLowerCase().includes(q)||t.designation.toLowerCase().includes(q)) && (!dept||t.departmentId===dept));
  const ranked=rankTeachers(list);
  const ratedIds=new Set(ranked.map(x=>x.t.id));
  const directory=[...ranked.map(x=>x.t), ...list.filter(t=>!ratedIds.has(t.id)).sort((a,b)=>a.name.localeCompare(b.name))];
  const rankedTop=top10();
  if(params.get('view')==='top10'){
    return `<section class="section page-section">
      <header class="page-intro page-reveal">
        <div><p class="page-breadcrumb"><a href="#/teachers">All Teachers</a> <span aria-hidden="true">/</span> University ranking</p>
        <span class="page-kicker">Annual ranking · ${YEAR}</span><h1>University Top 10</h1>
        <p>Teachers ranked by average score, rating count, then first valid rating.</p></div>
      </header>
      <div class="page-count"><strong>${rankedTop.length}</strong><span>top teachers</span></div>
      <div class="grid teachers">${rankedTop.map((x,i)=>teacherCard(x,{rank:i+1,eager:true})).join('')||'<p class="empty-state">No ratings yet this year.</p>'}</div>
    </section>`;
  }
  return `<section class="section page-section">
    <header class="page-intro page-reveal">
      <div><span class="page-kicker">BRUR directory</span><h1>All Teachers</h1>
      <p>Search the university directory by name, department, or designation.</p></div>
      <div class="page-count"><strong>${visibleTeachers().length}</strong><span>teachers</span></div>
    </header>
    <div class="toolbar directory-toolbar page-reveal">
      <input id="allSearch" aria-label="Search teachers" placeholder="Search name or designation…" value="${esc(params.get('q')||'')}">
      <select id="deptFilter" aria-label="Filter by department"><option value="">All departments</option>${DEPARTMENTS.map(d=>`<option value="${esc(d.id)}" ${d.id===dept?'selected':''}>${esc(d.name)}</option>`).join('')}</select>
      <button class="btn" onclick="applyTeacherFilter()">Search</button>
    </div>
    <p class="results-meta">${list.length} of ${visibleTeachers().length} teachers</p>
    <div class="grid teachers">${directory.map((t,i)=>teacherCard(t,{eager:i<12})).join('')||'<p class="empty-state">No teachers match those filters.</p>'}</div>
  </section>`;
}
window.applyTeacherFilter=function(){
  const q=document.getElementById('allSearch').value, d=document.getElementById('deptFilter').value;
  location.hash='#/teachers?q='+encodeURIComponent(q)+(d?'&dept='+d:'');
};

function viewTeacher(id, isEdit){
  const t=teacherById(id);
  if(!t||t.hidden) return '<section class="section"><h1>Teacher not found</h1><p><a href="#/teachers">Back to all teachers</a></p></section>';
  const s=getStats(t);
  const suspended=isTeacherSuspended(t);
  const best=!suspended && bestTeachersOf(t.departmentId).some(b=>b.t.id===t.id);
  const u=currentUser();
  const claims=getClaims();
  const isOwnTeacher = u && u.role==='teacher' && u.teacherId===t.id;
  const myRating = u && u.role==='student' ? getRatings().find(r=>r.teacherId===t.id && (r.studentUid===u.firebaseUid || r.studentKey===studentKey(u.email)) && r.year===YEAR) : null;

  let action='';
  if(!u){
    action=`<div class="notice blue">Please <button class="linklike" onclick="openAuth('student')"><strong>sign in as a Student</strong></button> to rate this teacher. Guests can view the rating, but cannot vote.</div>`;
  } else if(u.role==='teacher' && suspended && isOwnTeacher){
    action=`<div class="notice red" role="alert">${esc(TEACHER_SUSPENDED_MESSAGE)}</div>`;
  } else if(u.role==='teacher'){
    action = isOwnTeacher
      ? `<div class="notice green">This is your profile. Your anonymous student feedback is shown below — only you can see it.</div>`
      : `<div class="notice amber">Teachers cannot rate anyone and cannot see another teacher's feedback.</div>`;
  } else if(suspended){
    action=`<div class="notice red"><strong>Suspended.</strong> ${esc(t.name)} is currently suspended and cannot be rated. Existing ratings are preserved.</div>`;
  } else if(t.status){
    action=`<div class="notice amber"><strong>Not rateable right now.</strong> ${esc(t.name)} is currently ${esc(t.status)}. Ratings will open again when they return to duty.</div>`;
  } else if(u.departmentId!==t.departmentId){
    action=`<div class="notice red"><strong>Department locked.</strong> You are a ${esc(deptById(u.departmentId)?.name||'')} student. Only ${esc(t.department)} students can rate ${esc(t.name)}. <a href="#/department/${esc(u.departmentId)}">Go to your department →</a></div>`;
  } else if(myRating && !isEdit){
    action=`<div class="notice green"><strong>You already rated this teacher in ${YEAR}.</strong> Your score: <strong>${esc(myRating.score)}/10</strong> on ${new Date(myRating.createdAt).toLocaleDateString()}. One rating per teacher per calendar year.</div>
    <div style="margin-top:12px"><a class="btn" href="#/teacher/${esc(t.id)}?edit=1">Update my rating</a></div>`;
  } else {
    action=`<div class="card rate-panel page-reveal"><h3>${isEdit?'Update your rating for': 'Rate'} ${esc(t.name)}</h3>
      <p class="muted">Your rating is anonymous. The teacher will never see your name, ID, or email.${isEdit?' This replaces your earlier rating for '+YEAR+'.':''}</p>
      <label>Your rating (1–10) *</label><div class="score-pick" id="scorePick">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button type="button" data-score="${n}" class="${isEdit&&myRating&&myRating.score===n?'sel':''}" onclick="pickScore(${n})">${n}</button>`).join('')}</div>
      <label for="fPos">Positive aspects</label><textarea id="fPos" placeholder="What does this teacher do well?">${isEdit&&myRating?esc(myRating.positive||''):''}</textarea>
      <label for="fNeg">Negative aspects</label><textarea id="fNeg" placeholder="What could be better? (optional)">${isEdit&&myRating?esc(myRating.negative||''):''}</textarea>
      <label for="fImp">Where should they improve?</label><textarea id="fImp" placeholder="One clear suggestion…">${isEdit&&myRating?esc(myRating.improvement||''):''}</textarea>
      <div style="margin-top:14px"><button class="btn block" onclick="submitRating(${jsArg(t.id)}, ${isEdit?'true':'false'})">${isEdit?'Update anonymous rating':'Submit anonymous rating'}</button></div>
      <p class="small muted" style="margin-top:8px">By submitting you confirm this is your honest assessment for ${YEAR}.</p></div>`;
  }

  const feedbackHtml = (isOwnTeacher && !suspended) ? `
    <section class="section page-reveal"><h2>Your private feedback — only you can see this</h2>
    <p class="muted">All feedback below is anonymous. If any feedback is abusive, use Report and the developer (admin) will review it.</p>
    ${getFeedbackFor(t).map(f=>`<div class="feedback"><div class="f-meta"><span>🕶️ ${esc(f.anon)} · ${new Date(f.createdAt).toLocaleDateString()}</span><span><strong>${esc(f.score)}/10</strong></span></div>
      <p><strong>Positive:</strong> ${esc(f.positive||'—')}</p><p><strong>Negative:</strong> ${esc(f.negative||'—')}</p><p><strong>Improve:</strong> ${esc(f.improvement||'—')}</p>
      <button class="btn danger sm" onclick="reportFeedback(${jsArg(f.id)})">Report this feedback</button></div>`).join('') || '<p>No feedback yet.</p>'}
    </section>` : '';

  return `<section class="section page-section">
    <nav class="page-breadcrumb page-reveal" aria-label="Breadcrumb"><a href="#/departments">Departments</a> <span aria-hidden="true">/</span> <a href="#/department/${esc(t.departmentId)}">${esc(t.department)}</a> <span aria-hidden="true">/</span> ${esc(t.name)}</nav>
    <div class="card teacher-profile-card page-reveal"><div class="t-head teacher-title-row">${avatarHtml(t, 'lg', {eager:true})}
      <div class="who"><h1 style="margin-bottom:4px">${esc(t.name)}${t.isTest?` <span class="badge gold">TEST — for testing only</span>`:''}</h1>
      <p class="muted">${esc(t.designation)} · ${esc(t.faculty)}${suspended?` · <span class="badge red">Suspended</span>`:t.status?` · <span class="badge grey">${esc(t.status)}</span>`:''}</p>
      <p>${deptChipHtml(t)}</p>
      <p class="small">BRUR profile: <a href="${esc(safeHttpUrl(t.profileUrl))}" target="_blank" rel="noopener">View on brur.ac.bd ↗</a></p>
      <p>${best?'<span class="badge gold">🏆 Best Teacher · '+esc(t.department)+' '+YEAR+'</span> ':''}${claims[t.id]?'<span class="badge green">✓ Verified teacher account</span>':'<span class="badge grey">Not yet claimed — teacher sign-up required</span>'}</p></div></div>
      <div class="rating-line" style="margin-top:14px"><span class="score">${s.count?fmtAvg(s.avg):'—'}<small>/10</small></span><span class="stars">${s.count?stars(s.avg):'☆☆☆☆☆'}</span><span>${s.count} rating${s.count===1?'':'s'} in ${YEAR}</span></div>
      <h3 style="margin-top:18px">Rating distribution</h3>${distHtml(s)}
    </div>
    ${action}
    ${feedbackHtml}
  </section>`;
}
let pickedScore=null;
window.pickScore=function(n){ pickedScore=n; document.querySelectorAll('#scorePick button').forEach(b=>b.classList.toggle('sel', +b.dataset.score===n)); };
function bindTeacher(id){ pickedScore=null; const sel=document.querySelector('#scorePick button.sel'); if(sel) pickedScore=+sel.dataset.score; }
window.submitRating=async function(teacherId, isUpdate){
  const u=currentUser();
  if(!u||u.role!=='student'){ toast('Please sign in as a Student first.'); openAuth('student'); return; }
  // v3.10: a suspended student cannot rate or update a rating. Check
  // the loaded profile, then re-check Firestore so a suspension made
  // after sign-in also blocks. The rules enforce this too.
  if(u.suspended===true && u.email!==ADMIN_EMAIL){
    await blockSuspendedAccount(suspendedMessage(STUDENT_SUSPENDED_MESSAGE, u.suspendedReason));
    return;
  }
  try{
    const fresh=await window.brurFirestoreApi?.getProfile(u.firebaseUid);
    if(fresh?.suspended===true && u.email!==ADMIN_EMAIL){
      await blockSuspendedAccount(suspendedMessage(STUDENT_SUSPENDED_MESSAGE, fresh.suspendedReason));
      return;
    }
  }catch(e){ /* rules are the backstop if this read fails */ }
  const t=teacherById(teacherId);
  if(!t||t.hidden){ toast('Teacher not found.'); return; }
  if(isTeacherSuspended(t)){ toast('This teacher is currently Suspended and cannot be rated right now.'); return; }
  if(t.status){ toast('This teacher is currently '+t.status+' and cannot be rated right now.'); return; }
  if(u.departmentId!==t.departmentId){ toast('You can only rate your own department.'); return; }
  if(!pickedScore){ toast('Please pick a score from 1 to 10.'); return; }
  const existingRating=getRatings().find(r=>r.teacherId===teacherId && (r.studentUid===u.firebaseUid || r.studentKey===studentKey(u.email)) && r.year===YEAR);
  if(existingRating && !isUpdate){ toast('You already rated this teacher in '+YEAR+'.'); return; }
  const pos=($('#fPos')?.value||'').trim(), neg=($('#fNeg')?.value||'').trim(), imp=($('#fImp')?.value||'').trim();
  const rating={ studentUid:u.firebaseUid, teacherId, departmentId:t.departmentId, score:pickedScore, positive:pos, negative:neg, improvement:imp, createdAt:Date.now(), year:YEAR };
  try{
    if(!window.brurFirestoreApi) throw new Error('Firebase is still loading. Please try again.');
    if(isUpdate && existingRating){
      if(!window.brurFirestoreApi.updateRating) throw new Error('Rating update is not available in this version.');
      await window.brurFirestoreApi.updateRating(existingRating.id, { score:pickedScore, positive:pos, negative:neg, improvement:imp });
      cloudRatings=getRatings().map(r=>r.id===existingRating.id?{...r, score:pickedScore, positive:pos, negative:neg, improvement:imp}:r);
      ratingsLoaded=true;
      save(LS.ratings, cloudRatings);
      invalidatePublicCache('ratings');
      toast('Thank you — your rating was updated.');
      location.hash='#/student-dashboard'; render();
      return;
    }
    // Second check, live in Firestore, so a second device cannot double-rate.
    if(await window.brurFirestoreApi.hasRated(u.firebaseUid, teacherId, YEAR)){ toast('You already rated this teacher in '+YEAR+'.'); return; }
    const id=await window.brurFirestoreApi.submitRating(rating);
    const saved={ id, ...rating };
    cloudRatings=[...getRatings(), saved];
    ratingsLoaded=true;
    save(LS.ratings, cloudRatings);
    invalidatePublicCache('ratings');
    toast('Thank you — your anonymous rating was submitted.');
    render();
  }catch(error){
    console.error('BRUR-TAS rating save failed', error?.code, error?.message, error?.stack);
    if(error?.code==='permission-denied') toast('Firestore rules blocked this rating. The developer needs to publish the latest firestore.rules.');
    else if(error?.code==='unavailable') toast('Could not reach Firestore. Check your internet connection and try again.');
    else toast('Could not save your rating: '+(error?.message||'Please try again.'));
  }
};
window.reportFeedback=function(fid){
  const flags=load(LS.flags, []); if(!flags.includes(fid)){ flags.push(fid); save(LS.flags, flags); }
  toast('Reported. The developer (admin) will review it.'); render();
};


/* ---------- dashboards ---------- */
function dashboardGate(role){
  const u=currentUser();
  // v3.10: suspended accounts get the suspension message, no dashboard.
  if(u && u.email!==ADMIN_EMAIL && role==='student' && u.role==='student' && u.suspended===true){
    return `<section class="section page-section page-reveal"><span class="page-kicker">Your dashboard</span><h1>Account suspended</h1><div class="notice red" role="alert" style="font-size:15px;line-height:1.65">${esc(suspendedMessage(STUDENT_SUSPENDED_MESSAGE, u.suspendedReason))}</div><p style="margin-top:14px"><button class="btn" onclick="logout()">Sign out</button> <a class="btn ghost" href="#/home">Back to Home</a></p></section>`;
  }
  if(u && u.email!==ADMIN_EMAIL && role==='teacher' && u.role==='teacher' && isTeacherSuspended(teacherById(u.teacherId))){
    return `<section class="section page-section page-reveal"><span class="page-kicker">Your dashboard</span><h1>Account suspended</h1><div class="notice red" role="alert" style="font-size:15px;line-height:1.65">${esc(TEACHER_SUSPENDED_MESSAGE)}</div><p style="margin-top:14px"><button class="btn" onclick="logout()">Sign out</button> <a class="btn ghost" href="#/home">Back to Home</a></p></section>`;
  }
  if(!u) return `<section class="section page-section page-reveal"><span class="page-kicker">Your dashboard</span><h1>Please sign in</h1><p>You need to sign in to see your ${role} dashboard. Guests can browse teachers, departments and rankings without signing in, but dashboards are personal.</p><p><button class="btn" onclick="openAuth(${jsArg(role)})">Sign in as a ${role==='teacher'?'Teacher':'Student'}</button> <a class="btn ghost" href="#/home">Back to Home</a></p></section>`;
  if(u.role!==role) return `<section class="section page-section page-reveal"><span class="page-kicker">Your dashboard</span><h1>Wrong account type</h1><p>You are signed in as a ${u.role==='teacher'?'teacher':'student'}, so this ${role} dashboard is not available to you.</p><p><a class="btn" href="#/${u.role==='teacher'?'teacher-dashboard':'student-dashboard'}">Go to my dashboard</a> <a class="btn ghost" href="#/home">Back to Home</a></p></section>`;
  return null;
}
function liveDataNotice(){
  if(ratingsLoaded) return '';
  if(!dashRefreshTried){
    dashRefreshTried=true;
    setTimeout(async()=>{ await loadCloudRatings(); if(location.hash.includes('dashboard')) render(); }, 0);
  }
  return `<div class="notice blue" role="status">Loading your live data from Firestore…</div>`;
}
function myRatingsList(u){
  return getRatings().filter(r=>(r.studentUid===u.firebaseUid || r.studentKey===studentKey(u.email)) && r.year===YEAR)
    .sort((a,b)=>b.createdAt-a.createdAt);
}
function deptRankOf(t){
  const ranked=rankTeachers(teachersOf(t.departmentId));
  const i=ranked.findIndex(x=>x.t.id===t.id);
  return i>=0 ? i+1 : null;
}
function uniRankOf(t){
  const ranked=top10();
  const i=ranked.findIndex(x=>x.t.id===t.id);
  return i>=0 ? i+1 : null;
}
function viewStudentDashboard(){
  const gate=dashboardGate('student');
  if(gate) return gate;
  const u=currentUser();
  const dept=deptById(u.departmentId);
  const myTeachers=teachersOf(u.departmentId);
  const rateable=myTeachers.filter(t=>!t.status && !isTeacherSuspended(t));
  const mine=myRatingsList(u);
  const ratedIds=new Set(mine.map(r=>r.teacherId));
  const left=rateable.filter(t=>!ratedIds.has(t.id));
  const avgGiven=mine.length? mine.reduce((s,r)=>s+r.score,0)/mine.length : 0;
  const best=bestTeachersOf(u.departmentId);
  const deptTop=rankTeachers(myTeachers).slice(0,3);
  return `<section class="section page-section">
  <header class="page-intro page-reveal">
    <div><span class="page-kicker">Student dashboard · ${YEAR}</span><h1>Welcome, ${esc(u.fullName.split(' ')[0])}</h1>
    <p>${esc(dept?.name||'')} · ${esc(u.year||'')} · ${esc(u.semester||'')}${studentBatchLabel(u)?' · '+esc(studentBatchLabel(u)):''}</p></div>
    <div class="page-count"><strong>${mine.length}</strong><span>rating${mine.length===1?'':'s'} given in ${YEAR}</span></div>
  </header>
  ${liveDataNotice()}
  <div class="grid dash-grid page-reveal">
    <div class="card dash-stat"><strong class="count-up" data-count="${rateable.length}">0</strong><span>Teachers in my department you can rate</span></div>
    <div class="card dash-stat"><strong class="count-up" data-count="${mine.length}">0</strong><span>Ratings I have given in ${YEAR}</span></div>
    <div class="card dash-stat"><strong class="count-up" data-count="${left.length}">0</strong><span>Teachers left to rate</span></div>
    <div class="card dash-stat"><strong>${mine.length?fmtAvg(avgGiven):'—'}</strong><span>My average score given${mine.length?' /10':''}</span></div>
  </div>
  <div class="grid two">
    <div class="card page-reveal"><h3>My ratings in ${YEAR}</h3>
      ${mine.length? mine.map(r=>{ const tt=teacherById(r.teacherId); return `<div class="feedback"><div class="f-meta"><span><a href="#/teacher/${esc(r.teacherId)}">${esc(tt?.name||'')}</a> · ${esc(tt?.department||'')}</span><span><strong>${esc(r.score)}/10</strong></span></div><p class="small muted">${new Date(r.createdAt).toLocaleDateString()} · ${esc(r.positive||'No written feedback')}</p><p><a class="btn soft sm" href="#/teacher/${esc(r.teacherId)}?edit=1">Update</a></p></div>`; }).join('') : `<p class="muted">No ratings yet in ${YEAR}. Your ratings will appear here as soon as you rate a teacher.</p>`}
    </div>
    <div class="card page-reveal"><h3>Rate your teachers</h3><p class="muted">Only teachers in ${esc(dept?.name||'your department')} — others are blocked.</p>
      ${left.length? left.slice(0,8).map(t=>`<div class="feedback"><div class="f-meta"><span><a href="#/teacher/${esc(t.id)}">${esc(t.name)}</a><br><span class="small muted">${esc(t.designation)}</span></span><a class="btn sm" href="#/teacher/${esc(t.id)}">Rate</a></div></div>`).join('') : `<p class="muted">You have rated every rateable teacher in your department. Thank you!</p>`}
      <p><a class="btn soft" href="#/department/${esc(u.departmentId)}">See all my department's teachers →</a></p>
    </div>
  </div>
  <div class="card page-reveal" style="margin-top:14px"><h3>${esc(dept?.name||'My department')} — top teachers</h3>
    ${best.length?`<p class="notice amber best-banner">🏆 <strong>Best Teacher ${YEAR}${best.length>1?' (Joint)':''}:</strong> ${best.map(b=>`<a href="#/teacher/${esc(b.t.id)}">${esc(b.t.name)}</a> (${fmtAvg(b.s.avg)}/10, ${b.s.count} ratings)`).join(' · ')}</p>`:''}
    ${deptTop.length? deptTop.map((x,i)=>`<p>#${i+1} <a href="#/teacher/${esc(x.t.id)}">${esc(x.t.name)}</a> — <strong>${fmtAvg(x.s.avg)}/10</strong> (${x.s.count} ratings)</p>`).join('') : `<p class="muted">No ratings yet in ${YEAR} for this department.</p>`}
  </div>
  </section>`;
}
function viewTeacherDashboard(){
  const gate=dashboardGate('teacher');
  if(gate) return gate;
  const u=currentUser();
  const t=teacherById(u.teacherId);
  if(!t) return `<section class="section page-section"><h1>Teacher dashboard</h1><p class="notice red">Your teacher profile could not be found. Contact the developer.</p></section>`;
  const s=getStats(t);
  const claims=getClaims();
  const claimed=!!claims[t.id];
  const dRank=deptRankOf(t), uRank=uniRankOf(t);
  const best=!isTeacherSuspended(t) && bestTeachersOf(t.departmentId).some(b=>b.t.id===t.id);
  const feedback=getFeedbackFor(t);
  return `<section class="section page-section">
  <header class="page-intro page-reveal">
    <div><span class="page-kicker">Teacher dashboard · ${YEAR}</span><h1>Welcome, ${esc(t.name)}</h1>
    <p>${esc(t.designation)} · ${esc(t.department)} · ${esc(t.faculty)}</p>
    <p>${claimed?'<span class="badge green">✓ Profile claimed — verified teacher account</span>':'<span class="badge grey">Profile not yet claimed in this browser — your Firestore profile is still the official record</span>'}</p></div>
    <div class="page-count"><strong>${s.count?fmtAvg(s.avg):'—'}</strong><span>average /10 in ${YEAR}</span></div>
  </header>
  ${liveDataNotice()}
  <div class="grid dash-grid page-reveal">
    <div class="card dash-stat"><strong>${s.count?fmtAvg(s.avg):'—'}</strong><span>My average rating /10</span></div>
    <div class="card dash-stat"><strong class="count-up" data-count="${s.count}">0</strong><span>Total ratings in ${YEAR}</span></div>
    <div class="card dash-stat"><strong>${dRank?'#'+dRank:'—'}</strong><span>My rank in ${esc(t.department)}</span></div>
    <div class="card dash-stat"><strong>${uRank?'#'+uRank:'—'}</strong><span>My rank in University Top 10</span></div>
  </div>
  ${best?`<div class="notice amber page-reveal">🏆 <strong>You are the Best Teacher of ${esc(t.department)} for ${YEAR}.</strong></div>`:''}
  <div class="grid two">
    <div class="card page-reveal"><h3>Rating distribution</h3>${distHtml(s)}<p class="small muted" style="margin-top:10px">Based on ${s.count} rating${s.count===1?'':'s'} in ${YEAR}.</p></div>
    <div class="card page-reveal"><h3>Your profile</h3>
      <dl class="kv"><dt>Department</dt><dd>${esc(t.department)}</dd><dt>Designation</dt><dd>${esc(t.designation)}</dd><dt>BRUR profile</dt><dd><a href="${esc(safeHttpUrl(t.profileUrl))}" target="_blank" rel="noopener">View on brur.ac.bd ↗</a></dd><dt>Public page</dt><dd><a href="#/teacher/${esc(t.id)}">See how students see your profile →</a></dd></dl>
      <p class="small muted">Only your profile photo can be changed, on your Profile page. For any other correction, contact the developer.</p>
      <p><a class="btn soft" href="#/profile">Go to my profile</a></p>
    </div>
  </div>
  <section class="section page-reveal"><h2>My anonymous feedback — only I can see this</h2>
    <p class="muted">Every item below is anonymous. There are no student names or emails anywhere on this page. Please do not try to identify the students who left feedback.</p>
    ${feedback.length? feedback.map(f=>`<div class="feedback"><div class="f-meta"><span>🕶️ Anonymous student · ${new Date(f.createdAt).toLocaleDateString()}</span><span><strong>${esc(f.score)}/10</strong></span></div>
      <p><strong>Positive:</strong> ${esc(f.positive||'—')}</p><p><strong>Negative:</strong> ${esc(f.negative||'—')}</p><p><strong>Improve:</strong> ${esc(f.improvement||'—')}</p>
      <button class="btn danger sm" onclick="reportFeedback(${jsArg(f.id)})">Report this feedback</button></div>`).join('') : `<p class="muted">No ratings yet in ${YEAR}. When students rate you, their anonymous feedback will appear here.</p>`}
  </section>
  </section>`;
}

/* ---------- profile ---------- */
function viewProfile(){
  const u=currentUser();
  if(u && u.email!==ADMIN_EMAIL && u.role==='student' && u.suspended===true){
    return `<section class="section page-section page-reveal"><span class="page-kicker">Your account</span><h1>Account suspended</h1><div class="notice red" role="alert" style="font-size:15px;line-height:1.65">${esc(suspendedMessage(STUDENT_SUSPENDED_MESSAGE, u.suspendedReason))}</div><p style="margin-top:14px"><button class="btn" onclick="logout()">Sign out</button></p></section>`;
  }
  if(u && u.email!==ADMIN_EMAIL && u.role==='teacher' && isTeacherSuspended(teacherById(u.teacherId))){
    return `<section class="section page-section page-reveal"><span class="page-kicker">Your account</span><h1>Account suspended</h1><div class="notice red" role="alert" style="font-size:15px;line-height:1.65">${esc(TEACHER_SUSPENDED_MESSAGE)}</div><p style="margin-top:14px"><button class="btn" onclick="logout()">Sign out</button></p></section>`;
  }
  if(!u) return `<section class="section page-section page-reveal"><span class="page-kicker">Your account</span><h1>Your profile</h1><p>Please sign in to view your profile.</p><button class="btn" onclick="openAuth()">Sign in</button></section>`;
  const isTeacher=u.role==='teacher';
  const t=isTeacher? teacherById(u.teacherId): null;
  const myRatings=isTeacher?[]:getRatings().filter(r=>r.studentUid===u.firebaseUid || r.studentKey===studentKey(u.email));
  return `<section class="section page-section">
  <header class="page-intro page-reveal">
    <div><span class="page-kicker">Your account</span><h1>Your profile</h1><p>Manage your account details and review your activity.</p></div>
    <span class="badge ${isTeacher?'navy':'green'}">${isTeacher?'Teacher account':'Student account'}</span>
  </header>
  <p class="profile-status"><span class="badge green">Firebase Google sign-in</span></p>
  <div class="grid two profile-grid">
    <div class="card profile-card page-reveal">
      <div style="display:flex;gap:14px;align-items:center">${isTeacher&&t?avatarHtml(t,'lg'):`<div class="avatar lg">${u.photo?`<img src="${esc(u.photo)}" alt="" width="256" height="256" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`:esc(initials(u.fullName))}</div>`}
      <div><h2 style="margin:0">${esc(u.fullName)}</h2><p class="muted">${esc(u.email)}</p></div></div>
      <label for="photoInput">Change photo (only photo can be edited)</label>
      <input type="file" id="photoInput" accept="image/*">
      <p class="small muted">${isTeacher?(t?.defaultPhoto?'Your photo from the official BRUR website is shown by default. Change it here and your new photo will show for everyone on your teacher card and profile page. Remove your photo to go back to the default BRUR photo.':'Your photo is public — after you change it here, everyone will see the new photo on your teacher card and profile page. Remove your photo and your initials will show instead.'):'Your photo is private and only you can see it here.'} A normal phone photo is fine — it is compressed automatically before saving. All other information is locked and cannot be changed. Contact the developer (admin) for corrections.</p>
      ${isTeacher&&(u.photo||teacherPhotos[u.teacherId])?`<div style="margin:10px 0"><button class="btn danger sm" onclick="removeMyTeacherPhoto()">Remove my photo${t?.defaultPhoto&&!t?.hideDefaultPhoto?' (back to BRUR default photo)':''}</button></div>`:''}
      <dl class="kv" style="margin-top:14px">
        <dt>Role</dt><dd>${isTeacher?'Teacher':'Student'}</dd>
        <dt>Department</dt><dd>${esc(deptById(u.departmentId)?.name||'')}</dd>
        ${isTeacher?`<dt>Designation</dt><dd>${esc(t?.designation||'')}</dd><dt>BRUR profile</dt><dd><a href="${esc(safeHttpUrl(t?.profileUrl))}" target="_blank" rel="noopener">View on brur.ac.bd ↗</a></dd>`
        :`<dt>Student ID</dt><dd>${esc(u.studentId||'')}</dd><dt>Year / Semester</dt><dd>${esc(u.year||'')} · ${esc(u.semester||'')}</dd><dt>${u.batch?'University Batch':'Session'}</dt><dd>${esc(u.batch||u.session||'')}</dd>`}
        <dt>Email</dt><dd>${esc(u.email)}</dd>
      </dl>
      <div style="margin-top:14px"><button class="btn danger" onclick="logout()">Log out</button></div>
    </div>
    <div class="card profile-card page-reveal">
      ${isTeacher && t ? `<h3>Your feedback dashboard</h3><p class="muted">Only you can see this. <a href="#/teacher/${esc(t.id)}">Open your public teacher page →</a></p>
        <p><strong>Average:</strong> ${fmtAvg(getStats(t).avg)}/10 · <strong>${getStats(t).count}</strong> ratings in ${YEAR}</p>
        ${distHtml(getStats(t))}
        <h3 style="margin-top:16px">Latest anonymous feedback</h3>
        ${getFeedbackFor(t).slice(0,3).map(f=>`<div class="feedback"><div class="f-meta"><span>🕶️ Anonymous · ${new Date(f.createdAt).toLocaleDateString()}</span><span><strong>${esc(f.score)}/10</strong></span></div><p><strong>Positive:</strong> ${esc(f.positive)}</p><p><strong>Improve:</strong> ${esc(f.improvement)}</p></div>`).join('')||'<p>No feedback yet.</p>'}
        <a class="btn" href="#/teacher/${esc(t.id)}">See all my feedback</a>`
      : `<h3>My ratings (${YEAR})</h3><p class="muted">One rating per teacher per calendar year.</p>
        ${myRatings.length? myRatings.map(r=>{ const tt=teacherById(r.teacherId); return `<div class="feedback"><div class="f-meta"><span><a href="#/teacher/${esc(r.teacherId)}">${esc(tt?.name||'')}</a> · ${esc(tt?.department||'')}</span><span><strong>${esc(r.score)}/10</strong></span></div><p class="small muted">${new Date(r.createdAt).toLocaleDateString()}</p></div>`; }).join('') : '<p>You have not rated anyone yet.</p>'}
        <a class="btn" href="#/department/${esc(u.departmentId)}">Rate my department's teachers →</a>`}
    </div>
  </div></section>`;
}
window.removeMyTeacherPhoto=async function(){
  const u=currentUser();
  if(!u?.firebaseUid || u.role!=='teacher' || !u.teacherId) return;
  const t=teacherById(u.teacherId);
  if(!confirm(t?.defaultPhoto&&!t?.hideDefaultPhoto
    ? 'Remove your changed photo? Your default photo from the BRUR website will show again for everyone.'
    : 'Remove your photo? Your initials will show instead.')) return;
  try{
    await window.brurFirestoreApi.deleteTeacherPhoto(u.teacherId);
    delete teacherPhotos[u.teacherId];
    invalidatePublicCache('teacherPhotos');
    try{ await window.brurFirestoreApi.updateProfile(u.firebaseUid,{photo:null}); }catch(e){}
    cloudUser={...u,photo:null};
    toast(t?.defaultPhoto&&!t?.hideDefaultPhoto?'Photo removed. Your BRUR default photo is showing again.':'Photo removed.');
    render();
  }catch(error){ toast('Could not remove your photo: '+authErrorMessage(error)); }
};
function bindProfile(){
  const inp=$('#photoInput'); if(!inp) return;
  inp.addEventListener('change', async ()=>{
    const f=inp.files[0]; if(!f) return;
    const u=currentUser();
    if(!u?.firebaseUid){ toast('A Firebase profile is required to save a photo.'); inp.value=''; return; }
    try{
      // v3.10: compress in the browser first (max 512x512 JPEG), so a
      // normal phone photo works and stored photos stay small.
      const photo=await compressImageFile(f);
      await window.brurFirestoreApi.updateProfile(u.firebaseUid,{photo});
      // v3.4: if this is a teacher, publish the same photo to the public
      // teacher-photos collection so EVERYONE sees it on teacher cards
      // and profile pages. Student photos stay private, in profiles only.
      if(u.role==='teacher' && u.teacherId){
        await window.brurFirestoreApi.saveTeacherPhoto(u.teacherId, photo);
        teacherPhotos[u.teacherId]=photo;
        invalidatePublicCache('teacherPhotos');
      }
      cloudUser={...u,photo};
      toast('Photo updated.'); render();
    }catch(error){ console.error('BRUR-TAS photo update failed', error?.code, error?.message); toast(error?.message && !error?.code ? error.message : 'Could not update your photo: '+authErrorMessage(error)); }
    inp.value='';
  });
}

/* ---------- auth ---------- */
let authState={};
window.openAuth=function(role){
  authState={};
  const body=$('#authBody');
  if(role==='student') return renderStudentSignIn();
  if(role==='teacher') return renderTeacherPick(body);
  body.innerHTML=`<h2>Sign in to BRUR-TAS</h2><p class="muted">Choose your role. One email can have only one account.</p>
  <div class="role-pick">
    <button class="role-card" onclick="openAuth('student')"><span class="role-icon" aria-hidden="true">🎓</span><span class="role-card-copy"><b>Student</b><span class="muted">New students sign up once. Registered students only sign in with Google.</span></span></button>
    <button class="role-card" onclick="openAuth('teacher')"><span class="role-icon" aria-hidden="true">👩‍🏫</span><span class="role-card-copy"><b>Teacher</b><span class="muted">Use your listed BRUR profile and verified @brur.ac.bd Google account.</span></span></button>
  </div>
  <p class="small muted">Guests can browse everything public without signing in. Only signed-in students can rate.</p>`;
  $('#authModal').hidden=false;
};
async function fetchTeacherSuspensionReason(teacherId){
  // The reason lives in 'teacher-suspensions/{teacherId}': readable by
  // the admin and by the owning claimed teacher only (firestore.rules).
  try{
    const doc=await window.brurFirestoreApi?.adminGetDocument('teacher-suspensions', teacherId);
    return doc?.reason||'';
  }catch(e){ return ''; }
}
async function blockSuspendedAccount(message){
  // Sign out cleanly — no half-logged-in state, no dashboard — then
  // show the exact suspension message (with the reason, if one was set).
  cloudUser=null;
  localStorage.removeItem(LS.session);
  try{ await window.brurFirebaseAuth?.signOut(); }catch(e){}
  const body=$('#authBody');
  if(body){
    body.innerHTML=`<h2>⛔ Account suspended</h2>
    <div class="notice red" role="alert" style="font-size:15px;line-height:1.65">${esc(message)}</div>
    <div style="margin-top:16px;display:grid;gap:10px">
      <button class="btn block soft" onclick="closeAuth()">Back to browsing</button>
    </div>`;
    $('#authModal').hidden=false;
  }else toast(message);
  render();
}
function finishLogin(user){
  // v3.10: a suspended student never reaches the dashboard, whichever
  // sign-in path was used. (Teacher suspension is checked in the
  // teacher sign-in flow, where the reason can also be shown.)
  if(user?.role==='student' && user.suspended===true && user.email!==ADMIN_EMAIL){
    blockSuspendedAccount(suspendedMessage(STUDENT_SUSPENDED_MESSAGE, user.suspendedReason));
    return;
  }
  cloudUser=user;
  localStorage.setItem(LS.session, user.email);
  closeAuth(); toast('Welcome, '+user.fullName.split(' ')[0]+'!');
  location.hash = user.role==='teacher' ? '#/teacher-dashboard' : '#/student-dashboard'; render();
}
function emailTaken(email, role){
  const u=getUsers().find(x=>x.email.toLowerCase()===email.toLowerCase());
  return u ? u.role : null;
}

/* Student: save information first, then link it to Google. */
function authErrorMessage(error){
  if(error?.code==='unavailable'||/client is offline/i.test(error?.message||'')){
    return 'The browser cannot reach Cloud Firestore (code: unavailable). Check your internet connection and confirm an active Firestore database exists in Firebase project brur-tas-f3f04 — Standard edition, Firestore Native mode, location asia-south1 — then retry.';
  }
  if(error?.code==='permission-denied'){
    return 'Firestore rules are blocking this request. Publish the project Firestore rules before using student information and profiles.';
  }
  if(error?.code==='auth/operation-not-allowed'){
    return 'A required sign-in provider is disabled. Enable Google and Anonymous under Authentication → Sign-in method.';
  }
  if(error?.code==='auth/unauthorized-domain'){
    return 'This website address is not authorized in Firebase. Add its hostname under Authentication → Settings → Authorized domains.';
  }
  if(error?.code==='auth/popup-blocked'){
    return 'The Google sign-in popup was blocked. Allow popups for this site and try again.';
  }
  if(error?.code==='auth/credential-already-in-use'){
    return 'You have already registered. Please use Sign In with this Google account.';
  }
  if(error?.code==='auth/popup-closed-by-user') return 'Google sign-in was cancelled.';
  return error?.message||'Please try again.';
}
function showAuthFailure(title,error){
  const body=$('#authBody');
  let alert=body.querySelector('[data-auth-error]');
  if(!alert){
    alert=document.createElement('p');
    alert.className='notice red';
    alert.setAttribute('role','alert');
    alert.dataset.authError='true';
    body.appendChild(alert);
  }
  alert.textContent=`${title}${error?.code?` (${error.code})`:''}: ${authErrorMessage(error)}`;
}
async function googleSignIn(){
  if(!window.brurFirebaseAuth) throw new Error('Firebase is still loading. Please try again.');
  return window.brurFirebaseAuth.signInWithGoogle();
}
window.studentGoogleNext=async function(){
  try{
    if(!window.brurFirebaseAuth) throw new Error('Firebase is still loading. Please try again.');
    // v3.3: the popup returns the Google identity on this same page, so
    // finish the sign-in here instead of waiting for a page reload.
    const identity=await window.brurFirebaseAuth.signInStudentWithGoogleRedirect();
    if(identity) await completeStudentSignIn(identity);
  }
  catch(error){ console.error('BRUR-TAS student Google sign-in failed', error?.code, error?.message); showAuthFailure('Google sign-in failed',error); return; }
};
async function completeStudentSignIn(identity, existing, studentInfo){
  if(existing===undefined) existing=await window.brurFirestoreApi.getProfile(identity.uid);
  if(studentInfo===undefined) studentInfo=await window.brurFirestoreApi.getStudentInfo(identity.uid);
  if(existing){
    if(existing.role!=='student'){
      await window.brurFirebaseAuth.signOut();
      openAuth('student');
      showAuthFailure('Account already registered',new Error('This Google account is registered as a Teacher. Use Teacher sign-in.'));
      return;
    }
    if(existing.suspended===true && identity.email!==ADMIN_EMAIL){
      await blockSuspendedAccount(suspendedMessage(STUDENT_SUSPENDED_MESSAGE, existing.suspendedReason));
      return;
    }
    const device=await checkDeviceForAccount(identity,'student');
    if(!device.allowed){ await blockDeviceAttempt(); return; }
    if(authState.studentMode==='signup'){
      await window.brurFirebaseAuth.signOut();
      renderStudentSignIn('You have already registered. Please use Sign In with this Google account. Only one registration is allowed.');
      return;
    }
    if(studentInfo?.status==='pending_google' && isEligibleBatch(studentInfo.batch)){
      await window.brurFirestoreApi.completeStudentInfo(identity.uid,identity.email);
    }
    window.brurFirestoreApi.clearStudentInfoDraft();
    finishLogin(existing);
    return;
  }
  if(!studentInfo||(studentInfo.status!=='pending_google'&&studentInfo.status!=='registered')){
    throw new Error('Your saved student information was not found. Please submit the form again.');
  }
  if(!isEligibleBatch(studentInfo.batch)){
    throw new Error(INELIGIBLE_BATCH_MESSAGE);
  }
  // v3.7 device lock: checked after batch eligibility, before the profile
  // is created, so a blocked attempt never opens an account. (The submit
  // step also pre-checks the device before saving student information,
  // so normally no pending registration is left behind either.)
  const device=await checkDeviceForAccount(identity,'student');
  if(!device.allowed){
    try{ await window.brurFirestoreApi.discardPendingStudentInfo(identity.uid); }catch(e){}
    window.brurFirestoreApi.clearStudentInfoDraft();
    await blockDeviceAttempt();
    return;
  }
  const profile={
    role:'student',
    email:identity.email,
    firebaseUid:identity.uid,
    fullName:studentInfo.fullName,
    departmentId:studentInfo.departmentId,
    studentId:studentInfo.studentId,
    year:studentInfo.year,
    semester:studentInfo.semester,
    batch:studentInfo.batch,
    photo:null,
    createdAt:studentInfo.createdAt
  };
  await window.brurFirestoreApi.createProfile(profile);
  if(studentInfo.status==='pending_google'){
    await window.brurFirestoreApi.completeStudentInfo(identity.uid,identity.email);
  }
  window.brurFirestoreApi.clearStudentInfoDraft();
  finishLogin(profile);
}
async function completeExistingStudentSignIn(identity){
  const existing=await window.brurFirestoreApi.getProfile(identity.uid);
  if(existing?.role==='student' && existing.suspended===true && identity.email!==ADMIN_EMAIL){
    await blockSuspendedAccount(suspendedMessage(STUDENT_SUSPENDED_MESSAGE, existing.suspendedReason));
    return;
  }
  if(existing?.role==='student'){
    const device=await checkDeviceForAccount(identity,'student');
    if(!device.allowed){ await blockDeviceAttempt(); return; }
    window.brurFirestoreApi.clearStudentInfoDraft();
    finishLogin(existing);
    return;
  }
  if(!existing){
    const draft=window.brurFirestoreApi.getStudentInfoDraft();
    if(draft){
      if(!isEligibleBatch(draft.batch)){
        window.brurFirestoreApi.clearStudentInfoDraft();
        await window.brurFirebaseAuth.signOut();
        openAuth('student');
        const errorBox=$('#studentSubmitError');
        if(errorBox){ errorBox.textContent=INELIGIBLE_BATCH_MESSAGE; errorBox.hidden=false; }
        return;
      }
      // Device lock before saving anything for this new account.
      const device=await checkDeviceForAccount(identity,'student');
      if(!device.allowed){
        window.brurFirestoreApi.clearStudentInfoDraft();
        await blockDeviceAttempt();
        return;
      }
      const studentInfo=await window.brurFirestoreApi.saveRegisteredStudentInfo(draft,identity.email);
      await completeStudentSignIn(identity,existing,studentInfo);
      return;
    }
  }
  window.brurFirestoreApi.clearStudentInfoDraft();
  await window.brurFirebaseAuth.signOut();
  if(existing?.role==='teacher'){
    openAuth('student');
    showAuthFailure('Account already registered',new Error('This Google account is registered as a Teacher. Use Teacher sign-in.'));
  }else{
    renderStudentForm('This Google account is not registered yet. Please complete Sign Up first, only one time.');
  }
}
function studentAuthTabs(active){
  return `<div class="auth-tabs" role="tablist" aria-label="Student account">
    <button type="button" role="tab" aria-selected="${active==='signup'}" class="${active==='signup'?'sel':''}" onclick="renderStudentForm()">Sign Up</button>
    <button type="button" role="tab" aria-selected="${active==='signin'}" class="${active==='signin'?'sel':''}" onclick="renderStudentSignIn()">Sign In</button>
  </div>`;
}
window.renderStudentSignIn=function(message){
  authState.studentMode='signin';
  const body=$('#authBody');
  body.innerHTML=`<h2>Student Sign In</h2>${studentAuthTabs('signin')}
  ${message?`<p class="notice amber" role="alert">${esc(message)}</p>`:''}
  <p class="muted">Already registered? You do not need to give your information again. Just sign in with the same Google account you used for Sign Up.</p>
  <div style="margin-top:14px"><button class="btn block google-signin-btn" onclick="studentExistingGoogleLogin()">${googleLogo()}<span>Sign in with Google</span></button></div>
  <p class="small muted" style="text-align:center;margin-top:14px">New student? <button class="linklike" onclick="renderStudentForm()"><strong>Sign Up first</strong></button></p>`;
  $('#authModal').hidden=false;
};
window.renderStudentForm=function(message){
  authState.studentMode='signup';
  const body=$('#authBody');
  body.innerHTML=`<h2>Student Sign Up</h2>${studentAuthTabs('signup')}
  ${message?`<p class="notice amber" role="alert">${esc(message)}</p>`:''}
  <p class="muted">First time only: submit this required information, then continue with Google. After registration, you will only use Sign In. Only one registration is allowed from a device, except the admin device.</p>
  <label>Full Name *</label><input id="sName" placeholder="Your full name">
  <label>Department *</label><select id="sDept"><option value="">Select your department…</option>${DEPARTMENTS.map(d=>`<option value="${esc(d.id)}">${esc(d.name)} — ${esc(d.faculty)}</option>`).join('')}</select>
  <label>Student ID *</label><input id="sId" placeholder="e.g. 220101001">
  <label>Current Year *</label><select id="sYear"><option value="">Select…</option><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option></select>
  <label>Current Semester *</label><select id="sSem"><option value="">Select…</option><option>1st Semester</option><option>2nd Semester</option></select>
  <label>University Batch *</label><select id="sBatch"><option value="">Select your batch…</option>${batchOptions().map(b=>`<option>${esc(b)}</option>`).join('')}</select>
  <p id="studentSubmitError" class="notice red" role="alert" hidden></p>
  <div style="margin-top:16px"><button id="studentSubmitBtn" class="btn block" onclick="submitStudent()">Submit information and continue</button></div>
  <p class="small muted" style="text-align:center;margin-top:14px">Already registered? <button class="linklike" onclick="renderStudentSignIn()"><strong>Sign In</strong></button></p>`;
  $('#authModal').hidden=false;
}
function renderStudentGoogle(){
  const body=$('#authBody');
  body.innerHTML=`<h2>Information saved</h2>
  <p class="notice green">Your information is saved privately. Continue with Google to finish student registration.</p>
  <div style="margin-top:14px"><button class="btn block google-signin-btn" onclick="studentGoogleNext()">${googleLogo()}<span>Continue with Google</span></button></div>
  <p class="small muted" style="text-align:center;margin-top:14px">Already registered? <button class="linklike" onclick="renderStudentSignIn()"><strong>Sign In</strong></button></p>`;
  $('#authModal').hidden=false;
}
window.studentExistingGoogleLogin=async function(){
  try{
    if(!window.brurFirebaseAuth) throw new Error('Firebase is still loading. Please try again.');
    const identity=await window.brurFirebaseAuth.signInExistingStudentWithGoogleRedirect();
    if(identity) await completeExistingStudentSignIn(identity);
  }catch(error){ console.error('BRUR-TAS existing student Google sign-in failed', error?.code, error?.message); showAuthFailure('Google sign-in failed',error); }
};
window.submitStudent=async function(){
  const v=id=>($('#'+id)?.value||'').trim();
  const data={ fullName:v('sName'), departmentId:v('sDept'), studentId:v('sId'), year:v('sYear'), semester:v('sSem'), batch:v('sBatch') };
  const errorBox=$('#studentSubmitError'), button=$('#studentSubmitBtn');
  const showError=message=>{ if(errorBox){ errorBox.textContent=message; errorBox.hidden=false; } };
  if(!data.fullName||!data.departmentId||!data.studentId||!data.year||!data.semester||!data.batch){ showError('Please complete all required fields.'); return; }
  // v3.5: only current students may register and rate. This is checked only
  // after submitting — nothing is saved and no Google button is shown for
  // an ineligible batch.
  if(!isEligibleBatch(data.batch)){ showError(INELIGIBLE_BATCH_MESSAGE); return; }
  if(button){ button.disabled=true; button.textContent='Saving information…'; }
  try{
    if(!window.brurFirestoreApi) throw new Error('Firebase is still loading. Please try again.');
    // v3.3 RECOVERY: if a previous attempt already finished the Google step
    // but the dashboard never opened, the user is already signed in with
    // Google. Do not ask them to fill the form again — finish their sign-in.
    const identity=await window.brurFirebaseAuth.getCurrentIdentity().catch(()=>null);
    if(identity){
      const existingProfile=await window.brurFirestoreApi.getProfile(identity.uid);
      if(existingProfile && existingProfile.role!=='student'){
        await completeStudentSignIn(identity, existingProfile);
        return;
      }
      if(existingProfile?.role==='student' && existingProfile.suspended===true && identity.email!==ADMIN_EMAIL){
        await blockSuspendedAccount(suspendedMessage(STUDENT_SUSPENDED_MESSAGE, existingProfile.suspendedReason));
        return;
      }
      // v3.7 device lock (batch eligibility was already checked above):
      // block before saving anything or opening the dashboard.
      const device=await checkDeviceForAccount(identity,'student');
      if(!device.allowed){ await blockDeviceAttempt(); return; }
      if(existingProfile?.role==='student'){ await window.brurFirebaseAuth.signOut(); renderStudentSignIn('You have already registered. Please use Sign In with this Google account. Only one registration is allowed.'); return; }
      // No student profile yet: save this form as a registered Google
      // student under the same account, then finish sign-in.
      const studentInfo=await window.brurFirestoreApi.saveRegisteredStudentInfo(data, identity.email);
      await completeStudentSignIn(identity, existingProfile, studentInfo);
      return;
    }
    // v3.7 device pre-check: batch eligibility was checked first, above.
    // Now, before saving any student information, check whether this
    // device is already claimed by an account. A new registration starts
    // as an anonymous user whose uid cannot match the claiming account,
    // so any existing claim blocks a second account here — with nothing
    // saved. (Admin devices skip this; the developer's exempt emails are
    // recognised after Google sign-in, and on a claimed device he should
    // unlock Developer Admin first to open another student account.)
    const anonymousUid=await window.brurFirestoreApi.ensureAnonymousUser();
    if(anonymousUid){
      const device=await checkDeviceForAccount({uid:anonymousUid,email:''},'student',{claim:false});
      if(!device.allowed){
        try{ await window.brurFirestoreApi.discardPendingStudentInfo(anonymousUid); }catch(e){}
        window.brurFirestoreApi.clearStudentInfoDraft();
        await blockDeviceAttempt();
        return;
      }
    }
    await window.brurFirestoreApi.saveStudentInfo(data);
    renderStudentGoogle();
  }
  catch(error){ console.error('BRUR-TAS student save failed', error?.code, error?.message, error?.stack); showError('Could not save your information to Firestore: '+authErrorMessage(error)); }
  finally{
    if(button?.isConnected){ button.disabled=false; button.textContent='Submit information'; }
  }
};

/* Teacher: pick listed teacher -> official email -> Google same email */
function renderTeacherPick(body){
  body.innerHTML=`<h2>Teacher sign-in</h2>
  <p class="muted">Step 1 of 2 — find your BRUR profile. You must be listed on brur.ac.bd.</p>
  <label>Department *</label><select id="tDept" onchange="fillTeacherSelect()"><option value="">Select department…</option>${DEPARTMENTS.map(d=>`<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('')}</select>
  <label>Your name *</label><select id="tPick"><option value="">Select department first…</option></select>
  <div style="margin-top:14px"><button class="btn block" onclick="teacherPickNext()">Continue →</button></div>
  <p class="small muted">Can't find your name? Your profile may be missing from brur.ac.bd. Contact the developer (admin) — do not create a duplicate profile.</p>`;
  $('#authModal').hidden=false;
}
window.fillTeacherSelect=function(){
  const d=$('#tDept').value;
  $('#tPick').innerHTML='<option value="">Select your name…</option>'+teachersOf(d).map(t=>`<option value="${esc(t.id)}">${esc(t.name)} — ${esc(t.designation)}</option>`).join('');
};
window.teacherPickNext=function(){
  const id=$('#tPick').value, dept=$('#tDept').value;
  if(!id){ toast('Please select your name.'); return; }
  // v3.10: suspension is enforced in teacherGoogleFinish after Google
  // sign-in (fresh status + private reason for a claimed teacher,
  // before any new claim is created), backed by firestore.rules.
  const claims=getClaims();
  if(claims[id]){ toast('This teacher profile is already claimed. If this is you, use Teacher sign-in with your verified email.'); }
  authState={ role:'teacher', teacherId:id, departmentId:dept };
  renderTeacherEmail();
};
function renderTeacherEmail(){
  const t=teacherById(authState.teacherId);
  const listed=t.officialEmail||'';
  $('#authBody').innerHTML=`<h2>Teacher verification</h2>
  <p class="muted">Step 2 of 2 — <strong>${esc(t.name)}</strong>, ${esc(t.designation)}, ${esc(t.department)}</p>
  ${listed
    ? `<div class="notice blue">The email listed for this teacher is shown below. You must sign in with Google using <strong>this exact email</strong>.</div>
  <label>Official university email *</label><input id="tEmail" type="email" value="${esc(listed)}" readonly>`
    : `<div class="notice blue">No email is listed for this teacher on brur.ac.bd. Enter your official <strong>@brur.ac.bd</strong> address (a BRUR department address such as @ban.brur.ac.bd is also accepted) — <strong>or</strong>, if you contacted the developer (admin) and gave them your email, enter <strong>that exact email</strong> here. You must then sign in with Google using that exact account. An email the admin has not approved for you cannot claim this profile.</div>
  <label>Your email *</label><input id="tEmail" type="email" placeholder="you@brur.ac.bd">`}
  <div style="margin-top:14px"><button class="btn block google-signin-btn" onclick="teacherGoogleStart()">${googleLogo()}<span>Continue with Google</span></button></div>`;
}
window.teacherGoogleStart=async function(){
  const t=teacherById(authState.teacherId);
  const email=normalizeTeacherEmail($('#tEmail')?.value);
  if(!isValidTeacherEmail(email)){ toast('Please enter a valid email address.'); return; }
  // v3.9: if no email is publicly listed for this teacher, the admin may
  // have approved an email for them privately (for example a personal
  // email the teacher gave the admin). Check the hashed index — it only
  // confirms an exact approved email, it never reveals any email.
  let indexTeacherId=null;
  if(!t.officialEmail && !isBrurTeacherEmail(email)){
    try{
      const hash=await sha256Hex(email);
      const hit=await window.brurFirestoreApi.getTeacherEmailIndex(hash);
      indexTeacherId=hit?.teacherId||null;
    }catch(error){
      console.error('BRUR-TAS teacher email check failed', error?.code, error?.message);
      toast('Could not check this email right now. Please try again.'); return;
    }
  }
  if(!claimEmailAccepted(t, email, indexTeacherId)){
    toast(t.officialEmail
      ? 'Use the exact email listed for this teacher: '+t.officialEmail
      : 'This email is not approved for this teacher. Enter your official @brur.ac.bd email, or the exact email you gave the developer (admin).');
    return;
  }
  authState.email=email;
  window.teacherGoogleFinish();
};
window.teacherGoogleFinish=async function(){
  let identity;
  try{ identity=await googleSignIn(); }
  catch(error){ showAuthFailure('Google sign-in failed',error); return; }
  if(identity.email!==authState.email||!identity.emailVerified){
    await window.brurFirebaseAuth.signOut();
    toast('Sign in with Google using the exact verified email you entered.'); return;
  }
  let existing;
  try{ existing=await window.brurFirestoreApi.getProfile(identity.uid); }
  catch(error){ showAuthFailure('Could not check your Firestore profile',error); return; }
  if(existing&&existing.role!=='teacher'){
    await window.brurFirebaseAuth.signOut();
    toast('This email is already a Student account. One email = one account.'); return;
  }
  // v3.10: re-check suspension with fresh overrides (not the public
  // cache) — this blocks both a new claim and a claimed teacher's
  // sign-in, and shows the private reason to the owning teacher.
  invalidatePublicCache('teacherOverrides');
  await loadTeacherOverrides();
  const t=teacherById(authState.teacherId);
  if(isTeacherSuspended(t) && identity.email!==ADMIN_EMAIL){
    const reason=existing?.teacherId===t.id ? await fetchTeacherSuspensionReason(t.id) : '';
    await blockSuspendedAccount(suspendedMessage(TEACHER_SUSPENDED_MESSAGE, reason));
    return;
  }
  if(existing&&existing.teacherId!==t.id){
    await window.brurFirebaseAuth.signOut();
    toast('This Google account is already linked to a different teacher profile.'); return;
  }
  const claims=getClaims();
  if(Object.values(claims).some(email=>email===identity.email&&claims[t.id]!==identity.email)){
    await window.brurFirebaseAuth.signOut();
    toast('This email is already linked to another teacher.'); return;
  }
  if(claims[t.id]&&claims[t.id]!==identity.email){
    await window.brurFirebaseAuth.signOut();
    toast('This teacher profile is already linked to another account. Contact the developer.'); return;
  }
  // v3.7 device lock: before creating the teacher profile or opening the
  // dashboard. Existing teachers signing in on a free device claim it.
  let device;
  try{ device=await checkDeviceForAccount(identity,'teacher'); }
  catch(error){ showAuthFailure('Could not check this device',error); return; }
  if(!device.allowed){ await blockDeviceAttempt(); return; }
  const user=existing||{ role:'teacher', email:identity.email, firebaseUid:identity.uid, fullName:t.name, departmentId:t.departmentId, teacherId:t.id, photo:null, createdAt:Date.now() };
  if(!existing){
    try{ await window.brurFirestoreApi.createProfile(user); }
    catch(error){
      console.error('BRUR-TAS teacher profile create failed', error?.code, error?.message);
      if(error?.code==='permission-denied'){
        try{ await window.brurFirebaseAuth.signOut(); }catch(e){}
        toast('This email is not approved for this teacher profile. Contact the developer (admin) so they can add your email, then try again.');
      }else{
        toast('Could not save your profile to Firestore: '+authErrorMessage(error));
      }
      return;
    }
  }
  claims[t.id]=identity.email; save(LS.claims, claims);
  finishLogin(user);
};

/* ---------- admin (developer only) ---------- */
window.openAdmin=function(){
  // v3.12: no passcode step. The admin panel opens only after Google
  // sign-in as ADMIN_EMAIL, verified by Firebase rules.
  location.hash='#/admin'; render();
};
window.setAdminDeviceAllowance=function(on){
  // v3.12: turning the allowance ON requires verified admin Google
  // sign-in, so nobody can mark their own device as the admin device
  // to bypass one-account-per-device. Turning it OFF is always safe.
  if(on && !isAdminSignedIn()){ toast('Sign in as Admin with Google first. Only the admin account can allow multiple accounts on a device.'); return; }
  try{
    if(on) localStorage.setItem(ADMIN_DEVICE_KEY,'1');
    else localStorage.removeItem(ADMIN_DEVICE_KEY);
  }catch(e){}
  toast(on
    ? 'This device is now allowed multiple accounts.'
    : 'Admin-device allowance is OFF. One account per device applies here again.');
  render();
};
/* ---------- full secure Admin Panel (v3.8, entry simplified v3.12) ----------
   Entry: footer Developer Admin -> Sign in as Admin with Google.
   Verified admin sign-in also marks this device as the admin device.
   Only
   ADMIN_EMAIL can load admin data: Firestore rules isAdmin() checks the
   verified Google email on every admin read/write, so a non-admin
   cannot read all profiles, student information or devices, or write
   teacher overrides / site settings, even by calling Firestore
   directly. Students stay anonymous TO TEACHERS; only the admin sees
   who gave which feedback, for corrections and reports. */
let adminData=null;        // {profiles, studentInfo, ratings, devices}
let adminLoading=false;
let adminLoadError='';
let adminDenied='';
let adminTab='overview';
let adminTeacherSel=null;
let adminStudentSel=null;
const adminSearch={teachers:'', students:'', ratings:''};
let adminTeacherFilter='all'; // 'all' | 'missing' | 'has' | 'suspended' (v3.9/v3.10)
let adminStudentFilter='all'; // 'all' | 'suspended' (v3.10)
let adminTeacherSuspensions={}; // teacherId -> private suspension doc (admin only)
// v3.10 pagination: admin lists render 50 rows at a time so a big
// student/rating/device list never freezes the panel. Search/filter
// still applies to ALL loaded rows first, then the page is sliced.
const ADMIN_PAGE_SIZE=50;
const adminShowCount={teachers:ADMIN_PAGE_SIZE, students:ADMIN_PAGE_SIZE, ratings:ADMIN_PAGE_SIZE, devices:ADMIN_PAGE_SIZE};
function adminShowMoreHtml(kind, shown, total){
  if(shown>=total) return '';
  return `<p style="margin-top:14px;text-align:center"><button class="btn soft" onclick="adminShowMore(${jsArg(kind)})">Show more (${shown} of ${total} shown)</button></p>`;
}
window.adminShowMore=function(kind){
  adminShowCount[kind]=(adminShowCount[kind]||ADMIN_PAGE_SIZE)+ADMIN_PAGE_SIZE;
  if(kind==='devices'){ render(); return; }
  const target={teachers:'#adminTeachersList', students:'#adminStudentsList', ratings:'#adminRatingsList'}[kind];
  const el=$(target);
  if(el) el.innerHTML=kind==='teachers'?adminTeachersListHtml():kind==='students'?adminStudentsListHtml():adminRatingsListHtml();
};
let adminRatingDept='';
let adminRatingScore='';
const ADMIN_TABS=[
  ['overview','📊 Overview'],['teachers','👩‍🏫 Teachers'],['students','🎓 Students'],
  ['ratings','⭐ Ratings'],['devices','📱 Devices'],['settings','⚙️ Site Settings']
];
function isAdminSignedIn(){ return !!adminIdentity && adminIdentity.email===ADMIN_EMAIL; }
function adminFmtDate(ts){ return ts? new Date(ts).toLocaleDateString() : '—'; }
function adminProfilesByUid(){
  const map={};
  (adminData?.profiles||[]).forEach(p=>{ map[p.id]=p; });
  return map;
}
function adminStudentLabel(rating){
  const p=adminProfilesByUid()[rating.studentUid];
  if(!p) return 'Unknown student account';
  const bits=[p.fullName, p.email, p.batch||'', deptById(p.departmentId)?.name||''].filter(Boolean);
  return bits.join(' · ');
}
window.adminGoogleSignIn=async function(){
  try{
    const identity=await googleSignIn();
    if(identity.email!==ADMIN_EMAIL || !identity.emailVerified){
      adminDenied='This Google account is not the admin account.';
      adminIdentity=null; adminData=null; adminTeacherEmails={}; adminTeacherSuspensions={}; cloudUser=null;
      try{ await window.brurFirebaseAuth.signOut(); }catch(e){}
      render();
      return;
    }
    adminIdentity=identity;
    adminDenied=''; adminData=null; adminLoadError='';
    // v3.12: verified admin Google sign-in is the only way this
    // browser becomes the admin device (multiple accounts allowed).
    try{ localStorage.setItem(ADMIN_DEVICE_KEY,'1'); }catch(e){}
    toast('Welcome, Admin. This device is now allowed multiple accounts.');
    render();
    loadAdminData();
  }catch(error){
    adminDenied='Admin Google sign-in failed: '+authErrorMessage(error);
    render();
  }
};
window.adminSignOut=async function(){
  adminIdentity=null; adminData=null; adminTeacherEmails={}; adminTeacherSuspensions={}; adminLoadError=''; adminDenied='';
  cloudUser=null;
  localStorage.removeItem(LS.admin);
  localStorage.removeItem(LS.session);
  try{ await window.brurFirebaseAuth?.signOut(); }catch(e){}
  toast('Signed out of admin. This device is still marked as the admin device for multiple accounts.');
  location.hash='#/home'; render();
};
async function loadAdminData(){
  if(adminLoading || !isAdminSignedIn()) return;
  adminLoading=true; adminLoadError='';
  try{
    const api=window.brurFirestoreApi;
    // v3.10: admin writes invalidate the public cache first, so the
    // panel always reloads fresh public data after a change.
    invalidatePublicCache();
    const [profiles, studentInfo, ratings, devices, teacherEmails, teacherSuspensions]=await Promise.all([
      api.adminListCollection('profiles'),
      api.adminListCollection('students info'),
      api.adminListCollection('ratings'),
      api.adminListCollection('devices'),
      api.adminListCollection('teacher-emails'),
      // Private suspension reasons. If the v3.10 rules are not
      // published yet this read is denied — degrade to empty instead
      // of breaking the whole panel.
      api.adminListCollection('teacher-suspensions').catch(()=>[]),
      loadTeacherOverrides(),
      loadSiteSettings(),
      loadCloudRatings(),
      loadTeacherPhotos()
    ]);
    adminTeacherSuspensions={};
    (teacherSuspensions||[]).forEach(d=>{ adminTeacherSuspensions[d.id]=d; });
    adminTeacherEmails={};
    (teacherEmails||[]).forEach(d=>{ if(d?.email) adminTeacherEmails[d.id]=normalizeTeacherEmail(d.email); });
    ratings.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
    adminData={profiles, studentInfo, ratings, devices, teacherSuspensions};
  }catch(error){
    console.error('BRUR-TAS admin data load failed', error?.code, error?.message);
    adminLoadError=error?.code==='permission-denied'
      ? 'Firestore rules blocked the admin data. Publish the firestore.rules from this zip in Firebase, then sign in with the admin Google account ('+ADMIN_EMAIL+') and try again.'
      : 'Could not load admin data: '+authErrorMessage(error);
  }finally{
    adminLoading=false;
    if(location.hash.includes('admin')) render();
  }
}
window.adminRefresh=function(){ adminData=null; adminLoadError=''; render(); loadAdminData(); };
async function adminAfterWrite(message){
  toast(message);
  adminData=null;
  // v3.10: any admin write (rating edit/delete, teacher
  // edit/hide/add/email/photo, settings, suspend/unsuspend) clears
  // the 5-minute public cache on this device before reloading.
  invalidatePublicCache();
  await Promise.all([loadTeacherOverrides(), loadSiteSettings(), loadCloudRatings(), loadTeacherPhotos()]);
  render();
  loadAdminData();
}
function adminTabsHtml(){
  return `<div class="admin-tabs" role="tablist">${ADMIN_TABS.map(([id,label])=>
    `<button type="button" role="tab" aria-selected="${adminTab===id}" class="admin-tab ${adminTab===id?'active':''}" onclick="adminSetTab(${jsArg(id)})">${label}</button>`).join('')}</div>`;
}
window.adminSetTab=function(tab){ adminTab=tab; render(); };
window.adminSetTeacherFilter=function(filter){ adminTeacherFilter=filter; adminTeacherSel=null; adminShowCount.teachers=ADMIN_PAGE_SIZE; render(); };
window.adminSetStudentFilter=function(filter){ adminStudentFilter=filter; adminStudentSel=null; adminShowCount.students=ADMIN_PAGE_SIZE; render(); };
window.adminShowMissingEmailTeachers=function(){ adminTab='teachers'; adminTeacherFilter='missing'; adminTeacherSel=null; render(); };
window.adminSearchChanged=function(kind, value){
  adminSearch[kind]=value;
  adminShowCount[kind]=ADMIN_PAGE_SIZE;
  const target={teachers:'#adminTeachersList', students:'#adminStudentsList', ratings:'#adminRatingsList'}[kind];
  const el=$(target);
  if(el) el.innerHTML=kind==='teachers'?adminTeachersListHtml():kind==='students'?adminStudentsListHtml():adminRatingsListHtml();
};
window.adminRatingFilterChanged=function(){
  adminRatingDept=$('#adminRatingDept')?.value||'';
  adminRatingScore=$('#adminRatingScore')?.value||'';
  adminShowCount.ratings=ADMIN_PAGE_SIZE;
  const el=$('#adminRatingsList');
  if(el) el.innerHTML=adminRatingsListHtml();
};
function adminRatingCard(r, opts={}){
  const t=teacherById(r.teacherId);
  return `<div class="feedback admin-feedback">
    <div class="f-meta"><span>${opts.showTeacher!==false?`👩‍🏫 <strong>${esc(t?.name||r.teacherId)}</strong> · ${esc(t?.department||deptById(r.departmentId)?.name||'')} · `:''}🎓 ${esc(adminStudentLabel(r))}</span>
    <span><strong>${esc(r.score)}/10</strong> · ${adminFmtDate(r.createdAt)} · ${esc(r.year||'')}</span></div>
    <p><strong>Positive:</strong> ${esc(r.positive||'—')}</p>
    <p><strong>Negative:</strong> ${esc(r.negative||'—')}</p>
    <p><strong>Improve:</strong> ${esc(r.improvement||'—')}</p>
    <div class="admin-actions">
      <button class="btn soft sm" onclick="adminEditRating(${jsArg(r.id)})">✏️ Edit rating</button>
      <button class="btn danger sm" onclick="adminDeleteRating(${jsArg(r.id)})">🗑️ Delete rating</button>
    </div></div>`;
}
window.adminEditRating=function(id){
  const r=(adminData?.ratings||[]).find(x=>x.id===id);
  if(!r){ toast('Rating not found. Refresh the admin panel.'); return; }
  const t=teacherById(r.teacherId);
  openModal(`<h2>Edit rating</h2>
  <p class="muted">${esc(t?.name||r.teacherId)} · given by ${esc(adminStudentLabel(r))} · ${adminFmtDate(r.createdAt)}</p>
  <label>Score (1–10) *</label>
  <select id="arScore">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<option ${n===r.score?'selected':''}>${n}</option>`).join('')}</select>
  <label>Positive aspects</label><textarea id="arPos" maxlength="2000">${esc(r.positive||'')}</textarea>
  <label>Negative aspects</label><textarea id="arNeg" maxlength="2000">${esc(r.negative||'')}</textarea>
  <label>Where should they improve?</label><textarea id="arImp" maxlength="2000">${esc(r.improvement||'')}</textarea>
  <div style="margin-top:14px;display:grid;gap:10px">
    <button class="btn block" onclick="adminSaveRating(${jsArg(id)})">Save rating changes</button>
    <button class="btn block soft" onclick="document.getElementById('genericModal').hidden=true">Cancel</button>
  </div>`);
};
window.adminSaveRating=async function(id){
  const score=parseInt($('#arScore')?.value,10);
  if(!(score>=1&&score<=10)){ toast('Score must be between 1 and 10.'); return; }
  try{
    await window.brurFirestoreApi.adminUpdateDocument('ratings', id, {
      score,
      positive:($('#arPos')?.value||'').trim().slice(0,2000),
      negative:($('#arNeg')?.value||'').trim().slice(0,2000),
      improvement:($('#arImp')?.value||'').trim().slice(0,2000)
    });
    $('#genericModal').hidden=true;
    await adminAfterWrite('Rating updated.');
  }catch(error){ toast('Could not update rating: '+authErrorMessage(error)); }
};
window.adminDeleteRating=async function(id){
  if(!confirm('Delete this rating and feedback permanently? The teacher average will change. This cannot be undone.')) return;
  try{
    await window.brurFirestoreApi.adminDeleteDocument('ratings', id);
    await adminAfterWrite('Rating deleted.');
  }catch(error){ toast('Could not delete rating: '+authErrorMessage(error)); }
};

/* ----- Overview ----- */
function adminOverviewHtml(){
  const profiles=adminData.profiles, ratings=adminData.ratings;
  const students=profiles.filter(p=>p.role==='student');
  const teacherAccounts=profiles.filter(p=>p.role==='teacher');
  const pending=adminData.studentInfo.filter(x=>x.status==='pending_google');
  const avg=ratings.length? ratings.reduce((s,r)=>s+(r.score||0),0)/ratings.length : 0;
  const flags=load(LS.flags,[]);
  return `
  <div class="grid dash-grid page-reveal">
    <div class="card dash-stat"><strong class="count-up" data-count="${students.length}">0</strong><span>Registered students</span></div>
    <div class="card dash-stat"><strong class="count-up" data-count="${teacherAccounts.length}">0</strong><span>Claimed teacher accounts</span></div>
    <div class="card dash-stat"><strong class="count-up" data-count="${ratings.length}">0</strong><span>Total ratings (all years)</span></div>
    <div class="card dash-stat"><strong>${ratings.length?fmtAvg(avg):'—'}</strong><span>Average score given${ratings.length?' /10':''}</span></div>
    <div class="card dash-stat"><strong class="count-up" data-count="${adminData.devices.length}">0</strong><span>Devices claimed</span></div>
    <div class="card dash-stat"><strong class="count-up" data-count="${pending.length}">0</strong><span>Pending student registrations</span></div>
    <div class="card dash-stat"><strong class="count-up" data-count="${missingEmailTeachers(allTeachers()).length}">0</strong><span>Teachers with no email yet</span>
      <button class="btn soft sm" style="margin-top:8px" onclick="adminShowMissingEmailTeachers()">📧 Add their emails</button></div>
    <div class="card dash-stat"><strong class="count-up" data-count="${students.filter(p=>p.suspended===true).length}">0</strong><span>Suspended students</span></div>
    <div class="card dash-stat"><strong class="count-up" data-count="${allTeachers().filter(isTeacherSuspended).length}">0</strong><span>Suspended teachers</span></div>
  </div>
  <div class="card admin-card" style="margin-bottom:16px"><h3>📱 Admin device — multiple accounts</h3>
  ${isAdminDevice()
    ? `<p class="notice green">✅ <strong>This device is allowed multiple accounts.</strong> You can open and test student and teacher accounts here. Every other device is limited to one account.</p>
  <button class="btn danger" onclick="setAdminDeviceAllowance(false)">Turn OFF admin-device allowance on this device</button>`
    : `<p class="notice amber"><strong>Admin-device allowance is OFF on this device</strong>, so the one-account-per-device rule applies here too. Signing in as Admin with Google (mjhmbrur@gmail.com) turns it on for this browser.</p>
  <button class="btn" onclick="setAdminDeviceAllowance(true)">Turn ON admin-device allowance on this device</button>`}
  <p class="small muted" style="margin-top:10px">This allowance lives in this browser only. If you clear browser data, use Incognito, or use another browser or phone, just sign in as Admin with Google once there. You never need to provide any device information.</p></div>
  <div class="grid two">
    <div class="card admin-card"><h3>🛡️ Admin safety</h3>
      <p class="small">You are signed in as <strong>${esc(ADMIN_EMAIL)}</strong>. Students are anonymous <strong>to teachers</strong> — teachers never see who rated them. Only you, the admin, can see who gave which feedback, for corrections and reports. <strong>Never share this Google account with anyone.</strong></p>
      <div class="admin-actions">
        <button class="btn soft" onclick="adminRefresh()">🔄 Refresh admin data</button>
        <button class="btn soft" onclick="exportData()">⬇️ Download export (JSON)</button>
        <button class="btn danger" onclick="resetDemo()">Clear local cache (does not delete Firestore data)</button>
      </div>
    </div>
    <div class="card admin-card"><h3>🚩 Reported feedback (this browser)</h3>
      ${flags.length?flags.map(f=>`<p>• ${esc(f)} <button class="linklike" onclick="unflag(${jsArg(f)})">Restore</button></p>`).join(''):'<p class="muted">No reported feedback in this browser.</p>'}
      <p class="small muted">Tip: to hide the TEST teacher before the final public launch, open the Teachers tab, open the test teacher, and tap “Hide teacher”. No file editing needed.</p>
    </div>
  </div>`;
}

/* ----- Teachers ----- */
// v3.9: missing-email workflow + easy Add Teacher, no code needed.
// 83 of the 216 real BRUR teachers have no email listed on brur.ac.bd,
// so they cannot claim their account until the admin adds an email the
// teacher gave them. Admin-added emails are stored privately
// ('teacher-emails', admin-only) with a hashed claim index — they are
// never shown on public pages and are not in the public override doc.
function adminTeacherCounts(){
  const list=allTeachers();
  const cov=defaultPhotoCoverage(list);
  return {
    total:list.length,
    missing:missingEmailTeachers(list).length,
    has:list.length-missingEmailTeachers(list).length,
    hidden:list.filter(t=>t.hidden).length,
    suspended:list.filter(isTeacherSuspended).length,
    defaultPhoto:cov.withPhoto,
    noDefaultPhoto:cov.withoutPhoto,
    realTotal:cov.total,
    changedPhoto:list.filter(t=>!!teacherPhotos[t.id]).length
  };
}
function teacherPhotoBadge(t){
  const st=teacherPhotoState(t);
  if(st.kind==='changed') return ' <span class="badge navy">📷 Changed photo</span>';
  if(st.kind==='default') return ' <span class="badge green">📷 BRUR photo</span>';
  if(st.kind==='hidden-default') return ' <span class="badge amber">📷 Default photo hidden</span>';
  return ' <span class="badge grey">📷 No photo</span>';
}
function adminTeachersListHtml(){
  const q=adminSearch.teachers.trim().toLowerCase();
  const list=allTeachers()
    .filter(t=>adminTeacherFilter==='all'
      || (adminTeacherFilter==='missing' && !teacherHasEmail(t))
      || (adminTeacherFilter==='has' && teacherHasEmail(t))
      || (adminTeacherFilter==='suspended' && isTeacherSuspended(t)))
    .filter(t=>!q||t.name.toLowerCase().includes(q)||t.department.toLowerCase().includes(q)||t.designation.toLowerCase().includes(q)||adminTeacherEmail(t).includes(q))
    .sort((a,b)=>a.department.localeCompare(b.department)||a.name.localeCompare(b.name));
  if(!list.length) return '<p class="empty-state">No teachers match that filter and search.</p>';
  const filterLabel=adminTeacherFilter==='missing'?' with no email yet':adminTeacherFilter==='has'?' with an email':adminTeacherFilter==='suspended'?' suspended':'';
  const shown=list.slice(0, adminShowCount.teachers);
  return `<p class="results-meta">${list.length} teacher${list.length===1?'':'s'}${filterLabel} (including hidden teachers) · showing ${shown.length} of ${list.length}</p>`+shown.map(t=>{
    const s=getStats(t);
    const claimed=(adminData.profiles||[]).some(p=>p.role==='teacher'&&p.teacherId===t.id);
    const email=adminTeacherEmail(t);
    return `<div class="feedback admin-row">
      <div class="f-meta"><span>${avatarHtml(t,'sm')}</span>
      <span style="flex:1;min-width:180px"><strong>${esc(t.name)}</strong>${t.isTest?' <span class="badge gold">TEST</span>':''}${t.isCustom?' <span class="badge navy">Added by admin</span>':''}${t.hidden?' <span class="badge red">Hidden</span>':''}${isTeacherSuspended(t)?' <span class="badge red">Suspended</span>':t.status?` <span class="badge grey">${esc(t.status)}</span>`:''}${email?'':' <span class="badge amber">📧 No email yet</span>'}${teacherPhotoBadge(t)}<br>
      <span class="small muted">${esc(t.designation)} · ${esc(t.department)} · ${claimed?'✓ account claimed':'not claimed yet'} · ${s.count?fmtAvg(s.avg)+'/10':'no rating'} (${s.count} in ${YEAR})${email?`<br>Email (admin only): ${esc(email)}`:'<br>This teacher cannot sign in until you add their email.'}</span></span>
      <span class="admin-row-actions">
        <button class="btn ${email?'soft':'gold'} sm" onclick="adminEditTeacherEmail(${jsArg(t.id)})">${email?'✏️ Update email':'📧 Add email'}</button>
        ${isTeacherSuspended(t)
          ? `<button class="btn soft sm" onclick="adminUnsuspendTeacher(${jsArg(t.id)})">✅ Unsuspend</button>`
          : `<button class="btn danger sm" onclick="adminSuspendTeacher(${jsArg(t.id)})">⛔ Suspend</button>`}
        <button class="btn soft sm" onclick="adminSelectTeacher(${jsArg(t.id)})">Open dashboard</button>
      </span></div>
    </div>`;
  }).join('')+adminShowMoreHtml('teachers', shown.length, list.length);
}
window.adminSelectTeacher=function(id){ adminTeacherSel=id; adminTab='teachers'; render(); };
function adminTeacherDetailHtml(t){
  const s=getStats(t);
  const feedback=(adminData.ratings||[]).filter(r=>r.teacherId===t.id);
  const dRank=deptRankOf(t), uRank=uniRankOf(t);
  const best=bestTeachersOf(t.departmentId).some(b=>b.t.id===t.id);
  const claimedProfile=(adminData.profiles||[]).find(p=>p.role==='teacher'&&p.teacherId===t.id);
  const email=adminTeacherEmail(t);
  const adminSet=!!adminTeacherEmails[t.id];
  const designations=['Professor','Associate Professor','Assistant Professor','Lecturer'];
  if(t.designation && !designations.includes(t.designation)) designations.push(t.designation);
  return `
  <p><button class="btn soft sm" onclick="adminSelectTeacher(null)">← All teachers</button></p>
  <div class="card teacher-profile-card page-reveal">
    <div class="t-head teacher-title-row">${avatarHtml(t,'lg')}
      <div class="who"><h2 style="margin-bottom:4px">${esc(t.name)}${t.isTest?' <span class="badge gold">TEST</span>':''}${t.isCustom?' <span class="badge navy">Added by admin</span>':''}${t.hidden?' <span class="badge red">Hidden from visitors</span>':''}${isTeacherSuspended(t)?' <span class="badge red">Suspended</span>':''}${email?'':' <span class="badge amber">📧 No email yet</span>'}</h2>
      <p class="muted">${esc(t.designation)} · ${esc(t.department)} · ${esc(t.faculty)}${t.status?` · <span class="badge grey">${esc(t.status)}</span>`:''}</p>
      ${isTeacherSuspended(t)?`<p class="notice red small">⛔ <strong>This teacher is suspended.</strong> Students cannot rate them, they are excluded from Top 10 / Best Teacher / featured teachers, and they cannot claim or sign in. Existing ratings are preserved and return on unsuspend.${adminTeacherSuspensions[t.id]?.reason?`<br>Reason (private, admin + this teacher only): ${esc(adminTeacherSuspensions[t.id].reason)}`:''}</p>`:''}
      <p class="small">Email (admin only, never shown publicly): <strong>${esc(email||'— none yet —')}</strong>${adminSet?' <span class="badge navy">Added by admin</span>':email?' <span class="badge grey">Listed for this teacher</span>':''}<br>
      Account: ${claimedProfile?`✓ claimed by ${esc(claimedProfile.email)}`:'not claimed yet'} · Department rank: ${dRank?'#'+dRank:'—'} · University Top 10: ${uRank?'#'+uRank:'—'}${best?' · 🏆 Best Teacher of '+esc(t.department):''}</p>
      ${email?'':'<p class="notice amber small">📧 This teacher has no email yet, so they cannot sign in. When they contact you and give you their email, tap <strong>Add email</strong> — no code needed.</p>'}
      <div class="admin-actions"><button class="btn ${email?'soft':'gold'}" onclick="adminEditTeacherEmail(${jsArg(t.id)})">${email?'✏️ Update email':'📧 Add email'}</button>
      ${isTeacherSuspended(t)
        ? `<button class="btn soft" onclick="adminUnsuspendTeacher(${jsArg(t.id)})">✅ Unsuspend teacher</button>`
        : `<button class="btn danger" onclick="adminSuspendTeacher(${jsArg(t.id)})">⛔ Suspend teacher</button>`}</div>
      </div>
    </div>
    <div class="rating-line" style="margin-top:14px"><span class="score">${s.count?fmtAvg(s.avg):'—'}<small>/10</small></span><span class="stars">${s.count?stars(s.avg):'☆☆☆☆☆'}</span><span>${s.count} rating${s.count===1?'':'s'} in ${YEAR} · ${feedback.length} total (all years)</span></div>
    <h3 style="margin-top:18px">Rating distribution (${YEAR})</h3>${distHtml(s)}
  </div>
  <div class="card admin-card">
    <h3>✏️ Edit teacher information</h3>
    <p class="small muted">Changes appear live for every visitor. The original BRUR list file stays underneath — “Reset to original” removes your changes for this teacher.</p>
    <label>Full name *</label><input id="atName" value="${esc(t.name)}" maxlength="120">
    <label>Designation *</label><select id="atDesignation">${designations.map(d=>`<option ${d===t.designation?'selected':''}>${esc(d)}</option>`).join('')}</select>
    <label>Other designation (only if not in the list above)</label><input id="atDesignationOther" placeholder="Leave empty to use the list above" maxlength="80">
    <label>Department *</label><select id="atDept">${DEPARTMENTS.map(d=>`<option value="${esc(d.id)}" ${d.id===t.departmentId?'selected':''}>${esc(d.name)} — ${esc(d.faculty)}</option>`).join('')}</select>
    <label>Status</label><select id="atStatus">
      <option value="" ${!t.status?'selected':''}>Active (can be rated)</option>
      ${['On Study Leave','On Leave','Suspended'].map(x=>`<option ${x===t.status?'selected':''}>${x}</option>`).join('')}
    </select>
    <label>Email (admin only)</label><input id="atEmail" type="email" value="${esc(email)}" placeholder="teacher@brur.ac.bd or the email the teacher gave you" maxlength="120">
    <p class="notice amber small">⚠️ This email is the teacher's account key: they must sign in with Google using <strong>this exact email</strong>. Only save an email the teacher themselves gave you. It can be their official @brur.ac.bd address or a personal email (for example Gmail) — because you added it, it will work for claiming. It is <strong>never shown publicly</strong>. One email can belong to only one teacher. Clearing this box and saving makes the teacher “No email yet” again.</p>
    <div class="admin-actions">
      <button class="btn" onclick="adminSaveTeacher(${jsArg(t.id)})">💾 Save teacher information</button>
      <button class="btn soft" onclick="adminToggleHideTeacher(${jsArg(t.id)})">${t.hidden?'👁️ Unhide teacher':'🙈 Hide teacher'}</button>
      ${t.isCustom
        ? `<button class="btn danger" onclick="adminDeleteCustomTeacher(${jsArg(t.id)})">🗑️ Delete this added teacher</button>`
        : `<button class="btn ghost" onclick="adminResetTeacher(${jsArg(t.id)})">↩️ Reset to original BRUR information</button>`}
    </div>
    <p class="small muted">Setting Status to <strong>Suspended</strong> here suspends the teacher (same as the Suspend button); setting it back to <strong>Active</strong> unsuspends them.</p>
    <label style="margin-top:16px">Teacher photo (public — everyone sees it; a normal phone photo is compressed automatically)</label>
    <p class="small muted">Photo now showing: <strong>${teacherPhotoState(t).kind==='changed'?'teacher-changed photo':teacherPhotoState(t).kind==='default'?'default photo from the official BRUR website':teacherPhotoState(t).kind==='hidden-default'?'initials (default BRUR photo hidden by admin)':'initials (no photo)'}</strong>.${t.defaultPhoto?' This teacher has a default BRUR website photo.':' This teacher has no default BRUR photo (only a placeholder was on brur.ac.bd), so initials show until a photo is added.'} A changed photo always wins over the default. Removing the changed photo brings the default back${t.hideDefaultPhoto?' (unless the default is hidden)':''}.</p>
    <input type="file" accept="image/*" onchange="adminTeacherPhotoChange(this,${jsArg(t.id)})">
    <div class="admin-actions">
      ${teacherPhotos[t.id]?`<button class="btn soft sm" onclick="adminResetTeacherPhoto(${jsArg(t.id)})">↩️ Reset to default photo</button><button class="btn danger sm" onclick="adminRemoveTeacherPhoto(${jsArg(t.id)})">Remove changed photo</button>`:''}
      ${t.defaultPhoto?`<button class="btn ${t.hideDefaultPhoto?'gold':'soft'} sm" onclick="adminToggleHideDefaultPhoto(${jsArg(t.id)})">${t.hideDefaultPhoto?'👁️ Show default photo':'🙈 Hide default photo'}</button>`:''}
    </div>
  </div>
  <section class="section">
    <h2>All feedback for ${esc(t.name)} (${feedback.length})</h2>
    <p class="muted">Admin view: you can see which student gave each feedback. The teacher can never see this.</p>
    ${feedback.length?feedback.map(r=>adminRatingCard(r,{showTeacher:false})).join(''):'<p class="empty-state">No feedback yet for this teacher.</p>'}
  </section>`;
}
function adminTeachersHtml(){
  if(adminTeacherSel){
    const t=teacherById(adminTeacherSel);
    if(t) return adminTeacherDetailHtml(t);
    adminTeacherSel=null;
  }
  const c=adminTeacherCounts();
  const chip=(id,label)=>`<button type="button" class="admin-chip ${adminTeacherFilter===id?'active':''}" aria-pressed="${adminTeacherFilter===id}" onclick="adminSetTeacherFilter(${jsArg(id)})">${label}</button>`;
  return `
  <div class="card admin-card admin-add-teacher">
    <h3>➕ Add a new teacher</h3>
    <p class="small muted">For a teacher who is not in the list yet. No code, no GitHub, no file editing — fill this form and save. They will appear on Home, Departments, All Teachers and search immediately, students of their department can rate them, and the teacher counts update automatically.</p>
    <label>Full name *</label><input id="anName" placeholder="Teacher full name" maxlength="120">
    <label>Designation *</label><select id="anDesignation"><option>Professor</option><option>Associate Professor</option><option>Assistant Professor</option><option selected>Lecturer</option></select>
    <label>Other designation (only if not in the list above)</label><input id="anDesignationOther" placeholder="Leave empty to use the list above" maxlength="80">
    <label>Department *</label><select id="anDept"><option value="">Select department…</option>${DEPARTMENTS.map(d=>`<option value="${esc(d.id)}">${esc(d.name)} — ${esc(d.faculty)}</option>`).join('')}</select>
    <label>Status</label><select id="anStatus"><option value="">Active (can be rated)</option><option>On Study Leave</option><option>On Leave</option><option>Suspended</option></select>
    <label>Email (recommended)</label><input id="anEmail" type="email" placeholder="teacher@brur.ac.bd or their personal email" maxlength="120">
    <p class="small muted">Add the teacher's email so they can sign in. You can also add it later from Missing email. Only add an email the teacher themselves gave you — it becomes their account key and is never shown publicly.</p>
    <label>Teacher photo (optional, public)</label>
    <input id="anPhoto" type="file" accept="image/*">
    <p class="small muted">A normal phone photo is fine (up to 10 MB) — it is compressed automatically before saving. If you skip it, the teacher can add their own photo after signing in, or you can add it later from their dashboard.</p>
    <div class="admin-actions"><button class="btn gold" onclick="adminAddTeacher()">➕ Add new teacher</button></div>
  </div>
  <div class="card admin-card">
    <h3>👩‍🏫 All teachers</h3>
    <p class="admin-counts"><strong>${c.total}</strong> teachers in total · <strong>${c.missing}</strong> with no email yet · <strong>${c.has}</strong> with an email · <strong>${c.hidden}</strong> hidden · <strong>${c.suspended}</strong> suspended <span class="muted">(counts include hidden teachers)</span><br>📷 Default BRUR photos: <strong>${c.defaultPhoto}</strong> of <strong>${c.realTotal}</strong> real teachers have a photo from the official BRUR website · <strong>${c.noDefaultPhoto}</strong> without (initials show) · <strong>${c.changedPhoto}</strong> with a changed photo</p>
    <p class="small muted">📧 <strong>Missing email:</strong> these teachers cannot sign in until you add an email they gave you. Tap <strong>Missing email</strong>, find the teacher, tap <strong>Add email</strong>, save — then tell the teacher to sign in with that exact Google email. No code needed.</p>
    <div class="admin-chips" role="group" aria-label="Filter teachers by email">
      ${chip('all',`All teachers (${c.total})`)}
      ${chip('missing',`📧 Missing email (${c.missing})`)}
      ${chip('has',`✓ Has email (${c.has})`)}
      ${chip('suspended',`⛔ Suspended (${c.suspended})`)}
    </div>
    <div class="toolbar directory-toolbar">
      <input aria-label="Search teachers (admin)" placeholder="Search teacher name, department or email…" value="${esc(adminSearch.teachers)}" oninput="adminSearchChanged('teachers',this.value)">
    </div>
  </div>
  <div id="adminTeachersList">${adminTeachersListHtml()}</div>`;
}
// Write a teacher override, preserving every other override field.
// changes.officialEmail is the PUBLIC override email: an admin-set email
// is stored privately instead, so saving one writes '' here (which also
// hides any previously listed email from the public merged list).
async function adminWriteOverride(t, changes){
  const existing=teacherOverrides[t.id]||{};
  const now=Date.now();
  // v3.10: keep status and the suspend flag in sync whichever way the
  // admin changed them (Suspend button or the Status dropdown).
  const status=changes.status??(t.status||'');
  const suspended=changes.suspended??(status==='Suspended');
  const suspendedAt=changes.suspendedAt??(suspended ? (existing.suspendedAt||t.suspendedAt||now) : 0);
  const doc={
    teacherId:t.id,
    name:changes.name??t.name,
    designation:changes.designation??t.designation,
    departmentId:changes.departmentId??t.departmentId,
    status,
    suspended,
    suspendedAt,
    officialEmail:changes.officialEmail??(existing.officialEmail??(t.officialEmail||'')),
    hideDefaultPhoto:changes.hideDefaultPhoto??(existing.hideDefaultPhoto??(t.hideDefaultPhoto===true)),
    hidden:changes.hidden??(t.hidden===true),
    isCustom:t.isCustom===true,
    profileUrl:existing.profileUrl||t.profileUrl||'https://brur.ac.bd/',
    createdAt:existing.createdAt||now,
    updatedAt:now
  };
  await window.brurFirestoreApi.adminSetDocument('teacher-overrides', t.id, doc);
  teacherOverrides[t.id]={id:t.id, ...doc};
  return doc;
}
// Save / clear an admin-set email privately + hashed claim index.
// mode: 'set' (email required), 'clearMissing' (back to no email),
// 'clearRestoreStatic' (remove admin email, listed email returns).
async function adminPersistTeacherEmail(t, email, mode, overrideChanges={}){
  const api=window.brurFirestoreApi;
  const oldAdminEmail=normalizeTeacherEmail(adminTeacherEmails[t.id]||'');
  const staticTeacher=TEACHERS.find(x=>x.id===t.id);
  if(mode==='set'){
    await adminWriteOverride(t, {...overrideChanges, officialEmail:''});
    const now=Date.now();
    await api.adminSetDocument('teacher-emails', t.id, oldAdminEmail
      ? { teacherId:t.id, email, updatedAt:now }
      : { teacherId:t.id, email, createdAt:now, updatedAt:now });
    await api.adminSetDocument('teacher-email-index', await sha256Hex(email), {
      teacherId:t.id, updatedAt:now
    });
    if(oldAdminEmail && oldAdminEmail!==email){
      try{ await api.adminDeleteDocument('teacher-email-index', await sha256Hex(oldAdminEmail)); }catch(e){}
    }
    adminTeacherEmails[t.id]=email;
  }else{
    const publicEmail=mode==='clearRestoreStatic' ? (staticTeacher?.officialEmail||'') : '';
    await adminWriteOverride(t, {...overrideChanges, officialEmail:publicEmail});
    try{ await api.adminDeleteDocument('teacher-emails', t.id); }catch(e){}
    if(oldAdminEmail){
      try{ await api.adminDeleteDocument('teacher-email-index', await sha256Hex(oldAdminEmail)); }catch(e){}
    }
    delete adminTeacherEmails[t.id];
  }
}
function adminCheckTeacherEmail(email, excludeTeacherId){
  if(!isValidTeacherEmail(email)) return 'Please enter a valid email address (no spaces), for example teacher@brur.ac.bd or name@gmail.com.';
  const other=findTeacherWithEmail(allTeachers(), adminTeacherEmails, email, excludeTeacherId);
  if(other) return 'This email already belongs to '+other.name+' ('+other.department+'). One email can belong to only one teacher, so it was not saved.';
  return '';
}
window.adminEditTeacherEmail=function(id){
  const t=teacherById(id); if(!t) return;
  const email=adminTeacherEmail(t);
  const adminSet=!!adminTeacherEmails[t.id];
  openModal(`<h2>${email?'✏️ Update':'📧 Add'} teacher email</h2>
  <p class="muted"><strong>${esc(t.name)}</strong> · ${esc(t.designation)} · ${esc(t.department)}</p>
  ${email
    ? `<p class="small">Current email (admin only): <strong>${esc(email)}</strong>${adminSet?' — added by you':''}</p>`
    : '<p class="notice amber small">📧 No email yet — this teacher cannot sign in until you add one.</p>'}
  <label>Teacher's email *</label>
  <input id="ateEmail" type="email" value="${esc(email)}" placeholder="teacher@brur.ac.bd or name@gmail.com" maxlength="120" autocomplete="off">
  <p class="small muted">Only save an email this teacher themselves gave you. It becomes their account key: they must sign in with Google using this exact email. A personal email (for example Gmail) is fine because you approved it. The email is never shown publicly on the website.</p>
  <div id="ateError" class="notice red" role="alert" hidden></div>
  <div style="margin-top:14px;display:grid;gap:10px">
    <button class="btn gold block" onclick="adminSaveTeacherEmail(${jsArg(t.id)})">💾 Save email</button>
    ${adminSet?`<button class="btn danger block" onclick="adminRemoveTeacherEmail(${jsArg(t.id)})">Remove the email I added</button>`:''}
    <button class="btn block soft" onclick="document.getElementById('genericModal').hidden=true">Cancel</button>
  </div>`);
  setTimeout(()=>$('#ateEmail')?.focus(), 50);
};
window.adminSaveTeacherEmail=async function(id){
  const t=teacherById(id); if(!t) return;
  const email=normalizeTeacherEmail($('#ateEmail')?.value);
  const problem=adminCheckTeacherEmail(email, id);
  const errorBox=$('#ateError');
  if(problem){ if(errorBox){ errorBox.textContent=problem; errorBox.hidden=false; } else toast(problem); return; }
  try{
    await adminPersistTeacherEmail(t, email, 'set');
    $('#genericModal').hidden=true;
    const message='Email saved. '+t.name+' can now sign in as a teacher with this email.';
    await adminAfterWrite(message);
    openModal(`<h2>✅ Email saved</h2>
    <p><strong>${esc(t.name)}</strong> can now sign in as a teacher with this email:</p>
    <p class="notice green"><strong>${esc(email)}</strong></p>
    <p class="small muted">Tell the teacher: open the website → Sign in → Teacher → select their department and name → enter this exact email → Continue with Google using this account.</p>
    <div style="margin-top:14px"><button class="btn block" onclick="document.getElementById('genericModal').hidden=true">Got it</button></div>`);
  }catch(error){
    const message='Could not save email: '+authErrorMessage(error);
    if(errorBox){ errorBox.textContent=message; errorBox.hidden=false; } else toast(message);
  }
};
window.adminRemoveTeacherEmail=async function(id){
  const t=teacherById(id); if(!t) return;
  const staticTeacher=TEACHERS.find(x=>x.id===id);
  const restore=staticTeacher?.officialEmail;
  if(!confirm('Remove the email you added for '+t.name+'? '+(restore
    ? 'The email originally listed for this teacher will be used again.'
    : 'This teacher will go back to “No email yet” and cannot sign in until you add an email again.'))) return;
  try{
    await adminPersistTeacherEmail(t, '', restore?'clearRestoreStatic':'clearMissing');
    $('#genericModal').hidden=true;
    await adminAfterWrite(restore
      ? 'Admin-added email removed. The originally listed email is used again for '+t.name+'.'
      : 'Email removed. '+t.name+' is back to “No email yet”.');
  }catch(error){ toast('Could not remove email: '+authErrorMessage(error)); }
};
window.adminSaveTeacher=async function(id){
  const t=teacherById(id); if(!t) return;
  const name=($('#atName')?.value||'').trim();
  if(!name){ toast('Teacher name cannot be empty.'); return; }
  const email=normalizeTeacherEmail($('#atEmail')?.value);
  if(email){
    const problem=adminCheckTeacherEmail(email, id);
    if(problem){ toast(problem); return; }
  }
  const changes={
    name,
    designation:($('#atDesignationOther')?.value||'').trim()||$('#atDesignation')?.value||t.designation,
    departmentId:$('#atDept')?.value||t.departmentId,
    status:$('#atStatus')?.value||''
  };
  try{
    if(!email){
      // Clearing the box makes the teacher “No email yet” again.
      await adminPersistTeacherEmail(t, '', 'clearMissing', changes);
    }else if(email===adminTeacherEmail(t) && !adminTeacherEmails[id]){
      // Unchanged listed email: keep it as the public listed email.
      await adminWriteOverride(t, {...changes, officialEmail:email});
    }else{
      await adminPersistTeacherEmail(t, email, 'set', changes);
    }
    // v3.10: Status dropdown and Suspend button stay in sync.
    await adminSyncTeacherSuspensionDoc(t, changes.status);
    await adminAfterWrite(changes.status==='Suspended'
      ? 'Teacher information saved. This teacher is now suspended.'
      : 'Teacher information saved. Visitors see it now.');
  }catch(error){ toast('Could not save teacher: '+authErrorMessage(error)); }
};
window.adminToggleHideTeacher=async function(id){
  const t=teacherById(id); if(!t) return;
  const hide=!t.hidden;
  if(hide && !confirm('Hide '+t.name+' from the whole website? Visitors will not see this teacher and students cannot rate them, until you unhide them.')) return;
  try{
    await adminWriteOverride(t,{hidden:hide});
    await adminAfterWrite(hide?'Teacher hidden from visitors.':'Teacher is visible again.');
  }catch(error){ toast('Could not change visibility: '+authErrorMessage(error)); }
};
window.adminResetTeacher=async function(id){
  const t=teacherById(id);
  if(!confirm('Remove all admin changes for this teacher and show the original BRUR information again? This also removes any email you added for them.')) return;
  try{
    const oldAdminEmail=normalizeTeacherEmail(adminTeacherEmails[id]||'');
    await window.brurFirestoreApi.adminDeleteDocument('teacher-overrides', id);
    try{ await window.brurFirestoreApi.adminDeleteDocument('teacher-emails', id); }catch(e){}
    if(oldAdminEmail){
      try{ await window.brurFirestoreApi.adminDeleteDocument('teacher-email-index', await sha256Hex(oldAdminEmail)); }catch(e){}
    }
    try{ await window.brurFirestoreApi.adminDeleteDocument('teacher-suspensions', id); }catch(e){}
    delete adminTeacherSuspensions[id];
    delete adminTeacherEmails[id];
    delete teacherOverrides[id];
    await adminAfterWrite('Teacher reset to the original BRUR information.');
  }catch(error){ toast('Could not reset teacher: '+authErrorMessage(error)); }
};
window.adminDeleteCustomTeacher=async function(id){
  const t=teacherById(id);
  const ratingCount=(adminData?.ratings||[]).filter(r=>r.teacherId===id).length;
  if(!confirm('Delete the added teacher '+(t?.name||id)+' permanently? '
    +(ratingCount
      ? 'This teacher already has '+ratingCount+' rating'+(ratingCount===1?'':'s')+'. The ratings stay in the database but will no longer show anywhere, and Top 10 / dashboards will simply ignore them. '
      : '')
    +'To keep the teacher but hide them, use Hide instead.')) return;
  try{
    const oldAdminEmail=normalizeTeacherEmail(adminTeacherEmails[id]||'');
    await window.brurFirestoreApi.adminDeleteDocument('teacher-overrides', id);
    try{ await window.brurFirestoreApi.adminDeleteDocument('teacher-emails', id); }catch(e){}
    if(oldAdminEmail){
      try{ await window.brurFirestoreApi.adminDeleteDocument('teacher-email-index', await sha256Hex(oldAdminEmail)); }catch(e){}
    }
    try{ await window.brurFirestoreApi.deleteTeacherPhoto(id); delete teacherPhotos[id]; }catch(e){}
    try{ await window.brurFirestoreApi.adminDeleteDocument('teacher-suspensions', id); }catch(e){}
    delete adminTeacherSuspensions[id];
    delete adminTeacherEmails[id];
    delete teacherOverrides[id];
    adminTeacherSel=null;
    await adminAfterWrite('Added teacher deleted.');
  }catch(error){ toast('Could not delete teacher: '+authErrorMessage(error)); }
};
window.adminAddTeacher=async function(){
  const name=($('#anName')?.value||'').trim();
  const departmentId=$('#anDept')?.value||'';
  const email=normalizeTeacherEmail($('#anEmail')?.value);
  const designation=($('#anDesignationOther')?.value||'').trim()||$('#anDesignation')?.value||'Lecturer';
  const photoFile=$('#anPhoto')?.files?.[0]||null;
  if(!name){ toast('Please enter the teacher name.'); return; }
  if(!departmentId){ toast('Please select the department.'); return; }
  if(email){
    const problem=adminCheckTeacherEmail(email, null);
    if(problem){ toast(problem); return; }
  }
  const id='custom-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  const now=Date.now();
  const newStatus=$('#anStatus')?.value||'';
  try{
    // Compress the photo BEFORE creating anything, so a bad photo
    // cannot leave a half-added teacher behind.
    const photoDataUrl=photoFile ? await compressImageFile(photoFile) : null;
    await window.brurFirestoreApi.adminSetDocument('teacher-overrides', id, {
      teacherId:id, name, designation, departmentId,
      status:newStatus,
      suspended:newStatus==='Suspended',
      suspendedAt:newStatus==='Suspended'?now:0,
      officialEmail:'', hideDefaultPhoto:false,
      hidden:false, isCustom:true,
      profileUrl:'https://brur.ac.bd/',
      createdAt:now, updatedAt:now
    });
    teacherOverrides[id]={id, teacherId:id, name, designation, departmentId,
      status:newStatus, suspended:newStatus==='Suspended',
      suspendedAt:newStatus==='Suspended'?now:0, officialEmail:'', hideDefaultPhoto:false, hidden:false,
      isCustom:true, profileUrl:'https://brur.ac.bd/', createdAt:now, updatedAt:now};
    if(newStatus==='Suspended'){
      try{
        await window.brurFirestoreApi.adminSetDocument('teacher-suspensions', id, {teacherId:id, reason:'', createdAt:now, updatedAt:now});
        adminTeacherSuspensions[id]={id, teacherId:id, reason:'', updatedAt:now};
      }catch(e){ /* public status still suspends */ }
    }
    if(email){
      await window.brurFirestoreApi.adminSetDocument('teacher-emails', id, {
        teacherId:id, email, createdAt:now, updatedAt:now
      });
      await window.brurFirestoreApi.adminSetDocument('teacher-email-index', await sha256Hex(email), {
        teacherId:id, updatedAt:now
      });
      adminTeacherEmails[id]=email;
    }
    if(photoDataUrl){
      await window.brurFirestoreApi.saveTeacherPhoto(id, photoDataUrl);
      teacherPhotos[id]=photoDataUrl;
      invalidatePublicCache('teacherPhotos');
    }
    adminTeacherSel=id;
    const dept=deptById(departmentId);
    await adminAfterWrite('New teacher added. Visitors can see them now.');
    openModal(`<h2>✅ New teacher added</h2>
    <p><strong>${esc(name)}</strong> (${esc(designation)}, ${esc(dept?.name||'')}) now appears on Home, Departments, All Teachers and search${newStatus==='Suspended' ? ', with a Suspended badge — students cannot rate them until you unsuspend them' : ', and current students of that department can rate them'}.</p>
    ${email
      ? `<p class="small">They can sign in as a teacher with this email: <strong>${esc(email)}</strong></p>`
      : '<p class="small">No email was added yet, so they cannot sign in. Add it any time from <strong>Teachers → Missing email → Add email</strong>.</p>'}
    <div style="margin-top:14px"><button class="btn block" onclick="document.getElementById('genericModal').hidden=true">Got it</button></div>`);
  }catch(error){ toast(error?.message && !error?.code ? error.message : 'Could not add teacher: '+authErrorMessage(error)); }
};
window.adminTeacherPhotoChange=async function(input, id){
  const f=input.files?.[0]; if(!f) return;
  try{
    const photo=await compressImageFile(f);
    await window.brurFirestoreApi.saveTeacherPhoto(id, photo);
    teacherPhotos[id]=photo;
    invalidatePublicCache('teacherPhotos');
    await adminAfterWrite('Teacher photo updated for everyone.');
  }catch(error){ toast(error?.message && !error?.code ? error.message : 'Could not update photo: '+authErrorMessage(error)); }
  input.value='';
};
window.adminRemoveTeacherPhoto=async function(id){
  const t=teacherById(id);
  if(!confirm(t?.defaultPhoto&&!t?.hideDefaultPhoto
    ? 'Remove this changed teacher photo? Their default photo from the BRUR website will show again.'
    : 'Remove this teacher photo? Their card will show initials again.')) return;
  try{
    await window.brurFirestoreApi.deleteTeacherPhoto(id);
    delete teacherPhotos[id];
    invalidatePublicCache('teacherPhotos');
    await adminAfterWrite(t?.defaultPhoto&&!t?.hideDefaultPhoto?'Changed photo removed. The default BRUR photo is showing again.':'Teacher photo removed. Initials are showing.');
  }catch(error){ toast('Could not remove photo: '+authErrorMessage(error)); }
};
window.adminResetTeacherPhoto=async function(id){
  const t=teacherById(id); if(!t) return;
  if(!confirm('Reset '+t.name+' to the default photo? The changed photo will be removed'+(t.defaultPhoto&&!t.hideDefaultPhoto?' and the BRUR website photo will show again.':' and initials will show.'))) return;
  try{
    await window.brurFirestoreApi.deleteTeacherPhoto(id);
    delete teacherPhotos[id];
    invalidatePublicCache('teacherPhotos');
    await adminAfterWrite(t.defaultPhoto&&!t.hideDefaultPhoto?'Reset done. The default BRUR photo is showing again.':'Reset done. Initials are showing.');
  }catch(error){ toast('Could not reset photo: '+authErrorMessage(error)); }
};
window.adminToggleHideDefaultPhoto=async function(id){
  const t=teacherById(id); if(!t || !t.defaultPhoto) return;
  const hide=!t.hideDefaultPhoto;
  if(hide && !confirm('Hide the default BRUR photo for '+t.name+'? Visitors will see initials instead, unless a changed photo is added. Use this if the teacher objects to the BRUR photo.')) return;
  try{
    await adminWriteOverride(t,{hideDefaultPhoto:hide});
    invalidatePublicCache('teacherOverrides');
    await adminAfterWrite(hide?'Default BRUR photo hidden. Initials are showing for this teacher.':'Default BRUR photo is showing again.');
  }catch(error){ toast('Could not change default photo visibility: '+authErrorMessage(error)); }
};

/* ----- Suspend / unsuspend (v3.10) ----- */
// Students: the flag + reason live on profiles/{uid} (only the student
// and admin can read a profile; the student can only ever change their
// photo, so they cannot unsuspend themselves — firestore.rules).
// Teachers: the public override carries only status='Suspended' +
// suspended flag; the REASON is private in
// 'teacher-suspensions/{teacherId}' (admin, or the owning claimed
// teacher, may read it — never visitors).
window.adminSuspendStudent=function(uid){
  const p=(adminData?.profiles||[]).find(x=>x.id===uid && x.role==='student');
  if(!p){ toast('Student not found. Refresh the admin panel.'); return; }
  if((p.email||'').toLowerCase()===ADMIN_EMAIL){ toast('The admin account cannot be suspended.'); return; }
  const given=(adminData.ratings||[]).filter(r=>r.studentUid===uid).length;
  openModal(`<h2>⛔ Suspend student</h2>
  <p class="muted"><strong>${esc(p.fullName||'')}</strong> · ${esc(p.email||'')} · ${esc(deptById(p.departmentId)?.name||'')} · ${esc(p.batch||'')}</p>
  <p class="small">This student will be signed out, cannot sign in or open their dashboard, and cannot rate or update ratings while suspended. Their existing ratings stay unless you tick the box below. You can unsuspend them any time.</p>
  <label>Reason (optional, shown to the student)</label>
  <textarea id="suspendReason" maxlength="500" placeholder="e.g. Abusive feedback reported by a teacher"></textarea>
  <label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px"><input type="checkbox" id="suspendDeleteRatings" style="margin-top:3px"> <span>Also delete all ratings given by this student (${given} rating${given===1?'':'s'}). Teacher averages will change. This cannot be undone.</span></label>
  <div style="margin-top:14px;display:grid;gap:10px">
    <button class="btn danger block" onclick="adminConfirmSuspendStudent(${jsArg(uid)})">⛔ Suspend this student</button>
    <button class="btn block soft" onclick="document.getElementById('genericModal').hidden=true">Cancel</button>
  </div>`);
};
window.adminConfirmSuspendStudent=async function(uid){
  const p=(adminData?.profiles||[]).find(x=>x.id===uid && x.role==='student');
  if(!p){ toast('Student not found. Refresh the admin panel.'); return; }
  if((p.email||'').toLowerCase()===ADMIN_EMAIL){ toast('The admin account cannot be suspended.'); return; }
  const reason=($('#suspendReason')?.value||'').trim().slice(0,500);
  const deleteRatings=$('#suspendDeleteRatings')?.checked===true;
  try{
    const api=window.brurFirestoreApi;
    await api.adminUpdateDocument('profiles', uid, {
      suspended:true, suspendedAt:Date.now(), suspendedReason:reason
    });
    let deleted=0;
    if(deleteRatings){
      for(const r of (adminData.ratings||[]).filter(x=>x.studentUid===uid)){
        await api.adminDeleteDocument('ratings', r.id); deleted++;
      }
      cloudRatings=cloudRatings.filter(r=>r.studentUid!==uid);
      save(LS.ratings, cloudRatings);
      invalidatePublicCache('ratings');
    }
    $('#genericModal').hidden=true;
    await adminAfterWrite('Student suspended.'+(deleted?` ${deleted} rating${deleted===1?'':'s'} deleted.`:' Their existing ratings were kept.'));
  }catch(error){ toast('Could not suspend student: '+authErrorMessage(error)); }
};
window.adminUnsuspendStudent=async function(uid){
  const p=(adminData?.profiles||[]).find(x=>x.id===uid && x.role==='student');
  if(!p){ toast('Student not found. Refresh the admin panel.'); return; }
  if(!confirm('Unsuspend '+(p.fullName||'this student')+'? They will be able to sign in and rate teachers again.')) return;
  try{
    await window.brurFirestoreApi.adminUpdateDocument('profiles', uid, {
      suspended:false, suspendedAt:0, suspendedReason:''
    });
    await adminAfterWrite('Student unsuspended. Access restored.');
  }catch(error){ toast('Could not unsuspend student: '+authErrorMessage(error)); }
};
window.adminSuspendTeacher=function(id){
  const t=teacherById(id); if(!t) return;
  openModal(`<h2>⛔ Suspend teacher</h2>
  <p class="muted"><strong>${esc(t.name)}</strong> · ${esc(t.designation)} · ${esc(t.department)}</p>
  <p class="small">Students will not be able to rate this teacher, they will be excluded from Top 10, Best Teacher and featured teachers, and they cannot claim or sign in while suspended. Their existing ratings are preserved and return when you unsuspend them. The reason is private — only you and this teacher can see it, never visitors.</p>
  <label>Reason (optional, private)</label>
  <textarea id="suspendTeacherReason" maxlength="500" placeholder="e.g. Suspended by the university until further notice"></textarea>
  <div style="margin-top:14px;display:grid;gap:10px">
    <button class="btn danger block" onclick="adminConfirmSuspendTeacher(${jsArg(id)})">⛔ Suspend this teacher</button>
    <button class="btn block soft" onclick="document.getElementById('genericModal').hidden=true">Cancel</button>
  </div>`);
};
window.adminConfirmSuspendTeacher=async function(id){
  const t=teacherById(id); if(!t) return;
  const reason=($('#suspendTeacherReason')?.value||'').trim().slice(0,500);
  const now=Date.now();
  try{
    // Private reason first: if the v3.10 rules are not published yet,
    // this fails before anything public changes.
    await window.brurFirestoreApi.adminSetDocument('teacher-suspensions', id, {
      teacherId:id, reason, createdAt:adminTeacherSuspensions[id]?.createdAt||now, updatedAt:now
    });
    adminTeacherSuspensions[id]={id, teacherId:id, reason, updatedAt:now};
    await adminWriteOverride(t, {status:'Suspended', suspended:true, suspendedAt:now});
    $('#genericModal').hidden=true;
    await adminAfterWrite(t.name+' suspended. Students cannot rate them and they are out of Top 10 / Best Teacher until unsuspended.');
  }catch(error){ toast('Could not suspend teacher: '+authErrorMessage(error)); }
};
window.adminUnsuspendTeacher=async function(id){
  const t=teacherById(id); if(!t) return;
  if(!confirm('Unsuspend '+(t.name||'this teacher')+'? They will be Active again, students can rate them, and their preserved ratings count in Top 10 / Best Teacher again.')) return;
  try{
    try{ await window.brurFirestoreApi.adminDeleteDocument('teacher-suspensions', id); }catch(e){}
    delete adminTeacherSuspensions[id];
    await adminWriteOverride(t, {status:'', suspended:false, suspendedAt:0});
    await adminAfterWrite(t.name+' unsuspended and Active again.');
  }catch(error){ toast('Could not unsuspend teacher: '+authErrorMessage(error)); }
};
// Keep the private suspension doc in sync when the admin changes the
// Status dropdown instead of using the Suspend/Unsuspend buttons.
async function adminSyncTeacherSuspensionDoc(t, newStatus){
  const api=window.brurFirestoreApi;
  if(newStatus==='Suspended'){
    if(!adminTeacherSuspensions[t.id]){
      const now=Date.now();
      try{
        await api.adminSetDocument('teacher-suspensions', t.id, {teacherId:t.id, reason:'', createdAt:now, updatedAt:now});
        adminTeacherSuspensions[t.id]={id:t.id, teacherId:t.id, reason:'', updatedAt:now};
      }catch(e){ /* public status still suspends; reason doc needs v3.10 rules */ }
    }
  }else if(adminTeacherSuspensions[t.id]){
    try{ await api.adminDeleteDocument('teacher-suspensions', t.id); }catch(e){}
    delete adminTeacherSuspensions[t.id];
  }
}

/* ----- Students ----- */
function adminStudentsListHtml(){
  const q=adminSearch.students.trim().toLowerCase();
  const students=(adminData.profiles||[]).filter(p=>p.role==='student')
    .filter(p=>adminStudentFilter!=='suspended' || p.suspended===true)
    .filter(p=>!q||(p.fullName||'').toLowerCase().includes(q)||(p.email||'').toLowerCase().includes(q)||(p.studentId||'').toLowerCase().includes(q)||(deptById(p.departmentId)?.name||'').toLowerCase().includes(q))
    .sort((a,b)=>(a.fullName||'').localeCompare(b.fullName||''));
  const pending=(adminData.studentInfo||[]).filter(x=>x.status==='pending_google')
    .filter(x=>!q||(x.fullName||'').toLowerCase().includes(q)||(x.studentId||'').toLowerCase().includes(q));
  const shownStudents=students.slice(0, adminShowCount.students);
  let html=`<p class="results-meta">${students.length} registered student${students.length===1?'':'s'}${adminStudentFilter==='suspended'?' suspended':''} · showing ${shownStudents.length} of ${students.length}</p>`;
  html+=students.length?shownStudents.map(p=>{
    const given=(adminData.ratings||[]).filter(r=>r.studentUid===p.id).length;
    return `<div class="feedback admin-row"><div class="f-meta">
      <span style="flex:1;min-width:180px"><strong>${esc(p.fullName||'')}</strong>${p.suspended===true?' <span class="badge red">Suspended</span>':''}<br>
      <span class="small muted">${esc(p.email||'')} · ${esc(deptById(p.departmentId)?.name||'')} · ${esc(p.batch||'')} · ID ${esc(p.studentId||'')} · ${given} rating${given===1?'':'s'} given${p.suspended===true && p.suspendedReason?`<br>Reason: ${esc(p.suspendedReason)}`:''}</span></span>
      <span class="admin-row-actions">
        ${p.suspended===true
          ? `<button class="btn soft sm" onclick="adminUnsuspendStudent(${jsArg(p.id)})">✅ Unsuspend</button>`
          : `<button class="btn danger sm" onclick="adminSuspendStudent(${jsArg(p.id)})">⛔ Suspend</button>`}
        <button class="btn soft sm" onclick="adminSelectStudent(${jsArg(p.id)})">Open dashboard</button>
      </span></div></div>`;
  }).join('')+adminShowMoreHtml('students', shownStudents.length, students.length):'<p class="empty-state">No registered students match that filter and search.</p>';
  html+=`<h3 style="margin-top:22px">Pending registrations (${pending.length})</h3>
  <p class="small muted">These students submitted the information form but have not finished Google sign-in yet.</p>`;
  const shownPending=pending.slice(0, adminShowCount.students);
  html+=pending.length?shownPending.map(x=>`<div class="feedback admin-row"><div class="f-meta">
    <span style="flex:1;min-width:180px"><strong>${esc(x.fullName||'')}</strong> <span class="badge gold">Pending Google</span><br>
    <span class="small muted">${esc(deptById(x.departmentId)?.name||'')} · ${esc(x.batch||'')} · ID ${esc(x.studentId||'')} · ${esc(x.year||'')} · ${esc(x.semester||'')} · submitted ${adminFmtDate(x.createdAt)}<br>Not registered yet, so there is no account to suspend — delete the pending registration if it should not continue.</span></span>
    <button class="btn danger sm" onclick="adminDeletePending(${jsArg(x.id)})">🗑️ Delete pending registration</button></div></div>`).join('')
    +adminShowMoreHtml('students', shownPending.length, pending.length)
    :'<p class="empty-state">No pending registrations.</p>';
  return html;
}
window.adminSelectStudent=function(uid){ adminStudentSel=uid; adminTab='students'; render(); };
function adminStudentDetailHtml(p){
  const given=(adminData.ratings||[]).filter(r=>r.studentUid===p.id);
  const devices=(adminData.devices||[]).filter(d=>d.uid===p.id);
  const eligibleBatches=batchOptions().filter(isEligibleBatch);
  return `
  <p><button class="btn soft sm" onclick="adminSelectStudent(null)">← All students</button></p>
  <div class="card admin-card">
    <h2 style="margin-bottom:4px">🎓 ${esc(p.fullName||'')}${p.suspended===true?' <span class="badge red">Suspended</span>':''}</h2>
    <p class="muted">${esc(p.email||'')} · ${esc(deptById(p.departmentId)?.name||'')} · ${esc(p.batch||'')}</p>
    ${p.suspended===true?`<p class="notice red small">⛔ <strong>This student is suspended</strong>${p.suspendedAt?` since ${adminFmtDate(p.suspendedAt)}`:''}. They cannot sign in, open their dashboard, or rate teachers.${p.suspendedReason?`<br>Reason (shown to the student): ${esc(p.suspendedReason)}`:''}</p>`:''}
    <div class="admin-actions">
      ${p.suspended===true
        ? `<button class="btn soft" onclick="adminUnsuspendStudent(${jsArg(p.id)})">✅ Unsuspend student</button>`
        : `<button class="btn danger" onclick="adminSuspendStudent(${jsArg(p.id)})">⛔ Suspend student</button>`}
    </div>
    <dl class="kv">
      <dt>Student ID</dt><dd>${esc(p.studentId||'—')}</dd>
      <dt>Year / Semester</dt><dd>${esc(p.year||'')} · ${esc(p.semester||'')}</dd>
      <dt>University Batch</dt><dd>${esc(p.batch||'—')}</dd>
      <dt>Registered</dt><dd>${adminFmtDate(p.createdAt)}</dd>
      <dt>Device</dt><dd>${devices.length?devices.map(d=>'claimed device '+esc(String(d.id).slice(0,12))+'… since '+adminFmtDate(d.createdAt)).join('<br>'):'no device claimed (exempt email, admin device, or not signed in since the device lock)'}</dd>
      <dt>Ratings given</dt><dd>${given.length}</dd>
    </dl>
  </div>
  <div class="card admin-card">
    <h3>✏️ Edit student information</h3>
    <label>Full name *</label><input id="asName" value="${esc(p.fullName||'')}" maxlength="120">
    <label>Department *</label><select id="asDept">${DEPARTMENTS.map(d=>`<option value="${esc(d.id)}" ${d.id===p.departmentId?'selected':''}>${esc(d.name)} — ${esc(d.faculty)}</option>`).join('')}</select>
    <label>Student ID *</label><input id="asStudentId" value="${esc(p.studentId||'')}" maxlength="40">
    <label>Current Year *</label><select id="asYear">${['1st Year','2nd Year','3rd Year','4th Year'].map(y=>`<option ${y===p.year?'selected':''}>${y}</option>`).join('')}</select>
    <label>Current Semester *</label><select id="asSemester">${['1st Semester','2nd Semester'].map(x=>`<option ${x===p.semester?'selected':''}>${x}</option>`).join('')}</select>
    <label>University Batch *</label><select id="asBatch">${eligibleBatches.map(b=>`<option ${b===p.batch?'selected':''}>${b}</option>`).join('')}</select>
    <p class="small muted">Batch must stay in the eligible range (${eligibleBatchRange.min}th–${eligibleBatchRange.max}th in Site Settings; Firebase rules currently enforce 12th–18th), because only current students may rate. Changing the department changes which teachers this student can rate.</p>
    <div class="admin-actions">
      <button class="btn" onclick="adminSaveStudent(${jsArg(p.id)})">💾 Save student information</button>
      <button class="btn danger" onclick="adminDeleteStudent(${jsArg(p.id)})">🗑️ Delete this student's account data</button>
    </div>
    <p class="notice red small">Deleting removes this student's BRUR-TAS profile, all ratings they gave, their device claim and their registration information, permanently. It cannot delete their Google account itself — only Google can do that.</p>
  </div>
  <section class="section">
    <h2>All ratings given by ${esc(p.fullName||'this student')} (${given.length})</h2>
    ${given.length?given.map(r=>adminRatingCard(r)).join(''):'<p class="empty-state">This student has not rated anyone yet.</p>'}
  </section>`;
}
function adminStudentsHtml(){
  if(adminStudentSel){
    const p=(adminData.profiles||[]).find(x=>x.id===adminStudentSel && x.role==='student');
    if(p) return adminStudentDetailHtml(p);
    adminStudentSel=null;
  }
  const allStudents=(adminData.profiles||[]).filter(p=>p.role==='student');
  const suspendedCount=allStudents.filter(p=>p.suspended===true).length;
  const chip=(id,label)=>`<button type="button" class="admin-chip ${adminStudentFilter===id?'active':''}" aria-pressed="${adminStudentFilter===id}" onclick="adminSetStudentFilter(${jsArg(id)})">${label}</button>`;
  return `
  <div class="admin-chips" role="group" aria-label="Filter students">
    ${chip('all',`All students (${allStudents.length})`)}
    ${chip('suspended',`⛔ Suspended (${suspendedCount})`)}
  </div>
  <div class="toolbar directory-toolbar">
    <input aria-label="Search students (admin)" placeholder="Search student name, email, ID or department…" value="${esc(adminSearch.students)}" oninput="adminSearchChanged('students',this.value)">
  </div>
  <div id="adminStudentsList">${adminStudentsListHtml()}</div>`;
}
window.adminSaveStudent=async function(uid){
  const name=($('#asName')?.value||'').trim();
  const studentId=($('#asStudentId')?.value||'').trim();
  if(!name||!studentId){ toast('Name and Student ID cannot be empty.'); return; }
  const changes={
    fullName:name,
    departmentId:$('#asDept')?.value,
    studentId,
    year:$('#asYear')?.value,
    semester:$('#asSemester')?.value,
    batch:$('#asBatch')?.value
  };
  if(!isEligibleBatch(changes.batch)){ toast('Batch must be in the eligible range ('+eligibleBatchRange.min+'th to '+eligibleBatchRange.max+'th).'); return; }
  try{
    await window.brurFirestoreApi.adminUpdateDocument('profiles', uid, changes);
    const info=(adminData.studentInfo||[]).find(x=>x.id===uid);
    if(info) await window.brurFirestoreApi.adminUpdateDocument('students info', uid, {...changes, updatedAt:Date.now()});
    await adminAfterWrite('Student information saved.');
  }catch(error){ toast('Could not save student: '+authErrorMessage(error)); }
};
window.adminDeletePending=async function(uid){
  if(!confirm('Delete this pending registration? The student will need to submit the information form again.')) return;
  try{
    await window.brurFirestoreApi.adminDeleteDocument('students info', uid);
    await adminAfterWrite('Pending registration deleted.');
  }catch(error){ toast('Could not delete pending registration: '+authErrorMessage(error)); }
};
window.adminDeleteStudent=async function(uid){
  const p=(adminData.profiles||[]).find(x=>x.id===uid);
  if(!confirm('Delete ALL BRUR-TAS data for '+(p?.fullName||'this student')+'?\n\nThis permanently deletes their profile, every rating they gave, their device claim and their registration information. Teacher averages will change. This cannot be undone, and it cannot delete their Google account itself.')) return;
  if(!confirm('Are you completely sure? Tap OK only if you really want to delete this student account data.')) return;
  try{
    const api=window.brurFirestoreApi;
    for(const r of (adminData.ratings||[]).filter(x=>x.studentUid===uid)){
      await api.adminDeleteDocument('ratings', r.id);
    }
    for(const d of (adminData.devices||[]).filter(x=>x.uid===uid)){
      await api.adminDeleteDocument('devices', d.id);
    }
    if((adminData.studentInfo||[]).some(x=>x.id===uid)){
      await api.adminDeleteDocument('students info', uid);
    }
    await api.adminDeleteDocument('profiles', uid);
    adminStudentSel=null;
    await adminAfterWrite('Student account data deleted.');
  }catch(error){ toast('Could not delete student data: '+authErrorMessage(error)); }
};

/* ----- Ratings ----- */
function adminRatingsListHtml(){
  const q=adminSearch.ratings.trim().toLowerCase();
  const list=(adminData.ratings||[]).filter(r=>{
    if(adminRatingDept && r.departmentId!==adminRatingDept) return false;
    if(adminRatingScore && String(r.score)!==adminRatingScore) return false;
    if(!q) return true;
    const t=teacherById(r.teacherId);
    const hay=[t?.name||'', t?.department||'', adminStudentLabel(r), r.positive||'', r.negative||'', r.improvement||''].join(' ').toLowerCase();
    return hay.includes(q);
  });
  if(!list.length) return '<p class="empty-state">No ratings match those filters.</p>';
  const shown=list.slice(0, adminShowCount.ratings);
  return `<p class="results-meta">${list.length} rating${list.length===1?'':'s'} · showing ${shown.length} of ${list.length}</p>`+shown.map(r=>adminRatingCard(r)).join('')+adminShowMoreHtml('ratings', shown.length, list.length);
}
function adminRatingsHtml(){
  return `
  <div class="toolbar directory-toolbar">
    <input aria-label="Search ratings (admin)" placeholder="Search teacher, student or feedback text…" value="${esc(adminSearch.ratings)}" oninput="adminSearchChanged('ratings',this.value)">
    <select id="adminRatingDept" aria-label="Filter ratings by department" onchange="adminRatingFilterChanged()">
      <option value="">All departments</option>
      ${DEPARTMENTS.map(d=>`<option value="${esc(d.id)}" ${d.id===adminRatingDept?'selected':''}>${esc(d.name)}</option>`).join('')}
    </select>
    <select id="adminRatingScore" aria-label="Filter ratings by score" onchange="adminRatingFilterChanged()">
      <option value="">All scores</option>
      ${[1,2,3,4,5,6,7,8,9,10].map(n=>`<option ${String(n)===adminRatingScore?'selected':''}>${n}</option>`).join('')}
    </select>
  </div>
  <div id="adminRatingsList">${adminRatingsListHtml()}</div>`;
}

/* ----- Devices ----- */
function adminDevicesHtml(){
  const devices=[...(adminData.devices||[])].sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
  const shown=devices.slice(0, adminShowCount.devices);
  return `
  <p class="muted">One account per device. If two real students share one phone or computer and the second student is blocked, free that device here — no Firebase console needed. Device names are scrambled hashes for privacy; the account that claimed each device is shown.</p>
  <p class="results-meta">${devices.length} device${devices.length===1?'':'s'} · showing ${shown.length} of ${devices.length}</p>
  <div id="adminDevicesList">
  ${devices.length?shown.map(d=>{
    const p=adminProfilesByUid()[d.uid];
    return `<div class="feedback admin-row"><div class="f-meta">
      <span style="flex:1;min-width:180px"><strong>📱 Device ${esc(String(d.id).slice(0,12))}…</strong><br>
      <span class="small muted">${p?esc(p.fullName||'')+' · '+esc(p.email||''):esc(d.uid)} · ${esc(d.role||'')} · claimed ${adminFmtDate(d.createdAt)} · last sign-in ${adminFmtDate(d.updatedAt)}</span></span>
      <button class="btn danger sm" onclick="adminFreeDevice(${jsArg(d.id)})">🔓 Free this device</button></div></div>`;
  }).join('')+adminShowMoreHtml('devices', shown.length, devices.length):'<p class="empty-state">No devices claimed yet.</p>'}
  </div>`;
}
window.adminFreeDevice=async function(hash){
  if(!confirm('Free this device? The next account that signs in on it will claim it. Use this when a shared-device student is blocked.')) return;
  try{
    await window.brurFirestoreApi.adminDeleteDocument('devices', hash);
    await adminAfterWrite('Device freed. The next sign-in there will claim it.');
  }catch(error){ toast('Could not free device: '+authErrorMessage(error)); }
};

/* ----- Site Settings ----- */
function adminSettingsHtml(){
  const s=siteSettings;
  return `
  <div class="card admin-card">
    <h3>⚙️ Live site information</h3>
    <p class="small muted">Save here and visitors see the change on their next page load — no need to upload the website again. Leave the announcement empty to show the normal evaluation-period bar.</p>
    <label>Announcement bar text</label>
    <input id="setAnnouncement" value="${esc(s.announcement||'')}" placeholder="e.g. Rating for 2026 is now open for all departments!" maxlength="300">
    <label>Home hero headline *</label>
    <input id="setHeroHeadline" value="${esc(s.heroHeadline)}" maxlength="200">
    <label>Home hero subtitle *</label>
    <textarea id="setHeroSubtitle" maxlength="400">${esc(s.heroSubtitle)}</textarea>
    <label>Student Guidelines (one rule per line)</label>
    <textarea id="setGuideStudent" rows="9">${esc(s.guidelinesStudent.join('\n'))}</textarea>
    <label>Teacher Guidelines (one rule per line)</label>
    <textarea id="setGuideTeacher" rows="8">${esc(s.guidelinesTeacher.join('\n'))}</textarea>
    <label>General Guidelines (one rule per line)</label>
    <textarea id="setGuideGeneral" rows="6">${esc(s.guidelinesGeneral.join('\n'))}</textarea>
    <h3 style="margin-top:20px">🎓 Eligible student batches</h3>
    <p class="small muted">Only students in this University Batch range can register and rate. Default is <strong>12th–18th Batch</strong>. Changing this affects who can register — for example, next year you may move it to 13th–19th.</p>
    <label>First eligible batch (number)</label>
    <input id="setBatchMin" type="number" min="1" max="30" step="1" value="${esc(s.eligibleBatchMin??12)}">
    <label>Last eligible batch (number)</label>
    <input id="setBatchMax" type="number" min="1" max="30" step="1" value="${esc(s.eligibleBatchMax??18)}">
    <p class="notice amber small">⚠️ <strong>Rules warning:</strong> Firebase security rules currently enforce <strong>12th–18th Batch</strong>. If you save a different range here, the website form will use the new range, but registrations outside 12th–18th will still be <strong>rejected by Firebase</strong> until the <code>firestore.rules</code> batch list is updated and re-published. Keep 12–18 unless you are also updating the rules.</p>
    <div class="admin-actions">
      <button class="btn" onclick="adminSaveSettings()">💾 Save site settings</button>
      <button class="btn ghost" onclick="adminResetSettings()">↩️ Reset to original text</button>
    </div>
  </div>`;
}
function adminLines(id){
  return ($('#'+id)?.value||'').split('\n').map(x=>x.trim()).filter(Boolean).slice(0,30);
}
window.adminSaveSettings=async function(){
  const heroHeadline=($('#setHeroHeadline')?.value||'').trim();
  const heroSubtitle=($('#setHeroSubtitle')?.value||'').trim();
  if(!heroHeadline||!heroSubtitle){ toast('Hero headline and subtitle cannot be empty.'); return; }
  const eligibleBatchMin=parseInt($('#setBatchMin')?.value,10);
  const eligibleBatchMax=parseInt($('#setBatchMax')?.value,10);
  if(!Number.isInteger(eligibleBatchMin)||!Number.isInteger(eligibleBatchMax)
    ||eligibleBatchMin<1||eligibleBatchMax>30||eligibleBatchMin>eligibleBatchMax){
    toast('Eligible batches must be numbers from 1 to 30, and the first must not be after the last.'); return;
  }
  if((eligibleBatchMin!==12||eligibleBatchMax!==18)
    && !confirm('You are changing the eligible batch range to '+eligibleBatchMin+'th–'+eligibleBatchMax+'th.\n\nFirebase rules still enforce 12th–18th, so registrations outside 12th–18th will be rejected by Firebase until firestore.rules is updated and re-published.\n\nSave anyway?')){
    return;
  }
  const guidelinesStudent=adminLines('setGuideStudent');
  const guidelinesTeacher=adminLines('setGuideTeacher');
  const guidelinesGeneral=adminLines('setGuideGeneral');
  if(!guidelinesStudent.length||!guidelinesTeacher.length||!guidelinesGeneral.length){
    toast('Each guideline list needs at least one rule.'); return;
  }
  try{
    await window.brurFirestoreApi.adminSetDocument('site-settings', 'public', {
      announcement:($('#setAnnouncement')?.value||'').trim().slice(0,300),
      heroHeadline:heroHeadline.slice(0,200),
      heroSubtitle:heroSubtitle.slice(0,400),
      guidelinesStudent, guidelinesTeacher, guidelinesGeneral,
      eligibleBatchMin, eligibleBatchMax,
      updatedAt:Date.now()
    });
    await adminAfterWrite('Site settings saved. Visitors see them on next load.');
  }catch(error){ toast('Could not save site settings: '+authErrorMessage(error)); }
};
window.adminResetSettings=async function(){
  if(!confirm('Reset announcement, hero text, guidelines and the eligible batch range (back to 12th–18th) to the original built-in values?')) return;
  try{
    await window.brurFirestoreApi.adminDeleteDocument('site-settings', 'public');
    siteSettings={...DEFAULT_SITE_SETTINGS};
    applySiteSettings();
    await adminAfterWrite('Site settings reset to the original text.');
  }catch(error){ toast('Could not reset site settings: '+authErrorMessage(error)); }
};

/* ----- Admin page shell + gating ----- */
function viewAdmin(){
  if(!isAdminSignedIn()){
    return `<section class="section page-section">
      <header class="page-intro page-reveal"><div><span class="page-kicker">Developer only</span><h1>Admin Panel</h1>
      <p>One more step: prove you are the admin with Google.</p></div></header>
      <div class="card admin-card">
        ${adminDenied?`<p class="notice red" role="alert">${esc(adminDenied)}</p>`:''}
        <p>Admin data is protected by Firebase itself. Sign in with Google using <strong>${esc(ADMIN_EMAIL)}</strong> — only that account can see or change admin information. Any other Google account will be denied and will see no admin data.</p>
        <p class="notice amber">⚠️ Signing in as admin will switch the current signed-in account on this browser to the admin Google account. If you are testing a student or teacher account here, you will need to sign back in to it afterwards.</p>
        <button class="btn block google-signin-btn" onclick="adminGoogleSignIn()">${googleLogo()}<span>Sign in as Admin with Google</span></button>
        <p class="small muted" style="margin-top:10px">This device is ${isAdminDevice()?'already marked as the admin device (multiple accounts allowed)':'not yet marked as the admin device'}.</p>
      </div>
    </section>`;
  }
  let body='';
  if(adminLoadError){
    body=`<div class="card admin-card"><p class="notice red" role="alert">${esc(adminLoadError)}</p>
    <button class="btn" onclick="adminRefresh()">Try again</button></div>`;
  }else if(!adminData){
    body=`<div class="card admin-card"><p class="notice blue" role="status">Loading admin data from Firestore…</p></div>`;
    if(!adminLoading) setTimeout(loadAdminData, 0);
  }else if(adminTab==='teachers') body=adminTeachersHtml();
  else if(adminTab==='students') body=adminStudentsHtml();
  else if(adminTab==='ratings') body=adminRatingsHtml();
  else if(adminTab==='devices') body=adminDevicesHtml();
  else if(adminTab==='settings') body=adminSettingsHtml();
  else body=adminOverviewHtml();
  return `<section class="section page-section admin-panel">
    <header class="page-intro page-reveal">
      <div><span class="page-kicker">Developer Admin · ${esc(ADMIN_EMAIL)}</span><h1>🛡️ Admin Panel</h1>
      <p>See every teacher dashboard and feedback, every student dashboard and feedback, and change any information on the website.</p></div>
      <div class="page-count"><strong>${visibleTeachers().length}</strong><span>teachers visible</span></div>
    </header>
    <div class="admin-actions" style="margin-bottom:12px">
      <button class="btn soft sm" onclick="adminRefresh()">🔄 Refresh</button>
      <a class="btn ghost sm" href="#/home">Back to site</a>
      <button class="btn danger sm" onclick="adminSignOut()">Sign out admin</button>
    </div>
    ${adminTabsHtml()}
    ${body}
  </section>`;
}
function bindAdmin(){
  if(isAdminSignedIn() && !adminData && !adminLoading && !adminLoadError) loadAdminData();
}

window.resetDemo=function(){ if(!confirm('Clear the local cache on this device? Firestore ratings are NOT deleted.')) return; [LS.users,LS.session,LS.ratings,LS.claims,LS.flags].forEach(k=>localStorage.removeItem(k)); invalidatePublicCache(); cloudRatings=[]; ratingsLoaded=false; toast('Local cache cleared.'); location.hash='#/home'; render(); };
window.unflag=function(id){ save(LS.flags, load(LS.flags,[]).filter(x=>x!==id)); render(); };
window.exportData=function(){
  const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(), profiles:adminData?.profiles||getUsers(), studentInfo:adminData?.studentInfo||[], ratings:adminData?.ratings||getRatings(), devices:adminData?.devices||[], teacherOverrides, adminTeacherEmails, teacherSuspensions:adminTeacherSuspensions, siteSettings, claims:getClaims()}, null, 2)], {type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='brur-tas-export.json'; a.click();
};
