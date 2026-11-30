/* GreenVLA 2.0 Project Page v2 — Interactive Controls & Diagrams */
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text = null) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    if (text !== null) n.textContent = text;
    return n;
  };
  const addArrowDefs = (svg, prefix, colors) => {
    const defs = el('defs');
    for (const [name, fill] of Object.entries(colors)) {
      const mk = el('marker', {
        id: `${prefix}-${name}`,
        viewBox: '0 0 10 10',
        refX: 8,
        refY: 5,
        markerWidth: 6.5,
        markerHeight: 6.5,
        orient: 'auto-start-reverse'
      });
      mk.appendChild(el('path', { d: 'M1,1.5 L8.5,5 L1,8.5 z', fill }));
      defs.appendChild(mk);
    }
    svg.appendChild(defs);
  };

  /* 1. Scroll Progress, TOC Rail & Header Dropdown */
  const progressBar = document.getElementById('progress-bar');
  const tocRail = document.getElementById('toc-rail');
  const heroSec = document.getElementById('top');
  const updateScrollUI = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    if (progressBar) progressBar.style.width = pct.toFixed(2) + '%';
    if (tocRail && heroSec) {
      tocRail.classList.toggle('visible', heroSec.getBoundingClientRect().bottom < 120);
    }
  };
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  updateScrollUI();

  const ddBtn = document.getElementById('nav-dd-btn');
  const ddMenu = document.getElementById('nav-dd-menu');
  if (ddBtn && ddMenu) {
    const closeDD = () => { ddMenu.classList.remove('open'); ddBtn.setAttribute('aria-expanded', 'false'); };
    ddBtn.addEventListener('click', e => {
      e.stopPropagation();
      const open = ddMenu.classList.toggle('open');
      ddBtn.setAttribute('aria-expanded', String(open));
    });
    ddMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeDD));
    document.addEventListener('click', e => {
      if (!ddMenu.contains(e.target) && !ddBtn.contains(e.target)) closeDD();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDD(); });
  }

  const spyIds = ['domains', 'architecture', 'data', 'results', 'cite'];
  const spyEls = spyIds.map(id => document.getElementById(id)).filter(Boolean);
  const allTocLinks = [...document.querySelectorAll('.toc-rail a, .nav-dd-menu a')];
  const topNavLinks = [...document.querySelectorAll('.site-nav > a')];

  const updateActiveSection = () => {
    const doc = document.documentElement;
    let activeId = spyEls[0]?.id || 'domains';
    if (window.innerHeight + window.scrollY >= doc.scrollHeight - 48) {
      activeId = 'cite';
    } else {
      for (const s of spyEls) {
        if (s.getBoundingClientRect().top <= 145) activeId = s.id;
      }
    }
    allTocLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + activeId));
    topNavLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + activeId));
  };
  window.addEventListener('scroll', updateActiveSection, { passive: true });
  window.addEventListener('resize', updateActiveSection, { passive: true });
  updateActiveSection();

  /* 2. Hero Replay, Play/Pause & Reduced Motion */
  const heroVideo = document.getElementById('hero-video');
  const heroReplay = document.getElementById('hero-replay');
  const heroToggle = document.getElementById('hero-toggle');
  const syncHeroToggle = () => {
    if (!heroVideo || !heroToggle) return;
    heroToggle.textContent = heroVideo.paused ? 'Play' : 'Pause';
    heroToggle.setAttribute('aria-label', heroVideo.paused ? 'Play video' : 'Pause video');
  };
  if (heroVideo && reducedMotion) heroVideo.pause();
  if (heroVideo && heroToggle) {
    heroToggle.addEventListener('click', () => {
      if (heroVideo.paused) {
        heroVideo.dataset.userPaused = 'false';
        heroVideo.play().catch(() => {});
      } else {
        heroVideo.dataset.userPaused = 'true';
        heroVideo.pause();
      }
    });
    heroVideo.addEventListener('play', syncHeroToggle);
    heroVideo.addEventListener('pause', syncHeroToggle);
    syncHeroToggle();
  }
  if (heroVideo && heroReplay) {
    heroReplay.addEventListener('click', () => {
      heroVideo.currentTime = 0;
      heroVideo.play().catch(() => {});
    });
  }
  if (reducedMotion) {
    document.querySelectorAll('.hub-media video').forEach(v => v.pause());
  } else if ('IntersectionObserver' in window) {
    // Auto-play videos when scrolled into view and pause offscreen to keep decoding smooth
    const scrollVideos = [
      ...document.querySelectorAll('#hero-video, .hub-media video, #uas-3d-video, #sphere-preview-video, .res-video-frame video, #res-vqa-video, .wcm-episode video')
    ];
    scrollVideos.forEach(v => {
      v.addEventListener('play', () => {
        delete v.dataset.userPaused;
        delete v.dataset.autoPaused;
      });
      v.addEventListener('pause', () => {
        if (v.dataset.autoPaused === 'true') {
          delete v.dataset.autoPaused;
          return;
        }
        if (v.dataset.scrubbing === 'true' || v.ended) return;
        v.dataset.userPaused = 'true';
      });
    });

    const vidObs = new IntersectionObserver(entries => {
      const isMob = window.matchMedia('(max-width: 680px)').matches;
      for (const e of entries) {
        const v = e.target;
        if (e.isIntersecting) {
          if (v.id === 'uas-3d-video' && isMob) continue;
          if (v.closest('[hidden]') || v.dataset.userPaused === 'true' || v.dataset.scrubbing === 'true') continue;
          v.muted = true;
          v.play().catch(() => {});
        } else if (!v.paused) {
          v.dataset.autoPaused = 'true';
          v.pause();
        }
      }
    }, { threshold: 0.22 });
    scrollVideos.forEach(v => vidObs.observe(v));
  }

  /* 3. Section 1: Unified Action Space + 4-Column Unified Hover Bridge (no clicks/pins, single-pass animation) */
  (function initUnifiedActionHub() {
    const hub = document.getElementById('uas-hub');
    const colZone = document.getElementById('uas-columns-zone');
    const wrap3d = document.getElementById('uas-3d-wrap');
    const chWrap = document.getElementById('uas-channels');
    const chBtns = [...document.querySelectorAll('#uas-channels .uas-pill')];
    const cards = [...document.querySelectorAll('#hub-grid .hub-card')];
    const hits = [...document.querySelectorAll('[data-robot-hit]')];
    const mobTabs = [...document.querySelectorAll('.uas-mob-tab[data-mob-robot]')];
    const iframe = document.getElementById('uas-3d-iframe');
    const fallback = document.getElementById('uas-3d-fallback');
    const uas3dVideo = document.getElementById('uas-3d-video');
    if (!hub || !colZone || !chBtns.length) return;

    const CHANNELS = [
      { key: 'l_arm',  label: 'Left Arm' },
      { key: 'r_arm',  label: 'Right Arm' },
      { key: 'l_hand', label: 'Left Hand' },
      { key: 'r_hand', label: 'Right Hand' },
      { key: 'body',   label: 'Torso' },
      { key: 'legs',   label: 'Legs' },
      { key: 'base',   label: 'Base' }
    ];
    const ROBOTS = [
      { key: 'green',   label: 'Green',          channels: ['l_arm', 'r_arm', 'l_hand', 'r_hand', 'body', 'legs'] },
      { key: 'galaxea', label: 'ALOHA & Arms',   channels: ['l_arm', 'r_arm', 'l_hand', 'r_hand', 'body', 'base'] },
      { key: 'dogster', label: 'Delivery Robots', channels: ['base'] },
      { key: 'car',     label: 'Autonomous Car', channels: ['base'] }
    ];
    const ROBOT_ORDER = ['green', 'galaxea', 'dogster', 'car'];
    const MOB_SHIFT = { green: '-12.5%', galaxea: '-37.5%', dogster: '-62.5%', car: '-87.5%' };
    // Exact 2.3 s sequential robot windows inside media/hub_3d_4robots.mp4 (9.2 s total)
    const MOB_CLIP = {
      green:   [0.02, 2.26],
      galaxea: [2.32, 4.56],
      dogster: [4.62, 6.86],
      car:     [6.92, 9.14]
    };
    const CH_BY_KEY = Object.fromEntries(CHANNELS.map(c => [c.key, c]));
    const ROB_BY_KEY = Object.fromEntries(ROBOTS.map(r => [r.key, r]));
    const mobMedia = window.matchMedia('(max-width: 680px)');
    let activeMobRobot = 'green';
    let mobClipEnd = null;
    let mobClipRaf = 0;

    function stopMob3dClip() {
      if (mobClipRaf) {
        cancelAnimationFrame(mobClipRaf);
        mobClipRaf = 0;
      }
      mobClipEnd = null;
      if (uas3dVideo && !uas3dVideo.paused) {
        uas3dVideo.dataset.autoPaused = 'true';
        uas3dVideo.pause();
      }
    }

    function seekMob3dRest(key) {
      if (!uas3dVideo || !MOB_CLIP[key]) return;
      stopMob3dClip();
      uas3dVideo.loop = false;
      const restTime = MOB_CLIP[key][1];
      const applySeek = () => {
        if (!mobMedia.matches || mobClipEnd !== null) return;
        try { uas3dVideo.currentTime = restTime; } catch (_) {}
      };
      if (uas3dVideo.readyState >= 1) applySeek();
      else uas3dVideo.addEventListener('loadedmetadata', applySeek, { once: true });
    }

    function playMob3dOnce(key) {
      if (!uas3dVideo || !MOB_CLIP[key] || !mobMedia.matches) return;
      stopMob3dClip();
      uas3dVideo.loop = false;
      const [start, end] = MOB_CLIP[key];
      if (reducedMotion) {
        seekMob3dRest(key);
        return;
      }
      mobClipEnd = end;
      const startPlay = () => {
        if (!mobMedia.matches || mobClipEnd !== end) return;
        try { uas3dVideo.currentTime = start; } catch (_) {}
        delete uas3dVideo.dataset.userPaused;
        uas3dVideo.muted = true;
        uas3dVideo.play().catch(() => {});
        const tick = () => {
          if (!mobMedia.matches || mobClipEnd !== end) {
            mobClipRaf = 0;
            return;
          }
          if (uas3dVideo.currentTime >= end || uas3dVideo.ended) {
            stopMob3dClip();
            return;
          }
          mobClipRaf = requestAnimationFrame(tick);
        };
        mobClipRaf = requestAnimationFrame(tick);
      };
      if (uas3dVideo.readyState >= 1) startPlay();
      else uas3dVideo.addEventListener('loadedmetadata', startPlay, { once: true });
    }

    function selectMobRobot(key, userTriggered) {
      const rob = ROB_BY_KEY[key];
      if (!rob) return;
      activeMobRobot = key;
      const activeChs = new Set(rob.channels);
      mobTabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.mobRobot === key)));
      if (wrap3d && MOB_SHIFT[key]) {
        wrap3d.style.setProperty('--mob-shift', MOB_SHIFT[key]);
      }
      chBtns.forEach(b => {
        const on = activeChs.has(b.dataset.ch);
        b.classList.toggle('is-mob-on', on);
        b.classList.toggle('is-mob-off', !on);
      });
      if (mobMedia.matches) {
        if (userTriggered) playMob3dOnce(key);
        else seekMob3dRest(key);
      }
      cards.forEach(c => {
        const isActive = c.dataset.robot === key;
        c.classList.toggle('is-mob-active', isActive);
        if (!mobMedia.matches) return;
        const vid = c.querySelector('video');
        if (!vid) return;
        if (isActive) {
          if (!reducedMotion && (userTriggered || vid.dataset.userPaused !== 'true')) {
            delete vid.dataset.userPaused;
            vid.muted = true;
            vid.play().catch(() => {});
          }
        } else if (!vid.paused) {
          vid.dataset.autoPaused = 'true';
          vid.pause();
        }
      });
    }

    mobTabs.forEach(t => {
      t.addEventListener('click', () => selectMobRobot(t.dataset.mobRobot, true));
    });
    selectMobRobot(activeMobRobot, false);

    // Live 3D embed bridge (auto-activates when local robot3d-studio on :8791 is reachable)
    let embedReady = false;
    const postTo3D = msg => {
      if (!embedReady || !iframe || !iframe.contentWindow) return;
      iframe.contentWindow.postMessage(msg, '*');
    };
    const isLocalHost = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
    if (isLocalHost && iframe) {
      fetch('http://127.0.0.1:8791/viewer.html', { mode: 'no-cors' })
        .then(() => {
          iframe.src = 'http://127.0.0.1:8791/viewer.html?scene=demo_interactive_4robots&embed=1';
          iframe.hidden = false;
          if (fallback) fallback.hidden = true;
          if (wrap3d) wrap3d.classList.remove('is-fallback');
          iframe.addEventListener('load', () => {
            embedReady = true;
            // Sync current hover state if user already entered before load
            if (curMode === 'channel' && curKey) {
              postTo3D({ type: 'greenvla:highlightChannel', channel: curKey });
            } else if (curMode === 'robot' && curKey) {
              postTo3D({ type: 'greenvla:focusRobot', robot: curKey, trigger: true });
            }
          }, { once: true });
        })
        .catch(() => { /* keep seamless MP4 fallback */ });
    }

    // Pure hover state — deduped so moving inside a column or clicking NEVER re-triggers or teleports!
    let curMode = null;
    let curKey = null;

    function setFocus(mode, key) {
      if (mode === curMode && key === curKey) return;
      curMode = mode;
      curKey = key;

      const hasFocus = Boolean(mode && key);
      hub.classList.toggle('has-focus', hasFocus);

      const activeChs = new Set();
      const activeRobs = new Set();

      if (mode === 'channel' && CH_BY_KEY[key]) {
        activeChs.add(key);
        ROBOTS.forEach(r => { if (r.channels.includes(key)) activeRobs.add(r.key); });
        postTo3D({ type: 'greenvla:focusRobot', robot: null, trigger: false });
        postTo3D({ type: 'greenvla:highlightChannel', channel: key });
      } else if (mode === 'robot' && ROB_BY_KEY[key]) {
        activeRobs.add(key);
        ROB_BY_KEY[key].channels.forEach(ck => activeChs.add(ck));
        postTo3D({ type: 'greenvla:highlightChannel', channel: null });
        postTo3D({ type: 'greenvla:focusRobot', robot: key, trigger: true });
      } else {
        postTo3D({ type: 'greenvla:highlightChannel', channel: null });
        postTo3D({ type: 'greenvla:focusRobot', robot: null, trigger: false });
      }

      chBtns.forEach(b => b.classList.toggle('is-hot', activeChs.has(b.dataset.ch)));
      cards.forEach(c => c.classList.toggle('is-hot', activeRobs.has(c.dataset.robot)));
      hits.forEach(h => h.classList.toggle('is-hot', mode === 'robot' && activeRobs.has(h.dataset.robotHit)));
    }

    // 1. Unified 4-column rectangular hover zone (captures 3D robot + video card + gap seamlessly)
    colZone.addEventListener('pointermove', e => {
      if (mobMedia.matches) return;
      const rect = colZone.getBoundingClientRect();
      if (!rect.width) return;
      const frac = Math.max(0, Math.min(0.9999, (e.clientX - rect.left) / rect.width));
      const idx = Math.floor(frac * ROBOT_ORDER.length);
      setFocus('robot', ROBOT_ORDER[idx]);
    });
    colZone.addEventListener('pointerleave', () => {
      if (curMode === 'robot') setFocus(null, null);
    });

    // Keyboard accessibility for video cards
    cards.forEach(c => {
      c.addEventListener('focus', () => { if (!mobMedia.matches) setFocus('robot', c.dataset.robot); });
      c.addEventListener('blur', () => { if (curMode === 'robot' && curKey === c.dataset.robot) setFocus(null, null); });
    });

    // 2. Channel pills pure hover (lights up matching robots + joint color / base trajectory while hovered)
    chBtns.forEach(btn => {
      const k = btn.dataset.ch;
      btn.addEventListener('mouseenter', () => { if (!mobMedia.matches) setFocus('channel', k); });
      btn.addEventListener('focus', () => { if (!mobMedia.matches) setFocus('channel', k); });
      btn.addEventListener('mouseleave', () => { if (curMode === 'channel' && curKey === k) setFocus(null, null); });
      btn.addEventListener('blur', () => { if (curMode === 'channel' && curKey === k) setFocus(null, null); });
    });
    if (chWrap) {
      chWrap.addEventListener('mouseleave', () => { if (curMode === 'channel') setFocus(null, null); });
    }
    hub.addEventListener('mouseleave', () => setFocus(null, null));

    const handleMobResize = () => {
      if (mobMedia.matches) {
        setFocus(null, null);
        selectMobRobot(activeMobRobot, false);
      } else {
        if (mobClipRaf) {
          cancelAnimationFrame(mobClipRaf);
          mobClipRaf = 0;
        }
        mobClipEnd = null;
        if (uas3dVideo) {
          uas3dVideo.loop = true;
          if (!reducedMotion && uas3dVideo.dataset.userPaused !== 'true') {
            uas3dVideo.muted = true;
            uas3dVideo.play().catch(() => {});
          }
        }
        if (!reducedMotion) {
          cards.forEach(c => {
            const vid = c.querySelector('video');
            if (vid && vid.dataset.userPaused !== 'true') {
              vid.muted = true;
              vid.play().catch(() => {});
            }
          });
        }
      }
    };
    if (mobMedia.addEventListener) mobMedia.addEventListener('change', handleMobResize);
  })();

  /* 4. Section 2: Interactive Architecture — GPU-Accelerated Live Elements (Frames, Proprio, Meta) */
  const archCanvas = document.getElementById('arch-canvas');
  const archSvgLayer = document.getElementById('arch-svg-layer');
  const framesTrigger = document.getElementById('at-frames-trigger');
  const proprioTrigger = document.getElementById('at-proprio-trigger');
  const proprioRTrigger = document.getElementById('at-proprio-r-trigger');
  const metaTrigger = document.getElementById('at-meta-trigger');
  const l1Btn = document.getElementById('at-l1-btn');
  const vqaBtn = document.getElementById('at-vqa-btn');
  const focusBackdrop = document.getElementById('at-focus-backdrop');
  const closeBtns = [...document.querySelectorAll('[data-close-focus]')];
  const teaserLinks = [...document.querySelectorAll('[data-teaser-link]')];
  const liveFrames = [...document.querySelectorAll('.at-live-frame')];
  const liveProps = [...document.querySelectorAll('.at-live-prop:not(.at-live-prop-r)')];
  const livePropsR = [...document.querySelectorAll('.at-live-prop-r')];
  const liveMeta = document.getElementById('at-live-meta');
  const metaStarEls = [...document.querySelectorAll('#alm-stars .alm-star')];
  const metaBadgeEl = document.getElementById('alm-badge');

  // Sampled real WCM curve points (x: 24.6..403.6) for smooth continuous left-to-right playback
  const WCM_VAL_PTS = [
    [24.6,60.8],[48.0,57.2],[71.5,54.7],[94.9,51.3],[124.1,48.4],[153.3,49.0],[179.4,47.6],
    [206.1,43.9],[223.6,40.5],[235.3,62.5],[241.1,64.8],[252.8,46.8],[270.4,36.9],[299.7,34.9],
    [328.9,31.5],[356.2,25.4],[380.2,18.6],[403.6,11.5]
  ];
  const WCM_ADV_PTS = [
    [24.6,31.9],[48.7,38.4],[72.8,37.2],[90.3,44.0],[119.5,41.5],[148.9,37.7],[167.7,40.9],
    [173.5,53.3],[179.4,58.7],[185.2,57.6],[196.9,40.2],[220.3,39.0],[232.1,24.3],[237.9,17.5],
    [249.6,25.5],[267.2,38.4],[297.0,34.7],[332.2,27.3],[371.8,24.8],[402.8,25.6]
  ];
  const interpY = (pts, x) => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) {
        const t = (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
        return pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1]);
      }
    }
    return pts[pts.length - 1][1];
  };

  const WCM_PHASE_X = { approach: 96, miss: 179.4, recovery: 242 };
  const wcmPhaseBtns = [...document.querySelectorAll('[data-wcm-phase]')];
  const wcmVCur = document.getElementById('at-wcm-v-cur');
  const wcmVDot = document.getElementById('at-wcm-v-dot');
  const wcmACur = document.getElementById('at-wcm-a-cur');
  const wcmADot = document.getElementById('at-wcm-a-dot');
  const wcmValReadout = document.getElementById('at-wcm-val-readout');
  const wcmStage = document.getElementById('at-wcm-stage');

  let lastStarSig = '';
  function setMetaStars(count, tone = 'neutral', badgeText = null) {
    const sig = `${count}|${tone}|${badgeText}`;
    if (sig === lastStarSig) return;
    lastStarSig = sig;
    metaStarEls.forEach((s, i) => s.classList.toggle('is-lit', i < count));
    if (liveMeta) {
      liveMeta.classList.toggle('is-low-score', tone === 'low');
      liveMeta.classList.toggle('is-high-score', tone === 'high');
    }
    if (metaBadgeEl && badgeText !== null) metaBadgeEl.textContent = badgeText;
  }

  function renderWcmAtX(x) {
    const cx = Math.max(24.6, Math.min(402.8, x));
    const vy = interpY(WCM_VAL_PTS, cx);
    const ay = interpY(WCM_ADV_PTS, cx);

    let phase = 'approach';
    let stars = 4;
    let tone = 'high';
    let color = '#13946a';
    let badge = 'normal · good';
    let readout = 'Normal progress';

    if (cx >= 168 && cx <= 198) {
      phase = 'miss';
      stars = 2;
      tone = 'low';
      color = '#dc2626';
      badge = 'missed grasp · low';
      readout = 'Quality drop';
    } else if (cx > 224) {
      phase = 'recovery';
      stars = 5;
      tone = 'high';
      color = '#13946a';
      badge = 'recovery · high';
      readout = 'Corrective retry';
    }

    wcmPhaseBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.wcmPhase === phase)));
    if (wcmVCur) { wcmVCur.setAttribute('x1', cx.toFixed(1)); wcmVCur.setAttribute('x2', cx.toFixed(1)); wcmVCur.setAttribute('stroke', color); }
    if (wcmVDot) { wcmVDot.setAttribute('cx', cx.toFixed(1)); wcmVDot.setAttribute('cy', vy.toFixed(1)); wcmVDot.setAttribute('fill', color); }
    if (wcmACur) { wcmACur.setAttribute('x1', cx.toFixed(1)); wcmACur.setAttribute('x2', cx.toFixed(1)); wcmACur.setAttribute('stroke', color); }
    if (wcmADot) { wcmADot.setAttribute('cx', cx.toFixed(1)); wcmADot.setAttribute('cy', ay.toFixed(1)); wcmADot.setAttribute('fill', color); }
    if (wcmValReadout) { wcmValReadout.textContent = readout; wcmValReadout.style.color = color; }
    setMetaStars(stars, tone, badge);
  }

  let wcmLoopRaf = null;
  let wcmLoopStart = 0;
  let wcmManualHold = false;
  const WCM_LOOP_MS = 6400;

  function stopWcmLoop() {
    if (wcmLoopRaf) cancelAnimationFrame(wcmLoopRaf);
    wcmLoopRaf = null;
  }
  function startWcmLoop() {
    stopWcmLoop();
    wcmManualHold = false;
    wcmLoopStart = performance.now();
    renderWcmAtX(24.6);
    if (reducedMotion) { renderWcmAtX(242); return; }
    const step = now => {
      if (!archCanvas || !archCanvas.classList.contains('is-meta-open')) { stopWcmLoop(); return; }
      if (!wcmManualHold) {
        const frac = ((now - wcmLoopStart) % WCM_LOOP_MS) / WCM_LOOP_MS;
        renderWcmAtX(24.6 + frac * (402.8 - 24.6));
      }
      wcmLoopRaf = requestAnimationFrame(step);
    };
    wcmLoopRaf = requestAnimationFrame(step);
  }

  wcmPhaseBtns.forEach(b => b.addEventListener('click', () => {
    wcmManualHold = true;
    renderWcmAtX(WCM_PHASE_X[b.dataset.wcmPhase] || 242);
  }));
  if (wcmStage) {
    wcmStage.addEventListener('pointerenter', () => { wcmManualHold = true; });
    wcmStage.addEventListener('pointerleave', () => {
      if (archCanvas && archCanvas.classList.contains('is-meta-open')) {
        wcmManualHold = false;
        wcmLoopStart = performance.now();
      }
    });
    wcmStage.addEventListener('pointermove', e => {
      if (!archCanvas || !archCanvas.classList.contains('is-meta-open')) return;
      const rect = wcmStage.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      renderWcmAtX(24.6 + frac * (402.8 - 24.6));
    });
  }

  if (archCanvas) {
    let activeFocus = null;
    let elevTimers = { frames: null, proprio: null, 'proprio-r': null, meta: null };
    let animPauseTimer = null;
    let shimmerTimer = null;

    const pauseBgSvg = pause => {
      if (!archSvgLayer || typeof archSvgLayer.pauseAnimations !== 'function') return;
      if (pause) archSvgLayer.pauseAnimations();
      else archSvgLayer.unpauseAnimations();
    };

    const triggerStarShimmerOnce = () => {
      if (!liveMeta || activeFocus) return;
      liveMeta.classList.remove('is-shimmering');
      void liveMeta.offsetWidth;
      liveMeta.classList.add('is-shimmering');
      clearTimeout(shimmerTimer);
      shimmerTimer = setTimeout(() => liveMeta.classList.remove('is-shimmering'), 820);
    };

    const archTheatre = document.getElementById('arch-theatre');
    const archScroll = document.getElementById('arch-scroll');
    const mobileCard = document.getElementById('arch-mobile-card');
    const mobileCardBody = document.getElementById('arch-mobile-card-body');
    const mobileClose = document.getElementById('arch-mobile-close');
    const PANEL_IDS = {
      frames: 'at-frames-panel',
      proprio: 'at-proprio-panel',
      'proprio-r': 'at-proprio-panel',
      meta: 'at-meta-panel',
      l1: 'at-l1-panel',
      vqa: 'at-vqa-panel'
    };

    const setFocus = next => {
      if (activeFocus === next) return;
      const prev = activeFocus;
      activeFocus = next;

      clearTimeout(animPauseTimer);
      archCanvas.classList.add('is-animating');
      pauseBgSvg(true);
      if (!next) {
        animPauseTimer = setTimeout(() => {
          archCanvas.classList.remove('is-animating');
          if (!activeFocus) pauseBgSvg(false);
        }, 760);
      }

      archCanvas.classList.toggle('is-focus-open', Boolean(next));
      archCanvas.classList.toggle('is-frames-open', next === 'frames');
      archCanvas.classList.toggle('is-proprio-open', next === 'proprio');
      archCanvas.classList.toggle('is-proprio-r-open', next === 'proprio-r');
      archCanvas.classList.toggle('is-meta-open', next === 'meta');
      archCanvas.classList.toggle('is-l1-open', next === 'l1');
      archCanvas.classList.toggle('is-vqa-open', next === 'vqa');

      if (archTheatre) archTheatre.classList.toggle('has-mobile-focus', Boolean(next));
      if (mobileCard && mobileCardBody) {
        const panelId = next ? PANEL_IDS[next] : null;
        const srcPanel = panelId ? document.getElementById(panelId) : null;
        if (srcPanel) {
          mobileCardBody.innerHTML = '';
          Array.from(srcPanel.children).forEach(child => {
            if (child.classList && child.classList.contains('at-dp-x')) return;
            mobileCardBody.appendChild(child.cloneNode(true));
          });
          mobileCardBody.querySelectorAll('[data-teaser-link]').forEach(link => {
            link.addEventListener('click', () => setFocus(null));
          });
          mobileCard.hidden = false;
        } else {
          mobileCard.hidden = true;
          mobileCardBody.innerHTML = '';
        }
      }
      if (next && archScroll && archScroll.scrollWidth > archScroll.clientWidth + 4) {
        archScroll.scrollTo({ left: 16, behavior: 'smooth' });
      }

      if (framesTrigger) framesTrigger.setAttribute('aria-expanded', String(next === 'frames'));
      if (proprioTrigger) proprioTrigger.setAttribute('aria-expanded', String(next === 'proprio'));
      if (proprioRTrigger) proprioRTrigger.setAttribute('aria-expanded', String(next === 'proprio-r'));
      if (metaTrigger) metaTrigger.setAttribute('aria-expanded', String(next === 'meta'));
      if (l1Btn) l1Btn.setAttribute('aria-expanded', String(next === 'l1'));
      if (vqaBtn) vqaBtn.setAttribute('aria-expanded', String(next === 'vqa'));

      const manageElevation = (key, cls, delayMs) => {
        if (next === key) {
          clearTimeout(elevTimers[key]);
          archCanvas.classList.add(cls);
        } else if (prev === key) {
          clearTimeout(elevTimers[key]);
          elevTimers[key] = setTimeout(() => {
            if (activeFocus !== key) archCanvas.classList.remove(cls);
          }, delayMs);
        }
      };
      manageElevation('frames', 'is-frames-elevated', 720);
      manageElevation('proprio', 'is-proprio-elevated', 660);
      manageElevation('proprio-r', 'is-proprio-r-elevated', 660);
      manageElevation('meta', 'is-meta-elevated', 560);

      if (next === 'meta') {
        renderWcmAtX(24.6);
        setTimeout(() => { if (activeFocus === 'meta') startWcmLoop(); }, 340);
      } else if (prev === 'meta') {
        stopWcmLoop();
        lastStarSig = '';
        setMetaStars(5, 'neutral', 'quality · mode');
      }

      if (!next) {
        archCanvas.classList.remove('is-frames-hover', 'is-proprio-hover', 'is-proprio-r-hover', 'is-meta-hover');
      }
    };

    const toggleFocus = key => setFocus(activeFocus === key ? null : key);
    if (mobileClose) mobileClose.addEventListener('click', () => setFocus(null));

    // Frames bindings
    if (framesTrigger) {
      framesTrigger.addEventListener('click', () => setFocus('frames'));
      framesTrigger.addEventListener('mouseenter', () => archCanvas.classList.add('is-frames-hover'));
      framesTrigger.addEventListener('mouseleave', () => archCanvas.classList.remove('is-frames-hover'));
    }
    liveFrames.forEach(card => {
      card.addEventListener('click', () => toggleFocus('frames'));
      card.addEventListener('mouseenter', () => { if (!activeFocus) archCanvas.classList.add('is-frames-hover'); });
      card.addEventListener('mouseleave', () => archCanvas.classList.remove('is-frames-hover'));
    });

    // Left Proprio bindings (VLM stack)
    if (proprioTrigger) {
      proprioTrigger.addEventListener('click', () => setFocus('proprio'));
      proprioTrigger.addEventListener('mouseenter', () => archCanvas.classList.add('is-proprio-hover'));
      proprioTrigger.addEventListener('mouseleave', () => archCanvas.classList.remove('is-proprio-hover'));
    }
    liveProps.forEach(card => {
      card.addEventListener('click', () => toggleFocus('proprio'));
      card.addEventListener('mouseenter', () => { if (!activeFocus) archCanvas.classList.add('is-proprio-hover'); });
      card.addEventListener('mouseleave', () => archCanvas.classList.remove('is-proprio-hover'));
    });

    // Right Proprio bindings (Action Expert stack — flies out from the RIGHT!)
    if (proprioRTrigger) {
      proprioRTrigger.addEventListener('click', () => setFocus('proprio-r'));
      proprioRTrigger.addEventListener('mouseenter', () => archCanvas.classList.add('is-proprio-r-hover'));
      proprioRTrigger.addEventListener('mouseleave', () => archCanvas.classList.remove('is-proprio-r-hover'));
    }
    livePropsR.forEach(card => {
      card.addEventListener('click', () => toggleFocus('proprio-r'));
      card.addEventListener('mouseenter', () => { if (!activeFocus) archCanvas.classList.add('is-proprio-r-hover'); });
      card.addEventListener('mouseleave', () => archCanvas.classList.remove('is-proprio-r-hover'));
    });

    // Meta bindings (5 stars lit by default, clean one-shot white shimmer on hover!)
    if (metaTrigger) {
      metaTrigger.addEventListener('click', () => setFocus('meta'));
      metaTrigger.addEventListener('mouseenter', () => { archCanvas.classList.add('is-meta-hover'); triggerStarShimmerOnce(); });
      metaTrigger.addEventListener('mouseleave', () => archCanvas.classList.remove('is-meta-hover'));
    }
    if (liveMeta) {
      liveMeta.addEventListener('click', () => toggleFocus('meta'));
      liveMeta.addEventListener('mouseenter', () => {
        if (!activeFocus) { archCanvas.classList.add('is-meta-hover'); triggerStarShimmerOnce(); }
      });
      liveMeta.addEventListener('mouseleave', () => archCanvas.classList.remove('is-meta-hover'));
    }

    if (focusBackdrop) focusBackdrop.addEventListener('click', () => setFocus(null));
    closeBtns.forEach(b => b.addEventListener('click', () => setFocus(null)));
    teaserLinks.forEach(a => a.addEventListener('click', () => setFocus(null)));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && activeFocus) setFocus(null);
    });

    // Elements 4 & 5: One-Directional Left-to-Right Sliding Task Galleries (Spatial & Grounding + Video QA)
    function createGalleryController(cfg) {
      const miniSlides = [...document.querySelectorAll(`#${cfg.miniId} .at-mc-slide`)];
      const miniDots = [...document.querySelectorAll(`#${cfg.miniDotsId} i`)];
      const miniTag = document.getElementById(cfg.tagId);
      const galSlides = [...document.querySelectorAll(`#${cfg.galId} .at-gal-slide`)];
      const galTabs = [...document.querySelectorAll(`[data-gal="${cfg.key}"]`)];
      const stageEl = document.getElementById(cfg.stageId);
      let idx = 0;
      let pausedByHover = false;

      function slidePair(slides, nextIdx) {
        if (!slides.length || nextIdx === idx) return;
        const outEl = slides[idx];
        const inEl = slides[nextIdx];
        if (!outEl || !inEl) return;
        // Snap incoming cleanly to -105% before animating in
        inEl.classList.remove('is-leaving', 'is-cur');
        void inEl.offsetWidth;
        outEl.classList.remove('is-cur');
        outEl.classList.add('is-leaving');
        inEl.classList.add('is-cur');
        setTimeout(() => outEl.classList.remove('is-leaving'), 520);
      }

      function goTo(nextIdx) {
        const n = (nextIdx + cfg.labels.length) % cfg.labels.length;
        if (n === idx) return;
        slidePair(miniSlides, n);
        slidePair(galSlides, n);
        idx = n;
        if (miniTag) miniTag.textContent = cfg.labels[idx];
        miniDots.forEach((d, i) => d.classList.toggle('is-on', i === idx));
        galTabs.forEach((t, i) => t.setAttribute('aria-selected', String(i === idx)));
      }

      galTabs.forEach(t => t.addEventListener('click', () => goTo(Number(t.dataset.idx))));
      if (stageEl) {
        stageEl.addEventListener('pointerenter', () => { pausedByHover = true; });
        stageEl.addEventListener('pointerleave', () => { pausedByHover = false; });
      }
      if (cfg.btnEl) {
        cfg.btnEl.addEventListener('click', () => setFocus(cfg.key));
      }

      if (!reducedMotion) {
        setInterval(() => {
          if (pausedByHover) return;
          // Advance docked mini-slides when idle, or expanded gallery when this gallery is open
          if (activeFocus === null || activeFocus === cfg.key) {
            goTo(idx + 1);
          }
        }, cfg.intervalMs);
      }
    }

    createGalleryController({
      key: 'l1',
      btnEl: l1Btn,
      miniId: 'at-l1-mini',
      miniDotsId: 'at-l1-mini-dots',
      tagId: 'at-l1-tag',
      galId: 'at-l1-viewport',
      stageId: 'at-l1-stage',
      labels: ['BBoxes', 'Pointing', '3D Spatial', 'Captioning'],
      intervalMs: 3400
    });

    createGalleryController({
      key: 'vqa',
      btnEl: vqaBtn,
      miniId: 'at-vqa-mini',
      miniDotsId: 'at-vqa-mini-dots',
      tagId: 'at-vqa-tag',
      galId: 'at-vqa-viewport',
      stageId: 'at-vqa-stage',
      labels: ['Timestamps', 'Next Step', 'State QA', 'Caption'],
      intervalMs: 3900
    });

    // Continuous Actions: Velocity-driven Brownian particle cloud -> smooth-acceleration local sine collapse -> smooth-start fast vertical scatter
    const actionsCanvas = document.getElementById('at-actions-canvas');
    if (actionsCanvas && actionsCanvas.getContext) {
      const ctx = actionsCanvas.getContext('2d');
      const N = 120;
      const CYCLE_S = 7.4;
      const T_CLOUD = 0.24;
      const T_FORM = 0.62;
      const T_HOLD = 0.84;
      const OMEGA = 2.35; // traveling sine phase speed (rad/s)
      const PALETTE = [
        [110, 231, 183], // #6ee7b7
        [52, 211, 153],  // #34d399
        [167, 243, 208], // #a7f3d0
        [94, 234, 212]   // #5eead4
      ];

      let seed = 4219;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      const smootherstep = t => {
        const c = Math.max(0, Math.min(1, t));
        return c * c * c * (c * (c * 6 - 15) + 10);
      };

      // Normalized [0..1] x [0..1] coordinates; zero fixed assignment to sine slots
      const particles = Array.from({ length: N }, (_, i) => ({
        x: 0.05 + ((i + rand()) / N) * 0.90,
        y: 0.12 + rand() * 0.76,
        vx: (rand() - 0.5) * 0.12,
        vy: (rand() - 0.5) * 0.24,
        fx: (rand() - 0.5) * 0.25,
        fy: (rand() - 0.5) * 0.50,
        r: 0.72 + rand() * 0.46,
        yThick: (rand() - 0.5) * 0.085, // organic dotted thickness around wave
        slant: (rand() - 0.5) * 0.18,   // slight personal angle so collapse isn't strictly vertical
        phaseJitter: (rand() - 0.5) * 0.22,
        burstX: 0,
        burstY: 0,
        col: PALETTE[i % PALETTE.length]
      }));
      const order = Array.from({ length: N }, (_, i) => i);

      let cw = 160;
      let ch = 72;
      const resizeActionsCanvas = () => {
        const rect = actionsCanvas.getBoundingClientRect();
        if (rect.width < 10 || rect.height < 10) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        cw = rect.width;
        ch = rect.height;
        actionsCanvas.width = Math.round(cw * dpr);
        actionsCanvas.height = Math.round(ch * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resizeActionsCanvas();
      window.addEventListener('resize', resizeActionsCanvas);
      if ('ResizeObserver' in window) {
        new ResizeObserver(resizeActionsCanvas).observe(actionsCanvas);
      }

      let simTime = 0;
      let wavePhase = 0;
      let burstPrepared = false;
      let lastPull = 0;
      let lastTs = performance.now();
      let isVisible = true;
      let rafId = null;

      const prepareBurst = () => {
        for (let i = 0; i < N; i++) {
          const pt = particles[i];
          // Sample a fresh uniform cloud position across the middle so the wave dissolves into one cohesive cloud (no wall slam / no 2 bands)
          const targetY = 0.16 + rand() * 0.68;
          const targetX = Math.max(0.06, Math.min(0.94, pt.x + (rand() - 0.5) * 0.20));
          pt.burstY = targetY - pt.y;
          pt.burstX = targetX - pt.x;
          // Gently refresh personal offsets so every cycle feels fresh
          pt.yThick = (rand() - 0.5) * 0.085;
          pt.slant = (rand() - 0.5) * 0.18;
        }
        burstPrepared = true;
      };

      const waveAt = (x, phase, pJitter) => {
        const u = (x - 0.05) / 0.90;
        const arg = u * Math.PI * 2.35 - phase + pJitter;
        const k = (Math.PI * 2.35) / 0.90;
        return {
          y: 0.50 + 0.30 * Math.sin(arg),
          vy: -0.30 * OMEGA * Math.cos(arg),
          dydx: 0.30 * k * Math.cos(arg)
        };
      };

      const stepPhysics = dt => {
        simTime += dt;
        wavePhase += OMEGA * dt;
        const p = (simTime % CYCLE_S) / CYCLE_S;

        // Smooth C2 envelopes for every regime — zero sudden velocity jumps
        let pull = 0;
        let wander = 1;
        let burstEnv = 0;
        let postBurstBrake = 0;

        if (p < T_CLOUD) {
          pull = 0;
          wander = 1;
          burstPrepared = false;
        } else if (p < T_FORM) {
          const u = (p - T_CLOUD) / (T_FORM - T_CLOUD);
          pull = smootherstep(u);
          wander = 1 - smootherstep(Math.min(1, u * 1.15));
        } else if (p < T_HOLD) {
          pull = 1;
          wander = 0.03;
        } else {
          const b = (p - T_HOLD) / (1 - T_HOLD);
          if (!burstPrepared) prepareBurst();
          pull = 1 - smootherstep(Math.min(1, b / 0.14));
          // Smooth bell acceleration curve: starts at exact 0 -> fast scatter -> smoothly decays to 0
          if (b < 0.44) {
            const s = Math.sin(Math.PI * (b / 0.44));
            burstEnv = s * s;
          }
          postBurstBrake = smootherstep((b - 0.34) / 0.30) * (1 - smootherstep((b - 0.78) / 0.22));
          wander = smootherstep((b - 0.34) / 0.52);
        }

        // Soft 1D local neighbor spacing along x so unpinned dots stay organically even without fixed slots
        order.sort((a, b) => particles[a].x - particles[b].x);
        const minGap = 0.90 / N;
        const repelStrength = 0.55 + 1.45 * pull;
        for (let k = 0; k < N; k++) {
          const pt = particles[order[k]];
          let repX = 0;
          if (k > 0) {
            const dx = pt.x - particles[order[k - 1]].x;
            if (dx < minGap * 1.15) repX += (minGap * 1.15 - dx) * repelStrength;
          }
          if (k < N - 1) {
            const dx = particles[order[k + 1]].x - pt.x;
            if (dx < minGap * 1.15) repX -= (minGap * 1.15 - dx) * repelStrength;
          }
          pt._repX = repX;
        }

        const dragX = 1.85 + 2.4 * pull + 3.4 * postBurstBrake;
        const dragY = 1.65 + 3.8 * postBurstBrake;
        const stiffnessY = pull * 34.0;
        const dampingY = pull * 8.2;

        for (let i = 0; i < N; i++) {
          const pt = particles[i];

          // Smooth Ornstein-Uhlenbeck Brownian forcing in both X and Y
          const ouRate = 2.6 * dt;
          pt.fx += ((rand() - 0.5) * 0.95 - pt.fx) * ouRate;
          pt.fy += ((rand() - 0.5) * 1.95 - pt.fy) * ouRate;

          let ax = pt.fx * wander + pt._repX - dragX * pt.vx;
          let ay = pt.fy * wander - dragY * pt.vy;

          // Approximate nearest-point attraction onto the moving sine wave (mostly vertical + natural slight angle)
          if (pull > 0.0005) {
            const w = waveAt(pt.x, wavePhase, pt.phaseJitter);
            const targetY = w.y + pt.yThick * (0.68 + 0.32 * (1 - pull));
            const errY = targetY - pt.y;
            ay += stiffnessY * errY + dampingY * (w.vy - pt.vy);

            // Subtle tangential/normal component + personal slant so particles glide organically rather than flat-vertical
            const normSlope = -w.dydx / (1 + w.dydx * w.dydx);
            ax += pull * (errY * (normSlope * 2.2 + pt.slant * 3.8));
          }

          // Smooth-start high-speed scatter acceleration back into a cohesive cloud
          if (burstEnv > 0.0005) {
            ax += pt.burstX * burstEnv * 13.5;
            ay += pt.burstY * burstEnv * 15.5;
          }

          // Soft boundary cushion so dots gently curve back inside the card
          if (pt.x < 0.05) ax += (0.05 - pt.x) * 24;
          else if (pt.x > 0.95) ax -= (pt.x - 0.95) * 24;
          if (pt.y < 0.09) ay += (0.09 - pt.y) * 32;
          else if (pt.y > 0.91) ay -= (pt.y - 0.91) * 32;

          pt.vx += ax * dt;
          pt.vy += ay * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;

          // Hard safety clamp
          if (pt.x < 0.02) { pt.x = 0.02; pt.vx = Math.abs(pt.vx) * 0.4; }
          else if (pt.x > 0.98) { pt.x = 0.98; pt.vx = -Math.abs(pt.vx) * 0.4; }
          if (pt.y < 0.05) { pt.y = 0.05; pt.vy = Math.abs(pt.vy) * 0.35; }
          else if (pt.y > 0.95) { pt.y = 0.95; pt.vy = -Math.abs(pt.vy) * 0.35; }
        }

        lastPull = pull;
        return pull;
      };

      const renderDots = clarity => {
        ctx.clearRect(0, 0, cw, ch);
        const dotAlpha = 0.48 + 0.46 * clarity;
        const haloAlpha = 0.13 * clarity;

        for (let i = 0; i < N; i++) {
          const pt = particles[i];
          const px = pt.x * cw;
          const py = pt.y * ch;
          const [rCol, gCol, bCol] = pt.col;

          if (clarity > 0.30) {
            ctx.beginPath();
            ctx.arc(px, py, pt.r * 2.15, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${haloAlpha.toFixed(3)})`;
            ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(px, py, pt.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${dotAlpha.toFixed(3)})`;
          ctx.fill();
        }
      };

      const actionsCard = actionsCanvas.closest('.at-actions');
      let clickPulseTimer = null;
      const toggleActionsPhase = () => {
        if (reducedMotion || activeFocus) return;
        if (lastPull >= 0.38) {
          // Currently in (or nearly in) sine wave -> immediate smooth burst into cloud
          prepareBurst();
          simTime = (T_HOLD + 0.12 * (1 - T_HOLD)) * CYCLE_S;
        } else {
          // Currently in cloud / scattering -> immediate smooth pull into moving sine wave
          burstPrepared = false;
          for (let i = 0; i < N; i++) {
            particles[i].vx *= 0.35;
            particles[i].vy *= 0.35;
          }
          simTime = (T_CLOUD + 0.44 * (T_FORM - T_CLOUD)) * CYCLE_S;
        }
        if (actionsCard) {
          actionsCard.classList.add('is-clicked');
          clearTimeout(clickPulseTimer);
          clickPulseTimer = setTimeout(() => actionsCard.classList.remove('is-clicked'), 240);
        }
      };
      if (actionsCard) {
        actionsCard.addEventListener('click', toggleActionsPhase);
        actionsCard.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleActionsPhase();
          }
        });
      }

      const tick = now => {
        if (!isVisible) { rafId = null; return; }
        const dt = Math.min(0.032, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        if (!activeFocus) {
          const clarity = stepPhysics(dt);
          renderDots(clarity);
        }
        rafId = requestAnimationFrame(tick);
      };

      if (reducedMotion) {
        // Place dots cleanly along the dotted sine wave for reduced-motion users
        for (let i = 0; i < N; i++) {
          const pt = particles[i];
          const w = waveAt(pt.x, 0.8, pt.phaseJitter);
          pt.y = w.y + pt.yThick * 0.72;
        }
        renderDots(0.95);
      } else {
        if ('IntersectionObserver' in window) {
          const io = new IntersectionObserver(entries => {
            isVisible = entries[0].isIntersecting;
            if (isVisible && !rafId) {
              resizeActionsCanvas();
              lastTs = performance.now();
              rafId = requestAnimationFrame(tick);
            }
          }, { threshold: 0.05 });
          io.observe(archCanvas);
        }
        rafId = requestAnimationFrame(tick);
      }
    }
  }

  /* 6. Section 3.1: Interactive 3D Fibonacci Data Sphere + Live Preview + Market-Cap Treemap */
  (function initDataSphere() {
    const canvas = document.getElementById('corpus-sphere-canvas');
    const treemap = document.getElementById('corpus-treemap');
    const pvVid = document.getElementById('sphere-preview-video');
    const pvDom = document.getElementById('sphere-pv-domain');
    const pvHrs = document.getElementById('sphere-pv-hrs');
    const pvTitle = document.getElementById('sphere-pv-title');
    const pvDesc = document.getElementById('sphere-pv-desc');
    const activeLbl = document.getElementById('sphere-active-lbl');
    if (!canvas || !treemap) return;

    const SPHERE_DOMAINS = [
      {
        key: 'ego', label: 'Egocentric', hrs: '15,646.9 h', color: '#ae8543',
        poster: 'media/sphere/ego_poster.jpg',
        desc: 'First-person human hand-object trajectories mapped to dual Cartesian EEF.',
        clips: [
          ['media/sphere/ego_0.mp4', 'Datalight Pico'],
          ['media/sphere/ego_1.mp4', 'Lightwheel EgoPro'],
          ['media/sphere/ego_2.mp4', 'Datalight Pico'],
          ['media/sphere/ego_3.mp4', 'Lightwheel EgoPro']
        ]
      },
      {
        key: 'umi', label: 'UMI systems', hrs: '9,181.4 h', color: '#557b92',
        poster: 'media/sphere/umi_poster.jpg',
        desc: 'Handheld UMI grippers providing portable metric tool-frame trajectories.',
        clips: [
          ['media/sphere/umi_0.mp4', 'RealOmin'],
          ['media/sphere/umi_1.mp4', 'TeleEmbodied VISTA'],
          ['media/sphere/umi_2.mp4', 'RealOmin'],
          ['media/sphere/umi_3.mp4', 'TeleEmbodied VISTA']
        ]
      },
      {
        key: 'semi', label: 'Semi-humanoids', hrs: '3,905.1 h', color: '#a4523d',
        poster: 'media/sphere/semi_poster.jpg',
        desc: 'Wheeled upper-body platforms pairing dual-arm EEF poses with base yaw.',
        clips: [
          ['media/sphere/semi_0.mp4', 'AgiBot World TwoFinger'],
          ['media/sphere/semi_1.mp4', 'AgiBot G2'],
          ['media/sphere/semi_2.mp4', 'GM100 AgiBot G1'],
          ['media/sphere/semi_3.mp4', 'AgiBot World DexHand']
        ]
      },
      {
        key: 'bimanual', label: 'Bimanual arms', hrs: '2,023.6 h', color: '#687647',
        poster: 'media/sphere/bimanual_poster.jpg',
        desc: 'Dual tabletop arms aligned in joint space and URDF Cartesian views.',
        clips: [
          ['media/sphere/bimanual_0.mp4', 'Galaxea World'],
          ['media/sphere/bimanual_1.mp4', 'ALOHA Fisheye'],
          ['media/sphere/bimanual_2.mp4', 'RDT Bimanual'],
          ['media/sphere/bimanual_3.mp4', 'Biplay']
        ]
      },
      {
        key: 'humanoid', label: 'Humanoids', hrs: '1,073.5 h', color: '#81669a',
        poster: 'media/sphere/humanoid_poster.jpg',
        desc: 'Full-body humanoids: dual arms, hands, head, torso, legs, and base.',
        clips: [
          ['media/sphere/humanoid_0.mp4', 'Green Humanoid'],
          ['media/sphere/humanoid_1.mp4', 'Unitree G1 WBT'],
          ['media/sphere/humanoid_2.mp4', 'Humanoid Everyday H1'],
          ['media/sphere/humanoid_3.mp4', 'RoboMIND TienKung']
        ]
      },
      {
        key: 'single', label: 'Single-arm', hrs: '993.8 h', color: '#45867e',
        poster: 'media/sphere/single_poster.jpg',
        desc: 'Single tabletop arms mapped to canonical Cartesian XYZ and Rot6D.',
        clips: [
          ['media/sphere/single_0.mp4', 'DROID'],
          ['media/sphere/single_1.mp4', 'RoboMIND Franka'],
          ['media/sphere/single_2.mp4', 'DROID'],
          ['media/sphere/single_3.mp4', 'BridgeData']
        ]
      },
      {
        key: 'car', label: 'Vehicles', hrs: '27,054.1 h', color: '#245e48',
        poster: 'media/sphere/car_poster.jpg?v=2',
        desc: 'Multi-camera urban and highway driving logs aligned into ego-base motion channels.',
        clips: [
          ['media/sphere/car_0.mp4?v=2', 'PhysicalAI-AV'],
          ['media/sphere/car_1.mp4?v=2', 'PhysicalAI-AV'],
          ['media/sphere/car_2.mp4?v=2', 'PhysicalAI-AV'],
          ['media/sphere/car_3.mp4?v=2', 'PhysicalAI-AV']
        ]
      },
      {
        key: 'dog', label: 'Delivery robots', hrs: '50.2 h', color: '#252d37',
        poster: 'media/research/webp/335248fee76caade.webp',
        desc: 'Urban delivery robot trajectories with relative base velocity commands.',
        clips: [
          ['media/research/corpus/episode-008.mp4', 'Urban Delivery Route', 'media/research/webp/335248fee76caade.webp'],
          ['media/research/corpus/episode-016.mp4', 'Urban Delivery Route', 'media/research/webp/b392dda223ae8282.webp'],
          ['media/research/corpus/episode-024.mp4', 'Urban Delivery Route', 'media/research/webp/53e641a7b4dc551a.webp'],
          ['media/research/corpus/episode-032.mp4', 'Urban Delivery Route', 'media/research/webp/da0bfb0e10fb1ca1.webp']
        ]
      }
    ];
    const DOM_BY_KEY = Object.fromEntries(SPHERE_DOMAINS.map(d => [d.key, d]));
    const SPHERE_DOM_ORDER = ['ego', 'umi', 'semi', 'bimanual', 'humanoid', 'single', 'car'];

    const tileMap = {};
    treemap.querySelectorAll('.tm-tile[data-dom]').forEach(btn => {
      const dom = DOM_BY_KEY[btn.dataset.dom];
      if (dom && btn.dataset.hours) dom.hrs = btn.dataset.hours + ' h';
      tileMap[btn.dataset.dom] = btn;
    });

    let filterDom = null;
    let pinnedDom = null;
    let hoverTileIdx = -1;
    let lastClipSrc = pvVid ? (pvVid.getAttribute('src') || '') : '';
    const clipCounters = {};

    function setActiveTreemap(domKey) {
      treemap.classList.toggle('has-active', Boolean(domKey));
      Object.entries(tileMap).forEach(([k, btn]) => {
        btn.classList.toggle('is-active', k === domKey);
        btn.setAttribute('aria-pressed', String(k === pinnedDom));
      });
      if (activeLbl) {
        activeLbl.textContent = domKey && DOM_BY_KEY[domKey]
          ? `${DOM_BY_KEY[domKey].label} · ${DOM_BY_KEY[domKey].hrs}`
          : 'All domains';
      }
    }

    function showPreview(domKey, clipIdx = 0) {
      const dom = DOM_BY_KEY[domKey];
      if (!dom) return;
      const [src, title, clipPoster] = dom.clips[clipIdx % dom.clips.length];
      const poster = clipPoster || dom.poster;
      if (pvDom) pvDom.innerHTML = `<i style="background:${dom.color}"></i> ${dom.label}`;
      if (pvHrs) pvHrs.textContent = dom.hrs;
      if (pvTitle) pvTitle.textContent = title;
      if (pvDesc) pvDesc.textContent = dom.desc;
      if (pvVid && src !== lastClipSrc) {
        lastClipSrc = src;
        if (poster) pvVid.poster = poster;
        pvVid.src = src;
        pvVid.load();
        if (!reducedMotion) pvVid.play().catch(() => {});
      }
    }

    Object.entries(tileMap).forEach(([key, btn]) => {
      btn.addEventListener('mouseenter', () => {
        filterDom = key;
        setActiveTreemap(key);
        showPreview(key, clipCounters[key] || 0);
      });
      btn.addEventListener('focus', () => {
        filterDom = key;
        setActiveTreemap(key);
        showPreview(key, clipCounters[key] || 0);
      });
      btn.addEventListener('click', () => {
        if (pinnedDom === key) {
          pinnedDom = null;
          filterDom = null;
          setActiveTreemap(null);
        } else {
          pinnedDom = key;
          filterDom = key;
          clipCounters[key] = ((clipCounters[key] || 0) + 1) % DOM_BY_KEY[key].clips.length;
          setActiveTreemap(key);
          showPreview(key, clipCounters[key]);
        }
      });
    });

    treemap.addEventListener('mouseleave', () => {
      filterDom = pinnedDom;
      setActiveTreemap(pinnedDom);
    });

    // Single crisp 16x14 WebP sprite atlas (224 corpus frames) + 4 Robot dog frames
    const ATLAS_COLS = 16, CELL = 80, ATLAS_COUNT = 224;
    const atlas = new Image();
    atlas.src = 'media/sphere_atlas.webp';
    const frames = Array.from({ length: ATLAS_COUNT }, (_, i) => ({
      dom: SPHERE_DOM_ORDER[i % 7],
      clipIdx: Math.floor(i / 7) % 4,
      ax: (i % ATLAS_COLS) * CELL,
      ay: Math.floor(i / ATLAS_COLS) * CELL
    }));
    const dogClips = DOM_BY_KEY.dog.clips;
    const dogSpacing = Math.floor(ATLAS_COUNT / (dogClips.length + 1));
    dogClips.forEach(([, , poster], clipIdx) => {
      const image = new Image();
      image.src = poster;
      frames.splice((clipIdx + 1) * dogSpacing, 0, { dom: 'dog', clipIdx, image });
    });

    // Dense Fibonacci sphere lattice evenly covering full 4pi steradians
    const golden = Math.PI * (3 - Math.sqrt(5));
    const nodes = frames.map((frame, i) => {
      const y = 1 - ((i + 0.5) / frames.length) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      return {
        ...frame,
        x0: Math.cos(theta) * r,
        y0: y,
        z0: Math.sin(theta) * r
      };
    });

    // 3x3 orthonormal trackball rotation matrix (free 360-deg spin on all axes, zero gimbal lock)
    let M = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    function mulMat(A, B) {
      return [
        A[0]*B[0] + A[1]*B[3] + A[2]*B[6], A[0]*B[1] + A[1]*B[4] + A[2]*B[7], A[0]*B[2] + A[1]*B[5] + A[2]*B[8],
        A[3]*B[0] + A[4]*B[3] + A[5]*B[6], A[3]*B[1] + A[4]*B[4] + A[5]*B[7], A[3]*B[2] + A[4]*B[5] + A[5]*B[8],
        A[6]*B[0] + A[7]*B[3] + A[8]*B[6], A[6]*B[1] + A[7]*B[4] + A[8]*B[7], A[6]*B[2] + A[7]*B[5] + A[8]*B[8]
      ];
    }
    function rotateTrackball(dy, dx) {
      if (Math.abs(dy) > 1e-6) {
        const c = Math.cos(dy), s = Math.sin(dy);
        M = mulMat([c, 0, s, 0, 1, 0, -s, 0, c], M);
      }
      if (Math.abs(dx) > 1e-6) {
        const c = Math.cos(dx), s = Math.sin(dx);
        M = mulMat([1, 0, 0, 0, c, -s, 0, s, c], M);
      }
    }
    rotateTrackball(0.42, -0.22);

    let velY = reducedMotion ? 0 : 0.0024, velX = 0;
    let dragging = false, lastX = 0, lastY = 0, pointerX = -999, pointerY = -999, isPointerOver = false;
    const ctx = canvas.getContext('2d');
    let cw = 500, ch = 500;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = rect.width;
      ch = rect.height;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);

    canvas.addEventListener('pointerdown', e => {
      dragging = true;
      lastX = e.clientX; lastY = e.clientY;
      velX = 0; velY = 0;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      const rect = canvas.getBoundingClientRect();
      pointerX = e.clientX - rect.left; pointerY = e.clientY - rect.top;
      isPointerOver = true;
      if (dragging) {
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        const ry = dx * 0.0068, rx = -dy * 0.0068;
        rotateTrackball(ry, rx);
        velY = ry * 0.65;
        velX = rx * 0.65;
      }
    });
    const endDrag = () => { dragging = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('pointerleave', () => {
      dragging = false;
      isPointerOver = false;
      hoverTileIdx = -1;
      setActiveTreemap(pinnedDom);
    });
    canvas.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft')  { e.preventDefault(); velY = -0.04; }
      if (e.key === 'ArrowRight') { e.preventDefault(); velY =  0.04; }
      if (e.key === 'ArrowUp')    { e.preventDefault(); velX =  0.04; }
      if (e.key === 'ArrowDown')  { e.preventDefault(); velX = -0.04; }
    });

    function drawTile(p, size, alpha, isHot, isHighlighted, col, atlasReady) {
      const half = size / 2;
      const r = Math.min(isHot ? 7 : 5, half * 0.35);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.sx, p.sy);

      if (!isHot) {
        const radScale = Math.max(0.24, 0.16 + 0.84 * Math.max(0, p.sz));
        const phi = Math.atan2(p.y, p.x);
        ctx.rotate(phi);
        ctx.scale(radScale, 1);
        ctx.rotate(-phi);
        if (isHighlighted) {
          ctx.shadowColor = col;
          ctx.shadowBlur = 10;
        }
      } else {
        ctx.shadowColor = 'rgba(10, 16, 14, 0.38)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 5;
      }

      ctx.beginPath();
      ctx.moveTo(-half + r, -half);
      ctx.arcTo(half, -half, half, half, r);
      ctx.arcTo(half, half, -half, half, r);
      ctx.arcTo(-half, half, -half, -half, r);
      ctx.arcTo(-half, -half, half, -half, r);
      ctx.closePath();
      ctx.fillStyle = '#13201b';
      ctx.fill();

      if (atlasReady) {
        ctx.save();
        ctx.clip();
        if (p.n.image) {
          if (p.n.image.complete && p.n.image.naturalWidth) ctx.drawImage(p.n.image, -half, -half, size, size);
        } else {
          ctx.drawImage(atlas, p.n.ax, p.n.ay, CELL, CELL, -half, -half, size, size);
        }
        if (!isHot && !isHighlighted && p.sz < 0.82) {
          ctx.fillStyle = `rgba(10, 18, 15, ${((0.82 - Math.max(0, p.sz)) * 0.36).toFixed(3)})`;
          ctx.fillRect(-half, -half, size, size);
        }
        ctx.restore();
      }
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = isHot ? 2.6 : (isHighlighted ? 2.1 : 1.15);
      ctx.strokeStyle = isHot ? '#0f8f63' : col;
      ctx.stroke();
      ctx.restore();
    }

    let sphereInView = true;
    let rafId = null;
    if ('IntersectionObserver' in window) {
      const sio = new IntersectionObserver(entries => {
        sphereInView = entries[0]?.isIntersecting ?? true;
        if (sphereInView && !rafId) rafId = requestAnimationFrame(frame);
      }, { rootMargin: '120px 0px 120px 0px' });
      sio.observe(canvas);
    }

    function frame() {
      if (!sphereInView && !dragging) {
        rafId = null;
        return;
      }
      const W = cw, H = ch;
      const cx = W / 2, cy = H / 2 - 6;
      const R = Math.min(W, H) * 0.425;

      if (!dragging) {
        const targetY = (isPointerOver || reducedMotion) ? 0 : 0.0024;
        velY += (targetY - velY) * 0.055;
        velX *= 0.93;
        rotateTrackball(velY, velX);
      }

      ctx.clearRect(0, 0, W, H);

      // Soft cast shadow beneath the 3D globe + subtle spherical ambient core
      ctx.save();
      const shGrad = ctx.createRadialGradient(cx, cy + R * 1.03, R * 0.08, cx, cy + R * 1.03, R * 0.78);
      shGrad.addColorStop(0, 'rgba(15, 31, 26, 0.14)');
      shGrad.addColorStop(1, 'rgba(15, 31, 26, 0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + R * 1.03, R * 0.76, R * 0.13, 0, 0, Math.PI * 2);
      ctx.fill();

      const coreGrad = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.28, R * 0.12, cx, cy, R * 1.01);
      coreGrad.addColorStop(0, '#eef5f2');
      coreGrad.addColorStop(0.68, '#dce7e3');
      coreGrad.addColorStop(1, '#c3d3cd');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.995, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 143, 99, 0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      const atlasReady = atlas.complete && atlas.naturalWidth > 0;
      const visible = [];
      for (let idx = 0; idx < nodes.length; idx++) {
        const n = nodes[idx];
        const x = M[0]*n.x0 + M[1]*n.y0 + M[2]*n.z0;
        const y = M[3]*n.x0 + M[4]*n.y0 + M[5]*n.z0;
        const z = M[6]*n.x0 + M[7]*n.y0 + M[8]*n.z0;
        if (z < -0.10) continue;
        const persp = 3.1 / (3.1 - z);
        const sx = cx + x * R * persp * 0.92;
        const sy = cy + y * R * persp * 0.92;
        const sw = R * 0.258 * persp * (0.86 + 0.14 * Math.max(0, z));
        visible.push({ idx, n, x, y, sz: z, sx, sy, sw });
      }
      visible.sort((a, b) => a.sz - b.sz);

      // Hit-test front-most tile under pointer
      let hitIdx = -1;
      if (isPointerOver && !dragging) {
        for (let i = visible.length - 1; i >= 0; i--) {
          const p = visible[i];
          if (p.sz < 0.08) continue;
          const half = p.sw * 0.52;
          if (pointerX >= p.sx - half && pointerX <= p.sx + half && pointerY >= p.sy - half && pointerY <= p.sy + half) {
            hitIdx = p.idx;
            break;
          }
        }
      }
      if (hitIdx !== -1 && hitIdx !== hoverTileIdx) {
        hoverTileIdx = hitIdx;
        const tile = nodes[hitIdx];
        showPreview(tile.dom, tile.clipIdx);
        setActiveTreemap(tile.dom);
      }

      // Painter's algorithm draw (horizon -> front), drawing hovered tile LAST on top
      let hotProj = null;
      for (let i = 0; i < visible.length; i++) {
        const p = visible[i];
        if (p.idx === hoverTileIdx) { hotProj = p; continue; }
        const horizonAlpha = Math.max(0, Math.min(1, (p.sz + 0.10) / 0.30));
        const domMatch = !filterDom || p.n.dom === filterDom;
        const isHighlighted = Boolean(filterDom && domMatch);
        const alpha = horizonAlpha * (domMatch ? 1 : 0.17);
        const scaleBoost = isHighlighted ? 1.11 : 1;
        drawTile(p, p.sw * scaleBoost, alpha, false, isHighlighted, DOM_BY_KEY[p.n.dom].color, atlasReady);
      }
      if (hotProj) {
        drawTile(hotProj, hotProj.sw * 1.46, 1, true, false, '#0f8f63', atlasReady);
      }

      rafId = requestAnimationFrame(frame);
    }
    rafId = requestAnimationFrame(frame);
  })();

  /* 6A. Section 3.2: Interactive Corpus Diversity — 2-Ring Sunburst (Environments -> Skills) + DROID Long-Tail Bars */
  (function initCorpusDiversity() {
    const svg = document.getElementById('div-sunburst-svg');
    const center = document.getElementById('div-sun-center');
    const legend = document.getElementById('div-sun-legend');
    const barsEl = document.getElementById('div-bars');
    const barTitle = document.getElementById('div-bar-title');
    const barSub = document.getElementById('div-bar-sub');
    const sampleBadge = document.getElementById('div-samples-badge');
    const sampleList = document.getElementById('div-samples-list');
    const segBtns = [...document.querySelectorAll('[data-div-mode]')];
    if (!svg || !barsEl || !legend) return;

    // Exact verified statistics parsed from all 70 SOTA pretraining datasets (13.79M episodes, 52,376 distinct manipulation tasks)
    const ENVS = [
      {
        key: 'workshop', name: 'Workshop & Tabletop', share: 28.0, color: '#245e48',
        subs: [
          { name: 'Stack & Sort', share: 8.5 },
          { name: 'Place & Put', share: 4.9 },
          { name: 'Pick & Grasp', share: 4.2 },
          { name: 'Assembly & Other', share: 10.4 }
        ],
        examples: [
          'Pick up the egg with the right hand and place it on the tray.',
          'Assemble the two-tier tray from the supports and shelves.',
          'Sort the batteries by type: AAA with AAA, AA with AA, C with C, and D with D.'
        ]
      },
      {
        key: 'kitchen', name: 'Kitchen & Dining', share: 21.1, color: '#ae8543',
        subs: [
          { name: 'Place & Put', share: 6.9 },
          { name: 'Pick & Grasp', share: 4.6 },
          { name: 'Move & Transfer', share: 2.3 },
          { name: 'Pour, Prep & Other', share: 7.3 }
        ],
        examples: [
          'Add the seasoning to the pot.',
          'Align plates on the plate rack and clear clutter around it.',
          'Pour juice from a pitcher or dispenser into a cup and place it on a tray.'
        ]
      },
      {
        key: 'urban', name: 'Urban & Navigation', share: 16.5, color: '#557b92',
        subs: [
          { name: 'Autonomous Driving', share: 13.1 },
          { name: 'Delivery Robots', share: 1.9 },
          { name: 'Humanoid Navigation', share: 1.5 }
        ],
        examples: [
          'Drive along the urban route through intersections and lane merges.',
          'Navigate sidewalk paths around pedestrians and static obstacles.',
          'Walk to target retail shelf waypoint with whole-body balance.'
        ]
      },
      {
        key: 'retail', name: 'Retail & Logistics', share: 16.3, color: '#a4523d',
        subs: [
          { name: 'Place & Put', share: 6.0 },
          { name: 'Pick & Grasp', share: 4.3 },
          { name: 'Move & Transfer', share: 2.1 },
          { name: 'Sort & Pack', share: 3.9 }
        ],
        examples: [
          'Take a bag and put the groceries from the countertop into it.',
          'Rotate the spray bottle nozzle to the specified setting.',
          'Place the trash bag and plastic bottles into the sorting bin.'
        ]
      },
      {
        key: 'household', name: 'Household & Living', share: 13.9, color: '#687647',
        subs: [
          { name: 'Place & Put', share: 4.5 },
          { name: 'Pick & Grasp', share: 2.7 },
          { name: 'Fold & Hang', share: 2.3 },
          { name: 'Clean & Fixtures', share: 4.4 }
        ],
        examples: [
          'Flatten and fold shorts.',
          'Return the packed bag from the hallway to the bedroom.',
          'Button up the shirt and hang it in the wardrobe.'
        ]
      },
      {
        key: 'office', name: 'Office & Electronics', share: 4.1, color: '#81669a',
        subs: [
          { name: 'Pick & Place', share: 1.8 },
          { name: 'Stack & Sort', share: 0.6 },
          { name: 'Press, Plug & Adjust', share: 1.7 }
        ],
        examples: [
          'Adjust the desk lamp angle and height to the specified state.',
          'Return the laptop and mouse from the desk to the cabinet.',
          'Insert folders into the file organizer and align it at the corner of the desk.'
        ]
      }
    ];

    const VERBS = [
      { name: 'Place & Put',       count: 17111, color: '#13946a', examples: ['Place cutlery in the restaurant.', 'Return the packed bag from the hallway to the bedroom.', 'Place the bathroom slippers back next to the mat and align them neatly.'] },
      { name: 'Pick & Grasp',      count: 14754, color: '#1a8b67', examples: ['Pick up the item to wipe away the stain.', 'Take a bag and put the groceries from the countertop into it.', 'Pick up the referee whistles and align them neatly in the storage tray.'] },
      { name: 'Move & Transfer',   count: 8689,  color: '#2b8269', examples: ['Move the laundry from the washing machine into the basket.', 'Push the conference chairs to the side of the table and align them in a row.', 'Push all the chairs in close to the table.'] },
      { name: 'Open & Close',      count: 1804,  color: '#3f7e72', examples: ['Open drawer and store items.', 'Unscrew the light bulb and place it on the table.', 'Unscrew the pepper grinder and adjust it to the specified coarseness.'] },
      { name: 'Stack & Sort',      count: 1739,  color: '#4e7980', examples: ['Arrange fruits in a fruit bowl.', 'Sort the batteries by type: AAA with AAA, AA with AA, C with C, and D with D.', 'Arrange and place the pillows in the designated location.'] },
      { name: 'Press & Rotate',    count: 1699,  color: '#5a788b', examples: ['Adjust product placement.', "Rotate the coffee grinder's grind setting to the specified scale mark.", 'Turn the faucet handle.'] },
      { name: 'Fold & Hang',       count: 1060,  color: '#767956', examples: ['Flatten and fold shorts.', 'Unfold the drying rack into its working position.', 'Unfold the tablecloth and smooth it out to cover the tabletop.'] },
      { name: 'Wipe & Clean',      count: 1029,  color: '#8f7d4b', examples: ['Clean the bathroom faucet.', 'Scrub and rinse off the residue on the baking tray surface.', 'Sweep the debris from the table into a dustpan using a small broom.'] },
      { name: 'Pour & Scoop',      count: 711,   color: '#a47e43', examples: ['Pour juice from a pitcher or dispenser into a cup and place it on a tray.', 'Stir the contents of the bowl on the table using a whisk.', 'Pour the silver measuring cup out of the silver vessel and onto the counter.'] }
    ];

    const OBJECTS = [
      { name: 'Fixtures & Furniture', count: 20779, color: '#245e48', examples: ['Clean the microwave and range hood.', 'Take a guest towel, blanket, and cup out of the cabinet.', 'Affix the label to the specified position on the front of the drawer.'] },
      { name: 'Kitchenware & Dishes', count: 18915, color: '#ae8543', examples: ['Add the seasoning to the pot.', 'Close the container and place the measuring cup next to the bowl.', 'Align plates on the plate rack and clear clutter around it.'] },
      { name: 'Containers & Bottles', count: 15678, color: '#3b7d6b', examples: ['Discard the trash bag into the large bin.', 'Return the packed bag from the hallway to the bedroom.', 'Rotate the spray bottle nozzle to the specified setting.'] },
      { name: 'Food & Groceries',     count: 9507,  color: '#a4523d', examples: ['Arrange fruits in a fruit bowl.', 'Place the tomato, pomegranate, and mandarin in a container and close it.', "Rotate the coffee grinder's grind setting to the specified scale mark."] },
      { name: 'Clothing & Textiles',  count: 5945,  color: '#687647', examples: ['Flatten and fold shorts.', 'Take a guest towel, blanket, and cup out of the cabinet.', 'Button up the shirt and hang it in the wardrobe.'] },
      { name: 'Electronics & Office', count: 5737,  color: '#557b92', examples: ['Pick up the pen on the desk and place it in the pen holder.', 'Return the laptop and mouse from the desk to the cabinet.', 'Insert folders into the file organizer and align it at the corner of the desk.'] },
      { name: 'Blocks & Lab Objects', count: 4681,  color: '#766996', examples: ['Disassemble the toy railway into sections and place the set in the box.', 'Catch the rolling tennis ball and roll it to the operator opposite you.', 'Pick up the blue ring from the table and put it in the wooden tray.'] },
      { name: 'Tools & Hardware',     count: 4067,  color: '#7c6f52', examples: ['Put the pencils, pens, and scissors in their proper places.', 'Fold the frame and secure it into shape using tape.', 'Take the brush and dustpan and sweep the pasta into the dustpan.'] },
      { name: 'Personal & Retail',    count: 1256,  color: '#8f5d6b', examples: ['Move the glasses from the bar counter to the countertop and remove their lids.', 'Return the umbrellas to the umbrella stand and align them neatly.', 'Use a sponge to clean water marks, soap residue, and light dirt from the sink.'] }
    ];

    function showSamples(badge, examples) {
      if (sampleBadge) sampleBadge.textContent = badge;
      if (!sampleList) return;
      sampleList.innerHTML = '';
      (examples || []).slice(0, 3).forEach(q => {
        const div = document.createElement('div');
        div.className = 'div-sample-quote';
        div.textContent = q;
        sampleList.appendChild(div);
      });
    }

    // Build 2-Ring SVG Sunburst (inner ring: Environments, outer ring: Sub-skills)
    const cx = 160, cy = 160;
    const r0 = 60, r1 = 104, r2 = 148;
    const arcPath = (ir, or, a0, a1) => {
      const large = (a1 - a0) > Math.PI ? 1 : 0;
      const x0 = cx + Math.cos(a0) * or, y0 = cy + Math.sin(a0) * or;
      const x1 = cx + Math.cos(a1) * or, y1 = cy + Math.sin(a1) * or;
      const x2 = cx + Math.cos(a1) * ir, y2 = cy + Math.sin(a1) * ir;
      const x3 = cx + Math.cos(a0) * ir, y3 = cy + Math.sin(a0) * ir;
      return `M${x0.toFixed(2)},${y0.toFixed(2)} A${or},${or} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)} L${x2.toFixed(2)},${y2.toFixed(2)} A${ir},${ir} 0 ${large} 0 ${x3.toFixed(2)},${y3.toFixed(2)} Z`;
    };

    const totalShare = ENVS.reduce((s, e) => s + e.share, 0);
    let ang = -Math.PI * 0.5;
    const allArcs = [];
    const legBtns = [];
    let pinnedEnv = null;

    function focusSun(envKey, subInfo) {
      svg.classList.toggle('has-sun-focus', Boolean(envKey));
      allArcs.forEach(a => {
        const match = !envKey ? false : (subInfo ? (a.dataset.env === envKey && (a.dataset.ring === 'inner' || a.dataset.sub === subInfo.name)) : a.dataset.env === envKey);
        a.classList.toggle('is-hot', match);
      });
      legBtns.forEach(b => b.classList.toggle('is-hot', b.dataset.env === envKey));

      if (!envKey) {
        if (center) center.innerHTML = '<strong class="tabular">100%</strong><span>6 Environments</span><small>70 datasets</small>';
        return;
      }
      const env = ENVS.find(e => e.key === envKey);
      if (!env) return;
      if (subInfo) {
        if (center) center.innerHTML = `<strong class="tabular">${subInfo.share.toFixed(1)}%</strong><span>${subInfo.name}</span><small>${env.name}</small>`;
        showSamples(`${env.name} · ${subInfo.name} (${subInfo.share.toFixed(1)}%)`, env.examples);
      } else {
        if (center) center.innerHTML = `<strong class="tabular">${env.share.toFixed(1)}%</strong><span>${env.name}</span><small>of mixture</small>`;
        showSamples(`${env.name} · ${env.share.toFixed(1)}% of mixture`, env.examples);
      }
    }

    ENVS.forEach(env => {
      const span = (env.share / totalShare) * Math.PI * 2;
      const a0 = ang, a1 = ang + span;
      ang = a1;

      const inner = el('path', {
        class: 'sun-arc',
        d: arcPath(r0, r1, a0 + 0.008, a1 - 0.008),
        fill: env.color,
        'data-env': env.key,
        'data-ring': 'inner',
        tabindex: '0'
      });
      inner.appendChild(el('title', {}, `${env.name}: ${env.share.toFixed(1)}%`));
      inner.addEventListener('mouseenter', () => focusSun(env.key, null));
      inner.addEventListener('focus', () => focusSun(env.key, null));
      inner.addEventListener('click', () => {
        pinnedEnv = pinnedEnv === env.key ? null : env.key;
        focusSun(pinnedEnv, null);
      });
      svg.appendChild(inner);
      allArcs.push(inner);

      // Outer sub-skill ring
      const subTot = env.subs.reduce((s, x) => s + x.share, 0) || env.share;
      let sa = a0;
      env.subs.forEach((sub, idx) => {
        const sSpan = (sub.share / subTot) * span;
        const sa0 = sa, sa1 = sa + sSpan;
        sa = sa1;
        const mixPct = 76 - idx * 14;
        const outer = el('path', {
          class: 'sun-arc',
          d: arcPath(r1 + 3, r2, sa0 + 0.006, sa1 - 0.006),
          fill: `color-mix(in srgb, ${env.color} ${Math.max(32, mixPct)}%, #ffffff)`,
          'data-env': env.key,
          'data-ring': 'outer',
          'data-sub': sub.name
        });
        outer.appendChild(el('title', {}, `${env.name} · ${sub.name}: ${sub.share.toFixed(1)}%`));
        outer.addEventListener('mouseenter', () => focusSun(env.key, sub));
        outer.addEventListener('click', () => {
          pinnedEnv = pinnedEnv === env.key ? null : env.key;
          focusSun(pinnedEnv, pinnedEnv ? sub : null);
        });
        svg.appendChild(outer);
        allArcs.push(outer);
      });

      // Legend button
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'div-sun-leg-btn';
      btn.dataset.env = env.key;
      btn.innerHTML = `<span class="div-sun-leg-l"><i style="background:${env.color}"></i><span>${env.name}</span></span><strong class="tabular">${env.share.toFixed(1)}%</strong>`;
      btn.addEventListener('mouseenter', () => focusSun(env.key, null));
      btn.addEventListener('click', () => {
        pinnedEnv = pinnedEnv === env.key ? null : env.key;
        focusSun(pinnedEnv, null);
      });
      li.appendChild(btn);
      legend.appendChild(li);
      legBtns.push(btn);
    });

    svg.addEventListener('mouseleave', () => focusSun(pinnedEnv, null));
    legend.addEventListener('mouseleave', () => focusSun(pinnedEnv, null));

    // Build Right-Side DROID-Style Long-Tail Horizontal Bars (Skills <-> Object Categories)
    let curMode = 'verbs';
    function renderBars(mode) {
      curMode = mode;
      const items = mode === 'verbs' ? VERBS : OBJECTS;
      const maxVal = items[0].count;
      if (barTitle) barTitle.textContent = mode === 'verbs' ? 'Action Skill Long Tail' : 'Interacted Object Categories';
      if (barSub) barSub.textContent = mode === 'verbs'
        ? 'Task diversity across manipulation skill families'
        : 'Task diversity across physical object categories';
      segBtns.forEach(b => {
        const on = b.dataset.divMode === mode;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      barsEl.innerHTML = '';
      items.forEach((item, idx) => {
        // Gentle sqrt-boosted bar width so the long tail stays readable while preserving exact numeric labels
        const pct = Math.max(6, (item.count / maxVal) * 100);
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'div-bar-row' + (idx === 0 ? ' is-hot' : '');
        row.setAttribute('role', 'listitem');
        row.innerHTML = `<span class="div-bar-lbl">${item.name}</span><span class="div-bar-track"><span class="div-bar-fill" style="width:${pct.toFixed(1)}%;--bc:${item.color}"></span></span><span class="div-bar-val tabular">${item.count.toLocaleString('en-US')}</span>`;
        const activate = () => {
          barsEl.querySelectorAll('.div-bar-row').forEach(r => r.classList.toggle('is-hot', r === row));
          showSamples(`${item.name} · ${item.count.toLocaleString('en-US')} distinct instructions`, item.examples);
        };
        row.addEventListener('mouseenter', activate);
        row.addEventListener('focus', activate);
        row.addEventListener('click', activate);
        barsEl.appendChild(row);
      });
      showSamples(`${items[0].name} · ${items[0].count.toLocaleString('en-US')} distinct instructions`, items[0].examples);
    }

    segBtns.forEach(b => b.addEventListener('click', () => renderBars(b.dataset.divMode)));
    renderBars('verbs');
    showSamples(`${ENVS[1].name} · ${ENVS[1].share.toFixed(1)}% of mixture`, ENVS[1].examples);
  })();

  /* 6B. Section 3.3: Unified Action Space Matrix Column Cross-Highlighting */
  (function initSection3UnifiedActions() {
    const figure = document.getElementById('action-slots');
    if (!figure) return;

    const table = figure.querySelector('.uas-matrix-table');
    if (!table) return;
    const colHeaders = [...table.querySelectorAll('.uas-col-th[data-uas-col]')];
    const rows = [...table.querySelectorAll('tbody tr')];
    let pinnedCol = null;

    const setColFocus = colKey => {
      table.classList.toggle('has-col-focus', Boolean(colKey));
      colHeaders.forEach(th => th.classList.toggle('is-col-hot', th.dataset.uasCol === colKey));
      table.querySelectorAll('.uas-cell').forEach(td => td.classList.toggle('is-col-hot', Boolean(colKey && td.dataset.uasCol === colKey)));
      rows.forEach(tr => {
        if (!colKey) { tr.classList.remove('is-row-match'); return; }
        const cell = tr.querySelector(`.uas-cell[data-uas-col="${colKey}"]`);
        tr.classList.toggle('is-row-match', Boolean(cell && cell.classList.contains('is-on')));
      });
    };

    colHeaders.forEach(th => {
      const key = th.dataset.uasCol;
      th.addEventListener('mouseenter', () => setColFocus(key));
      th.addEventListener('focus', () => setColFocus(key));
      th.addEventListener('click', () => {
        pinnedCol = pinnedCol === key ? null : key;
        setColFocus(pinnedCol);
      });
      th.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pinnedCol = pinnedCol === key ? null : key;
          setColFocus(pinnedCol);
        }
      });
    });
    table.addEventListener('mouseleave', () => setColFocus(pinnedCol));
  })();

  /* 6C. Section 3.4: World Critic Model (WCM) Synchronized Video + Live Progress/Quality Charts */
  (function initWcmPlayers() {
    const section = document.getElementById('wcm-data');
    if (!section) return;
    const tabBtns = [...section.querySelectorAll('[data-wcm-tab]')];
    const figures = [...section.querySelectorAll('.wcm-episode')];

    const controllers = figures.map(figure => {
      const video = figure.querySelector('video');
      const toggle = figure.querySelector('[data-play]');
      const slider = figure.querySelector('input');
      const stagePill = figure.querySelector('[data-wcm-stage]');
      const valueChart = figure.querySelector('[data-plot="value"]');
      const advantageChart = figure.querySelector('[data-plot="advantage"]');
      const cursors = [...figure.querySelectorAll('.wcm-cursor')];
      const valueDot = valueChart && valueChart.querySelector('.wcm-dot');
      const advantageDot = advantageChart && advantageChart.querySelector('.wcm-dot');
      const windowBand = valueChart && valueChart.querySelector('.wcm-window');
      const windowEnd = valueChart && valueChart.querySelector('.wcm-window-end');
      const coordNode = figure.querySelector('[data-wcm-coordinates]');
      if (!video || !toggle || !slider || !valueChart || !advantageChart || !coordNode) return null;

      const data = JSON.parse(coordNode.textContent);
      const advantageTrace = data.forecast && data.forecast.length > 1
        ? data.advantage.concat(data.forecast.slice(1))
        : data.advantage;
      const stages = Array.isArray(data.stages) ? data.stages : [];
      const actionsPerSecond = 30;
      const horizon = 50;
      const lastState = Math.round(data.duration * actionsPerSecond) - 1;
      const xAt = seconds => 40 + 408 * seconds / data.duration;
      const yAt = (points, x) => {
        const idx = points.findIndex(([sample]) => sample >= x);
        if (idx < 0) return points[points.length - 1][1];
        if (!idx) return points[0][1];
        const [x0, y0] = points[idx - 1];
        const [x1, y1] = points[idx];
        return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
      };
      const status = figure.querySelector('.wcm-error');
      const duration = Number(slider.max);
      let pendingSeek = null;
      let queuedSeek = null;
      let isScrubbing = false;
      let resumeAfterScrub = false;

      const showTime = (seconds, syncSlider = true) => {
        const time = Math.min(duration, Math.max(0, seconds));
        if (syncSlider) slider.value = String(time);
        slider.setAttribute('aria-valuetext', `${time.toFixed(2)} of ${duration.toFixed(2)} seconds`);
        const state = Math.min(lastState, Math.floor(time * actionsPerSecond + 0.001));
        const frameTime = state / actionsPerSecond;
        const visible = Math.min(horizon, lastState - state);
        const x = xAt(frameTime);
        const endX = xAt((state + visible) / actionsPerSecond);
        cursors.forEach(c => { c.setAttribute('x1', x); c.setAttribute('x2', x); });
        if (valueDot) { valueDot.setAttribute('cx', x); valueDot.setAttribute('cy', yAt(data.value, x)); }
        if (advantageDot) { advantageDot.setAttribute('cx', x); advantageDot.setAttribute('cy', yAt(advantageTrace, x)); }
        if (windowBand) {
          windowBand.setAttribute('x', x);
          windowBand.setAttribute('width', Math.max(0, endX - x));
          windowBand.toggleAttribute('data-partial', visible < horizon);
        }
        if (windowEnd) windowEnd.setAttribute('d', visible ? `M${endX} 6V101` : '');
        if (stagePill && stages.length) {
          const cur = stages.find(s => frameTime >= s.from && frameTime < s.to) || stages[stages.length - 1];
          if (stagePill.textContent !== cur.label) stagePill.textContent = cur.label;
          if (stagePill.dataset.tone !== cur.tone) stagePill.dataset.tone = cur.tone;
        }
      };

      const ensureLoaded = () => {
        if (video.readyState === 0 && video.networkState !== 2) {
          video.preload = 'auto';
          video.load();
        }
      };

      const commitVideoTime = target => {
        const clamped = Math.min(target, Number.isFinite(video.duration) ? video.duration : duration);
        if (Math.abs(video.currentTime - clamped) < 0.005) return;
        video.currentTime = clamped;
      };

      const flushQueuedSeek = () => {
        if (queuedSeek === null || video.readyState < 1 || video.seeking) return;
        const target = queuedSeek;
        queuedSeek = null;
        commitVideoTime(target);
      };

      const applyPendingSeek = () => {
        if (pendingSeek === null || video.readyState < 1) return;
        const target = pendingSeek;
        pendingSeek = null;
        commitVideoTime(target);
      };

      const seek = (seconds, fromSlider = false) => {
        ensureLoaded();
        const clamped = Math.min(duration, Math.max(0, seconds));
        showTime(clamped, !fromSlider);
        if (video.readyState >= 1) {
          pendingSeek = null;
          if (video.seeking) {
            queuedSeek = clamped;
          } else {
            queuedSeek = null;
            commitVideoTime(clamped);
          }
        } else {
          pendingSeek = clamped;
        }
      };

      const togglePlayback = async () => {
        if (!video.paused) { video.pause(); return; }
        ensureLoaded();
        if (status) status.hidden = true;
        if (video.ended || (Number.isFinite(video.duration) && video.currentTime >= video.duration - 0.05)) {
          video.currentTime = 0;
        }
        applyPendingSeek();
        flushQueuedSeek();
        try {
          await video.play();
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          if (status) { status.textContent = 'Clip playback could not start.'; status.hidden = false; }
        }
      };

      // Allow clicking & dragging directly on both SVG plots to scrub video
      [valueChart, advantageChart].forEach(chart => {
        let dragging = false;
        const scrubFromEvent = e => {
          const rect = chart.getBoundingClientRect();
          if (!rect.width) return;
          const svgX = ((e.clientX - rect.left) / rect.width) * 456;
          const frac = Math.max(0, Math.min(1, (svgX - 40) / 408));
          seek(frac * data.duration, false);
        };
        chart.addEventListener('pointerdown', e => {
          dragging = true;
          isScrubbing = true;
          chart.setPointerCapture(e.pointerId);
          video.pause();
          scrubFromEvent(e);
        });
        chart.addEventListener('pointermove', e => {
          if (dragging) scrubFromEvent(e);
        });
        const endChartDrag = () => {
          if (!dragging) return;
          dragging = false;
          isScrubbing = false;
          flushQueuedSeek();
        };
        chart.addEventListener('pointerup', endChartDrag);
        chart.addEventListener('pointercancel', endChartDrag);
      });

      const startSliderScrub = () => {
        if (isScrubbing) return;
        isScrubbing = true;
        video.dataset.scrubbing = 'true';
        resumeAfterScrub = !video.paused && !video.ended;
        if (resumeAfterScrub) video.pause();
      };
      const endSliderScrub = () => {
        if (!isScrubbing) return;
        isScrubbing = false;
        delete video.dataset.scrubbing;
        const target = Number(slider.value);
        if (video.readyState >= 1) {
          queuedSeek = null;
          commitVideoTime(target);
        } else {
          pendingSeek = target;
        }
        const shouldResume = resumeAfterScrub;
        resumeAfterScrub = false;
        if (shouldResume) {
          video.play().catch(() => {});
        }
      };

      toggle.addEventListener('click', togglePlayback);
      video.addEventListener('click', togglePlayback);
      slider.addEventListener('pointerdown', startSliderScrub);
      slider.addEventListener('touchstart', startSliderScrub, { passive: true });
      slider.addEventListener('input', () => {
        seek(Number(slider.value), true);
      });
      slider.addEventListener('change', endSliderScrub);
      window.addEventListener('pointerup', endSliderScrub);
      window.addEventListener('pointercancel', endSliderScrub);

      video.addEventListener('loadedmetadata', applyPendingSeek);
      video.addEventListener('canplay', applyPendingSeek);
      video.addEventListener('seeked', flushQueuedSeek);
      video.addEventListener('timeupdate', () => {
        if (!isScrubbing && pendingSeek === null && queuedSeek === null && !video.seeking) {
          showTime(video.currentTime);
        }
      });
      const animate = () => {
        if (video.paused || video.ended) return;
        if (!isScrubbing && pendingSeek === null && queuedSeek === null && !video.seeking) {
          showTime(video.currentTime);
        }
        requestAnimationFrame(animate);
      };
      video.addEventListener('play', () => {
        requestAnimationFrame(animate);
        toggle.textContent = 'Pause';
      });
      video.addEventListener('pause', () => { toggle.textContent = video.ended ? 'Replay' : 'Play'; });
      video.addEventListener('ended', () => { toggle.textContent = 'Replay'; });
      video.addEventListener('error', () => {
        if (status) { status.textContent = 'Clip could not be loaded.'; status.hidden = false; }
      });
      showTime(0);
      return { key: figure.dataset.wcmCase, figure, video, showTime, ensureLoaded };
    }).filter(Boolean);

    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.wcmTab;
        tabBtns.forEach(b => b.setAttribute('aria-selected', String(b === btn)));
        controllers.forEach(ctrl => {
          const isTarget = ctrl.key === key;
          ctrl.figure.hidden = !isTarget;
          if (!isTarget) {
            ctrl.video.dataset.autoPaused = 'true';
            ctrl.video.pause();
          } else {
            ctrl.ensureLoaded();
            ctrl.showTime(ctrl.video.currentTime || 0);
            delete ctrl.video.dataset.userPaused;
            ctrl.video.muted = true;
            ctrl.video.play().catch(() => {});
          }
        });
      });
    });
  })();

  /* 7. Copy BibTeX */
  const copyBtn = document.getElementById('copy-bib');
  const bibText = document.getElementById('bib-text');
  if (copyBtn && bibText) {
    copyBtn.addEventListener('click', () => {
      const txt = bibText.textContent.trim();
      const done = () => {
        copyBtn.textContent = 'Copied';
        setTimeout(() => { copyBtn.textContent = 'Copy BibTeX'; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(done).catch(() => {});
      }
    });
  }
})();
