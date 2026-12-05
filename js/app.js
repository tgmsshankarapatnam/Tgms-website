/* ============================================================================
   Tgmsshankarapatnam — Unified Contemporary Public Application
   Architecture: Clean SPA router, zero patch-layers, full live-sync
   ============================================================================ */
'use strict';

(function () {
  const PROFILE_KEY = 'tgms_profile_tgmsshankarapatnam';
  const PUBLIC_CACHE_KEY = 'tgms_public_cache';
  const PUBLIC_CACHE_VERSION = 2;
  const GOOGLE_CALENDAR_ID = '';
  const GOOGLE_CALENDAR_URL = '';

  const DEFAULT_DATA = {
    principal: {
      name: 'Principal (FAC)',
      email: 'tgmsshankarapatnam@gmail.com',
      phone: '',
      designation: 'Principal FAC',
      qualification: ''
    },
    address: 'Shankarapatnam (Village & Mandal), Karimnagar District, Telangana – 505490',
    udiseCode: '36131201320',
    collegeCode: '35021',
    coordinates: { lat: 18.3016, lng: 79.3385 },
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Telangana+Model+School+Shankarapatnam+Karimnagar+Telangana',
    calendarFeedUrl: '',
    showAdmissionSeats: true,
    seatsConfig: {
      college: [['MPC', 40], ['BiPC', 40], ['CEC', 40], ['ACE', 40]],
      school: [['Class 6', 100], ['Class 7', 100], ['Class 8', 100], ['Class 9', 100], ['Class 10', 100]]
    },
    settings: {
      schoolTitle: 'Telangana Model School & Junior College, Shankarapatnam',
      shortName: 'Shankarapatnam',
      teluguTitle: 'తెలంగాణ మోడల్ స్కూల్ & జూనియర్ కళాశాల, శంకరపట్నం',
      authority: 'School Education Department, Govt. of Telangana · Shankarapatnam Mandal, Karimnagar',
      welcomeTitle: 'Shankarapatnam',
      welcomeDescription: 'Telangana Model School & Junior College, Shankarapatnam empowers students from Classes VI to XII with modern science labs, digital classrooms, and 100% free state-supported learning.',
      youtubeUrl: ''
    },
    facultyList: [],
    gallery: [],
    notices: [],
    flashNews: [],
    downloads: [],
    facilities: [],
    cocurricular: [],
    extracurricular: [],
    innovation: [],
    govtOrders: [],
    homeBannerLinks: [],
    strength: {
      year: '2026–27',
      groups: [
        { title: 'School · Classes VI–X', rows: [['VI', 0, 0], ['VII', 0, 0], ['VIII', 0, 0], ['IX', 0, 0], ['X', 0, 0]] },
        { title: 'Junior College · First Year (Intermediate)', rows: [['MPC', 0, 0], ['BiPC', 0, 0], ['CEC', 0, 0], ['ACE', 0, 0]] },
        { title: 'Junior College · Second Year (Intermediate)', rows: [['MPC', 0, 0], ['BiPC', 0, 0], ['CEC', 0, 0]] }
      ],
      sections: [['IX A', 0], ['IX B', 0], ['X A', 0], ['X B', 0], ['I CEC', 0], ['II CEC', 0]]
    },
    principalPress: {
      title: 'Principal’s Message',
      teluguTitle: 'ప్రిన్సిపాల్ సందేశం',
      text: 'Welcome to Telangana Model School & Junior College, Shankarapatnam. Our institution is dedicated to nurturing young minds with high-quality English medium education, modern scientific inquiry, and strong ethical values.',
      teluguText: '',
      importantTitle: 'Principal Desk · Shankarapatnam',
      importantText: '100% Free Education & admissions active for Classes VI–XII.',
      image: '',
      imageAlt: 'Orientation at TGMS Shankarapatnam',
      imageCaption: 'Parent–teacher orientation at TGMS Shankarapatnam',
      links: []
    }
  };

  let state = {
    lang: 'en',
    scale: 1,
    data: structuredClone(DEFAULT_DATA),
    books: [],
    calendarEvents: [],
    directorySchools: null,
    learningResources: null,
    neetPapers: null,
    tickerPaused: false,
    sliderIndex: 0,
    sliderTimer: null,
    openDropdown: null,
    loading: true
  };

  try {
    const savedLang = localStorage.getItem('tgms-shk-lang');
    if (savedLang && window.TGMS_I18N[savedLang]) state.lang = savedLang;
    const savedScale = Number(localStorage.getItem('tgms-shk-scale'));
    if (savedScale >= 0.85 && savedScale <= 1.25) state.scale = savedScale;
  } catch {}

  function t(key) {
    return (window.TGMS_I18N[state.lang] && window.TGMS_I18N[state.lang][key]) || window.TGMS_I18N.en[key] || key;
  }

  function icon(name) {
    return typeof window.tgmsIcon === 'function' ? window.tgmsIcon(name) : '';
  }

  // Escape a value before placing it inside an HTML template string.
  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  // crypto.randomUUID only exists in secure contexts (HTTPS / localhost).
  function newRequestId() {
    if (window.crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    const rnd = window.crypto && crypto.getRandomValues ? Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('') : Math.random().toString(16).slice(2) + Date.now().toString(16);
    return 'req-' + rnd;
  }

  // Parse a fetch response that may not be JSON (e.g. a 413 or 502 page from the host).
  async function readJson(res) {
    const text = await res.text();
    try { return text ? JSON.parse(text) : {}; } catch { return { error: res.ok ? 'Unexpected server response.' : 'Request failed (' + res.status + '). Please try again.' }; }
  }

  function safeUrl(value, allowRelative = false) {
    const v = String(value || '').trim();
    if (!v) return '';
    if (allowRelative && (v.startsWith('#') || /^\/(?!\/)/.test(v) || /^images\//i.test(v))) return v;
    try {
      const u = new URL(v);
      return (u.protocol === 'https:' || u.protocol === 'http:') && !u.username && !u.password ? u.href : '';
    } catch {
      return '';
    }
  }

  function link(label, href, cls) {
    const a = el('a', cls || '', label);
    a.href = href;
    if (/^https?:\/\//i.test(href)) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    return a;
  }

  function getRoute() {
    const h = location.hash.slice(1).trim().toLowerCase();
    return h || 'home';
  }

  function isoDate(value) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return value;
    if (/^\d{2}\.\d{2}\.\d{4}$/.test(value || '')) return value.split('.').reverse().join('-');
    return '';
  }

  function indiaToday() {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' })
        .formatToParts(new Date())
        .map(x => [x.type, x.value])
    );
    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  function youtubeId(url) {
    try {
      const u = new URL(url);
      if (u.protocol !== 'https:') return '';
      const host = u.hostname.replace(/^www\./, '');
      let id = '';
      if (host === 'youtu.be') id = u.pathname.split('/')[1];
      else if (['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(host)) {
        id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/) || [])[1] || '';
      }
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
    } catch {
      return '';
    }
  }

  function getCleanGallery() {
    const d = state.data || {};
    const facultyUrls = new Set();
    (d.facultyList || []).forEach(f => {
      if (f?.photo_url) facultyUrls.add(String(f.photo_url).trim().toLowerCase());
    });
    if (d.principalPhoto) facultyUrls.add(String(d.principalPhoto).trim().toLowerCase());
    if (d.staffPhotos) {
      Object.values(d.staffPhotos).forEach(u => {
        if (u) facultyUrls.add(String(u).trim().toLowerCase());
      });
    }

    return (Array.isArray(d.gallery) ? d.gallery : []).filter(p => {
      if (!p || !p.src) return false;
      const src = String(p.src).trim().toLowerCase();
      if (facultyUrls.has(src)) return false;
      if (src.includes('/faculty/')) return false;
      return !/^(faculty|teacher|staff|principal)/i.test((p.category || '') + ' ' + (p.title || ''));
    });
  }

  // ── Phrase translation for fixed UI text ──────────────────────────────────
  // Most page chrome is written in English inside the templates. When Telugu or
  // Hindi is selected, swap every text node / placeholder / aria-label whose
  // trimmed text exactly matches an entry in window.TGMS_PHRASES, remembering
  // the English original so switching back restores it.
  const originalText = new WeakMap();
  const originalAttr = new WeakMap();
  const TRANSLATABLE_ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];

  function normPhraseKey(str) {
    return String(str || '')
      .replace(/[’‘]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[–—]/g, '-')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function buildNormalizedLookup(dict) {
    const map = Object.create(null);
    Object.keys(dict || {}).forEach(k => {
      const nk = normPhraseKey(k).toLowerCase();
      if (!(nk in map)) map[nk] = dict[k];
    });
    return map;
  }

  const normalizedCache = Object.create(null);
  function exactPhrase(dict, key) {
    if (!key) return null;
    if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    const nk = normPhraseKey(key).toLowerCase();
    let nmap = normalizedCache[state.lang];
    if (!nmap) {
      nmap = buildNormalizedLookup(dict);
      normalizedCache[state.lang] = nmap;
    }
    return Object.prototype.hasOwnProperty.call(nmap, nk) ? nmap[nk] : null;
  }

  function phraseFor(english) {
    if (state.lang === 'en') return null;
    const dict = window.TGMS_PHRASES && window.TGMS_PHRASES[state.lang];
    if (!dict) return null;
    const key = String(english || '').replace(/\s+/g, ' ').trim();
    if (!key || !/[A-Za-z]/.test(key)) return null;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key) || /^https?:\/\//i.test(key) || /^www\./i.test(key)) return null;

    const exact = exactPhrase(dict, key);
    if (exact) return exact;

    const isTe = state.lang === 'te';
    let m;
    if ((m = key.match(/^(\d+)\s+Students?$/i))) {
      return isTe ? `${m[1]} మంది విద్యార్థులు` : `${m[1]} छात्र`;
    }
    if ((m = key.match(/^(\d+)\s+Seats?$/i))) {
      return isTe ? `${m[1]} సీట్లు` : `${m[1]} सीटें`;
    }
    if ((m = key.match(/^All\s*\((\d+)\)$/i))) {
      return isTe ? `అన్నీ (${m[1]})` : `सभी (${m[1]})`;
    }
    if ((m = key.match(/^(\d+)\s+scheduled event\(s\)$/i))) {
      return isTe ? `${m[1]} షెడ్యూల్ చేసిన కార్యక్రమాలు` : `${m[1]} निर्धारित कार्यक्रम`;
    }
    if ((m = key.match(/^(\d+)\s+of\s+(\d+)\s+Model Schools$/i))) {
      return isTe ? `${m[2]} లో ${m[1]} మోడల్ స్కూల్స్` : `${m[2]} में से ${m[1]} मॉडल स्कूल`;
    }
    if ((m = key.match(/^UDISE\+\s+(.+?)\s*·\s*College\s+(.+)$/i))) {
      return isTe ? `యూడైస్+ ${m[1]} · కళాశాల కోడ్ ${m[2]}` : `यूडाइस+ ${m[1]} · कॉलेज कोड ${m[2]}`;
    }
    if ((m = key.match(/^Academic Year\s+(.+?)\s*·\s*UDISE\+\s+(.+)$/i))) {
      return isTe ? `విద్యా సంవత్సరం ${m[1]} · యూడైస్+ ${m[2]}` : `शैक्षणिक वर्ष ${m[1]} · यूडाइस+ ${m[2]}`;
    }
    if ((m = key.match(/^AY\s+(.+)$/i))) {
      return isTe ? `విద్యా సం. ${m[1]}` : `शैक्षणिक वर्ष ${m[1]}`;
    }
    if ((m = key.match(/^Code\s+(.+)$/i))) {
      return isTe ? `కోడ్ ${m[1]}` : `कोड ${m[1]}`;
    }
    if ((m = key.match(/^UDISE\+\s+(.+)$/i))) {
      return isTe ? `యూడైస్+ ${m[1]}` : `यूडाइस+ ${m[1]}`;
    }
    if ((m = key.match(/^Shankarapatnam\s*\/\s*(.+)$/i))) {
      const head = isTe ? 'శంకరపట్నం' : 'शंकरपट्टनम';
      const sub = phraseFor(m[1]) || m[1];
      return `${head} / ${sub}`;
    }
    if ((m = key.match(/^©\s*(\d{4})\s+TGMS Shankarapatnam/i))) {
      return isTe
        ? `© ${m[1]} టీజీఎంఎస్ శంకరపట్నం · తెలంగాణ మోడల్ స్కూల్ & జూనియర్ కళాశాల, శంకరపట్నం`
        : `© ${m[1]} टीजीएमएस शंकरपट्टनम · तेलंगाना मॉडल स्कूल एवं जूनियर कॉलेज, शंकरपट्टनम`;
    }
    if ((m = key.match(/^Class\s+(\d+)\s*·\s*(.+)$/i))) {
      const cls = isTe ? `${m[1]}వ తరగతి` : `कक्षा ${m[1]}`;
      const rest = phraseFor(m[2]) || m[2];
      return `${cls} · ${rest}`;
    }
    if ((m = key.match(/^Class\s+(\d+)$/i))) {
      return isTe ? `${m[1]}వ తరగతి` : `कक्षा ${m[1]}`;
    }
    if ((m = key.match(/^(\d{4})\s+NEET\s*\/\s*AIPMT$/i))) {
      return isTe ? `${m[1]} నీట్ / ఏఐపీఎంటీ` : `${m[1]} नीट / एआईपीएमटी`;
    }
    if ((m = key.match(/^NEET\s+(\d{4})\s+Question Paper(?:\s+Code\s+([A-Za-z0-9-]+))?\s*·\s*(.+)$/i))) {
      const codePart = m[2] ? (isTe ? ` కోడ్ ${m[2]}` : ` कोड ${m[2]}`) : '';
      const src = phraseFor(m[3]) || m[3];
      return isTe ? `నీట్ ${m[1]} ప్రశ్నపత్రం${codePart} · ${src}` : `नीट ${m[1]} प्रश्न पत्र${codePart} · ${src}`;
    }
    if ((m = key.match(/^(.+?)\s+Mandal\s*·\s*(.+?)\s+District$/i))) {
      const mandal = typeof window.tgmsTransliterate === 'function' ? window.tgmsTransliterate(m[1], state.lang) : m[1];
      const dist = typeof window.tgmsTransliterate === 'function' ? window.tgmsTransliterate(m[2], state.lang) : m[2];
      return isTe ? `${mandal} మండలం · ${dist} జిల్లా` : `${mandal} मंडल · ${dist} जिला`;
    }
    if ((m = key.match(/^Open\s+(.+)$/i))) {
      const target = phraseFor(m[1]) || m[1];
      return isTe ? `${target} తెరవండి` : `${target} खोलें`;
    }
    if ((m = key.match(/^(.+?)\s+will appear here once published from the Admin Portal\.$/i))) {
      const head = phraseFor(m[1]) || m[1];
      return isTe
        ? `${head} అడ్మిన్ పోర్టల్ నుండి ప్రచురించిన తర్వాత ఇక్కడ కనిపిస్తాయి.`
        : `${head} एडमिन पोर्टल से प्रकाशित होने के बाद यहां दिखाई देंगे।`;
    }
    if ((m = key.match(/^Inquiry saved\.\s*Reference Number:\s*(.+?)\.\s*Official CGG application is separate\.$/i))) {
      return isTe
        ? `విచారణ సేవ్ చేయబడింది. రిఫరెన్స్ నంబర్: ${m[1]}. అధికారిక CGG దరఖాస్తు వేరుగా ఉంటుంది.`
        : `पूछताछ सहेजी गई। संदर्भ संख्या: ${m[1]}। आधिकारिक CGG आवेदन अलग है।`;
    }

    // Sentence-by-sentence lookup for custom multi-sentence paragraphs
    const sentences = key.split(/(?<=[.!?])\s+/);
    if (sentences.length > 1) {
      let matchedAny = false;
      const parts = sentences.map(sent => {
        const hit = exactPhrase(dict, sent);
        if (hit) { matchedAny = true; return hit; }
        return typeof window.tgmsTranslateFallback === 'function' ? window.tgmsTranslateFallback(sent, state.lang) : sent;
      });
      if (matchedAny) return parts.join(' ');
    }

    if (typeof window.tgmsTranslateFallback === 'function') {
      const fb = window.tgmsTranslateFallback(key, state.lang);
      if (fb && fb !== key) return fb;
    }
    return null;
  }

  function localizedEvent(ev) {
    if (!ev) return '';
    if (state.lang === 'te') return ev.eventTe || ev.event || '';
    if (state.lang === 'hi') return ev.eventHi || ev.event || '';
    return ev.event || '';
  }

  function translateNode(node) {
    const english = originalText.has(node) ? originalText.get(node) : node.nodeValue;
    if (!english || !/[A-Za-z]/.test(english)) return;
    const translated = phraseFor(english);
    if (translated) {
      // An <option> without a value submits its text; pin the English value first.
      const parent = node.parentElement;
      if (parent && parent.tagName === 'OPTION' && !parent.hasAttribute('value')) parent.setAttribute('value', english.trim());
      if (!originalText.has(node)) originalText.set(node, english);
      const lead = english.match(/^\s*/)[0];
      const trail = english.match(/\s*$/)[0];
      const next = lead + translated + trail;
      if (node.nodeValue !== next) node.nodeValue = next;
    } else if (originalText.has(node)) {
      if (node.nodeValue !== english) node.nodeValue = english;
      originalText.delete(node);
    }
  }

  function translateAttrs(elNode) {
    let saved = originalAttr.get(elNode);
    TRANSLATABLE_ATTRS.forEach(attr => {
      if (!elNode.hasAttribute(attr) && !(saved && attr in saved)) return;
      const english = saved && attr in saved ? saved[attr] : elNode.getAttribute(attr);
      const translated = phraseFor(english || '');
      if (translated) {
        if (!saved) { saved = {}; originalAttr.set(elNode, saved); }
        if (!(attr in saved)) saved[attr] = english;
        if (elNode.getAttribute(attr) !== translated) elNode.setAttribute(attr, translated);
      } else if (saved && attr in saved) {
        if (elNode.getAttribute(attr) !== english) elNode.setAttribute(attr, english);
        delete saved[attr];
      }
    });
  }

  let translating = false;
  function translateDom(root = document.body) {
    if (!root || translating) return;
    if (state.lang === 'en' && !document.documentElement.dataset.translated) return;
    translating = true;
    try {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
        acceptNode(n) {
          if (n.nodeType === 1) {
            const tag = n.tagName;
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || n.isContentEditable || n.hasAttribute('data-no-translate')) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          }
          const parent = n.parentElement;
          if (parent && (parent.hasAttribute('data-lang') || parent.hasAttribute('data-scale') || parent.closest('[data-no-translate]'))) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      if (root.nodeType === 1) translateAttrs(root);
      let n;
      while ((n = walker.nextNode())) {
        if (n.nodeType === 3) translateNode(n);
        else translateAttrs(n);
      }
      if (state.lang === 'en') delete document.documentElement.dataset.translated;
      else document.documentElement.dataset.translated = state.lang;
    } finally {
      translating = false;
    }
  }

  let translateQueued = false;
  function queueTranslate() {
    if (translateQueued) return;
    translateQueued = true;
    // Microtask: runs after the current render finishes but before paint, so
    // English text never flashes on screen (and works in background tabs).
    queueMicrotask(() => {
      translateQueued = false;
      translateDom();
    });
  }

  // ── Shell Chrome Rendering ────────────────────────────────────────────────
  function applyScaleAndLang() {
    document.documentElement.lang = state.lang;
    document.documentElement.style.setProperty('--text-scale', String(state.scale));
    document.title = t('pageTitle');

    document.querySelectorAll('[data-lang]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === state.lang));
    });
    document.querySelectorAll('[data-scale]').forEach(btn => {
      const active = (btn.dataset.scale === 'reset' && state.scale === 1);
      btn.classList.toggle('active', active);
    });

    const d = state.data || DEFAULT_DATA;
    const brandTitle = document.getElementById('brand-title');
    const brandSub = document.getElementById('brand-subtitle');
    const udiseEl = document.getElementById('utility-udise');
    const collegeEl = document.getElementById('utility-college');
    const authEl = document.getElementById('utility-authority');

    if (brandTitle) brandTitle.textContent = state.lang === 'en' ? (d.settings?.shortName || 'Shankarapatnam') : t('schoolShort');
    if (brandSub) {
      brandSub.textContent = state.lang === 'te'
        ? (d.settings?.teluguTitle || t('schoolFull'))
        : state.lang === 'hi' ? t('schoolFull') : (d.settings?.schoolTitle || t('schoolFull'));
    }
    if (udiseEl) udiseEl.textContent = (state.lang === 'te' ? 'యూడైస్+ ' : state.lang === 'hi' ? 'यूडाइस+ ' : 'UDISE+ ') + (d.udiseCode || '36131201320');
    if (collegeEl) collegeEl.textContent = (state.lang === 'te' ? 'కోడ్ ' : state.lang === 'hi' ? 'कोड ' : 'Code ') + (d.collegeCode || '35021');
    if (authEl) authEl.textContent = t('authority');
    queueTranslate();
  }

  function renderNav() {
    const nav = document.getElementById('primary-nav');
    const drawerBody = document.getElementById('mobile-drawer-links');
    const current = getRoute();

    const groups = [
      { type: 'link', label: t('navHome'), target: 'home' },
      {
        type: 'group',
        label: t('navSchool'),
        items: [
          ['Overview & Principal', 'school'],
          ['About Us & Vision', 'about-us'],
          ['Faculty Directory', 'faculty'],
          ['School Strength', 'strength'],
          ['194 Model Schools', 'directory']
        ]
      },
      {
        type: 'group',
        label: t('navAcademics'),
        items: [
          ['Academic Programmes', 'academics'],
          ['Board Exam Results', 'results']
        ]
      },
      {
        type: 'group',
        label: t('navCampus'),
        items: [
          ['Campus & Photo Gallery', 'gallery'],
          ['Campus Facilities', 'campus'],
          ['Co-curricular Activities', 'cocurricular'],
          ['Extra-curricular Activities', 'extracurricular'],
          ['Student Innovation', 'innovation'],
          ['Student Achievements', 'achievements']
        ]
      },
      {
        type: 'group',
        label: t('navAdmissions'),
        items: [
          ['Apply & Admission Inquiry', 'admissions'],
          ['Notice Board', 'notices'],
          ['Government Orders (GOs)', 'gos']
        ]
      },
      {
        type: 'group',
        label: t('navContact'),
        items: [
          ['School Office & Map', 'contact'],
          ['Community Feedback', 'feedback'],
          ['Admin Portal', 'admin']
        ]
      }
    ];

    if (nav) {
      nav.replaceChildren();
      groups.forEach((g, idx) => {
        if (g.type === 'link') {
          const a = link(g.label, '#' + g.target, 'nav-link');
          if (current === g.target) a.setAttribute('aria-current', 'page');
          nav.append(a);
          return;
        }
        const wrap = el('div', 'nav-item');
        const btn = el('button', 'nav-trigger');
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
        btn.innerHTML = `<span>${esc(g.label)}</span>${icon('chevronDown')}`;
        const isGroupActive = g.items.some(([, id]) => id === current);
        if (isGroupActive) btn.classList.add('active');

        const menu = el('div', 'nav-dropdown');
        menu.hidden = true;
        g.items.forEach(([lbl, id]) => {
          const itemLink = link(lbl, '#' + id);
          if (id === current) itemLink.style.fontWeight = '600';
          itemLink.addEventListener('click', () => {
            menu.hidden = true;
            btn.setAttribute('aria-expanded', 'false');
          });
          menu.append(itemLink);
        });

        btn.addEventListener('click', e => {
          e.stopPropagation();
          const willOpen = menu.hidden;
          document.querySelectorAll('.nav-dropdown').forEach(d => { d.hidden = true; });
          document.querySelectorAll('.nav-trigger').forEach(b => b.setAttribute('aria-expanded', 'false'));
          menu.hidden = !willOpen;
          btn.setAttribute('aria-expanded', String(willOpen));
          state.openDropdown = willOpen ? idx : null;
        });

        wrap.append(btn, menu);
        nav.append(wrap);
      });

      const cta = link(t('applyNow'), '#admissions', 'nav-cta');
      cta.innerHTML = `<span>${esc(t('applyNow'))}</span>${icon('arrowUpRight')}`;
      nav.append(cta);
    }

    if (drawerBody) {
      drawerBody.replaceChildren();
      groups.forEach(g => {
        if (g.type === 'link') {
          const a = link(g.label, '#' + g.target, 'mobile-drawer-link');
          if (current === g.target) a.setAttribute('aria-current', 'page');
          a.addEventListener('click', closeMobileDrawer);
          drawerBody.append(a);
        } else {
          drawerBody.append(el('div', 'mobile-drawer-group', g.label));
          g.items.forEach(([lbl, id]) => {
            const a = link(lbl, '#' + id, 'mobile-drawer-link');
            if (id === current) a.setAttribute('aria-current', 'page');
            a.addEventListener('click', closeMobileDrawer);
            drawerBody.append(a);
          });
        }
      });
    }
  }

  function renderTicker() {
    const bar = document.getElementById('flash-ticker');
    if (!bar) return;
    const notices = (state.data.flashNews && state.data.flashNews.length ? state.data.flashNews : state.data.notices) || [];
    const active = notices.filter(n => n && n.title);
    if (!active.length) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    bar.dataset.paused = String(state.tickerPaused);

    const track = bar.querySelector('.ticker-track');
    if (track) {
      track.replaceChildren();
      for (let repeat = 0; repeat < 2; repeat++) {
        const grp = el('div', 'ticker-group');
        if (repeat === 1) grp.setAttribute('aria-hidden', 'true');
        active.forEach(item => {
          grp.append(link(item.title, '#notices', 'ticker-item'), el('span', 'ticker-sep', '/'));
        });
        track.append(grp);
      }
    }

    const badge = bar.querySelector('.flash-badge-text');
    if (badge) badge.textContent = t('flashNews');

    const toggle = bar.querySelector('.ticker-toggle');
    if (toggle) {
      toggle.innerHTML = icon(state.tickerPaused ? 'play' : 'pause');
      toggle.setAttribute('aria-label', state.tickerPaused ? 'Resume announcements' : 'Pause announcements');
    }
  }

  function renderFooter() {
    const footer = document.getElementById('site-footer');
    if (!footer) return;
    const d = state.data || DEFAULT_DATA;
    const email = d.principal?.email || 'tgmsshankarapatnam@gmail.com';
    const phone = d.principal?.phone || '';
    const mapHref = safeUrl(d.mapUrl, false) || 'https://www.google.com/maps/search/?api=1&query=Telangana+Model+School+Shankarapatnam';

    footer.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div class="footer-col">
            <h3>${esc(t('schoolOffice'))}</h3>
            <p style="margin:0 0 8px;font-weight:600;color:#fff;">${esc(state.lang !== 'en' ? t('schoolFull') : (d.settings?.schoolTitle || t('schoolFull')))}</p>
            <p style="margin:0 0 8px;font-size:0.86rem;">${esc(t('authority'))}</p>
            <a href="${esc(mapHref)}" target="_blank" rel="noopener noreferrer">${icon('mapPin')} ${esc(state.lang !== 'en' ? t('location') : (d.address || t('location')))}</a>
          </div>
          <div class="footer-col">
            <h3>${esc(t('quickLinks'))}</h3>
            <a href="#home">${esc(t('navHome'))}</a>
            <a href="#academics">${esc(t('navAcademics'))}</a>
            <a href="#faculty">Faculty Directory</a>
            <a href="#notices">Notice Board</a>
            <a href="#admissions">${esc(t('navAdmissions'))}</a>
            <a href="#contact">${esc(t('contactUs'))}</a>
            <a href="/admin">Admin Portal</a>
          </div>
          <div class="footer-col">
            <h3>${esc(t('policies'))}</h3>
            <div id="footer-policy-buttons"></div>
          </div>
          <div class="footer-col">
            <h3>${esc(t('reachUs'))}</h3>
            <a href="mailto:${esc(email)}">${esc(email)}</a>
            ${phone ? `<a href="tel:+91${esc(phone.replace(/[^0-9]/g, ''))}">${esc(phone)}</a>` : ''}
            <p style="margin:12px 0 0;font-size:0.78rem;opacity:0.75;">UDISE+ ${esc(d.udiseCode || '36131201320')} · College ${esc(d.collegeCode || '35021')}</p>
          </div>
        </div>
        <div class="footer-bottom">
          <div>
            <span>&copy; ${esc(new Date().getFullYear())} TGMS Shankarapatnam · Telangana Model School &amp; Junior College, Shankarapatnam</span>
          </div>
          <div class="developer-credit">
            <span style="font-size:0.74rem;display:block;">Designed &amp; developed by</span>
            <strong data-developer-name="Chippa Rishikesh">Chippa Rishikesh</strong>
            <a href="mailto:rishikesh.ch2006@gmail.com">rishikesh.ch2006@gmail.com</a>
          </div>
        </div>
      </div>
    `;

    const polWrap = footer.querySelector('#footer-policy-buttons');
    if (polWrap && window.TGMS_POLICIES) {
      Object.values(window.TGMS_POLICIES).forEach(pol => {
        const btn = el('button', '', pol.title);
        btn.type = 'button';
        btn.addEventListener('click', () => openPolicyDialog(pol));
        polWrap.append(btn);
      });
    }
  }

  function openPolicyDialog(policy) {
    let dialog = document.getElementById('policy-dialog');
    if (!dialog) {
      dialog = el('dialog', 'policy-dialog');
      dialog.id = 'policy-dialog';
      document.body.append(dialog);
    }
    dialog.innerHTML = `
      <div class="policy-dialog-body">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h2 style="margin:0;color:var(--primary-deep);font-family:var(--font-display);">${esc(policy.title)}</h2>
          <button type="button" class="btn btn-secondary" id="close-pol-btn" style="padding:6px 14px;">${esc(t('close'))}</button>
        </div>
        ${policy.paragraphs.map(p => `<p style="color:var(--ink-muted);margin:0 0 12px;">${esc(p)}</p>`).join('')}
      </div>
    `;
    dialog.querySelector('#close-pol-btn').onclick = () => dialog.close();
    dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
    dialog.showModal();
  }

  // ── Lightbox ──────────────────────────────────────────────────────────────
  function openLightbox(activePhoto, list) {
    const photos = Array.isArray(list) && list.length ? list : [activePhoto];
    let idx = Math.max(0, photos.findIndex(p => p.src === activePhoto.src));

    let dialog = document.getElementById('photo-lightbox');
    if (!dialog) {
      dialog = el('dialog', 'ag-lightbox');
      dialog.id = 'photo-lightbox';
      document.body.append(dialog);
    }

    function paint(i) {
      idx = (i + photos.length) % photos.length;
      const p = photos[idx];
      dialog.innerHTML = `
        <div class="lightbox-shell">
          <div class="lightbox-header">
            <div style="display:flex;gap:10px;align-items:center;">
              <span class="utility-code-pill" style="background:var(--bg);color:var(--primary-deep);border-color:var(--border);">${esc(p.category || 'Gallery')}</span>
              <span style="font-family:var(--font-mono);font-size:0.8rem;color:var(--ink-muted);">${esc(idx + 1)} / ${esc(photos.length)}</span>
            </div>
            <button type="button" class="btn btn-secondary" id="lb-close" style="padding:6px 12px;">${icon('close')}</button>
          </div>
          <div class="lightbox-stage">
            <img src="${esc(p.src)}" alt="${esc(p.title || 'School photo')}" loading="lazy" decoding="async">
            ${photos.length > 1 ? `<button type="button" class="lightbox-nav prev" aria-label="Previous">${icon('chevronLeft')}</button><button type="button" class="lightbox-nav next" aria-label="Next">${icon('chevronRight')}</button>` : ''}
          </div>
          <div class="lightbox-footer">
            <h3 style="margin:0;color:var(--primary-deep);">${esc(p.title || 'Shankarapatnam')}</h3>
            ${p.te && p.te !== p.title ? `<p style="margin:4px 0 0;color:var(--ink-muted);font-size:0.88rem;">${esc(p.te)}</p>` : ''}
          </div>
        </div>
      `;
      dialog.querySelector('#lb-close').onclick = () => dialog.close();
      const prev = dialog.querySelector('.lightbox-nav.prev');
      const next = dialog.querySelector('.lightbox-nav.next');
      if (prev) prev.onclick = e => { e.stopPropagation(); paint(idx - 1); };
      if (next) next.onclick = e => { e.stopPropagation(); paint(idx + 1); };
    }

    dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
    dialog.onkeydown = e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); paint(idx - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); paint(idx + 1); }
      else if (e.key === 'Escape') { e.preventDefault(); dialog.close(); }
    };

    paint(idx);
    dialog.showModal();
  }

  function createPhotoCard(photo, allPhotos) {
    const card = el('article', 'photo-card');
    const btn = el('button', 'photo-open');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Open ' + (photo.title || 'photograph'));
    btn.innerHTML = `<img src="${esc(photo.src)}" alt="${esc(photo.title || 'Campus photograph')}" loading="lazy"><span class="photo-hover-badge">${icon('zoomIn')} View</span>`;
    btn.addEventListener('click', () => openLightbox(photo, allPhotos));
    const body = el('div', 'photo-card-body');
    const photoTitle = state.lang === 'te' ? (photo.te || photo.title) : state.lang === 'hi' ? (photo.hi || photo.title) : (photo.title || '');
    body.append(
      el('h3', '', photoTitle || ''),
      el('span', '', photo.category || 'Campus Gallery')
    );
    card.append(btn, body);
    return card;
  }

  // ── Home Page ─────────────────────────────────────────────────────────────
  function renderHome(main) {
    clearInterval(state.sliderTimer);
    const d = state.data || DEFAULT_DATA;
    const cleanPhotos = getCleanGallery();
    // The campus photo set in the admin panel is the hero image and stays put.
    // Gallery photos only fill the hero (as a slideshow) when no campus photo
    // is set; they are always shown in the "Photo Highlights" section below.
    const heroSlides = safeUrl(d.campusPhotoUrl, true)
      ? [{ src: d.campusPhotoUrl, title: 'Telangana Model School & Junior College, Shankarapatnam' }]
      : cleanPhotos.filter(p => p?.src);
    if (state.sliderIndex >= heroSlides.length) state.sliderIndex = 0;

    // 1. Asymmetric Split Hero
    const hero = el('section', 'hero-split');
    const left = el('div');
    left.innerHTML = `
      <span class="hero-kicker">${esc(t('heroEyebrow'))}</span>
      <h1 class="hero-title">${esc(state.lang === 'en' ? (d.settings?.welcomeTitle || t('schoolShort')) : t('schoolShort'))}</h1>
      <p class="hero-subtitle-school">${esc(state.lang !== 'en' ? t('schoolFull') : (d.settings?.schoolTitle || t('schoolFull')))}</p>
      <p class="hero-lead">${esc(state.lang === 'en' && d.settings?.welcomeDescription ? d.settings.welcomeDescription : t('heroLead'))}</p>
      <div class="cta-row">
        <a href="#admissions" class="btn btn-primary"><span>${esc(t('applyNow'))}</span>${icon('arrowUpRight')}</a>
        <a href="#academics" class="btn btn-secondary"><span>${esc(t('exploreAcademics'))}</span></a>
      </div>
      <div class="hero-metrics-strip">
        <div class="hero-metric"><strong>VI – XII</strong><span>High School &amp; Inter</span></div>
        <div class="hero-metric"><strong>100% Free</strong><span>Books, Uniform &amp; Meals</span></div>
        <div class="hero-metric"><strong>MPC / BiPC</strong><span>CEC &amp; ACE Streams</span></div>
        <div class="hero-metric"><strong>English</strong><span>Medium of Instruction</span></div>
      </div>
    `;

    const right = el('div', 'hero-visual-frame');
    if (heroSlides.length) {
      const activeSlide = heroSlides[state.sliderIndex % heroSlides.length];
      right.innerHTML = `
        <div class="hero-slider-viewport">
          <img class="hero-slider-img" id="hero-slide-img" fetchpriority="high" decoding="async" src="${esc(activeSlide.src)}" alt="${esc(activeSlide.title || 'TGMS Shankarapatnam campus')}">
          <div class="hero-slider-overlay">
            <div class="hero-slider-caption" id="hero-slide-cap">${esc(activeSlide.title || 'Shankarapatnam Campus')}</div>
            ${heroSlides.length > 1 ? `
              <div class="hero-slider-controls">
                <button type="button" class="slider-arrow" id="hero-prev" aria-label="Previous slide">${icon('chevronLeft')}</button>
                <button type="button" class="slider-arrow" id="hero-next" aria-label="Next slide">${icon('chevronRight')}</button>
              </div>
            ` : ''}
          </div>
        </div>
        <div class="hero-frame-footer">
          <span>${esc(t('location'))}</span>
          <span class="hero-frame-tag">AY ${esc(d.strength?.year || '2026–27')}</span>
        </div>
      `;
    } else if (state.loading) {
      // Still fetching school data: hold an empty frame instead of showing a
      // placeholder that would be swapped for the real photo a moment later.
      right.innerHTML = `
        <div class="hero-slider-viewport" aria-busy="true"></div>
        <div class="hero-frame-footer">
          <span>${esc(t('location'))}</span>
          <span class="hero-frame-tag">AY ${esc(d.strength?.year || '2026–27')}</span>
        </div>
      `;
    } else {
      right.innerHTML = `
        <div class="hero-slider-viewport">
          <div class="hero-campus-crest">
            <img src="/images/telangana-emblem-trimmed.svg" alt="Government of Telangana Emblem">
            <h2>Telangana Model School &amp; Junior College</h2>
            <p>${esc(d.address || t('location'))}</p>
            <div class="hero-campus-crest-meta">
              <span>UDISE+ ${esc(d.udiseCode || '36131201320')}</span>
              <span>·</span>
              <span>Code ${esc(d.collegeCode || '35021')}</span>
            </div>
          </div>
        </div>
        <div class="hero-frame-footer">
          <span>${esc(t('location'))}</span>
          <span class="hero-frame-tag">AY ${esc(d.strength?.year || '2026–27')}</span>
        </div>
      `;
    }
    hero.append(left, right);
    main.append(hero);

    if (heroSlides.length > 1) {
      const stepSlide = delta => {
        state.sliderIndex = (state.sliderIndex + delta + heroSlides.length) % heroSlides.length;
        const img = document.getElementById('hero-slide-img');
        const cap = document.getElementById('hero-slide-cap');
        const next = heroSlides[state.sliderIndex];
        if (img && cap && next) {
          img.src = next.src;
          img.alt = next.title || 'Campus view';
          cap.textContent = next.title || '';
        }
      };
      right.querySelector('#hero-prev').onclick = () => stepSlide(-1);
      right.querySelector('#hero-next').onclick = () => stepSlide(1);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        state.sliderTimer = setInterval(() => {
          if (!document.hidden && getRoute() === 'home') stepSlide(1);
        }, 4200);
      }
    }

    // 2. Bento Row 1 (7/5 Split): Principal's Desk & Leadership Note + Campus Bell & Upcoming Events
    const bento1 = el('section', 'section-block bento-7-5');

    // Principal Panel
    const pm = d.principalPress || {};
    const princ = d.principal || DEFAULT_DATA.principal;
    const princPhoto = d.principalPhoto || (d.staffPhotos && d.staffPhotos[princ.name]) || 'images/default-avatar.svg';
    const pmTitle = state.lang === 'te'
      ? (pm.teluguTitle || 'ప్రిన్సిపాల్ సందేశం')
      : state.lang === 'hi'
        ? (pm.hindiTitle || phraseFor(pm.title || 'Principal’s Message') || 'प्रधानाचार्य का संदेश')
        : (pm.title || 'Principal’s Message');
    const pmText = state.lang === 'te'
      ? (pm.teluguText || pm.text || '')
      : state.lang === 'hi'
        ? (pm.hindiText || pm.text || '')
        : (pm.text || '');
    const pmPanel = el('article', 'surface-panel');
    pmPanel.innerHTML = `
      <span class="section-eyebrow">Leadership desk</span>
      <h2 class="section-title" style="margin-bottom:20px;">${esc(pmTitle)}</h2>
      <div class="principal-layout">
        <div class="principal-portrait-box">
          <img class="principal-portrait-img" loading="lazy" decoding="async" src="${esc(princPhoto)}" alt="${esc(princ.name)}" onerror="this.src='images/default-avatar.svg'">
          <div class="principal-badge-meta">
            <small>${esc(window.getLocalizedDesignation ? window.getLocalizedDesignation(princ.designation || 'Principal FAC', state.lang) : (princ.designation || 'Principal FAC'))}</small>
            <strong>${esc(window.getLocalizedFacultyName(princ.name, state.lang))}</strong>
            <span>${esc(princ.qualification || '')}</span>
            ${princ.phone ? `<a href="tel:+91${esc(String(princ.phone).replace(/[^0-9]/g, ''))}" style="font-size:0.82rem;margin-top:4px;">${icon('phone')} ${esc(princ.phone)}</a>` : ''}
          </div>
        </div>
        <div>
          <p style="margin-top:0;color:var(--ink-muted);white-space:pre-line;">${esc(pmText)}</p>
          ${pm.importantText ? `<div class="important-callout"><strong>${esc(pm.importantTitle || 'Key Notice')}</strong><span>${esc(pm.importantText)}</span></div>` : ''}
          ${pm.image ? `<figure class="press-thumb-card"><img loading="lazy" decoding="async" src="${esc(pm.image)}" alt="${esc(pm.imageAlt || 'Press clipping')}"><figcaption>${esc(pm.imageCaption || '')}</figcaption></figure>` : ''}
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;" id="pp-links-row"></div>
        </div>
      </div>
    `;
    const ppLinksRow = pmPanel.querySelector('#pp-links-row');
    (pm.links || []).forEach(l => {
      const href = safeUrl(l.url, true);
      if (href && l.label) ppLinksRow.append(link(l.label, href, 'btn btn-secondary'));
    });

    // Extra Feature: Campus Operations & Upcoming Calendar Events Panel
    const opsPanel = el('aside', 'surface-panel sand-tinted');
    const upcomingEvents = (state.calendarEvents || []).slice(0, 4);
    opsPanel.innerHTML = `
      <span class="section-eyebrow">Daily schedule &amp; calendar</span>
      <h2 class="section-title" style="margin-bottom:16px;">Campus Snapshot</h2>
      <div class="divide-list" style="margin-bottom:18px;">
        <div class="divide-list-item">
          <span>${icon('clock')} School Timings</span>
          <strong style="font-family:var(--font-mono);font-size:0.85rem;">09:00 AM – 04:00 PM</strong>
        </div>
        <div class="divide-list-item">
          <span>${icon('users')} Total Enrolment</span>
          <strong style="font-family:var(--font-mono);font-size:0.85rem;">${esc(getTotalStrength())} Students</strong>
        </div>
        <div class="divide-list-item">
          <span>${icon('award')} Medium &amp; Board</span>
          <strong style="font-size:0.85rem;">English · SCERT / BIE TG</strong>
        </div>
      </div>
      <h3 style="font-size:0.92rem;color:var(--primary-deep);margin:0 0 8px;">Upcoming Academic Dates</h3>
      <div class="divide-list">
        ${upcomingEvents.length ? upcomingEvents.map(ev => `
          <div class="divide-list-item">
            <span style="font-size:0.84rem;color:var(--ink);">${esc(localizedEvent(ev))}</span>
            <span class="event-date-pill">${esc(ev.date)}</span>
          </div>
        `).join('') : '<p style="font-size:0.85rem;color:var(--ink-muted);">Academic calendar events load from shared schedule.</p>'}
      </div>
      <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;">
        <a href="#results" class="btn btn-primary" style="padding:9px 16px;font-size:0.82rem;">Board Results</a>
        <a href="#strength" class="btn btn-secondary" style="padding:9px 16px;font-size:0.82rem;">Enrolment Stats</a>
      </div>
    `;
    bento1.append(pmPanel, opsPanel);
    main.append(bento1);

    // 3. Admission Seats Matrix (if enabled)
    if (d.showAdmissionSeats && d.seatsConfig) {
      const seatsSec = el('section', 'section-block surface-panel');
      seatsSec.innerHTML = `
        <div class="section-header-row">
          <div>
            <span class="section-eyebrow">Admissions capacity</span>
            <h2 class="section-title">Admission Seat Availability</h2>
          </div>
          <a href="#admissions" class="btn btn-primary">Submit Admission Inquiry</a>
        </div>
        <div class="bento-2col">
          <div>
            <h3 style="margin:0 0 6px;font-size:0.95rem;color:var(--secondary);">Junior College (Intermediate)</h3>
            <div class="seats-matrix">
              ${(d.seatsConfig.college || []).map(([name, cnt]) => `<div class="seat-tile"><span>${esc(name)}</span><strong>${esc(cnt)} Seats</strong></div>`).join('')}
            </div>
          </div>
          <div>
            <h3 style="margin:0 0 6px;font-size:0.95rem;color:var(--secondary);">High School (Classes VI–X)</h3>
            <div class="seats-matrix">
              ${(d.seatsConfig.school || []).map(([name, cnt]) => `<div class="seat-tile"><span>${esc(name)}</span><strong>${esc(cnt)} Seats</strong></div>`).join('')}
            </div>
          </div>
        </div>
      `;
      main.append(seatsSec);
    }

    // 4. Bento Row 2 (5/7 Split): Learning Platforms + Campus Photo Highlights
    const bento2 = el('section', 'section-block bento-5-7');
    const platformsPanel = el('div', 'surface-panel slate-panel');
    const customLinks = Array.isArray(d.homeBannerLinks) ? d.homeBannerLinks : [];
    const basePlatforms = [
      { title: 'Khan Academy', desc: 'Free interactive mathematics & science mastery lessons.', url: 'https://www.khanacademy.org/' },
      { title: 'Physics Wallah (PW)', desc: 'Focused preparation for Board exams, NEET & JEE.', url: 'https://www.pw.live/' },
      { title: 'SCERT Telangana Textbooks', desc: 'Official digital state textbooks for Classes I–X.', url: 'https://scert.telangana.gov.in/' },
      { title: 'Board Exam Results', desc: 'SSC & Intermediate pass track record and milestones.', url: '#results' }
    ];
    platformsPanel.innerHTML = `
      <span class="section-eyebrow" style="color:var(--accent);">Digital learning hub</span>
      <h2 class="section-title" style="color:#fff;margin-bottom:16px;">Student Learning Platforms</h2>
      <div class="divide-list">
        ${[...basePlatforms, ...customLinks.map(c => ({ title: c.title, desc: c.text || '', url: c.links?.[0]?.url || '#portal' }))].map(p => `
          <div class="divide-list-item" style="border-color:rgba(255,255,255,0.14);">
            <div>
              <strong style="display:block;color:#fff;font-size:0.95rem;">${esc(p.title)}</strong>
              <span style="font-size:0.8rem;color:rgba(255,255,255,0.75);">${esc(p.desc)}</span>
            </div>
            <a href="${safeUrl(p.url, true) || '#portal'}" ${p.url.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''} class="btn btn-accent" style="padding:7px 14px;font-size:0.78rem;flex-shrink:0;">Open</a>
          </div>
        `).join('')}
      </div>
    `;

    const galleryPanel = el('div', 'surface-panel');
    galleryPanel.innerHTML = `
      <div class="section-header-row">
        <div>
          <span class="section-eyebrow">Campus life</span>
          <h2 class="section-title">Photo Highlights</h2>
        </div>
        <a href="#gallery" class="btn btn-secondary">View Full Gallery</a>
      </div>
      <div class="gallery-grid" id="home-gallery-grid" style="grid-template-columns:repeat(auto-fill,minmax(min(210px,100%),1fr));"></div>
    `;
    const hgGrid = galleryPanel.querySelector('#home-gallery-grid');
    if (cleanPhotos.length) {
      cleanPhotos.slice(0, 4).forEach(p => hgGrid.append(createPhotoCard(p, cleanPhotos)));
    } else {
      hgGrid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">Campus photographs will appear here once published by the school office.</div>';
    }
    bento2.append(platformsPanel, galleryPanel);
    main.append(bento2);

    // 5. Optional YouTube Showcase
    const ytId = youtubeId(d.settings?.youtubeUrl || '');
    if (ytId) {
      const ytSec = el('section', 'section-block surface-panel');
      ytSec.innerHTML = `
        <span class="section-eyebrow">Campus video</span>
        <h2 class="section-title" style="margin-bottom:16px;">School Documentary &amp; Highlights</h2>
        <iframe title="Tgmsshankarapatnam video" src="https://www.youtube-nocookie.com/embed/${esc(ytId)}" style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px;" allowfullscreen></iframe>
      `;
      main.append(ytSec);
    }
  }

  function getTotalStrength() {
    const groups = state.data?.strength?.groups || [];
    let total = 0;
    groups.forEach(g => (g.rows || []).forEach(r => { total += (Number(r[1]) || 0) + (Number(r[2]) || 0); }));
    return total;
  }

  // ── Subpage Wrapper ───────────────────────────────────────────────────────
  function createPageShell(crumb, title, subtitle) {
    const shell = el('section', 'page-shell');
    shell.append(el('div', 'breadcrumb-bar', `Shankarapatnam / ${crumb}`));
    const head = el('div', 'page-header');
    head.append(el('h2', '', title));
    if (subtitle) head.append(el('p', '', subtitle));
    shell.append(head);
    return shell;
  }

  // ── Subpages ──────────────────────────────────────────────────────────────
  function renderSchoolOrAbout(main, route) {
    const d = state.data || DEFAULT_DATA;
    const shell = createPageShell(route === 'about-us' ? 'About Us' : 'Our School', t('aboutTitle'), t('aboutBody'));

    const nav = el('div', 'filter-pills');
    nav.style.marginBottom = '24px';
    [['Overview & Principal', 'school'], ['Vision & Inspiration', 'about-us'], ['School Strength', 'strength'], ['Campus & Labs', 'campus'], ['194 Schools Directory', 'directory']]
      .forEach(([lbl, tgt]) => {
        const a = link(lbl, '#' + tgt, 'pill-btn' + (route === tgt ? ' active' : ''));
        nav.append(a);
      });
    shell.append(nav);

    const pm = d.principalPress || {};
    const princ = d.principal || DEFAULT_DATA.principal;
    const princPhoto = d.principalPhoto || 'images/default-avatar.svg';
    const card = el('div', 'principal-layout');
    card.style.marginBottom = '28px';
    card.innerHTML = `
      <div class="principal-portrait-box">
        <img class="principal-portrait-img" loading="lazy" decoding="async" src="${esc(princPhoto)}" alt="${esc(princ.name)}" onerror="this.src='images/default-avatar.svg'">
        <div class="principal-badge-meta">
          <small>${esc(window.getLocalizedDesignation ? window.getLocalizedDesignation(princ.designation || 'Principal FAC', state.lang) : (princ.designation || 'Principal FAC'))}</small>
          <strong>${esc(window.getLocalizedFacultyName(princ.name, state.lang))}</strong>
          <span>${esc(princ.qualification || '')}</span>
        </div>
      </div>
      <div>
        <h3 style="margin-top:0;color:var(--primary-deep);">${esc(state.lang === 'te' ? (pm.teluguTitle || 'ప్రిన్సిపాల్ సందేశం') : state.lang === 'hi' ? (pm.hindiTitle || phraseFor(pm.title || 'Principal’s Message') || 'प्रधानाचार्य का संदेश') : (pm.title || 'Principal’s Message'))}</h3>
        <p style="color:var(--ink-muted);white-space:pre-line;">${esc(state.lang === 'te' ? (pm.teluguText || pm.text || '') : state.lang === 'hi' ? (pm.hindiText || pm.text || '') : (pm.text || ''))}</p>
        <div class="bento-2col" style="margin-top:20px;">
          <div class="seat-tile" style="padding:18px;">
            <strong style="font-size:1rem;font-family:var(--font-display);">${esc(t('vision'))}</strong>
            <span style="font-weight:400;">${esc(t('visionBody'))}</span>
          </div>
          <div class="seat-tile" style="padding:18px;">
            <strong style="font-size:1rem;font-family:var(--font-display);">${esc(t('mission'))}</strong>
            <span style="font-weight:400;">${esc(t('missionBody'))}</span>
          </div>
        </div>
      </div>
    `;
    shell.append(card);

    if (route === 'about-us') {
      const facs = Array.isArray(d.facilities) ? d.facilities : [];
      if (facs.length) {
        shell.append(el('h3', '', 'Campus Facilities'));
        const fGrid = el('div', 'gallery-grid');
        facs.forEach(f => {
          const fc = el('article', 'photo-card');
          if (safeUrl(f.photo, true)) {
            fc.innerHTML = `<div class="photo-open" style="cursor:default;"><img src="${esc(f.photo)}" alt="${esc(f.title)}" loading="lazy"></div>`;
          }
          const body = el('div', 'photo-card-body');
          body.append(el('h3', '', f.title), el('p', '', f.text || ''));
          fc.append(body);
          fGrid.append(fc);
        });
        shell.append(fGrid);
      }
    }

    main.append(shell);
  }

  function renderAcademics(main) {
    const shell = createPageShell('Academics', 'Academic Programmes & Curriculum', 'English-medium secondary and higher secondary education under SCERT & BIE Telangana.');
    shell.innerHTML += `
      <div class="bento-2col">
        <article class="surface-panel">
          <span class="section-eyebrow">Secondary · Classes VI – X</span>
          <h3 style="margin:0 0 12px;color:var(--primary-deep);">High School Section</h3>
          <p style="color:var(--ink-muted);">SCERT Telangana curriculum taught in English medium with Continuous Comprehensive Evaluation (CCE), evening study hours, and dedicated SSC Board preparation.</p>
          <p style="font-family:var(--font-mono);font-size:0.82rem;color:var(--secondary);">Mathematics · Physical Science · Biological Science · Social Studies · English · Telugu · Hindi</p>
        </article>
        <article class="surface-panel">
          <span class="section-eyebrow">Higher Secondary · BIE TG</span>
          <h3 style="margin:0 0 12px;color:var(--primary-deep);">Junior College (Intermediate I &amp; II)</h3>
          <div class="divide-list">
            <div class="divide-list-item"><strong>MPC</strong><span>Mathematics, Physics, Chemistry · JEE / EAPCET</span></div>
            <div class="divide-list-item"><strong>BiPC</strong><span>Botany, Zoology, Physics, Chemistry · NEET / Agri</span></div>
            <div class="divide-list-item"><strong>CEC / ACE</strong><span>Commerce, Economics, Civics · CA / CLAT / Banking</span></div>
          </div>
        </article>
        <article class="surface-panel sand-tinted">
          <span class="section-eyebrow">Vocational · NSQF</span>
          <h3 style="margin:0 0 12px;color:var(--primary-deep);">Skill &amp; Career Certification</h3>
          <p style="color:var(--ink-muted);">Industry-aligned practical tracks in <strong>Media &amp; Entertainment</strong> (DTP, digital media, design) and <strong>Healthcare</strong> (patient care, first response, vitals monitoring).</p>
        </article>
        <article class="surface-panel">
          <span class="section-eyebrow">Infrastructure</span>
          <h3 style="margin:0 0 12px;color:var(--primary-deep);">Laboratories, Library &amp; Sports</h3>
          <p style="color:var(--ink-muted);">Dedicated Physics, Chemistry, Botany, Zoology &amp; Computer labs, 2,000+ volume library, and daily morning yoga &amp; athletics.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">
            <a href="#results" class="btn btn-secondary" style="padding:8px 14px;font-size:0.82rem;">Board Exam Results</a>
            <a href="#admissions" class="btn btn-primary" style="padding:8px 14px;font-size:0.82rem;">Admissions</a>
          </div>
        </article>
      </div>
    `;
    main.append(shell);
  }

  function renderResults(main) {
    const r = state.data?.results || {
      title: 'Board Examination Results & Academic Milestones',
      subtitle: 'Consistent pass percentages and competitive readiness across SSC and Intermediate examinations.',
      metrics: [
        { label: 'SSC Pass Track Record', value: '100%' },
        { label: 'Intermediate Pass Rate', value: '95%+' },
        { label: 'Highest SSC GPA', value: '9.8 GPA' },
        { label: 'Competitive Mentorship', value: 'EAPCET / NEET' }
      ],
      methodologyTitle: 'Academic Mentorship Methodology',
      methodologyText: 'Weekly slip tests, supervised evening study hours, remedial support classes, and model Board examination practice papers ensure steady progress for every student at Telangana Model School & Junior College, Shankarapatnam.',
      yearWise: []
    };
    const shell = createPageShell('Results', r.title || 'Board Examination Results & Academic Milestones', r.subtitle || '');
    const metrics = Array.isArray(r.metrics) ? r.metrics : [];
    const yearRows = Array.isArray(r.yearWise) ? r.yearWise : [];

    shell.innerHTML += `
      ${metrics.length ? `
        <div class="seats-matrix" style="margin-bottom:24px;">
          ${metrics.map(m => `<div class="seat-tile"><span>${esc(m.label || '')}</span><strong>${esc(m.value || '')}</strong></div>`).join('')}
        </div>
      ` : ''}
      ${yearRows.length ? `
        <div class="table-scroll" style="margin-bottom:24px;">
          <table class="data-table">
            <thead><tr><th>Academic Year</th><th>Examination</th><th class="td-num">Appeared</th><th class="td-num">Passed</th><th class="td-num">Pass %</th><th class="td-num">Top Score</th></tr></thead>
            <tbody>
              ${yearRows.map(row => `<tr><td><strong>${esc(row.year || '')}</strong></td><td>${esc(row.exam || '')}</td><td class="td-num">${esc(row.appeared || '—')}</td><td class="td-num">${esc(row.passed || '—')}</td><td class="td-num"><strong>${esc(row.passPct || '—')}</strong></td><td class="td-num">${esc(row.topScore || '—')}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}
      <div class="surface-panel sand-tinted">
        <h3 style="margin-top:0;color:var(--primary-deep);">${esc(r.methodologyTitle || 'Academic Mentorship Methodology')}</h3>
        <p style="color:var(--ink-muted);margin-bottom:16px;">${esc(r.methodologyText || '')}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <a href="#strength" class="btn btn-secondary">View School Strength</a>
          <a href="#faculty" class="btn btn-primary">Meet Teaching Faculty</a>
        </div>
      </div>
    `;
    main.append(shell);
  }

  function renderFaculty(main) {
    const d = state.data || DEFAULT_DATA;
    const shell = createPageShell('Faculty', 'Faculty & Staff Directory', 'Teaching specialists, vocational trainers, and support personnel at Telangana Model School & Junior College, Shankarapatnam.');

    let list = Array.isArray(d.facultyList) && d.facultyList.length ? d.facultyList.filter(f => f.is_active !== false) : [];
    if (!list.length && Array.isArray(d.faculty)) {
      list = d.faculty.map((r, i) => ({
        name: r[0],
        designation: r[1] || 'Faculty',
        qualification: r[2] || '',
        category: 'teaching',
        photo_url: d.staffPhotos?.[r[0]] || null,
        order_index: i
      }));
    }

    const toolbar = el('div', 'filter-toolbar');
    const search = el('input', 'search-field');
    search.type = 'search';
    search.placeholder = 'Search faculty';
    const pills = el('div', 'filter-pills');
    let activeCat = 'all';

    const cats = [['all', 'All (' + list.length + ')'], ['teaching', 'Regular Teaching'], ['guest', 'HBT / Guest'], ['vocational', 'Vocational'], ['support', 'Support Staff']];
    const grid = el('div', 'faculty-grid');

    function paint() {
      const q = search.value.trim().toLowerCase();
      const filtered = list.filter(m => {
        const cat = m.category || 'teaching';
        const matchCat = activeCat === 'all' || cat === activeCat;
        const hay = [m.name, m.designation, m.subject, m.qualification].join(' ').toLowerCase();
        return matchCat && (!q || hay.includes(q));
      });
      grid.replaceChildren();
      if (!filtered.length) {
        grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">No matching faculty members found.</div>';
        return;
      }
      filtered.forEach(m => {
        const card = el('article', 'faculty-card');
        const frame = el('div', 'faculty-photo-frame');
        const locName = window.getLocalizedFacultyName(m.name, state.lang);
        if (m.photo_url) {
          const img = el('img');
          img.src = m.photo_url;
          img.alt = locName;
          img.loading = 'lazy';
          img.onerror = () => {
            img.remove();
            const ini = (m.name || 'T').trim().split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
            frame.prepend(el('div', 'faculty-initials', ini));
          };
          frame.append(img);
        } else {
          const ini = (m.name || 'T').trim().split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
          frame.append(el('div', 'faculty-initials', ini));
        }
        frame.append(el('span', 'faculty-role-pill', m.designation || 'Faculty'));
        const body = el('div', 'faculty-body');
        body.append(
          el('h3', '', locName),
          el('div', 'faculty-desig', m.subject ? window.getLocalizedSubject(m.subject, state.lang) : (m.designation || '')),
          el('div', 'faculty-meta', m.qualification || 'Qualified Educator')
        );
        card.append(frame, body);
        grid.append(card);
      });
    }

    cats.forEach(([k, lbl]) => {
      const btn = el('button', 'pill-btn' + (k === 'all' ? ' active' : ''), lbl);
      btn.type = 'button';
      btn.onclick = () => {
        activeCat = k;
        pills.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        paint();
      };
      pills.append(btn);
    });
    search.addEventListener('input', paint);

    toolbar.append(search, pills);
    shell.append(toolbar, grid);
    paint();
    main.append(shell);
  }

  function renderGallery(main, route) {
    const photos = getCleanGallery();
    const initialFilter = route === 'campus' ? 'campus' : route === 'achievements' ? 'achieve' : 'all';
    let currentFilter = initialFilter;

    const shell = createPageShell(
      route,
      route === 'campus' ? 'Campus & Learning Spaces' : route === 'achievements' ? 'Student Achievements' : 'Campus & School Photo Gallery',
      'Official photographs from Telangana Model School & Junior College, Shankarapatnam campus facilities, laboratories, and student activities.'
    );

    const pills = el('div', 'filter-pills');
    pills.style.marginBottom = '20px';
    const grid = el('div', 'gallery-grid');

    const tabs = [
      ['all', 'All Photos'],
      ['campus', 'Campus & Labs'],
      ['school', 'School Activities'],
      ['achieve', 'Achievements']
    ];

    function paint() {
      grid.replaceChildren();
      const filtered = photos.filter(p => {
        if (currentFilter === 'all') return true;
        const meta = ((p.category || '') + ' ' + (p.title || '')).toLowerCase();
        if (currentFilter === 'campus') return p.gallery_type === 'campus' || /campus|building|lab|ground|gate/i.test(meta);
        if (currentFilter === 'school') return p.gallery_type === 'school' || /school|meeting|yoga|event|sport/i.test(meta);
        if (currentFilter === 'achieve') return /achieve|award|prize/i.test(meta);
        return true;
      });
      if (!filtered.length) {
        grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">Photographs in this category will appear here once published.</div>';
        return;
      }
      filtered.forEach(p => grid.append(createPhotoCard(p, filtered)));
    }

    tabs.forEach(([id, lbl]) => {
      const btn = el('button', 'pill-btn' + (id === currentFilter ? ' active' : ''), lbl);
      btn.type = 'button';
      btn.onclick = () => {
        currentFilter = id;
        pills.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        paint();
      };
      pills.append(btn);
    });

    shell.append(pills, grid);
    paint();
    main.append(shell);
  }

  function renderStrength(main) {
    const s = state.data?.strength || DEFAULT_DATA.strength;
    const shell = createPageShell('Student Strength', 'School Strength & Enrolment Statistics', `Academic Year ${s.year || "2026–27"} · UDISE+ ${state.data.udiseCode || "36131201320"}`);

    let boys = 0, girls = 0;
    (s.groups || []).forEach(g => (g.rows || []).forEach(r => { boys += Number(r[1]) || 0; girls += Number(r[2]) || 0; }));
    const total = boys + girls;
    const boysPct = total ? Math.round((boys / total) * 100) : 50;

    shell.innerHTML += `
      <div class="seats-matrix" style="margin-bottom:24px;">
        <div class="seat-tile"><span>Total Enrolment</span><strong>${esc(total)}</strong></div>
        <div class="seat-tile"><span>Boys Enrolled</span><strong>${esc(boys)} (${esc(boysPct)}%)</strong></div>
        <div class="seat-tile"><span>Girls Enrolled</span><strong>${esc(girls)} (${esc(100 - boysPct)}%)</strong></div>
        <div class="seat-tile"><span>Academic Year</span><strong>${esc(s.year || '2026–27')}</strong></div>
      </div>
    `;

    const wrap = el('div', 'form-stack');
    (s.groups || []).forEach(group => {
      const block = el('section');
      block.append(el('h3', '', group.title));
      const scroll = el('div', 'table-scroll');
      let bSum = 0, gSum = 0;
      (group.rows || []).forEach(r => { bSum += Number(r[1]) || 0; gSum += Number(r[2]) || 0; });
      const gTot = bSum + gSum;
      scroll.innerHTML = `
        <table class="data-table">
          <thead><tr><th>Class / Stream</th><th class="td-num">Boys</th><th class="td-num">Girls</th><th class="td-num">Total</th><th class="td-num">Share</th></tr></thead>
          <tbody>
            ${(group.rows || []).map(r => {
              const b = Number(r[1]) || 0, g = Number(r[2]) || 0, tRow = b + g;
              const pct = gTot ? Math.round((tRow / gTot) * 100) + '%' : '0%';
              return `<tr><td><strong>${esc(r[0])}</strong></td><td class="td-num">${esc(b)}</td><td class="td-num">${esc(g)}</td><td class="td-num"><strong>${esc(tRow)}</strong></td><td class="td-num">${esc(pct)}</td></tr>`;
            }).join('')}
          </tbody>
          <tfoot><tr><th>Subtotal</th><th class="td-num">${esc(bSum)}</th><th class="td-num">${esc(gSum)}</th><th class="td-num">${esc(gTot)}</th><th class="td-num">100%</th></tr></tfoot>
        </table>
      `;
      block.append(scroll);
      wrap.append(block);
    });

    if (Array.isArray(s.sections) && s.sections.length) {
      const secBlock = el('section');
      secBlock.append(el('h3', '', 'Section-Wise Distribution Statement'));
      const secSum = s.sections.reduce((acc, r) => acc + (Number(r[1]) || 0), 0);
      const scroll = el('div', 'table-scroll');
      scroll.innerHTML = `
        <table class="data-table">
          <thead><tr><th>Section</th><th class="td-num">Enrolled Strength</th></tr></thead>
          <tbody>${s.sections.map(r => `<tr><td><strong>${esc(r[0])}</strong></td><td class="td-num">${esc(r[1])}</td></tr>`).join('')}</tbody>
          <tfoot><tr><th>Total Statement</th><th class="td-num">${esc(secSum)}</th></tr></tfoot>
        </table>
      `;
      secBlock.append(scroll);
      wrap.append(secBlock);
    }

    shell.append(wrap);
    main.append(shell);
  }

  function renderNotices(main) {
    const notices = (state.data.notices && state.data.notices.length ? state.data.notices : state.data.flashNews) || [];
    const shell = createPageShell('Notices', t('latestNotices'), 'Official circulars, admission updates, and examination schedules published by Telangana Model School & Junior College, Shankarapatnam.');

    const toolbar = el('div', 'filter-toolbar');
    const search = el('input', 'search-field');
    search.type = 'search';
    search.placeholder = 'Search notices...';
    toolbar.append(search);
    const list = el('div', 'form-stack');

    function paint() {
      const q = search.value.trim().toLowerCase();
      const filtered = notices.filter(n => !q || ((n.title || '') + ' ' + (n.detail || '')).toLowerCase().includes(q));
      list.replaceChildren();
      if (!filtered.length) {
        list.innerHTML = '<div class="empty-state">No notices match your search right now.</div>';
        return;
      }
      filtered.forEach(n => {
        const card = el('article', 'surface-panel');
        card.style.padding = '20px';
        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px;">
            <span class="event-date-pill">${esc(n.date || '')}</span>
            <span class="utility-code-pill" style="background:var(--bg);color:var(--primary);border-color:var(--border);text-transform:uppercase;">${esc(n.category || 'general')}</span>
          </div>
          <h3 style="margin:0 0 6px;color:var(--primary-deep);font-size:1.05rem;">${esc(n.title)}</h3>
          <p style="margin:0;color:var(--ink-muted);">${esc(n.detail || '')}</p>
        `;
        list.append(card);
      });
    }
    search.addEventListener('input', paint);
    shell.append(toolbar, list);
    paint();
    main.append(shell);
  }

  function renderCalendar(main) {
    const shell = createPageShell('Calendar', 'Academic Calendar 2026–27', 'Shared Telangana Model Schools annual schedule and examination dates.');
    const actions = el('div', 'cta-row');
    if (GOOGLE_CALENDAR_URL) {
      actions.append(
        link('Open Google Calendar', GOOGLE_CALENDAR_URL, 'btn btn-primary'),
        link('Subscribe', 'https://calendar.google.com/calendar/u/0/r?cid=' + encodeURIComponent(GOOGLE_CALENDAR_ID), 'btn btn-secondary')
      );
    }
    // Only offer an ICS download when a feed URL has actually been configured.
    const icsUrl = safeUrl(state.data.calendarFeedUrl, true);
    if (icsUrl) actions.append(link('Download ICS', icsUrl, 'btn btn-secondary'));
    if (actions.children.length) shell.append(actions);

    const toolbar = el('div', 'filter-toolbar');
    const month = el('select', 'search-field');
    month.style.maxWidth = '220px';
    month.append(new Option('All Months', ''));
    for (let i = 0; i < 12; i++) {
      const mName = new Intl.DateTimeFormat(state.lang, { month: 'long' }).format(new Date(2026, i, 1));
      month.append(new Option(mName, String(i + 1).padStart(2, '0')));
    }
    const search = el('input', 'search-field');
    search.type = 'search';
    search.placeholder = 'Filter calendar events...';
    toolbar.append(month, search);

    const countEl = el('p', 'form-helper');
    const list = el('div', 'divide-list');

    function paint() {
      const q = search.value.trim().toLowerCase();
      const filtered = (state.calendarEvents || []).filter(ev => {
        const dStr = isoDate(ev.date);
        const matchMonth = !month.value || dStr.slice(5, 7) === month.value;
        const matchText = !q || ((ev.event || '') + ' ' + (ev.eventTe || '') + ' ' + (ev.eventHi || '')).toLowerCase().includes(q);
        return matchMonth && matchText;
      });
      countEl.textContent = `${filtered.length} scheduled event(s)`;
      list.replaceChildren();
      if (!filtered.length) {
        list.innerHTML = '<div class="empty-state">No calendar events match your filter.</div>';
        return;
      }
      filtered.forEach(ev => {
        const row = el('div', 'divide-list-item');
        row.innerHTML = `<span>${esc(localizedEvent(ev))}</span><span class="event-date-pill">${esc(ev.date)}</span>`;
        list.append(row);
      });
    }

    month.addEventListener('change', paint);
    search.addEventListener('input', paint);
    shell.append(toolbar, countEl, list);
    paint();
    main.append(shell);
  }

  async function renderPortalOrBooks(main, route) {
    const isPortal = route === 'portal';
    const isBooks = route === 'books';
    const title = isPortal ? 'Student Learning Portal' : isBooks ? 'Textbooks & Exam Archive' : 'School Downloads';
    const sub = isPortal ? 'Official SCERT, NCERT, NEET, JEE, and TG EAPCET learning portals and question banks.' : 'Class-wise digital textbooks, academic schedules, and published school resources.';
    const shell = createPageShell(route, title, sub);
    // Attach immediately: the async section below checks isConnected after its
    // fetches, which was always false when the shell was only appended at the end.
    main.append(shell);

    if (isPortal || route === 'downloads') {
      const links = isPortal ? [
        ['SCERT Telangana — State Textbooks', 'https://scert.telangana.gov.in/', 'Official state curriculum'],
        ['NCERT Textbooks (Classes I–XII)', 'https://ncert.nic.in/textbook.php', 'National digital textbooks'],
        ['NCERT Exemplar Problems', 'https://ncert.nic.in/exemplar-problems.php?ln=en', 'Concept practice sets'],
        ['NEET UG Official Portal', 'https://neet.nta.nic.in/', 'National medical entrance'],
        ['JEE Main Official Portal', 'https://jeemain.nta.nic.in/', 'National engineering entrance'],
        ['TG EAPCET Official Portal', 'https://eapcet.tgche.ac.in/', 'Telangana state entrance'],
        ['NTA Abhyas Practice', 'https://www.nta.ac.in/Abhyas/started', 'Mock practice tests'],
        ['Browse All Class Textbooks', '#books', 'Searchable textbook catalog']
      ] : [
        ['Academic Calendar 2026–27', '#calendar', 'Full year event list'],
        ['Class-wise Textbooks', '#books', 'State textbook catalog'],
        ...(GOOGLE_CALENDAR_URL ? [['Google Calendar Embed', GOOGLE_CALENDAR_URL, 'Interactive online calendar']] : []),
        ...(state.data.downloads || []).filter(x => safeUrl(x.url, true)).map(x => [x.title, x.url, x.ref || 'School document'])
      ];

      const grid = el('div', 'resource-grid');
      grid.style.marginBottom = '28px';
      links.forEach(([lbl, url, desc]) => {
        const tile = link('', url, 'resource-tile');
        tile.innerHTML = `<strong>${esc(lbl)}</strong><small>${esc(desc)}</small>`;
        grid.append(tile);
      });
      shell.append(grid);
    }

    if (isBooks || isPortal) {
      if (isBooks) {
        const toolbar = el('div', 'filter-toolbar');
        const level = el('select', 'search-field');
        level.style.maxWidth = '200px';
        level.append(new Option('All Classes', ''));
        for (let i = 1; i <= 10; i++) level.append(new Option('Class ' + i, String(i)));
        const search = el('input', 'search-field');
        search.type = 'search';
        search.placeholder = 'Search textbook title or code...';
        toolbar.append(level, search);
        const bGrid = el('div', 'resource-grid');
        bGrid.style.marginBottom = '32px';

        const paintBooks = () => {
          const q = search.value.trim().toLowerCase();
          const rows = (state.books || []).filter(b => (!level.value || b.classLevel === level.value) && String(b.label || '').toLowerCase().includes(q));
          bGrid.replaceChildren();
          if (!rows.length) {
            bGrid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">No matching textbooks found.</div>';
            return;
          }
          rows.forEach(b => {
            const tile = link('', safeUrl(b.url) || '#books', 'resource-tile');
            tile.innerHTML = `<strong>Class ${esc(b.classLevel)} · ${esc(b.label)}</strong><small>Open textbook</small>`;
            bGrid.append(tile);
          });
        };
        level.addEventListener('change', paintBooks);
        search.addEventListener('input', paintBooks);
        shell.append(el('h3', '', 'Class-Wise Digital Textbooks'), toolbar, bGrid);
        paintBooks();
      }

      // Competitive Resources & NEET Archive
      const extraWrap = el('div');
      extraWrap.innerHTML = '<div class="skeleton-block" style="height:120px;"></div>';
      shell.append(extraWrap);

      try {
        if (!state.learningResources) {
          state.learningResources = await fetch('/data/learning-resources.json').then(r => r.json());
        }
        if (!state.neetPapers) {
          state.neetPapers = await fetch('/data/neet-papers.json').then(r => r.json());
        }
        if (!extraWrap.isConnected) return;

        extraWrap.replaceChildren(el('h3', '', 'Competitive Exam & Learning Resources'));
        const rGrid = el('div', 'resource-grid');
        rGrid.style.marginBottom = '28px';
        (state.learningResources || []).forEach(res => {
          const card = el('article', 'resource-tile');
          const rTitle = state.lang === 'te' ? (res.te || res.title) : res.title;
          card.innerHTML = `<strong>${esc(rTitle)}</strong><small>${esc(res.description || '')}</small><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;"></div>`;
          const lWrap = card.querySelector('div');
          (res.links || []).forEach(([lbl, url]) => {
            if (safeUrl(url)) lWrap.append(link(lbl, url, 'pill-btn'));
          });
          rGrid.append(card);
        });
        extraWrap.append(rGrid, el('h3', '', 'NEET / AIPMT Previous Papers (2012–2026)'));
        const nGrid = el('div', 'resource-grid');
        for (let yr = 2026; yr >= 2012; yr--) {
          const yrPapers = (state.neetPapers || []).filter(p => p.year === yr);
          if (!yrPapers.length) continue;
          const card = el('article', 'resource-tile');
          card.innerHTML = `<strong>${esc(yr)} NEET / AIPMT</strong><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;"></div>`;
          const lw = card.querySelector('div');
          yrPapers.forEach(p => lw.append(link(`${p.label} · ${p.source}`, p.url, 'pill-btn')));
          nGrid.append(card);
        }
        extraWrap.append(nGrid);
      } catch {
        extraWrap.innerHTML = '<div class="empty-state">Additional learning resources could not be loaded right now.</div>';
      }
    }
  }

  function renderSectionCollection(main, route) {
    const d = state.data || DEFAULT_DATA;
    if (route === 'gos') {
      const shell = createPageShell('Government Orders', 'Government Orders & Circulars (GOs)', 'Official department orders and circulars relevant to Telangana Model School & Junior College, Shankarapatnam.');
      const rows = Array.isArray(d.govtOrders) ? d.govtOrders : [];
      if (!rows.length) {
        shell.append(el('div', 'empty-state', 'Government orders and circulars will be listed here once published by the school office.'));
      } else {
        const scroll = el('div', 'table-scroll');
        scroll.innerHTML = `
          <table class="data-table">
            <thead><tr><th>Order Title</th><th>Reference No.</th><th>Date</th><th>Document</th></tr></thead>
            <tbody>
              ${rows.map(r => `<tr><td><strong>${esc(r.title)}</strong></td><td>${esc(r.ref || '—')}</td><td>${esc(r.date || '—')}</td><td>${safeUrl(r.url) ? `<a href="${safeUrl(r.url)}" target="_blank" rel="noopener noreferrer" class="pill-btn">Open</a>` : '—'}</td></tr>`).join('')}
            </tbody>
          </table>
        `;
        shell.append(scroll);
      }
      main.append(shell);
      return;
    }

    const titles = {
      cocurricular: ['Co-Curricular Activities', 'Academic clubs, quizzes, debates, science fairs, and cultural programs.'],
      extracurricular: ['Extra-Curricular Activities', 'Sports, athletics, yoga, scouts, NSS, and wellness programs.'],
      innovation: ['Student & Faculty Innovation', 'Subject-wise science models, experiments, and creative projects.']
    };
    const [hTitle, hSub] = titles[route] || ['Activities', ''];
    const shell = createPageShell(route, hTitle, hSub);
    const items = Array.isArray(d[route]) ? d[route] : [];

    if (!items.length) {
      shell.append(el('div', 'empty-state', `${hTitle} will appear here once published from the Admin Portal.`));
      main.append(shell);
      return;
    }

    const grid = el('div', 'gallery-grid');
    items.forEach(item => {
      const card = el('article', 'photo-card');
      if (safeUrl(item.photo, true)) {
        card.innerHTML = `<div class="photo-open" style="cursor:default;"><img src="${esc(item.photo)}" alt="${esc(item.title)}" loading="lazy"></div>`;
      }
      const body = el('div', 'photo-card-body');
      if (item.subject) body.append(el('span', '', item.subject));
      body.append(el('h3', '', item.title), el('p', '', item.text || ''));
      card.append(body);
      grid.append(card);
    });
    shell.append(grid);
    main.append(shell);
  }

  async function renderDirectory(main) {
    const shell = createPageShell('194 Model Schools', '194 Telangana Model Schools Directory', 'Search Telangana Model Schools across all districts and mandals.');

    const toolbar = el('div', 'filter-toolbar');
    const search = el('input', 'search-field');
    search.type = 'search';
    search.placeholder = 'Search by school name, mandal, or district (e.g. Shankarapatnam)...';
    const districtSel = el('select', 'search-field');
    districtSel.style.maxWidth = '220px';
    districtSel.append(new Option('All Districts', ''));
    const onlyWeb = document.createElement('input');
    onlyWeb.type = 'checkbox';
    const webLbl = el('label', 'pill-btn');
    webLbl.style.display = 'inline-flex';
    webLbl.style.alignItems = 'center';
    webLbl.style.gap = '6px';
    webLbl.append(onlyWeb, document.createTextNode('With Website Only'));
    toolbar.append(search, districtSel, webLbl);

    const countEl = el('p', 'form-helper', 'Loading school directory...');
    const grid = el('div', 'resource-grid');
    shell.append(toolbar, countEl, grid);
    main.append(shell);

    try {
      if (!state.directorySchools) {
        state.directorySchools = await fetch('/data/school-directory-websites.json').then(r => r.json());
      }
      if (!grid.isConnected) return;
      const schools = state.directorySchools || [];
      [...new Set(schools.map(s => s.district))].sort().forEach(dist => districtSel.append(new Option(dist, dist)));

      const paint = () => {
        const q = search.value.trim().toLowerCase();
        const filtered = schools.filter(s =>
          (!districtSel.value || s.district === districtSel.value) &&
          (!onlyWeb.checked || safeUrl(s.website)) &&
          [s.location, s.district, s.mandal, ...(s.aliases || [])].join(' ').toLowerCase().includes(q)
        );
        countEl.textContent = `${filtered.length} of ${schools.length} Model Schools`;
        grid.replaceChildren();
        if (!filtered.length) {
          grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">No schools found for that query.</div>';
          return;
        }
        filtered.forEach(s => {
          const href = safeUrl(s.website);
          const tile = el('article', 'resource-tile');
          tile.innerHTML = `
            <div>
              <strong>${esc(s.location)}</strong>
              <small style="display:block;margin-top:4px;">${esc(s.mandal)} Mandal · ${esc(s.district)} District</small>
            </div>
            ${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="pill-btn" style="align-self:flex-start;margin-top:8px;">Visit Website</a>` : '<small>Official site link awaiting confirmation</small>'}
          `;
          grid.append(tile);
        });
      };
      search.addEventListener('input', paint);
      districtSel.addEventListener('change', paint);
      onlyWeb.addEventListener('change', paint);
      paint();
    } catch {
      countEl.textContent = 'Directory unavailable.';
    }
  }

  function renderAdmissions(main) {
    const shell = createPageShell('Admissions', 'Admissions & Online Preliminary Inquiry', 'Applications for Classes VI–XII are processed via the official Telangana Model Schools CGG Portal. Submit a school inquiry below for office follow-up.');

    shell.innerHTML += `
      <div class="bento-7-5" style="margin-bottom:28px;">
        <div class="surface-panel sand-tinted">
          <span class="section-eyebrow">Admission steps</span>
          <div class="divide-list">
            <div class="divide-list-item"><strong>01 · TGMSCET Notification</strong><span>Verify entrance exam dates &amp; eligibility on CGG Portal.</span></div>
            <div class="divide-list-item"><strong>02 · Merit &amp; Reservation</strong><span>Seat allotment follows Govt. of Telangana reservation norms.</span></div>
            <div class="divide-list-item"><strong>03 · Document Verification</strong><span>Report to TGMS Shankarapatnam office with transfer &amp; study certificates.</span></div>
          </div>
        </div>
        <div class="surface-panel slate-panel">
          <span class="section-eyebrow" style="color:var(--accent);">Official portal</span>
          <h3 style="margin:0 0 8px;color:#fff;">CGG Online Application</h3>
          <p style="font-size:0.88rem;color:rgba(255,255,255,0.82);margin:0 0 16px;">Hall tickets, entrance test results, and official seat allotment are hosted exclusively on the Government CGG portal.</p>
          <a href="https://telanganams.cgg.gov.in/TGMSWEB20/#/" target="_blank" rel="noopener noreferrer" class="btn btn-accent">Open CGG Admission Portal ${icon('arrowUpRight')}</a>
        </div>
      </div>
    `;

    const form = el('form', 'surface-panel form-stack');
    form.innerHTML = `
      <h3 style="margin:0;color:var(--primary-deep);">Preliminary School Admission Inquiry</h3>
      <p class="form-helper" style="margin:0;">This inquiry notifies the TGMS Shankarapatnam office for guidance. It does not replace the CGG application.</p>
      <div class="form-grid-2">
        <div class="form-field"><label for="adm-student">Student Full Name *</label><input id="adm-student" required maxlength="150"></div>
        <div class="form-field"><label for="adm-dob">Date of Birth *</label><input id="adm-dob" type="date" required max="${esc(indiaToday())}"></div>
        <div class="form-field"><label for="adm-gender">Gender *</label><select id="adm-gender" required><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select></div>
        <div class="form-field"><label for="adm-class">Class / Stream Seeking Admission *</label><select id="adm-class" required><option value="">Select</option><option>Class VI</option><option>Class VII</option><option>Class VIII</option><option>Class IX</option><option>Class X</option><option>Intermediate I Year (MPC)</option><option>Intermediate I Year (BiPC)</option><option>Intermediate I Year (CEC)</option><option>Intermediate I Year (ACE)</option></select></div>
        <div class="form-field"><label for="adm-caste">Community / Category (Optional)</label><select id="adm-caste"><option value="Not specified">Not specified</option><option>SC</option><option>ST</option><option>BC-A</option><option>BC-B</option><option>BC-C</option><option>BC-D</option><option>BC-E</option><option>OC</option></select></div>
        <div class="form-field"><label for="adm-father">Parent / Guardian Name *</label><input id="adm-father" required maxlength="150"></div>
        <div class="form-field"><label for="adm-mother">Mother Name (Optional)</label><input id="adm-mother" maxlength="150"></div>
        <div class="form-field"><label for="adm-phone">Parent Mobile Number (10 digits) *</label><input id="adm-phone" type="tel" required pattern="[0-9]{10}" maxlength="10" placeholder="9876543210"><span class="form-helper">10-digit Indian mobile number without +91.</span></div>
        <div class="form-field"><label for="adm-email">Email (Optional)</label><input id="adm-email" type="email" maxlength="150"></div>
        <div class="form-field"><label for="adm-prev">Previous School (Optional)</label><input id="adm-prev" maxlength="200"></div>
      </div>
      <div class="form-field"><label for="adm-addr">Residential Address *</label><textarea id="adm-addr" rows="3" required maxlength="600"></textarea></div>
      <label style="display:flex;align-items:flex-start;gap:10px;font-size:0.86rem;cursor:pointer;">
        <input type="checkbox" id="adm-consent" required style="margin-top:4px;">
        <span>I consent to sharing these details privately with authorized TGMS Shankarapatnam administrators for admission follow-up. Do not enter Aadhaar or bank details.</span>
      </label>
      <div class="cta-row" style="margin-bottom:0;">
        <button type="submit" class="btn btn-primary" id="adm-submit">Submit School Inquiry</button>
        <button type="button" class="btn btn-secondary" id="adm-preview">${icon('printer')} Print Preview / PDF</button>
        <button type="button" class="btn btn-secondary" id="adm-download">${icon('download')} Download Copy</button>
      </div>
      <p class="form-status" id="adm-status" role="status"></p>
    `;

    let savedCopy = null;
    let requestId = newRequestId();
    const getValues = () => ({
      studentName: form.querySelector('#adm-student').value.trim(),
      dob: form.querySelector('#adm-dob').value.trim(),
      gender: form.querySelector('#adm-gender').value.trim(),
      targetClass: form.querySelector('#adm-class').value.trim(),
      casteCategory: form.querySelector('#adm-caste').value.trim(),
      fatherName: form.querySelector('#adm-father').value.trim(),
      motherName: form.querySelector('#adm-mother').value.trim(),
      phone: form.querySelector('#adm-phone').value.trim(),
      email: form.querySelector('#adm-email').value.trim(),
      previousSchool: form.querySelector('#adm-prev').value.trim(),
      address: form.querySelector('#adm-addr').value.trim()
    });

    function buildReceiptMarkup(copy) {
      const vals = copy.data;
      return `
        <section class="inquiry-receipt">
          <h1>Tgmsshankarapatnam — Admission Inquiry Copy</h1>
          <p><strong>Reference:</strong> ${esc(copy.reference || 'DRAFT (Not submitted yet)')}</p>
          <p><strong>Student:</strong> ${esc(vals.studentName || '—')} · <strong>DOB:</strong> ${esc(vals.dob || '—')} · <strong>Gender:</strong> ${esc(vals.gender || '—')}</p>
          <p><strong>Class Sought:</strong> ${esc(vals.targetClass || '—')} · <strong>Category:</strong> ${esc(vals.casteCategory || '—')}</p>
          <p><strong>Parent / Guardian:</strong> ${esc(vals.fatherName || '—')} · <strong>Mobile:</strong> ${esc(vals.phone || '—')}</p>
          <p><strong>Address:</strong> ${esc(vals.address || '—')}</p>
        </section>
      `;
    }

    form.querySelector('#adm-preview').onclick = () => {
      const copy = savedCopy || { data: getValues(), reference: null };
      const dlg = el('dialog', 'policy-dialog');
      dlg.innerHTML = `<div class="policy-dialog-body">${buildReceiptMarkup(copy)}<div class="cta-row" style="margin-top:20px;margin-bottom:0;"><button type="button" class="btn btn-primary" id="pr-now">Print / Save PDF</button><button type="button" class="btn btn-secondary" id="pr-close">Close</button></div></div>`;
      document.body.append(dlg);
      dlg.querySelector('#pr-now').onclick = () => {
        const sheet = el('div', 'inquiry-print-sheet');
        sheet.innerHTML = buildReceiptMarkup(copy);
        document.body.append(sheet);
        document.body.classList.add('printing-inquiry');
        window.print();
        document.body.classList.remove('printing-inquiry');
        sheet.remove();
      };
      dlg.querySelector('#pr-close').onclick = () => dlg.close();
      dlg.addEventListener('close', () => dlg.remove());
      dlg.showModal();
    };

    form.querySelector('#adm-download').onclick = () => {
      const copy = savedCopy || { data: getValues(), reference: null };
      const html = `<!doctype html><html><meta charset="utf-8"><title>Tgmsshankarapatnam Inquiry</title><body style="font-family:sans-serif;max-width:720px;margin:32px auto;color:#1E2936;">${buildReceiptMarkup(copy)}</body></html>`;
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
      const a = el('a');
      a.href = url;
      a.download = `Tgmsshankarapatnam-Inquiry-${String(copy.reference || 'Draft').replace(/[^A-Za-z0-9_-]/g, '')}.html`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    };

    form.addEventListener('input', () => { savedCopy = null; });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = form.querySelector('#adm-submit');
      const status = form.querySelector('#adm-status');
      btn.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Submitting inquiry...';
      const data = getValues();
      try {
        const res = await fetch('/api/admissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...data, consent: form.querySelector('#adm-consent').checked, requestId })
        });
        const json = await readJson(res);
        if (!res.ok) throw new Error(json.error || 'Unable to submit inquiry.');
        status.classList.add('success');
        status.textContent = `Inquiry saved. Reference Number: ${json.appNumber}. Official CGG application is separate.`;
        savedCopy = { data, reference: json.appNumber };
        form.reset();
        requestId = newRequestId();
      } catch (err) {
        status.classList.add('error');
        status.textContent = err.message;
      } finally {
        btn.disabled = false;
      }
    });

    shell.append(form);
    main.append(shell);
  }

  function renderContactOrFeedback(main, route) {
    const d = state.data || DEFAULT_DATA;
    const princ = d.principal || DEFAULT_DATA.principal;
    if (route === 'contact') {
      const shell = createPageShell('Contact', t('contactUs'), 'Reach the Shankarapatnam school office, view location coordinates, or share feedback.');
      const lat = Number(d.coordinates?.lat) || 18.3016;
      const lng = Number(d.coordinates?.lng) || 79.3385;
      shell.innerHTML += `
        <div class="bento-2col" style="margin-bottom:24px;">
          <div class="surface-panel">
            <span class="section-eyebrow">Campus office</span>
            <h3 style="margin:0 0 8px;color:var(--primary-deep);">${esc(state.lang !== 'en' ? t('schoolFull') : (d.settings?.schoolTitle || t('schoolFull')))}</h3>
            <p style="color:var(--ink-muted);margin:0 0 16px;">${esc(state.lang !== 'en' ? t('location') : (d.address || t('location')))}</p>
            <div class="divide-list">
              <div class="divide-list-item"><span>Principal</span><strong>${esc(window.getLocalizedFacultyName(princ.name, state.lang))} (${esc(window.getLocalizedDesignation ? window.getLocalizedDesignation(princ.designation || 'Principal FAC', state.lang) : (princ.designation || 'Principal FAC'))})</strong></div>
              ${princ.phone ? `<div class="divide-list-item"><span>Phone</span><a href="tel:+91${esc(String(princ.phone).replace(/[^0-9]/g, ''))}">${esc(princ.phone)}</a></div>` : ''}
              <div class="divide-list-item"><span>Email</span><a href="mailto:${esc(princ.email)}">${esc(princ.email)}</a></div>
            </div>
            <div class="cta-row" style="margin-top:16px;margin-bottom:0;">
              <a href="${safeUrl(d.mapUrl) || 'https://www.google.com/maps/search/?api=1&amp;query=Telangana+Model+School+Shankarapatnam'}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Open Google Maps</a>
              <a href="#feedback" class="btn btn-secondary">Share Community Feedback</a>
            </div>
          </div>
          <div class="surface-panel">
            <span class="section-eyebrow">Location map</span>
            <iframe class="map-frame" title="Shankarapatnam Campus Map" src="https://maps.google.com/maps?q=${esc(lat)},${esc(lng)}&hl=${esc(state.lang)}&z=15&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
          </div>
        </div>
      `;
      main.append(shell);
      return;
    }

    const shell = createPageShell('Feedback', 'Community Feedback & Suggestions', 'Parents, students, teachers, and visitors can submit suggestions privately to school administrators.');
    const form = el('form', 'surface-panel form-stack');
    form.innerHTML = `
      <div class="form-grid-2">
        <div class="form-field"><label for="fb-name">Your Name (Optional)</label><input id="fb-name" maxlength="80"></div>
        <div class="form-field"><label for="fb-role">You are a</label><select id="fb-role"><option value="Parent">Parent</option><option value="Student">Student</option><option value="Teacher">Teacher</option><option value="Visitor">Visitor</option></select></div>
      </div>
      <div class="form-field"><label for="fb-contact">Phone or Email (Optional, if reply requested)</label><input id="fb-contact" maxlength="120"></div>
      <div class="form-field"><label for="fb-msg">Your Feedback *</label><textarea id="fb-msg" rows="5" required minlength="5" maxlength="1000"></textarea><span class="form-helper">Do not include Aadhaar, bank, or password details.</span></div>
      <input type="text" id="fb-hp" class="ss-hp" tabindex="-1" aria-hidden="true">
      <label style="display:flex;align-items:flex-start;gap:10px;font-size:0.86rem;cursor:pointer;">
        <input type="checkbox" id="fb-consent" required style="margin-top:4px;">
        <span>I consent to private school feedback processing by authorized TGMS Shankarapatnam administrators.</span>
      </label>
      <div><button type="submit" class="btn btn-primary" id="fb-submit">Send Feedback</button></div>
      <p class="form-status" id="fb-status" role="status"></p>
    `;

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = form.querySelector('#fb-submit');
      const status = form.querySelector('#fb-status');
      btn.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Sending feedback...';
      try {
        const res = await fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestId: newRequestId(),
            name: form.querySelector('#fb-name').value.trim(),
            role: form.querySelector('#fb-role').value,
            contact: form.querySelector('#fb-contact').value.trim(),
            message: form.querySelector('#fb-msg').value.trim(),
            website: form.querySelector('#fb-hp').value,
            consent: form.querySelector('#fb-consent').checked
          })
        });
        const json = await readJson(res);
        if (!res.ok) throw new Error(json.error || 'Could not send feedback.');
        status.classList.add('success');
        status.textContent = 'Thank you. Your feedback has been delivered privately to the school office.';
        form.reset();
      } catch (err) {
        status.classList.add('error');
        status.textContent = err.message;
      } finally {
        btn.disabled = false;
      }
    });

    shell.append(form);
    main.append(shell);
  }

  function renderAdminGateway(main) {
    const shell = createPageShell('Administration', 'School Administration Gateway', 'Authorized administrators can manage notices, faculty, gallery, student strength, and admission inquiries.');
    shell.innerHTML += `
      <div class="bento-2col">
        <div class="surface-panel slate-panel">
          <span class="section-eyebrow" style="color:var(--accent);">Admin portal</span>
          <h3 style="margin:0 0 12px;color:#fff;">Dedicated Management Console</h3>
          <p style="color:rgba(255,255,255,0.82);margin:0 0 20px;">Launch the full-screen TGMS Shankarapatnam administrative dashboard with image cropper, CSV faculty importer, and live sync.</p>
          <a href="/admin" class="btn btn-accent">${icon('lock')} Launch Admin Portal</a>
        </div>
        <form class="surface-panel form-stack" id="quick-admin-login">
          <h3 style="margin:0;color:var(--primary-deep);">Administrator Sign In</h3>
          <div class="form-field"><label for="qa-email">Admin Email</label><input id="qa-email" type="email" required value="${esc(state.data.principal?.email || 'tgmsshankarapatnam@gmail.com')}"></div>
          <div class="form-field"><label for="qa-pass">Password</label><input id="qa-pass" type="password" required></div>
          <div><button type="submit" class="btn btn-primary" id="qa-btn">Sign In &amp; Open Console</button></div>
          <p class="form-status" id="qa-status" role="status"></p>
        </form>
      </div>
    `;
    const form = shell.querySelector('#quick-admin-login');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = form.querySelector('#qa-btn');
      const status = form.querySelector('#qa-status');
      btn.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Verifying credentials...';
      try {
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: form.querySelector('#qa-email').value.trim(),
            password: form.querySelector('#qa-pass').value
          })
        });
        const json = await readJson(res);
        if (!res.ok) throw new Error(json.error || 'Authentication failed.');
        status.classList.add('success');
        status.textContent = 'Signed in. Opening Admin Portal...';
        setTimeout(() => { location.href = '/admin'; }, 350);
      } catch (err) {
        status.classList.add('error');
        status.textContent = err.message;
        btn.disabled = false;
      }
    });
    main.append(shell);
  }

  // Background data updates (initial load, admin live-sync) must not wipe a form
  // the visitor is filling in: refresh only the header, ticker and footer then.
  let formDirty = false;
  document.addEventListener('input', e => {
    if (e.target && e.target.closest && e.target.closest('#main form')) formDirty = true;
  });
  function refreshFromData() {
    if (formDirty && document.querySelector('#main form')) {
      applyScaleAndLang();
      renderNav();
      renderTicker();
      renderFooter();
      translateDom();
      return;
    }
    renderRoute();
  }

  // ── Main Router ───────────────────────────────────────────────────────────
  function renderRoute() {
    formDirty = false;
    applyScaleAndLang();
    renderNav();
    renderTicker();
    renderFooter();

    const main = document.getElementById('main');
    if (!main) return;
    main.replaceChildren();
    const route = getRoute();

    if (route === 'home') renderHome(main);
    else if (route === 'school' || route === 'about-us') renderSchoolOrAbout(main, route);
    else if (route === 'academics') renderAcademics(main);
    else if (route === 'results') renderResults(main);
    else if (route === 'faculty') renderFaculty(main);
    else if (['gallery', 'events', 'achievements', 'campus'].includes(route)) renderGallery(main, route);
    else if (['students', 'strength'].includes(route)) renderStrength(main);
    else if (route === 'notices') renderNotices(main);
    else if (route === 'calendar') renderCalendar(main);
    else if (['portal', 'books', 'downloads'].includes(route)) renderPortalOrBooks(main, route);
    else if (['cocurricular', 'extracurricular', 'innovation', 'gos'].includes(route)) renderSectionCollection(main, route);
    else if (route === 'directory') renderDirectory(main);
    else if (route === 'admissions') renderAdmissions(main);
    else if (route === 'contact' || route === 'feedback') renderContactOrFeedback(main, route);
    else if (route === 'admin') renderAdminGateway(main);
    else renderHome(main);
    translateDom();
  }

  function closeMobileDrawer() {
    const drawer = document.getElementById('mobile-drawer');
    if (drawer) drawer.hidden = true;
    document.body.style.overflow = '';
    document.getElementById('mobile-menu-toggle')?.setAttribute('aria-expanded', 'false');
  }

  // ── Live Sync & Data Hydration ────────────────────────────────────────────
  function mergeProfile(payload) {
    if (!payload || typeof payload !== 'object') return;
    delete payload.alumni;
    state.data = Object.assign({}, state.data, payload);
    if (payload.settings) state.data.settings = Object.assign({}, state.data.settings, payload.settings);
    if (payload.principal && typeof payload.principal === 'object') {
      state.data.principal = Object.assign({}, state.data.principal, payload.principal);
    }
  }

  async function hydrate() {
    // Returning visitors: paint the page straight away from the copy saved on
    // the last visit, then quietly swap in fresh data when the server answers.
    let painted = false;
    try {
      const saved = JSON.parse(localStorage.getItem(PUBLIC_CACHE_KEY) || 'null');
      if (saved && saved.v === PUBLIC_CACHE_VERSION && saved.data && typeof saved.data === 'object') {
        mergeProfile(saved.data);
        if (Array.isArray(saved.calendar)) state.calendarEvents = saved.calendar;
        painted = true;
      }
    } catch {}

    // Edits the admin just made in this browser win over the saved copy.
    try {
      const rawCached = localStorage.getItem('tgms_school_data_live');
      if (rawCached && /36131100206|Bandari Sampath|waefwe|avengers-doomsday|Tgmsshankarapatnam/i.test(rawCached)) {
        localStorage.removeItem('tgms_school_data_live');
      } else if (rawCached) {
        mergeProfile(JSON.parse(rawCached));
      }
    } catch {}

    if (painted) {
      state.loading = false;
      refreshFromData();
    }

    const [defaults, content, books, calendar] = await Promise.allSettled([
      fetch('/data/school-data.json').then(r => r.json()),
      fetch('/api/content').then(r => r.json()),
      fetch('/data/books.json').then(r => r.json()),
      // The calendar is a static file; read it directly instead of waking a
      // serverless function just to return the same JSON.
      fetch('/data/academic-calendar.json').then(r => {
        if (!r.ok) throw new Error('calendar');
        return r.json();
      }).catch(() => fetch('/api/calendar').then(r => r.json()))
    ]);

    const before = painted ? JSON.stringify([state.data, state.calendarEvents]) : '';
    if (defaults.status === 'fulfilled' && defaults.value) mergeProfile(defaults.value);
    let fresh = null;
    if (content.status === 'fulfilled' && content.value?.values) {
      let raw = content.value.values[PROFILE_KEY];
      if (typeof raw === 'string') {
        try { raw = JSON.parse(raw); } catch {}
      }
      if (raw && typeof raw === 'object') {
        mergeProfile(raw);
        // Cache only what the server sent (plus defaults), not the merged
        // state, so fields an admin deleted don't linger in the saved copy.
        fresh = Object.assign({}, defaults.status === 'fulfilled' ? defaults.value : {}, raw);
      }
    }
    if (books.status === 'fulfilled' && Array.isArray(books.value)) state.books = books.value;
    if (calendar.status === 'fulfilled' && Array.isArray(calendar.value?.events)) state.calendarEvents = calendar.value.events;

    if (fresh) {
      try {
        localStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify({
          v: PUBLIC_CACHE_VERSION,
          savedAt: Date.now(),
          data: fresh,
          calendar: state.calendarEvents || []
        }));
      } catch {}
    }

    state.loading = false;
    // Skip a second full re-render when nothing changed since the cached paint
    // (books only affect the Books page, which re-renders on navigation).
    if (!painted || JSON.stringify([state.data, state.calendarEvents]) !== before || getRoute() === 'books') refreshFromData();
  }

  // ── Global Event Listeners ────────────────────────────────────────────────
  document.addEventListener('error', e => {
    const img = e.target;
    if (!img || img.tagName !== 'IMG' || img.hasAttribute('onerror') || img.dataset.broken) return;
    img.dataset.broken = '1';
    img.style.display = 'none';
  }, true);

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.lang = btn.dataset.lang;
        try { localStorage.setItem('tgms-shk-lang', state.lang); } catch {}
        renderRoute();
      });
    });

    document.querySelectorAll('[data-scale]').forEach(btn => {
      btn.addEventListener('click', () => {
        const op = btn.dataset.scale;
        if (op === 'up') state.scale = Math.min(1.25, Math.round((state.scale + 0.08) * 100) / 100);
        else if (op === 'down') state.scale = Math.max(0.85, Math.round((state.scale - 0.08) * 100) / 100);
        else state.scale = 1;
        try { localStorage.setItem('tgms-shk-scale', String(state.scale)); } catch {}
        applyScaleAndLang();
      });
    });

    const tickerToggle = document.querySelector('#flash-ticker .ticker-toggle');
    if (tickerToggle) {
      tickerToggle.addEventListener('click', () => {
        state.tickerPaused = !state.tickerPaused;
        renderTicker();
      });
    }

    const mobileBtn = document.getElementById('mobile-menu-toggle');
    const drawer = document.getElementById('mobile-drawer');
    const drawerClose = document.getElementById('mobile-drawer-close');
    if (mobileBtn && drawer) mobileBtn.addEventListener('click', () => {
      drawer.hidden = false;
      document.body.style.overflow = 'hidden';
      mobileBtn.setAttribute('aria-expanded', 'true');
      drawerClose?.focus();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && drawer && !drawer.hidden) closeMobileDrawer();
    });
    window.addEventListener('resize', () => {
      if (drawer && !drawer.hidden && window.innerWidth > 1100) closeMobileDrawer();
    }, { passive: true });
    if (drawerClose) drawerClose.addEventListener('click', closeMobileDrawer);
    if (drawer) drawer.addEventListener('click', e => { if (e.target === drawer) closeMobileDrawer(); });

    document.addEventListener('click', () => {
      document.querySelectorAll('.nav-dropdown').forEach(d => { d.hidden = true; });
      document.querySelectorAll('.nav-trigger').forEach(b => b.setAttribute('aria-expanded', 'false'));
    });

    const scrollBtn = document.getElementById('scroll-top-btn');
    const header = document.getElementById('site-header');
    window.addEventListener('scroll', () => {
      if (scrollBtn) scrollBtn.classList.toggle('visible', window.scrollY > 320);
      if (header) header.classList.toggle('scrolled', window.scrollY > 12);
    }, { passive: true });
    if (scrollBtn) scrollBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    window.addEventListener('hashchange', () => {
      renderRoute();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const ch = new BroadcastChannel('tgms_admin_sync');
        ch.onmessage = e => {
          if (e.data?.data) {
            mergeProfile(e.data.data);
            refreshFromData();
          }
        };
      } catch {}
    }

    window.addEventListener('storage', e => {
      if (e.key === 'tgms_school_data_live' && e.newValue) {
        try {
          mergeProfile(JSON.parse(e.newValue));
          refreshFromData();
        } catch {}
      }
    });

    // Re-apply Telugu / Hindi phrases to anything rendered later (async lists,
    // filters, live-sync refreshes).
    new MutationObserver(() => {
      if (state.lang !== 'en') queueTranslate();
    }).observe(document.body, { childList: true, subtree: true });

    renderRoute();
    hydrate();
  });
})();
