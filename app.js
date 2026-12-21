/* ============================================================================
   For Naina / Meet — Main Application Logic
   (8 Letters + Side A Spotify Popup + Candlelight Theme + Reaction Stamps
    + Date Vibe + Secret Nickname + Saved Question + Hidden Torn-Paper Note)
   Sends replies via whichever channels are set in config.js:
   - ntfy.sh (instant phone notification + live reply.html feed)
   - Formspree (permanent email backup)
   - Firebase Firestore (optional permanent real-time cloud DB)
   - Always saves a local test copy in localStorage as a fallback for testing
   ============================================================================ */
(function () {
  const CFG = window.SITE_CONFIG || {};
  const audio = window.romanticAudio;
  const LOCAL_KEY = 'for_naina_local_replies';
  const THEME_KEY = 'for_naina_theme';

  /* ------------------------------------------------------------------------
     0. EDIT YOUR SIDE A SPOTIFY TRACK(S) HERE
     Paste any normal Spotify Share link (track, playlist, or album).
     ------------------------------------------------------------------------ */
 const SIDE_A_SONGS = [
    {
      title: 'Tum ho',
      artist: 'Mohit chauhan, Suzanne',
      note: 'Soft, honest, and impossible to skip.',
      spotifyUrl: 'https://open.spotify.com/track/7uNnlVit5qDvfOje0pqICF',
    },
    {
      title: 'Tum se hi',
      artist: 'Pritam, Mohit chauhan, Irshad kamil',
      note: 'The one for walking back late in the evening.',
      spotifyUrl: 'https://open.spotify.com/track/7eQl3Yqv35ioqUfveKHitE?si=c97be7093421443c',
    },
    {
      title: 'Kabhi kabhi aditi',
      artist: 'Rashid ali',
      note: 'Just feels like you.',
      spotifyUrl: 'https://open.spotify.com/track/3APdIdF8H0jsxSuGOqXedS?si=6dd6845d1910469e',
    },
  ];

  /* ------------------------------------------------------------------------
     0b. EDIT YOUR SECRET EASTER EGG NOTE HERE
     Unlocked by triple-tapping the little wine heart in the hero section.
     ------------------------------------------------------------------------ */
  const SECRET_NOTE = {
    label: 'margin note · you found it',
    lines: [
      'Okay, you actually found the secret note.',
      'Full honesty — I rewrote, checked, and tested every single page here way too many times.',
      'Even before you answer anything, putting all of this together was already my favourite thing I did before the year ended.',
    ],
    signoff: '— still glad I hit send, aryan',
  };

  const VIBE_PAIRINGS = [
    { key: 'drink', label: 'First sip', a: 'Chai', b: 'Cold coffee' },
    { key: 'spot', label: 'Setting', a: 'Slow walk', b: 'Corner booth' },
    { key: 'soundtrack', label: 'Soundtrack', a: 'Old Bollywood', b: 'Soft indie' },
    { key: 'sky', label: 'Best hour', a: 'Golden sunset', b: 'Evening lights' },
    { key: 'bite', label: 'Craving', a: 'Sweet', b: 'Spicy' },
  ];

  const LETTER_STAMPS = [
    {
      label: 'Made me smile',
      icon: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`,
    },
    {
      label: 'Noted',
      icon: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`,
    },
    {
      label: 'Saving this',
      icon: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path stroke-linecap="round" stroke-linejoin="round" d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-3.5L5 21V5z"/></svg>`,
    },
  ];

  let secretNoteFound = false;

  function escapeHTML(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getLocalTodayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseSpotifyLink(rawUrl) {
    const url = String(rawUrl || '').trim();
    if (!url) return null;
    const webMatch = url.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|playlist|album)\/([A-Za-z0-9]+)/i);
    if (webMatch) {
      const type = webMatch[1].toLowerCase();
      const id = webMatch[2];
      return {
        type,
        id,
        embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
        openUrl: `https://open.spotify.com/${type}/${id}`,
        height: type === 'track' ? 152 : 352,
      };
    }
    const uriMatch = url.match(/^spotify:(track|playlist|album):([A-Za-z0-9]+)$/i);
    if (uriMatch) {
      const type = uriMatch[1].toLowerCase();
      const id = uriMatch[2];
      return {
        type,
        id,
        embedUrl: `https://open.spotify.com/embed/${type}/${id}?utm_source=generator&theme=0`,
        openUrl: `https://open.spotify.com/${type}/${id}`,
        height: type === 'track' ? 152 : 352,
      };
    }
    return null;
  }

  /* ------------------------------------------------------------------------
     1. Candlelight Evening Theme Toggle
     ------------------------------------------------------------------------ */
  function isCandlelight() {
    return document.body.classList.contains('candlelight');
  }

  function applyTheme(mode, persist = false) {
    const dark = mode === 'candlelight';
    document.body.classList.toggle('candlelight', dark);

    const moon = document.getElementById('themeIconMoon');
    const sun = document.getElementById('themeIconSun');
    const btn = document.getElementById('themeToggleBtn');
    if (moon && sun && btn) {
      moon.classList.toggle('hidden', dark);
      sun.classList.toggle('hidden', !dark);
      btn.setAttribute('aria-label', dark ? 'Switch to Parchment theme' : 'Switch to Candlelight theme');
      btn.title = dark ? 'Parchment daylight theme' : 'Candlelight evening theme';
    }

    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, dark ? 'candlelight' : 'parchment');
      } catch (_) {
        // Storage unavailable — ignore
      }
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch (_) {
      saved = null;
    }
    if (saved === 'candlelight' || saved === 'parchment') {
      applyTheme(saved, false);
      return;
    }
    // Gentle automatic evening switch (6 PM – 5 AM) if no preference saved
    const hour = new Date().getHours();
    applyTheme(hour >= 18 || hour < 5 ? 'candlelight' : 'parchment', false);
  }

  /* ------------------------------------------------------------------------
     2. Toast Helper
     ------------------------------------------------------------------------ */
  let toastTimer = null;
  function showToast(msg, icon = '✨') {
    const wrap = document.getElementById('toast');
    const inner = document.getElementById('toastInner');
    inner.innerHTML = `<span>${escapeHTML(icon)}</span><span>${escapeHTML(msg)}</span>`;
    wrap.classList.remove('opacity-0', 'translate-y-3');
    wrap.classList.add('opacity-100', 'translate-y-0');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      wrap.classList.add('opacity-0', 'translate-y-3');
      wrap.classList.remove('opacity-100', 'translate-y-0');
    }, 3400);
  }

  /* ------------------------------------------------------------------------
     3. Delivery Channels (ntfy.sh + Formspree + optional Firebase)
     ------------------------------------------------------------------------ */
  function saveLocalCopy(record) {
    try {
      const existing = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
      existing.unshift({ ...record, source: 'local_preview' });
      localStorage.setItem(LOCAL_KEY, JSON.stringify(existing));
    } catch (_) {
      // Storage blocked — ignore
    }
  }

  function formatReadableReply(p) {
    if (p.choice === 'yes') {
      const dress = p.customDressCode ? `${p.dressCode} (${p.customDressCode})` : p.dressCode;
      const lines = [
        'Choice: YES',
        `Meeting Spot: ${p.metroStation}`,
        `Date: ${p.date}`,
        `Time: ${p.time}`,
        `Dress Code: ${dress}`,
      ];
      if (p.vibeSummary) lines.push(`Date Vibe: ${p.vibeSummary}`);
      if (p.secretNickname) lines.push(`Nickname For Her: ${p.secretNickname}`);
      if (p.savedQuestion) lines.push(`Question Saved For Me: ${p.savedQuestion}`);
      if (p.reactionsSummary) lines.push(`Letter Stamps: ${p.reactionsSummary}`);
      if (p.secretNoteFound) lines.push('Secret Note Found: Yes');
      lines.push(`Song / Note: ${p.songRequest || '(none)'}`);
      return lines.join('\n');
    }
    const softLines = [
      "Choice: Let's talk more...",
      `Note: ${p.note || '(no optional note left)'}`,
    ];
    if (p.reactionsSummary) softLines.push(`Letter Stamps: ${p.reactionsSummary}`);
    if (p.secretNoteFound) softLines.push('Secret Note Found: Yes');
    return softLines.join('\n');
  }

  async function sendViaNtfy(payload) {
    const topic = (CFG.NTFY_TOPIC || '').trim();
    if (!topic) return { skipped: true };
    const title = payload.choice === 'yes'
      ? 'SHE SAID YES! (For Naina)'
      : 'Soft Reply from Naina';
    const url = `https://ntfy.sh/${encodeURIComponent(topic)}?title=${encodeURIComponent(title)}&priority=4&tags=envelope_with_arrow`;
    const res = await fetch(url, {
      method: 'POST',
      body: formatReadableReply(payload),
    });
    if (!res.ok) throw new Error(`ntfy HTTP ${res.status}`);
    return { ok: true };
  }

  async function sendViaFormspree(payload) {
    const endpoint = (CFG.FORMSPREE_URL || '').trim();
    if (!endpoint) return { skipped: true };
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        subject: payload.choice === 'yes' ? 'SHE SAID YES! — First Date Plan' : "Naina replied: Let's talk more...",
        summary: formatReadableReply(payload),
        ...payload,
      }),
    });
    if (!res.ok) throw new Error(`Formspree HTTP ${res.status}`);
    return { ok: true };
  }

  async function sendViaFirebase(payload) {
    const fb = CFG.FIREBASE_CONFIG;
    if (!fb || !fb.apiKey || !fb.projectId) return { skipped: true };

    const [{ initializeApp, getApps }, { getAuth, signInAnonymously }, { getFirestore, collection, addDoc }] =
      await Promise.all([
        import('https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js'),
        import('https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js'),
      ]);

    const app = getApps().length ? getApps()[0] : initializeApp(fb);
    const auth = getAuth(app);
    if (!auth.currentUser) await signInAnonymously(auth);
    const db = getFirestore(app);
    await addDoc(collection(db, 'date_responses'), {
      ...payload,
      userId: auth.currentUser.uid,
    });
    return { ok: true };
  }

  async function saveResponse(payload) {
    const record = { ...payload, createdAt: new Date().toISOString() };
    saveLocalCopy(record);

    const hasRemote = Boolean(
      (CFG.NTFY_TOPIC || '').trim() ||
      (CFG.FORMSPREE_URL || '').trim() ||
      (CFG.FIREBASE_CONFIG && CFG.FIREBASE_CONFIG.apiKey)
    );

    if (!hasRemote) {
      console.info('No remote channel configured in config.js yet — saved locally for testing.');
      return true;
    }

    const results = await Promise.allSettled([
      sendViaNtfy(record),
      sendViaFormspree(record),
      sendViaFirebase(record),
    ]);

    const succeeded = results.some(r => r.status === 'fulfilled' && r.value && r.value.ok);
    if (!succeeded) {
      console.warn('All configured delivery channels failed:', results);
      throw new Error('Could not send your reply right now. Please check your internet and try again.');
    }
    return true;
  }

  /* ------------------------------------------------------------------------
     4. Ambient Floating Rose Petals & Celebratory Burst
     ------------------------------------------------------------------------ */
  const ambCanvas = document.getElementById('ambientCanvas');
  const ambCtx = ambCanvas.getContext('2d');
  const petals = [];

  function resizeAmb() {
    ambCanvas.width = window.innerWidth;
    ambCanvas.height = window.innerHeight;
  }
  resizeAmb();
  window.addEventListener('resize', resizeAmb);

  for (let i = 0; i < 24; i++) {
    petals.push({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 5 + 3,
      vx: Math.random() * 0.35 - 0.12,
      vy: Math.random() * 0.45 + 0.18,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.015,
      type: i % 3 === 0 ? 'gold' : 'petal',
      alpha: Math.random() * 0.35 + 0.15,
    });
  }

  function loopAmb() {
    const dark = isCandlelight();
    ambCtx.clearRect(0, 0, ambCanvas.width, ambCanvas.height);
    petals.forEach(p => {
      p.x += p.vx + Math.sin(p.angle) * 0.25;
      p.y += p.vy;
      p.angle += p.spin;
      if (p.y > ambCanvas.height + 20) {
        p.y = -20;
        p.x = Math.random() * ambCanvas.width;
      }
      if (p.x > ambCanvas.width + 20) p.x = -20;
      if (p.x < -20) p.x = ambCanvas.width + 20;

      ambCtx.save();
      ambCtx.translate(p.x, p.y);
      ambCtx.rotate(p.angle);
      if (p.type === 'gold') {
        ambCtx.fillStyle = dark
          ? `rgba(232, 188, 112, ${Math.min(0.65, p.alpha * 1.15)})`
          : `rgba(197, 155, 95, ${p.alpha * 0.85})`;
        ambCtx.beginPath();
        ambCtx.arc(0, 0, p.r * 0.6, 0, Math.PI * 2);
        ambCtx.fill();
      } else {
        ambCtx.fillStyle = dark
          ? `rgba(208, 128, 134, ${p.alpha * 0.62})`
          : `rgba(194, 118, 126, ${p.alpha * 0.72})`;
        ambCtx.beginPath();
        ambCtx.ellipse(0, 0, p.r * 1.4, p.r * 0.82, 0, 0, Math.PI * 2);
        ambCtx.fill();
      }
      ambCtx.restore();
    });
    requestAnimationFrame(loopAmb);
  }

  const burstCanvas = document.getElementById('burstCanvas');
  const burstCtx = burstCanvas.getContext('2d');
  let bursts = [];
  function resizeBurst() {
    burstCanvas.width = window.innerWidth;
    burstCanvas.height = window.innerHeight;
  }
  resizeBurst();
  window.addEventListener('resize', resizeBurst);

  function triggerPetalBurst() {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.45;
    for (let i = 0; i < 65; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = Math.random() * 6.5 + 2.2;
      bursts.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 2.5,
        r: Math.random() * 6 + 3,
        color: i % 3 === 0 ? '#E2BA78' : i % 2 === 0 ? '#C2767E' : '#F4E1E1',
        life: 1,
        rot: Math.random() * 6,
      });
    }
    if (bursts.length <= 65) animateBurst();
  }

  function animateBurst() {
    burstCtx.clearRect(0, 0, burstCanvas.width, burstCanvas.height);
    bursts = bursts.filter(b => b.life > 0.02);
    bursts.forEach(b => {
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.09;
      b.rot += 0.06;
      b.life -= 0.011;
      burstCtx.save();
      burstCtx.globalAlpha = b.life;
      burstCtx.translate(b.x, b.y);
      burstCtx.rotate(b.rot);
      burstCtx.fillStyle = b.color;
      burstCtx.beginPath();
      burstCtx.ellipse(0, 0, b.r * 1.4, b.r * 0.85, 0, 0, Math.PI * 2);
      burstCtx.fill();
      burstCtx.restore();
    });
    if (bursts.length > 0) requestAnimationFrame(animateBurst);
    else burstCtx.clearRect(0, 0, burstCanvas.width, burstCanvas.height);
  }

  /* ------------------------------------------------------------------------
     5. Hidden Torn-Paper Secret Note (Triple-tap hero heart)
     ------------------------------------------------------------------------ */
  function openSecretNote() {
    const modal = document.getElementById('secretNoteModal');
    const wrap = document.getElementById('tornNoteWrap');
    const labelEl = document.getElementById('secretNoteLabel');
    const bodyEl = document.getElementById('secretNoteBody');
    const signEl = document.getElementById('secretNoteSignoff');
    if (!modal || !wrap) return;

    secretNoteFound = true;
    labelEl.textContent = SECRET_NOTE.label;
    bodyEl.innerHTML = SECRET_NOTE.lines
      .map((line, i) => `<p class="secret-line" style="transition-delay: ${180 + i * 170}ms;">${escapeHTML(line)}</p>`)
      .join('');
    signEl.textContent = SECRET_NOTE.signoff;

    try {
      audio && audio.playSparkleChime && audio.playSparkleChime();
    } catch (_) {
      // Ignore if audio context isn't unlocked yet
    }

    wrap.classList.remove('open');
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        wrap.classList.add('open');
      });
    });
  }

  function closeSecretNote() {
    const modal = document.getElementById('secretNoteModal');
    const wrap = document.getElementById('tornNoteWrap');
    if (!modal || modal.classList.contains('hidden')) return;
    wrap.classList.remove('open');
    setTimeout(() => {
      modal.classList.add('hidden');
      const letterModal = document.getElementById('letterModal');
      if (!letterModal || letterModal.classList.contains('hidden')) {
        document.body.style.overflow = '';
      }
    }, 280);
  }

  /* ------------------------------------------------------------------------
     6. Side A Mini Spotify Popup & Cassette Strip
     ------------------------------------------------------------------------ */
  let activeSongIndex = 0;
  let isSpotifyMinimized = false;
  let spotifyLoadedOnce = false;

  function renderSideAStrip() {
    const grid = document.getElementById('sideAStripGrid');
    if (!grid) return;

    grid.className = SIDE_A_SONGS.length === 1
      ? 'grid grid-cols-1 max-w-md mx-auto gap-3'
      : 'grid grid-cols-1 sm:grid-cols-2 gap-3';

    grid.innerHTML = SIDE_A_SONGS.map((s, i) => {
      const isCurrent = spotifyLoadedOnce && i === activeSongIndex;
      return `
        <button type="button"
                onclick="window.__openSpotifyPopup(${i})"
                class="group flex items-center gap-3.5 text-left px-4 py-3 rounded-2xl border transition ${
                  isCurrent
                    ? 'bg-blush/45 border-wine/45 shadow-sm'
                    : 'bg-parchment/55 border-gold/25 hover:bg-blush/30 hover:border-wine/30'
                }">
          <span class="w-9 h-9 rounded-full shrink-0 flex items-center justify-center border transition ${
            isCurrent
              ? 'bg-wine text-parchment border-wine'
              : 'bg-white text-wine border-wine/20 group-hover:bg-wine group-hover:text-parchment'
          }">
            <svg class="w-3.5 h-3.5 ml-0.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </span>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-serif italic font-semibold text-wine leading-tight truncate">${escapeHTML(s.title)}</span>
            <span class="block text-[11px] text-inkLight truncate">${escapeHTML(s.artist)}</span>
            <span class="block font-hand text-base text-inkLight/85 leading-tight mt-0.5 truncate">${escapeHTML(s.note)}</span>
          </span>
          <span class="text-[10px] font-sans text-gold font-semibold shrink-0">0${i + 1}</span>
        </button>
      `;
    }).join('');
  }

  function renderSpotifyTrackList() {
    const list = document.getElementById('spotifyTrackList');
    if (!list) return;
    if (SIDE_A_SONGS.length <= 1) {
      list.innerHTML = '';
      list.classList.add('hidden');
      return;
    }
    list.classList.remove('hidden');
    list.innerHTML = SIDE_A_SONGS.map((s, i) => {
      const active = i === activeSongIndex;
      return `
        <button type="button"
                onclick="window.__selectSpotifyTrack(${i})"
                class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs transition ${
                  active
                    ? 'bg-wine text-parchment font-medium shadow-sm'
                    : 'bg-parchment/70 text-ink hover:bg-blush/50'
                }">
          <span class="truncate">${i + 1}. ${escapeHTML(s.title)} <span class="${active ? 'text-parchment/75' : 'text-inkLight'}">· ${escapeHTML(s.artist)}</span></span>
          <span class="text-[10px] shrink-0 ${active ? 'text-gold' : 'text-wine/60'}">${active ? 'Now' : 'Play'}</span>
        </button>
      `;
    }).join('');
  }

  function setSpotifyMinimized(minState) {
    isSpotifyMinimized = minState;
    const body = document.getElementById('spotifyPopupBody');
    const minBtn = document.getElementById('spotifyMinBtn');
    if (minState) {
      body.classList.add('h-0', 'opacity-0', 'pointer-events-none');
      body.classList.remove('max-h-[75vh]');
      body.style.overflow = 'hidden';
      minBtn.innerHTML = `
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/>
        </svg>`;
      minBtn.setAttribute('aria-label', 'Expand player');
      minBtn.title = 'Expand player';
    } else {
      body.classList.remove('h-0', 'opacity-0', 'pointer-events-none');
      body.classList.add('max-h-[75vh]');
      body.style.overflow = '';
      minBtn.innerHTML = `
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M20 12H4"/>
        </svg>`;
      minBtn.setAttribute('aria-label', 'Minimize player (keeps playing)');
      minBtn.title = 'Minimize (keeps playing)';
    }
  }

  window.__selectSpotifyTrack = function (index) {
    const song = SIDE_A_SONGS[index];
    if (!song) return;
    activeSongIndex = index;
    spotifyLoadedOnce = true;

    document.getElementById('spotifyTrackTitle').textContent =
      song.artist ? `${song.title} — ${song.artist}` : (song.title || 'Side A');
    document.getElementById('spotifyTrackNote').textContent = song.note ? `"${song.note}"` : '';

    const parsed = parseSpotifyLink(song.spotifyUrl);
    const embedWrap = document.getElementById('spotifyEmbedWrap');
    const frame = document.getElementById('spotifyEmbedFrame');
    const fallback = document.getElementById('spotifyFallbackCard');
    const extLink = document.getElementById('spotifyOpenExternal');

    if (parsed) {
      embedWrap.classList.remove('hidden');
      fallback.classList.add('hidden');
      frame.height = String(parsed.height);
      if (frame.getAttribute('src') !== parsed.embedUrl) {
        frame.setAttribute('src', parsed.embedUrl);
      }
      extLink.href = parsed.openUrl;
      extLink.classList.remove('hidden');
    } else {
      embedWrap.classList.add('hidden');
      fallback.classList.remove('hidden');
      frame.removeAttribute('src');
      extLink.classList.add('hidden');
    }

    renderSpotifyTrackList();
    renderSideAStrip();
  };

  window.__openSpotifyPopup = function (index) {
    const popup = document.getElementById('spotifyPopup');
    const idx = typeof index === 'number' ? index : activeSongIndex;
    popup.classList.remove('hidden');
    setSpotifyMinimized(false);
    if (!spotifyLoadedOnce || typeof index === 'number') {
      window.__selectSpotifyTrack(idx);
    }
  };

  window.__openSpotifyFromLetter = function () {
    closeLetterModal();
    setTimeout(() => window.__openSpotifyPopup(activeSongIndex), 380);
  };

  function closeSpotifyPopup() {
    const popup = document.getElementById('spotifyPopup');
    const frame = document.getElementById('spotifyEmbedFrame');
    popup.classList.add('hidden');
    frame.removeAttribute('src');
    spotifyLoadedOnce = false;
    setSpotifyMinimized(false);
    renderSideAStrip();
  }

  /* ------------------------------------------------------------------------
     7. The Eight Letters Data (+ Candlelight Velvet Shades & Reaction Stamps)
     ------------------------------------------------------------------------ */
  const LETTERS = [
    {
      id: 1,
      roman: 'I',
      label: 'Keeping you safe',
      bg: '#F3D6D9',
      darkBg: '#4A2B33',
      doodle: `
        <svg class="w-11 h-11" viewBox="0 0 64 64" fill="none">
          <path d="M24 44s-12-7.8-12-16a6.8 6.8 0 0 1 12-4.4A6.8 6.8 0 0 1 36 28c0 8.2-12 16-12 16z" stroke="#6B1D2F" stroke-width="1.8" stroke-linejoin="round" fill="rgba(255,255,255,0.45)"/>
          <path d="M43 34s-8-5.2-8-10.6a4.5 4.5 0 0 1 8-2.9 4.5 4.5 0 0 1 8 2.9C51 28.8 43 34 43 34z" stroke="#C59B5F" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M16 14l1.2 3.2L20.4 18l-3.2 1.2L16 22.4l-1.2-3.2L11.6 18l3.2-1.2z" fill="#C59B5F"/>
        </svg>
      `,
      title: 'Keeping your peace safe',
      subtitle: 'Letter I · On gentleness',
      body: `
        <p>If you say yes, here is the simplest promise I can make first: <strong>your heart, your smile, and your peace will always be safe with me.</strong></p>
        <p>I never want you to have to wonder where you stand, or second-guess a single word I say. I want to be the person who listens patiently to the tiny, random stories about your day — the ones you think don't matter — because to me, they're the best part.</p>
        <p>And that laugh you do when you're genuinely happy? I'll guard that like it's my favourite thing in the world. No games, no mixed signals, no rushing. Just steady, honest warmth.</p>
      `,
    },
    {
      id: 2,
      roman: 'II',
      label: 'Shared earphones',
      bg: '#E5DCF2',
      darkBg: '#3A2C47',
      doodle: `
        <svg class="w-11 h-11" viewBox="0 0 64 64" fill="none">
          <circle cx="20" cy="30" r="6" stroke="#6B1D2F" stroke-width="1.8" fill="rgba(255,255,255,0.45)"/>
          <circle cx="44" cy="30" r="6" stroke="#6B1D2F" stroke-width="1.8" fill="rgba(255,255,255,0.45)"/>
          <path d="M20 36c0 9 7 14 12 14s12-5 12-14" stroke="#6B1D2F" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M28 16v9m0-9l9-2v9" stroke="#C59B5F" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="26" cy="25" r="2.2" fill="#C59B5F"/><circle cx="35" cy="23" r="2.2" fill="#C59B5F"/>
        </svg>
      `,
      title: 'Walking side by side',
      subtitle: 'Letter II · Half your playlist, half mine',
      body: `
        <p>I picture us walking slowly with nowhere urgent to be, sharing one pair of earphones — so half of your favourite playlist and half of mine blend together into the evening.</p>
        <p>I'll quietly step onto the traffic side of the road without making a big deal out of it. I'll hold doors open, match my pace to yours, and trade songs with you until we discover a track that immediately becomes <em>ours</em>.</p>
        <p>The best moments rarely happen in loud places. Usually, they're just two people walking side by side, laughing at something tiny nobody else would understand.</p>
        <div class="pt-2 text-center">
          <button type="button" onclick="window.__openSpotifyFromLetter()" class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blush/55 hover:bg-wine text-wine hover:text-parchment border border-wine/20 font-sans text-xs font-medium transition">
            <span>Listen to Side A →</span>
          </button>
        </div>
      `,
    },
    {
      id: 3,
      roman: 'III',
      label: 'The 90s little things',
      bg: '#DCE8DF',
      darkBg: '#2A3B34',
      doodle: `
        <svg class="w-11 h-11" viewBox="0 0 64 64" fill="none">
          <rect x="17" y="27" width="24" height="20" rx="5" stroke="#6B1D2F" stroke-width="1.8" fill="rgba(255,255,255,0.5)"/>
          <path d="M41 31h4a4 4 0 0 1 0 8h-4" stroke="#6B1D2F" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M14 50h30" stroke="#6B1D2F" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M29 19s-4-2.5-4-5a2.3 2.3 0 0 1 4-1.5 2.3 2.3 0 0 1 4 1.5c0 2.5-4 5-4 5z" fill="#C59B5F"/>
        </svg>
      `,
      title: 'The quiet 90s details',
      subtitle: 'Letter III · Noticeable care',
      body: `
        <p>My love language has always been a little old-fashioned — the 90s kind you only really see in worn paperbacks anymore.</p>
        <p>It's little handwritten notes tucked where you'll find them later. Remembering the exact way you take your coffee or chai. Carrying your bags without waiting to be asked. Noticing when you're tired before you even say a word.</p>
        <p>It's offering my jacket the second the evening breeze picks up, and loving the comfortable silences where neither of us feels the need to fill the air.</p>
      `,
    },
    {
      id: 4,
      roman: 'IV',
      label: 'Every quiet promise',
      bg: '#F5E8C8',
      darkBg: '#463826',
      doodle: `
        <svg class="w-11 h-11" viewBox="0 0 64 64" fill="none">
          <path d="M36 14a12 12 0 1 0 10 18 9.5 9.5 0 0 1-10-18z" stroke="#6B1D2F" stroke-width="1.7" fill="rgba(255,255,255,0.45)"/>
          <path d="M12 43c6-2 13-2 20 2 7-4 14-4 20-2v7c-6-2-13-2-20 2-7-4-14-4-20-2v-7z" stroke="#C59B5F" stroke-width="1.7" stroke-linejoin="round" fill="rgba(255,255,255,0.45)"/>
          <circle cx="20" cy="20" r="1.5" fill="#C59B5F"/>
        </svg>
      `,
      title: 'The kind of effort you read about',
      subtitle: 'Letter IV · Consistency over charm',
      body: `
        <p>Everything I've tried to learn about patience, kindness, and showing up — I genuinely wanted to bring it to being the kind of man written inside the books people keep on their bedside tables.</p>
        <p>I want to turn ordinary days into chapters worth keeping, celebrate your small wins like festivals, and stay consistent long after the first impression fades.</p>
        <p>This year is almost over, and my birthday is coming up too. Instead of letting both pass by as just another normal, forgettable calendar page, I wanted to take one honest chance on something truly memorable.</p>
      `,
    },
    {
      id: 5,
      roman: 'V',
      label: 'Your calm pause',
      bg: '#F8DFCF',
      darkBg: '#4B3028',
      doodle: `
        <svg class="w-11 h-11" viewBox="0 0 64 64" fill="none">
          <path d="M32 50V30" stroke="#6B1D2F" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M32 42c-6 0-10-4-10-9 5 0 10 3 10 9z" stroke="#6B1D2F" stroke-width="1.5" stroke-linejoin="round" fill="rgba(255,255,255,0.42)"/>
          <path d="M32 40c6 0 10-4 10-9-5 0-10 3-10 9z" stroke="#6B1D2F" stroke-width="1.5" stroke-linejoin="round" fill="rgba(255,255,255,0.42)"/>
          <path d="M23 23c0-6 4-10 9-10s9 4 9 10c0 5-4 8-9 8s-9-3-9-8z" stroke="#6B1D2F" stroke-width="1.8" fill="rgba(255,255,255,0.5)"/>
          <path d="M27 17c2.5 3.5 7.5 3.5 10 0" stroke="#C59B5F" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M47 16l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#C59B5F"/>
        </svg>
      `,
      title: 'Your calm pause on hard days',
      subtitle: 'Letter V · For when you are tired',
      body: `
        <p>Especially with exams around the corner, I know how loud and exhausting days can get. Whenever you want to vent about a terrible paper, a slow morning, or something that annoyed you for no reason — I want to be your calm corner where you don't have to filter a thing.</p>
        <p>I won't rush to hand out advice when you just want someone to sit with you and listen. I'll cheer for you like you already aced it, bring your favourite comfort snack when your brain feels fried, and remind you to drink water without turning it into a lecture.</p>
        <p>Even on the quiet, low-energy days when you don't feel like dressing up or saying much, you'll still be my favourite person to sit next to.</p>
      `,
    },
    {
      id: 6,
      roman: 'VI',
      label: 'Unplanned memories',
      bg: '#D7E8E6',
      darkBg: '#263A3B',
      doodle: `
        <svg class="w-11 h-11" viewBox="0 0 64 64" fill="none">
          <rect x="13" y="21" width="38" height="27" rx="5" stroke="#6B1D2F" stroke-width="1.8" fill="rgba(255,255,255,0.5)"/>
          <path d="M24 21l2.5-5h11l2.5 5" stroke="#6B1D2F" stroke-width="1.7" stroke-linejoin="round" fill="rgba(255,255,255,0.4)"/>
          <circle cx="32" cy="34.5" r="7.5" stroke="#6B1D2F" stroke-width="1.7" fill="rgba(255,255,255,0.45)"/>
          <path d="M32 37.8s-3.3-2.1-3.3-4a1.9 1.9 0 0 1 3.3-1.2 1.9 1.9 0 0 1 3.3 1.2c0 1.9-3.3 4-3.3 4z" fill="#C59B5F"/>
          <circle cx="44" cy="27.5" r="1.8" fill="#C59B5F"/>
        </svg>
      `,
      title: 'Keeping the small moments',
      subtitle: 'Letter VI · Little snapshots of us',
      body: `
        <p>I want to be the one who quietly takes candid photos of you laughing mid-sentence — or pointing at a ridiculous sunset — without making you pose for twenty minutes until the moment feels stiff.</p>
        <p>I picture us collecting tiny, slightly blurry memories: ticket stubs tucked into books, half-drunk cold coffees, late evening skies that turn pink for five minutes, and inside jokes that make zero sense to anyone else.</p>
        <p>Long after the season changes, I'd love for us to look back at those ordinary snapshots and remember exactly how warm and unhurried it felt.</p>
      `,
    },
    {
      id: 7,
      roman: 'VII',
      label: 'Hints about the place',
      bg: '#D8E5F0',
      darkBg: '#2B3646',
      doodle: `
        <svg class="w-11 h-11" viewBox="0 0 64 64" fill="none">
          <circle cx="22" cy="28" r="6" stroke="#6B1D2F" stroke-width="1.8" fill="rgba(255,255,255,0.45)"/>
          <path d="M28 28h18l-2 4m-5-4l-1 4" stroke="#6B1D2F" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M16 44l30-10-12 18-6-8-12 0z" stroke="#C59B5F" stroke-width="1.5" stroke-linejoin="round" fill="rgba(255,255,255,0.35)"/>
        </svg>
      `,
      title: 'A Few Secrets About the Place',
      subtitle: 'Letter VII · Tap each card to reveal a hint',
      isHints: true,
      hints: [
        { num: 'Hint 01', text: "You're going to love it the very second you see it — trust me on this one." },
        { num: 'Hint 02', text: "It's pretty famous. The kind of spot people bookmark, talk about, and remember." },
        { num: 'Hint 03', text: "In book language? It's straight out of the best chapter of a romance novel. Absolute perfection." },
        { num: 'Hint 04', text: "Where exactly? My secret until the day we meet — just bring yourself and your smile. Believe me." },
      ],
    },
    {
      id: 8,
      roman: 'VIII',
      label: 'Open me last',
      bg: '#E8C6CC',
      darkBg: '#502430',
      isFinal: true,
      doodle: `
        <svg class="w-11 h-11" viewBox="0 0 64 64" fill="none">
          <circle cx="24" cy="24" r="5" stroke="#6B1D2F" stroke-width="1.6" fill="rgba(255,255,255,0.5)"/>
          <path d="M24 29v12M24 34l-5-3M24 36l5-3" stroke="#6B1D2F" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M36 42l14-14c2.5 4.5 1 11-4 14s-7.5 1.5-10 0z" stroke="#C59B5F" stroke-width="1.6" fill="rgba(255,243,210,0.65)"/>
          <path d="M46 14l1 2.8L50 18l-3 1.2L46 22l-1.2-2.8L42 18l2.8-1.2z" fill="#6B1D2F"/>
        </svg>
      `,
      title: 'The Last Letter',
      subtitle: 'Letter VIII · My first time asking',
    },
  ];

  const openedIds = new Set();
  const letterReactions = {};
  let shownStampHint = false;
  let currentLetterId = null;

  function buildReactionsSummary() {
    const parts = [];
    LETTERS.forEach(l => {
      const stamps = letterReactions[l.id];
      if (stamps && stamps.length) {
        parts.push(`Letter ${l.roman}: ${stamps.join(', ')}`);
      }
    });
    return parts.join(' | ');
  }

  function updateModalStampButtons(letterId) {
    const chosen = letterReactions[letterId] || [];
    const status = document.getElementById('stampStatusText');
    document.querySelectorAll('#letterStampsRow .stamp-btn').forEach(btn => {
      const active = chosen.includes(btn.dataset.stamp);
      btn.className = active
        ? 'stamp-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium border border-wine bg-wine text-parchment shadow-sm'
        : 'stamp-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium border border-gold/40 bg-parchment/60 text-inkLight hover:border-wine/50 hover:text-wine';
    });
    if (status) {
      status.textContent = chosen.length
        ? 'Quietly tucked in — sent along only with your final reply.'
        : 'Tap any stamp — collected quietly for the end.';
    }
  }

  window.__toggleLetterStamp = function (letterId, stampLabel, btnEl) {
    if (!letterReactions[letterId]) letterReactions[letterId] = [];
    const arr = letterReactions[letterId];
    const idx = arr.indexOf(stampLabel);
    if (idx === -1) {
      arr.push(stampLabel);
      if (!shownStampHint) {
        shownStampHint = true;
        showToast('Stamped quietly — bundled at the end.', '♡');
      }
    } else {
      arr.splice(idx, 1);
    }

    if (btnEl) {
      btnEl.classList.add('stamp-pop');
      setTimeout(() => btnEl.classList.remove('stamp-pop'), 160);
    }
    updateModalStampButtons(letterId);
  };

  /* ------------------------------------------------------------------------
     8. Render Envelopes Grid & Progress Dots
     ------------------------------------------------------------------------ */
  function renderEnvelopes() {
    const grid = document.getElementById('envelopesGrid');
    const firstSevenRead = [1, 2, 3, 4, 5, 6, 7].every(id => openedIds.has(id));

    grid.innerHTML = LETTERS.map(l => {
      const isOpened = openedIds.has(l.id);
      const isFinal = Boolean(l.isFinal);
      const hasStamps = Boolean(letterReactions[l.id] && letterReactions[l.id].length);
      const ribbonText = isFinal
        ? (firstSevenRead ? 'Ready for you' : 'Save me for last')
        : (isOpened ? (hasStamps ? 'Opened · ♡' : 'Opened') : null);

      return `
        <div class="envelope-card min-h-[224px] ${isFinal && firstSevenRead ? 'letter-06-ready' : ''}"
             style="--env-light: ${l.bg}; --env-dark: ${l.darkBg};"
             onclick="window.__openLetter(${l.id})"
             onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.__openLetter(${l.id});}"
             role="button"
             tabindex="0"
             aria-label="Open Letter ${l.roman}: ${l.label}">
          <div class="absolute inset-2.5 rounded-xl border border-wine/20 pointer-events-none"></div>
          <div class="absolute inset-3.5 rounded-lg border border-gold/25 pointer-events-none"></div>
          <div class="env-flap-shape absolute inset-0 pointer-events-none"></div>

          <div class="absolute top-3.5 right-3.5 w-9 h-9 rounded-full border border-dashed border-wine/35 flex flex-col items-center justify-center text-[7px] font-sans uppercase tracking-wider text-wine/70 rotate-6 bg-white/30">
            <span>${l.roman}</span>
            <span class="text-[6px] opacity-75">90s</span>
          </div>

          ${ribbonText ? `
            <div class="absolute top-4 left-3.5 px-2.5 py-1 rounded-full text-[9px] uppercase tracking-[0.12em] font-semibold ${
              isFinal && firstSevenRead
                ? 'bg-wine text-parchment shadow-sm'
                : isFinal
                  ? 'bg-white/75 text-wine border border-wine/20'
                  : 'bg-white/65 text-inkLight'
            }">
              ${isOpened && !isFinal ? '✓ ' : ''}${ribbonText}
            </div>
          ` : ''}

          <div class="relative z-10 h-full flex flex-col items-center justify-center px-4 pt-6 pb-3 text-center">
            <p class="font-hand text-lg text-ink/85 leading-none mb-1.5">for naina / meet</p>
            <div class="my-1 opacity-95">${l.doodle}</div>
            <div class="wax-seal ${isFinal ? 'gold-ring' : ''} my-1">
              <svg class="w-4 h-4 text-parchment" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
              </svg>
            </div>
            <p class="font-hand text-sm text-inkLight/90 leading-none mt-1">from masala dosa / aryan</p>
            <p class="text-[10px] uppercase tracking-[0.14em] text-wine/85 font-medium mt-2">${l.roman}. ${l.label}</p>
          </div>
        </div>
      `;
    }).join('');

    const dots = document.getElementById('progressDots');
    dots.innerHTML = LETTERS.map(l => `
      <span class="w-3 h-3 rounded-full transition-all duration-300 ${
        openedIds.has(l.id)
          ? 'bg-wine scale-110 shadow-sm shadow-wine/40'
          : 'bg-wine/15 border border-wine/25'
      }"></span>
    `).join('');

    document.getElementById('progressCaption').textContent =
      openedIds.size === LETTERS.length
        ? 'All 8 letters unfolded — thank you for reading every word.'
        : `${openedIds.size} of ${LETTERS.length} letters unfolded`;
  }

  /* ------------------------------------------------------------------------
     9. Open Letter Modal with Multi-Stage 3D Fold Animation
     ------------------------------------------------------------------------ */
  window.__openLetter = function (id) {
    const letter = LETTERS.find(x => x.id === id);
    if (!letter) return;
    currentLetterId = id;
    audio.playEnvelopeOpen();

    const modal = document.getElementById('letterModal');
    const envIntro = document.getElementById('modalEnvIntro');
    const sheet = document.getElementById('stationerySheet');
    const mount = document.getElementById('letterContentMount');

    envIntro.style.backgroundColor = isCandlelight() ? letter.darkBg : letter.bg;
    envIntro.classList.remove('flap-open', 'fade-away', 'hidden');
    sheet.classList.add('hidden');
    sheet.classList.remove('unfolded');

    if (letter.isHints) {
      mount.innerHTML = `
        <div class="text-center mb-6">
          <p class="text-[10px] uppercase tracking-[0.24em] text-gold font-semibold">${letter.subtitle}</p>
          <h3 class="font-serif italic text-3xl sm:text-4xl text-wine mt-1">${letter.title}</h3>
        </div>
        <p class="font-serif text-lg text-ink/85 text-center leading-relaxed mb-6">
          I'm keeping the exact spot a complete secret until we meet — but here are four little clues. Tap each card to flip it.
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          ${letter.hints.map(h => `
            <div class="hint-card" onclick="this.classList.toggle('revealed'); window.__hintFlip();">
              <div class="hint-card-inner">
                <div class="hint-face hint-front flex-col gap-1">
                  <span class="text-[10px] uppercase tracking-[0.22em] text-wine/70 font-semibold">${h.num}</span>
                  <span class="font-hand text-xl text-inkLight">tap to reveal</span>
                </div>
                <div class="hint-face hint-back">
                  <p class="font-serif italic text-base text-wine leading-snug">${h.text}</p>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
        <p class="text-center font-serif italic text-sm text-inkLight mt-6">
          P.S. The final letter has the real question — and if you say yes, we'll plan our matching dress code too.
        </p>
      `;
    } else if (letter.isFinal) {
      mount.innerHTML = `
        <div class="text-center mb-5">
          <p class="text-[10px] uppercase tracking-[0.24em] text-gold font-semibold">${letter.subtitle}</p>
          <h3 class="font-serif italic text-3xl sm:text-4xl text-wine mt-1">${letter.title}</h3>
        </div>

        <p class="font-serif text-lg sm:text-xl text-ink/90 leading-relaxed text-center fold-crease">
          “Hinge gave me Meet, Instagram gave me Naina — so I figured the least I could do was skip the usual DM and ask you properly, in folded paper and ink, like the 90s meant it.”
        </p>

        <div class="my-6 px-4 py-5 rounded-2xl bg-blush/35 border border-gold/30 text-center">
          <p class="font-serif italic text-lg sm:text-xl text-wine leading-[1.75]">
            Some years end quietly, just pages turned to grey,<br/>
            And some days slip right past without a word to say.<br/>
            I don't know every chapter that waits ahead for two,<br/>
            I only know I'd rather risk my birthday year with you.<br/>
            No rush, no grand illusion, just footsteps side by side—<br/>
            With half my favourite playlist and your laugh I'll guard with pride.
          </p>
        </div>

        <div class="text-center mt-7">
          <p class="text-[11px] uppercase tracking-[0.24em] text-inkLight mb-2">So, honestly &amp; simply</p>
          <h4 class="font-serif italic text-3xl sm:text-4xl text-wine mb-6">
            Naina, will you go on a date with me?
          </h4>

          <div class="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button type="button" onclick="window.__chooseAnswer('yes')" class="w-full sm:w-auto px-7 py-3.5 rounded-full bg-wine text-parchment font-medium text-sm tracking-wide shadow-lg shadow-wine/25 border border-gold/40 hover:bg-[#581626] active:scale-[0.98] transition">
              Yes, I'd love to
            </button>
            <button type="button" onclick="window.__chooseAnswer('talk_more')" class="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white/80 text-inkLight font-medium text-sm border border-wine/25 hover:bg-blush/40 hover:text-wine active:scale-[0.98] transition">
              Let's talk more...
            </button>
          </div>
        </div>
      `;
    } else {
      mount.innerHTML = `
        <div class="text-center mb-6">
          <p class="text-[10px] uppercase tracking-[0.24em] text-gold font-semibold">${letter.subtitle}</p>
          <h3 class="font-serif italic text-3xl sm:text-4xl text-wine mt-1">${letter.title}</h3>
        </div>
        <div class="font-serif text-lg sm:text-xl text-ink/90 leading-[1.82] space-y-4">
          ${letter.body}
        </div>
        <div class="mt-7 pt-4 border-t border-dashed border-gold/35 text-center">
          <p class="text-[10px] uppercase tracking-[0.2em] text-gold font-semibold mb-2.5">Leave a quiet stamp</p>
          <div id="letterStampsRow" class="flex flex-wrap items-center justify-center gap-2">
            ${LETTER_STAMPS.map(st => `
              <button type="button"
                      data-stamp="${escapeHTML(st.label)}"
                      onclick="window.__toggleLetterStamp(${letter.id}, '${escapeHTML(st.label)}', this)"
                      class="stamp-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium border border-gold/40 bg-parchment/60 text-inkLight hover:border-wine/50 hover:text-wine">
                ${st.icon}<span>${escapeHTML(st.label)}</span>
              </button>
            `).join('')}
          </div>
          <p id="stampStatusText" class="text-[11px] italic font-serif text-inkLight/80 mt-2"></p>
        </div>
      `;
      updateModalStampButtons(letter.id);
    }

    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    setTimeout(() => envIntro.classList.add('flap-open'), 160);
    setTimeout(() => envIntro.classList.add('fade-away'), 620);
    setTimeout(() => {
      envIntro.classList.add('hidden');
      sheet.classList.remove('hidden');
      requestAnimationFrame(() => {
        sheet.classList.add('unfolded');
        sheet.scrollTop = 0;
      });
    }, 940);
  };

  window.__hintFlip = () => audio.playSparkleChime();

  function closeLetterModal() {
    const modal = document.getElementById('letterModal');
    const sheet = document.getElementById('stationerySheet');
    if (modal.classList.contains('hidden')) return;
    sheet.classList.remove('unfolded');
    setTimeout(() => {
      modal.classList.add('hidden');
      document.body.style.overflow = '';
      if (currentLetterId) {
        openedIds.add(currentLetterId);
        renderEnvelopes();
      }
    }, 360);
  }

  /* ------------------------------------------------------------------------
     10. Conditional Flow: "Yes, I'd love to" vs "Let's talk more..."
     ------------------------------------------------------------------------ */
  let selectedDressCode = 'Classic Black & Wine';
  let selectedVibes = {};

  function updateVibeButtons(mount) {
    mount.querySelectorAll('.vibe-btn').forEach(btn => {
      const { vibeKey, vibeVal } = btn.dataset;
      const isSelected = selectedVibes[vibeKey] === vibeVal;
      btn.className = isSelected
        ? 'vibe-btn px-3 py-1.5 rounded-full text-[11px] font-medium border border-wine bg-wine text-parchment shadow-sm transition'
        : 'vibe-btn px-3 py-1.5 rounded-full text-[11px] font-medium border border-gold/35 bg-white/75 text-inkLight hover:border-wine/50 hover:text-wine transition';
    });
  }

  window.__chooseAnswer = function (choice) {
    openedIds.add(8);
    renderEnvelopes();
    closeLetterModal();

    const section = document.getElementById('responseSection');
    const mount = document.getElementById('responseMount');
    section.classList.remove('hidden');

    if (choice === 'talk_more') {
      mount.innerHTML = `
        <div class="rounded-3xl bg-[#FFFDF9] border border-gold/35 shadow-xl shadow-wine/10 p-7 sm:p-10 text-center">
          <p class="text-[11px] uppercase tracking-[0.24em] text-gold font-semibold mb-2">No pressure, always</p>
          <h3 class="font-serif italic text-4xl text-wine mb-4">It's okayy...</h3>
          <p class="font-serif text-lg sm:text-xl text-ink/90 leading-relaxed max-w-lg mx-auto mb-7">
            Truly, it's completely okay. No awkwardness, no pressure, and definitely no hard feelings. I just wanted to be honest with you instead of wondering 'what if' for the rest of the year. Take all the time you need — whenever you feel like talking about books, exams, music, or anything at all, I'm right here.
          </p>
          <div class="text-left max-w-md mx-auto">
            <label class="block text-xs font-medium text-inkLight mb-2">Want to leave a little note? (completely optional)</label>
            <textarea id="talkMoreNote" rows="3" placeholder="Write anything you feel like sharing..." class="w-full rounded-2xl border border-gold/40 bg-parchment/50 px-4 py-3 text-sm text-ink focus:outline-none focus:border-wine transition"></textarea>
          </div>
          <button id="sendTalkMoreBtn" type="button" class="mt-5 px-8 py-3.5 rounded-full bg-wine text-parchment text-sm font-medium shadow-lg shadow-wine/20 hover:bg-[#581626] transition">
            Send softly
          </button>
        </div>
      `;

      document.getElementById('sendTalkMoreBtn').addEventListener('click', async () => {
        const btn = document.getElementById('sendTalkMoreBtn');
        const note = document.getElementById('talkMoreNote').value.trim();
        btn.disabled = true;
        btn.textContent = 'Sending...';
        try {
          await saveResponse({
            choice: 'talk_more',
            note,
            letterReactions: JSON.parse(JSON.stringify(letterReactions)),
            reactionsSummary: buildReactionsSummary(),
            secretNoteFound,
          });
          mount.innerHTML = `
            <div class="rounded-3xl bg-[#FFFDF9] border border-gold/35 shadow-xl p-9 sm:p-12 text-center">
              <p class="font-hand text-3xl text-wine mb-2">Message received quietly.</p>
              <p class="font-serif italic text-xl text-inkLight">Wishing you the very best for your exams, Naina.</p>
            </div>
          `;
          showToast('Message received quietly.', '💌');
        } catch (err) {
          btn.disabled = false;
          btn.textContent = 'Send softly';
          showToast(err.message, '⚠️');
        }
      });
    } else {
      audio.playSparkleChime();
      triggerPetalBurst();
      selectedVibes = {};

      const dressOptions = [
        { name: 'Classic Black & Wine', dots: ['#1A1A1A', '#6B1D2F'] },
        { name: 'Cream & Espresso Brown', dots: ['#F4EBDD', '#5C3D2E'] },
        { name: 'All-Black Classic', dots: ['#111111', '#2C2C2C'] },
        { name: 'Powder Blue & Crisp White', dots: ['#B9D0E3', '#FFFFFF'] },
        { name: 'Surprise Me (You Pick!)', dots: ['#C59B5F', '#F4E1E1'] },
      ];

      mount.innerHTML = `
        <div class="rounded-3xl bg-[#FFFDF9] border border-gold/45 shadow-2xl shadow-wine/15 p-6 sm:p-10">
          <div class="text-center mb-7">
            <p class="text-[11px] uppercase tracking-[0.26em] text-gold font-semibold mb-1.5">You just made my whole year</p>
            <h3 class="font-serif italic text-4xl text-wine">Let's plan our first date</h3>
          </div>

          <div class="mb-6 p-4 rounded-2xl bg-blush/35 border border-gold/40 flex items-start gap-3">
            <span class="text-lg">📍</span>
            <div>
              <p class="text-xs uppercase tracking-[0.16em] font-semibold text-wine">The Spot: Top Secret Surprise</p>
              <p class="font-serif italic text-base text-ink/90 mt-0.5">Pretty famous. Pure romance-novel perfection. Believe me.</p>
            </div>
          </div>

          <form id="datePlanForm" class="space-y-5">
            <div>
              <label class="block text-xs font-semibold text-ink mb-1.5">Your nearest metro station or place where you'd love to meet me *</label>
              <input id="metroInput" type="text" required placeholder="e.g., Rajiv Chowk, Botanical Garden, Noida Sec 18..." class="w-full rounded-xl border border-gold/40 bg-parchment/45 px-4 py-3 text-sm text-ink focus:outline-none focus:border-wine transition" />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-ink mb-1.5">The day you're finally free from your exams *</label>
                <input id="dateInput" type="date" required min="${getLocalTodayISO()}" class="w-full rounded-xl border border-gold/40 bg-parchment/45 px-4 py-3 text-sm text-ink focus:outline-none focus:border-wine transition" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-ink mb-1.5">Preferred Time *</label>
                <input id="timeInput" type="time" required class="w-full rounded-xl border border-gold/40 bg-parchment/45 px-4 py-3 text-sm text-ink focus:outline-none focus:border-wine transition" />
              </div>
            </div>

            <div class="flex flex-wrap gap-2">
              <button type="button" data-time="13:30" class="time-chip px-3 py-1.5 rounded-full text-[11px] bg-blush/50 hover:bg-wine hover:text-parchment text-wine border border-wine/15 transition">Cozy Afternoon · 1:30 PM</button>
              <button type="button" data-time="16:00" class="time-chip px-3 py-1.5 rounded-full text-[11px] bg-blush/50 hover:bg-wine hover:text-parchment text-wine border border-wine/15 transition">Golden Hour · 4:00 PM</button>
              <button type="button" data-time="18:00" class="time-chip px-3 py-1.5 rounded-full text-[11px] bg-blush/50 hover:bg-wine hover:text-parchment text-wine border border-wine/15 transition">Evening Lights · 6:00 PM</button>
            </div>

            <div>
              <label class="block text-xs font-semibold text-ink mb-1">Matching Dress Code / Colour Pairing</label>
              <p class="text-xs text-inkLight mb-3">Since we definitely need to match, pick a vibe below — or tell me what colour you're thinking of wearing and I'll match my outfit to yours.</p>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                ${dressOptions.map((d, i) => `
                  <button type="button" data-dress="${d.name}" class="dress-opt flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left text-xs font-medium transition ${
                    i === 0 ? 'border-wine bg-blush/40 text-wine' : 'border-gold/30 bg-white/70 text-ink hover:border-wine/50'
                  }">
                    <span class="flex items-center -space-x-1">
                      <span class="w-4 h-4 rounded-full border border-black/15" style="background:${d.dots[0]};"></span>
                      <span class="w-4 h-4 rounded-full border border-black/15" style="background:${d.dots[1]};"></span>
                    </span>
                    <span>${d.name}</span>
                  </button>
                `).join('')}
              </div>
              <input id="customDressInput" type="text" placeholder="Or write your own colour / outfit idea here" class="mt-2.5 w-full rounded-xl border border-gold/35 bg-parchment/40 px-4 py-2.5 text-xs text-ink focus:outline-none focus:border-wine transition" />
            </div>

            <!-- This or That Date Vibe Card -->
            <div class="rounded-2xl bg-parchment/60 border border-gold/35 p-4 sm:p-5">
              <div class="flex items-baseline justify-between gap-2 mb-3">
                <label class="block text-xs font-semibold text-wine uppercase tracking-[0.14em]">Quick This or That</label>
                <span class="font-hand text-base text-inkLight">optional · sets the mood</span>
              </div>
              <div class="space-y-2.5">
                ${VIBE_PAIRINGS.map(v => `
                  <div class="flex flex-wrap items-center justify-between gap-2 py-1 border-b border-dashed border-gold/25 last:border-b-0">
                    <span class="text-[11px] font-medium text-inkLight">${v.label}</span>
                    <div class="flex items-center gap-1.5">
                      <button type="button" data-vibe-key="${v.key}" data-vibe-val="${v.a}" class="vibe-btn px-3 py-1.5 rounded-full text-[11px] font-medium border border-gold/35 bg-white/75 text-inkLight hover:border-wine/50 hover:text-wine transition">${v.a}</button>
                      <span class="text-[10px] italic font-serif text-inkLight/60">or</span>
                      <button type="button" data-vibe-key="${v.key}" data-vibe-val="${v.b}" class="vibe-btn px-3 py-1.5 rounded-full text-[11px] font-medium border border-gold/35 bg-white/75 text-inkLight hover:border-wine/50 hover:text-wine transition">${v.b}</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Personal Touches: Secret Nickname + Saved Question -->
            <div class="rounded-2xl bg-blush/35 border border-gold/35 p-4 sm:p-5 space-y-4">
              <div>
                <label class="block text-xs font-semibold text-ink mb-0.5">A nickname only you can call me</label>
                <p class="text-[11px] text-inkLight mb-2">Optional — an inside joke, or save it for our first walk.</p>
                <input id="nicknameInput" type="text" placeholder="Write one here — or leave it for when we meet" class="w-full rounded-xl border border-gold/35 bg-parchment/45 px-4 py-2.5 text-sm text-ink focus:outline-none focus:border-wine transition" />
              </div>

              <div class="pt-3 border-t border-dashed border-gold/35">
                <label class="block text-xs font-semibold text-ink mb-0.5">One question to save for me</label>
                <p class="text-[11px] text-inkLight mb-2">Optional — something you're secretly curious to ask me in person.</p>
                <textarea id="questionInput" rows="2" placeholder="Anything you'd rather ask face-to-face..." class="w-full rounded-xl border border-gold/35 bg-parchment/45 px-4 py-2.5 text-sm text-ink focus:outline-none focus:border-wine transition"></textarea>
              </div>
            </div>

            <div>
              <label class="block text-xs font-semibold text-ink mb-1.5">One song you want on our shared earphones, or anything you want to tell me</label>
              <input id="songNoteInput" type="text" placeholder="Optional — a track, a mood, or a little note..." class="w-full rounded-xl border border-gold/35 bg-parchment/40 px-4 py-2.5 text-sm text-ink focus:outline-none focus:border-wine transition" />
            </div>

            <button id="submitPlanBtn" type="submit" class="w-full py-4 rounded-full bg-wine text-parchment font-medium text-sm tracking-wide shadow-xl shadow-wine/25 hover:bg-[#581626] active:scale-[0.99] transition">
              Seal &amp; Send My Answer
            </button>
          </form>
        </div>
      `;

      mount.querySelectorAll('.time-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          document.getElementById('timeInput').value = btn.dataset.time;
        });
      });

      mount.querySelectorAll('.dress-opt').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedDressCode = btn.dataset.dress;
          mount.querySelectorAll('.dress-opt').forEach(b => {
            b.className = 'dress-opt flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left text-xs font-medium transition border-gold/30 bg-white/70 text-ink hover:border-wine/50';
          });
          btn.className = 'dress-opt flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left text-xs font-medium transition border-wine bg-blush/40 text-wine';
        });
      });

      mount.querySelectorAll('.vibe-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const { vibeKey, vibeVal } = btn.dataset;
          if (selectedVibes[vibeKey] === vibeVal) {
            delete selectedVibes[vibeKey];
          } else {
            selectedVibes[vibeKey] = vibeVal;
          }
          updateVibeButtons(mount);
        });
      });

      document.getElementById('datePlanForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const metroStation = document.getElementById('metroInput').value.trim();
        const date = document.getElementById('dateInput').value;
        const time = document.getElementById('timeInput').value;
        const customDressCode = document.getElementById('customDressInput').value.trim();
        const secretNickname = document.getElementById('nicknameInput').value.trim();
        const savedQuestion = document.getElementById('questionInput').value.trim();
        const songRequest = document.getElementById('songNoteInput').value.trim();

        if (!metroStation || !date || !time) {
          showToast('Please fill in the meeting spot, date & time.', '💌');
          return;
        }

        const submitBtn = document.getElementById('submitPlanBtn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sealing your keepsake...';

        const vibeList = VIBE_PAIRINGS.map(v => selectedVibes[v.key]).filter(Boolean);
        const payload = {
          choice: 'yes',
          metroStation,
          date,
          time,
          dressCode: selectedDressCode,
          customDressCode,
          vibes: { ...selectedVibes },
          vibeSummary: vibeList.join(' · '),
          secretNickname,
          savedQuestion,
          songRequest,
          letterReactions: JSON.parse(JSON.stringify(letterReactions)),
          reactionsSummary: buildReactionsSummary(),
          secretNoteFound,
        };

        try {
          await saveResponse(payload);
          audio.playSparkleChime();
          triggerPetalBurst();
          renderKeepsakeTicket(payload);
        } catch (err) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Seal & Send My Answer';
          showToast(err.message, '⚠️');
        }
      });
    }

    setTimeout(() => section.scrollIntoView({ behavior: 'smooth', block: 'start' }), 420);
  };

  /* ------------------------------------------------------------------------
     11. Confirmation Keepsake Ticket + Dynamic Downloadable PNG Canvas
     ------------------------------------------------------------------------ */
  function renderKeepsakeTicket(p) {
    const mount = document.getElementById('responseMount');
    const dressDisplay = p.customDressCode ? `${p.dressCode} (${p.customDressCode})` : p.dressCode;
    const formattedDate = new Date(`${p.date}T00:00:00`).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const vibePills = VIBE_PAIRINGS
      .map(v => (p.vibes && p.vibes[v.key]) || null)
      .filter(Boolean);

    mount.innerHTML = `
      <div class="ticket-card rounded-3xl p-7 sm:p-10 text-center">
        <p class="text-[10px] uppercase tracking-[0.28em] text-gold font-semibold">Official Boarding Pass · Bookplate</p>
        <h3 class="font-serif italic text-3xl sm:text-4xl text-wine mt-1.5 mb-1">Our First Date Keepsake</h3>
        <p class="font-hand text-2xl text-inkLight mb-6">For Naina / Meet · From Aryan / Masala Dosa</p>

        <div class="ticket-divider pt-6 space-y-4 text-left max-w-md mx-auto">
          <div class="flex justify-between gap-4 border-b border-gold/20 pb-2.5">
            <span class="text-[11px] uppercase tracking-wider text-inkLight">Meeting Spot</span>
            <span class="text-sm font-medium text-ink text-right">${escapeHTML(p.metroStation)}</span>
          </div>
          <div class="flex justify-between gap-4 border-b border-gold/20 pb-2.5">
            <span class="text-[11px] uppercase tracking-wider text-inkLight">Date &amp; Time</span>
            <span class="text-sm font-medium text-ink text-right">${escapeHTML(formattedDate)} · ${escapeHTML(p.time)}</span>
          </div>
          <div class="flex justify-between gap-4 border-b border-gold/20 pb-2.5">
            <span class="text-[11px] uppercase tracking-wider text-inkLight">Dress Code</span>
            <span class="text-sm font-medium text-wine text-right">${escapeHTML(dressDisplay)}</span>
          </div>
          ${vibePills.length ? `
            <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-gold/20 pb-3">
              <span class="text-[11px] uppercase tracking-wider text-inkLight shrink-0">Date Vibe</span>
              <div class="flex flex-wrap sm:justify-end gap-1.5">
                ${vibePills.map(v => `<span class="px-2.5 py-0.5 rounded-full bg-blush/55 border border-gold/40 text-[11px] text-wine font-medium">${escapeHTML(v)}</span>`).join('')}
              </div>
            </div>
          ` : ''}
          ${p.secretNickname ? `
            <div class="flex justify-between gap-4 border-b border-gold/20 pb-2.5">
              <span class="text-[11px] uppercase tracking-wider text-inkLight">Also Known As</span>
              <span class="text-sm font-hand text-xl text-wine text-right leading-none">${escapeHTML(p.secretNickname)}</span>
            </div>
          ` : ''}
          ${p.savedQuestion ? `
            <div class="flex flex-col gap-1 border-b border-gold/20 pb-3">
              <span class="text-[11px] uppercase tracking-wider text-inkLight">Saved Question</span>
              <span class="text-sm font-serif italic text-ink/90 leading-snug">“${escapeHTML(p.savedQuestion)}”</span>
            </div>
          ` : ''}
          <div class="flex justify-between gap-4 pb-1">
            <span class="text-[11px] uppercase tracking-wider text-inkLight">Destination</span>
            <span class="text-sm font-serif italic text-wine text-right">Secret Surprise ✨ (Trust me)</span>
          </div>
        </div>

        <div class="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <button id="downloadTicketBtn" type="button" class="px-6 py-3 rounded-full bg-wine text-parchment text-xs font-medium tracking-wide shadow-lg hover:bg-[#581626] transition">
            Save Keepsake Image
          </button>
          <button id="copyTicketBtn" type="button" class="px-6 py-3 rounded-full border border-wine/30 text-wine text-xs font-medium hover:bg-blush/40 transition">
            Copy Details
          </button>
        </div>
      </div>
    `;

    document.getElementById('downloadTicketBtn').addEventListener('click', () => {
      exportKeepsakePNG(p, formattedDate, dressDisplay);
    });

    document.getElementById('copyTicketBtn').addEventListener('click', () => {
      const extraLines = [];
      if (p.vibeSummary) extraLines.push(`Date Vibe: ${p.vibeSummary}`);
      if (p.secretNickname) extraLines.push(`Also Known As: ${p.secretNickname}`);
      if (p.savedQuestion) extraLines.push(`Saved Question: ${p.savedQuestion}`);
      const extraBlock = extraLines.length ? `\n${extraLines.join('\n')}` : '';

      const text = `Our First Date Keepsake\nFor: Naina / Meet · From: Aryan / Masala Dosa\nMeeting Spot: ${p.metroStation}\nDate: ${formattedDate} at ${p.time}\nDress Code: ${dressDisplay}${extraBlock}\nDestination: Secret Surprise (Trust me)`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          () => showToast('Keepsake details copied!', '📋'),
          () => fallbackCopy(text)
        );
      } else {
        fallbackCopy(text);
      }
    });
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('Keepsake details copied!', '📋');
  }

  function wrapLines(ctx, text, maxWidth, maxLines = 3) {
    const words = String(text).split(/\s+/);
    const lines = [];
    let current = '';
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = w;
        if (lines.length === maxLines - 1) break;
      } else {
        current = test;
      }
    }
    if (current && lines.length < maxLines) lines.push(current);
    return lines;
  }

  function exportKeepsakePNG(p, formattedDate, dressDisplay) {
    const c = document.getElementById('keepsakeExportCanvas');
    const ctx = c.getContext('2d');
    const dark = isCandlelight();

    const rows = [
      { key: 'MEETING SPOT', val: p.metroStation, font: 'italic 36px Georgia, serif', lineH: 44, maxLines: 2 },
      { key: 'DATE', val: formattedDate, font: 'italic 36px Georgia, serif', lineH: 44, maxLines: 1 },
      { key: 'TIME', val: p.time, font: 'italic 36px Georgia, serif', lineH: 44, maxLines: 1 },
      { key: 'DRESS CODE', val: dressDisplay, font: 'italic 34px Georgia, serif', lineH: 42, maxLines: 2 },
    ];
    if (p.vibeSummary) {
      rows.push({ key: 'DATE VIBE', val: p.vibeSummary, font: 'italic 29px Georgia, serif', lineH: 38, maxLines: 2 });
    }
    if (p.secretNickname) {
      rows.push({ key: 'ALSO KNOWN AS', val: p.secretNickname, font: 'italic 36px Georgia, serif', lineH: 44, maxLines: 2 });
    }
    if (p.savedQuestion) {
      rows.push({ key: 'SAVED QUESTION', val: `“${p.savedQuestion}”`, font: 'italic 29px Georgia, serif', lineH: 39, maxLines: 3 });
    }
    rows.push({ key: 'DESTINATION', val: 'Secret Surprise (Trust me)', font: 'italic 36px Georgia, serif', lineH: 44, maxLines: 1 });

    // Pre-measure lines to pick a clean dynamic canvas height
    c.width = 1080;
    const measured = rows.map(r => {
      ctx.font = r.font;
      const lines = wrapLines(ctx, r.val, 820, r.maxLines);
      return { ...r, lines, blockH: 36 + lines.length * r.lineH + 54 };
    });

    const totalRowsH = measured.reduce((sum, r) => sum + r.blockH, 0);
    c.height = Math.max(1350, 440 + totalRowsH + 130);

    // Paint background respecting active theme
    ctx.fillStyle = dark ? '#1E1317' : '#FAF3EB';
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.strokeStyle = dark ? '#E2BA78' : '#C59B5F';
    ctx.lineWidth = 5;
    ctx.strokeRect(56, 56, c.width - 112, c.height - 112);

    ctx.strokeStyle = dark ? 'rgba(226,186,120,0.3)' : 'rgba(197,155,95,0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(74, 74, c.width - 148, c.height - 148);

    ctx.textAlign = 'center';
    ctx.fillStyle = dark ? '#F0CEC7' : '#6B1D2F';
    ctx.font = 'italic 68px Georgia, serif';
    ctx.fillText('Our First Date Keepsake', c.width / 2, 225);

    ctx.fillStyle = dark ? '#CCB4AC' : '#5C4348';
    ctx.font = '32px Georgia, serif';
    ctx.fillText('For Naina / Meet  ·  From Aryan / Masala Dosa', c.width / 2, 295);

    ctx.strokeStyle = dark ? 'rgba(240,206,199,0.25)' : 'rgba(107,29,47,0.22)';
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(140, 365);
    ctx.lineTo(c.width - 140, 365);
    ctx.stroke();
    ctx.setLineDash([]);

    let y = 455;
    measured.forEach(r => {
      ctx.fillStyle = dark ? '#E2BA78' : '#C59B5F';
      ctx.font = '22px sans-serif';
      ctx.fillText(r.key, c.width / 2, y);

      ctx.fillStyle = dark ? '#F5EAE0' : '#2E1F22';
      ctx.font = r.font;
      r.lines.forEach((ln, idx) => {
        ctx.fillText(ln, c.width / 2, y + 48 + idx * r.lineH);
      });
      y += r.blockH;
    });

    ctx.fillStyle = dark ? 'rgba(226,186,120,0.65)' : 'rgba(107,29,47,0.45)';
    ctx.font = 'italic 24px Georgia, serif';
    ctx.fillText('folded in ink · 2026', c.width / 2, c.height - 96);

    const a = document.createElement('a');
    a.download = 'our-first-date-keepsake.png';
    a.href = c.toDataURL('image/png');
    a.click();
    showToast('Keepsake image saved!', '✨');
  }

  /* ------------------------------------------------------------------------
     12. Wire Up UI
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    renderEnvelopes();
    renderSideAStrip();
    loopAmb();

    if ((CFG.CUSTOM_SONG_URL || '').trim()) {
      document.getElementById('customSongOption').classList.remove('hidden');
    }

    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      const next = isCandlelight() ? 'parchment' : 'candlelight';
      applyTheme(next, true);
      showToast(next === 'candlelight' ? 'Candlelight mode on' : 'Parchment mode on', next === 'candlelight' ? '🕯️' : '☀️');
    });

    // Hero heart triple-tap Easter egg
    const heartBtn = document.getElementById('heroSecretHeart');
    let heartTapCount = 0;
    let heartTapTimer = null;
    if (heartBtn) {
      heartBtn.addEventListener('click', () => {
        heartTapCount += 1;
        clearTimeout(heartTapTimer);
        heartBtn.classList.remove('pulse-1', 'pulse-2');
        void heartBtn.offsetWidth; // restart pulse cleanly

        if (heartTapCount === 1) {
          heartBtn.classList.add('pulse-1');
          heartTapTimer = setTimeout(() => { heartTapCount = 0; }, 1300);
        } else if (heartTapCount === 2) {
          heartBtn.classList.add('pulse-2');
          heartTapTimer = setTimeout(() => { heartTapCount = 0; }, 1300);
        } else {
          heartTapCount = 0;
          openSecretNote();
        }
      });
    }

    document.getElementById('closeSecretNoteBtn').addEventListener('click', closeSecretNote);
    document.getElementById('secretNoteModal').addEventListener('click', (e) => {
      if (e.target.id === 'secretNoteModal') closeSecretNote();
    });

    document.getElementById('foldKeepBtn').addEventListener('click', closeLetterModal);
    document.getElementById('closeLetterIconBtn').addEventListener('click', closeLetterModal);
    document.getElementById('letterModal').addEventListener('click', (e) => {
      if (e.target.id === 'letterModal') closeLetterModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const secretModal = document.getElementById('secretNoteModal');
        if (secretModal && !secretModal.classList.contains('hidden')) {
          closeSecretNote();
        } else {
          closeLetterModal();
        }
      }
    });

    document.getElementById('enterWithMusicBtn').addEventListener('click', () => {
      audio.start();
      document.getElementById('introOverlay').classList.add('opacity-0', 'pointer-events-none');
      setTimeout(() => document.getElementById('introOverlay').classList.add('hidden'), 650);
    });

    document.getElementById('enterQuietlyBtn').addEventListener('click', () => {
      document.getElementById('introOverlay').classList.add('opacity-0', 'pointer-events-none');
      setTimeout(() => document.getElementById('introOverlay').classList.add('hidden'), 650);
    });

    document.getElementById('scrollToLettersBtn').addEventListener('click', () => {
      document.getElementById('lettersSection').scrollIntoView({ behavior: 'smooth' });
    });

    // Side A Spotify popup controls
    document.getElementById('spotifyPillBtn').addEventListener('click', () => {
      const popup = document.getElementById('spotifyPopup');
      if (popup.classList.contains('hidden')) {
        window.__openSpotifyPopup();
      } else if (isSpotifyMinimized) {
        setSpotifyMinimized(false);
      } else {
        setSpotifyMinimized(true);
      }
    });
    document.getElementById('spotifyMinBtn').addEventListener('click', () => {
      setSpotifyMinimized(!isSpotifyMinimized);
    });
    document.getElementById('spotifyCloseBtn').addEventListener('click', closeSpotifyPopup);
    document.getElementById('spotifyBgToggleBtn').addEventListener('click', () => {
      audio.toggle();
    });

    document.getElementById('musicToggleBtn').addEventListener('click', () => audio.toggle());
    document.getElementById('moodMenuBtn').addEventListener('click', () => {
      document.getElementById('moodDropdown').classList.toggle('hidden');
    });
    document.querySelectorAll('.mood-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        audio.setMood(btn.dataset.mood);
        document.getElementById('moodDropdown').classList.add('hidden');
      });
    });

    document.addEventListener('click', (e) => {
      const wrap = document.getElementById('musicPillWrap');
      if (!wrap.contains(e.target)) {
        document.getElementById('moodDropdown').classList.add('hidden');
      }
    });
  });
})();
