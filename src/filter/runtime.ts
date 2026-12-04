/**
 * The filter script that runs inside instagram.com.
 *
 * It is plain browser JavaScript kept in a string, because it is injected
 * into the web page rather than run by React Native. Three layers:
 *   1. CSS hide rules, added before the page draws.
 *   2. A watcher that checks posts as Instagram adds them.
 *   3. An address guard that blocks or redirects pages.
 *
 * Settings arrive as JSON in place of __IL_CONFIG__ (see buildFilterScript).
 * When settings change, the app calls window.__IL.apply(newConfig).
 *
 * Most rules match links (href) and English labels, not Instagram's class
 * names, which change constantly. If something stops being hidden after an
 * Instagram update, this is the file to fix. Turn on Settings > Advanced >
 * "Show what's hidden" to see what the rules catch.
 */
export const FILTER_RUNTIME = `
(function () {
  var CONFIG = __IL_CONFIG__;
  if (window.__IL) { window.__IL.apply(CONFIG); return; }

  var IL = {};
  window.__IL = IL;
  // Settings changed while a page was open are saved here, so a full page
  // load (which re-runs this script with older settings baked in) keeps them.
  var CFG_KEY = 'il-cfg';
  var stored = loadJSON(CFG_KEY);
  var cfg = stored && stored.rev > CONFIG.rev ? stored : CONFIG;
  var CTX_KEY = 'il-chat-ctx';
  var LAST_KEY = 'il-last-path';
  var PREV_KEY = 'il-prev-path';
  var TOAST_KEY = 'il-toast';

  // ---------------------------------------------------------------------
  // Messages to the app
  // ---------------------------------------------------------------------
  function send(msg) {
    try {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(msg));
      }
    } catch (e) {}
  }

  // ---------------------------------------------------------------------
  // Paths
  // ---------------------------------------------------------------------
  var RESERVED = ['explore', 'direct', 'accounts', 'reels', 'reel', 'stories', 'p', 'tv',
    'about', 'legal', 'challenge', 'emails', 'web', 'session', 'privacy', 'developer',
    'oauth', 'auth_platform', 'two_factor', 'api', 'graphql', 'ajax', 'data', 'help',
    'create', 'your_activity', 'notifications', 'nametag', 'qr', 'directory', 'lite'];
  var ALWAYS_OK = ['/accounts/', '/challenge/', '/emails/', '/two_factor/', '/auth_platform/',
    '/legal/', '/about/', '/privacy/', '/session/', '/web/', '/oauth/', '/help/', '/create/'];

  function norm(p) {
    if (!p) return '/';
    return p.charAt(p.length - 1) === '/' ? p : p + '/';
  }
  function currentPath() { return norm(location.pathname); }
  function segs(p) { return p.split('/').filter(function (s) { return s.length > 0; }); }
  function startsWith(p, prefix) { return p.indexOf(prefix) === 0; }
  function isChatPath(p) { return startsWith(p, '/direct/'); }
  function isThread(p) { return startsWith(p, '/direct/t/') || startsWith(p, '/direct/e2ee/t/'); }
  function isReelsFeed(p) { return p === '/reels/'; }
  function isAudioPage(p) { return startsWith(p, '/reels/audio/'); }
  // A single reel: /reel/ID/, /reels/ID/ or /username/reel/ID/
  function reelId(p) {
    var m = p.match(/(?:^|\\/)reels?\\/([^\\/]+)\\//);
    if (!m) return null;
    if (m[1] === 'audio') return null;
    return m[1];
  }
  function isStory(p) { return startsWith(p, '/stories/'); }
  function isPost(p) { return /(?:^|\\/)p\\/[^\\/]+\\//.test(p); }
  // Things a friend can send you in a chat: a reel, a post, a story, a profile.
  function isSharedThing(p) { return !!reelId(p) || isPost(p) || isStory(p) || isProfile(p); }
  function isCommentsPage(p) { return /\\/comments\\/$/.test(p); }
  function profileOf(p) {
    var s = segs(p);
    if (s.length === 0 || RESERVED.indexOf(s[0]) !== -1) return null;
    return s[0];
  }
  function isProfile(p) { return segs(p).length === 1 && profileOf(p) !== null; }
  function isProfileReelsTab(p) {
    var s = segs(p);
    return s.length === 2 && profileOf(p) !== null && s[1] === 'reels';
  }
  function alwaysOk(p) {
    for (var i = 0; i < ALWAYS_OK.length; i++) if (startsWith(p, ALWAYS_OK[i])) return true;
    return false;
  }

  function loadJSON(key) {
    try { return JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function saveJSON(key, value) {
    try {
      if (value === null) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  }

  // chatCtx = { chat: '/direct/t/123/', first: '/reel/abc/', reel: 'abc' | null }
  // Set when you open something from a chat. Only that one thing is allowed.
  var chatCtx = loadJSON(CTX_KEY);
  var lastPath = loadJSON(LAST_KEY);

  // ---------------------------------------------------------------------
  // CSS layer
  // ---------------------------------------------------------------------
  var style = document.createElement('style');
  style.id = 'il-style';

  function hideRule() {
    return cfg.debug
      ? 'outline:3px solid #ff2d55 !important;outline-offset:-3px !important;opacity:.35 !important;'
      : 'display:none !important;';
  }

  function buildCss() {
    var H = hideRule();
    var rules = [];
    // JS-marked elements (feed items, story tray, suggestion blocks).
    rules.push('[data-il-hide]{' + H + '}');
    // Reels links: bottom bar, profile Reels tab. Always on.
    // (Song names on posts link to /reels/audio/ and stay visible; the song page itself is blocked.)
    var reelLinks = 'a[href="/reels/"]';
    if (!cfg.allowProfileReels) {
      // Profile "Reels" tab, and reel tiles in a profile's grid.
      reelLinks += ',a[href$="/reels/"],html.il-profile main a[href*="/reel/"]';
    }
    rules.push(reelLinks + '{' + H + '}');
    // "Open in the app" nags.
    rules.push('a[href*="apps.apple.com"],a[href*="itunes.apple.com"]{' + H + '}');
    if (cfg.blockExplore) {
      // The Explore grid is made of links to posts and reels.
      rules.push('html.il-explore main a[href*="/p/"],html.il-explore main a[href*="/reel/"]{' + H + '}');
    }
    if (cfg.blockPostSearch) {
      rules.push('a[href^="/explore/search/keyword/"],a[href^="/explore/tags/"],a[href^="/explore/locations/"]{' + H + '}');
    }
    if (cfg.hideComments) {
      rules.push('a[href$="/comments/"],textarea[aria-label^="Add a comment"],textarea[placeholder^="Add a comment"]{' + H + '}');
    }
    if (cfg.hideLikes) {
      rules.push('a[href*="/liked_by/"]{' + H + '}');
    }
    if (cfg.grayscale) {
      rules.push('html{-webkit-filter:grayscale(1) !important;filter:grayscale(1) !important;}');
    }
    // Room at the bottom of the DM inbox for the bar this script adds.
    rules.push('html.il-dmbar body,html.il-dmbar main{padding-bottom:52px !important;}');
    // One allowed reel: stop the page itself from scrolling on to more reels.
    rules.push('html.il-onereel,html.il-onereel body{overscroll-behavior:none !important;}');
    return rules.join('\\n');
  }

  function mountStyle() {
    var root = document.head || document.documentElement;
    if (root && style.parentNode !== root) root.appendChild(style);
  }
  function updateStyle() {
    style.textContent = buildCss();
    mountStyle();
  }

  // ---------------------------------------------------------------------
  // Little UI pieces drawn inside the page
  // ---------------------------------------------------------------------
  function dark() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  // Unscroll's colours (same as the app), light and dark.
  function colors() {
    return dark()
      ? { bg: '#0C0C0E', fg: '#F4F4F6', sub: '#A3A3AD', btn: '#1E1E24', card: '#16161A', accent: '#9D92FF', tint: '#221F3D', line: '#2E2E36' }
      : { bg: '#FFFFFF', fg: '#111114', sub: '#5E5E68', btn: '#EDEDF0', card: '#FFFFFF', accent: '#6A5AE0', tint: '#EEEBFD', line: '#E4E4E9' };
  }
  var FONT_STACK = '-apple-system,BlinkMacSystemFont,system-ui,sans-serif';
  function el(tag, css, text) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text) e.textContent = text;
    return e;
  }

  // Dark pill near the bottom, e.g. "Back to your chat".
  var toastEl = null, toastTimer = null;
  function toast(text, iconName) {
    if (!document.body) return;
    var c = colors();
    if (toastEl && toastEl.parentNode) toastEl.parentNode.removeChild(toastEl);
    toastEl = el('div', 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:2147483647;' +
      'display:flex;align-items:center;gap:8px;height:40px;padding:0 16px;border-radius:20px;white-space:nowrap;' +
      'font:500 14px ' + FONT_STACK + ';box-shadow:0 6px 18px rgba(17,17,20,.2);transition:opacity .25s;pointer-events:none;' +
      'background:' + (dark() ? '#26262E' : '#111114') + ';color:#FFFFFF;');
    toastEl.setAttribute('data-il-ui', 'toast');
    toastEl.appendChild(icon(iconName || 'back', false, 16, '#9D92FF'));
    toastEl.appendChild(document.createTextNode(text));
    document.body.appendChild(toastEl);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (toastEl) toastEl.style.opacity = '0'; }, 2600);
  }

  // kind: 'primary' (ink), 'secondary' (grey) or 'small'.
  function button(text, kind, onClick) {
    var c = colors();
    var small = kind === 'small';
    var primary = kind === 'primary';
    var b = el('button', 'display:block;width:100%;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent;' +
      'height:' + (small ? '40px' : '56px') + ';border-radius:' + (small ? '12px' : '16px') + ';' +
      'font:600 ' + (small ? '14px ' : '17px ') + FONT_STACK + ';' +
      'background:' + (primary ? c.fg : c.btn) + ';color:' + (primary ? c.bg : c.fg) + ';', text);
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); onClick(); });
    return b;
  }

  function goBack() {
    if (history.length > 1) history.back();
    else location.replace('/');
  }
  function go(to) {
    if (currentPath() === norm(to)) return;
    location.replace(to);
  }

  // Full-screen "this is off" page.
  var BLOCK_ICONS = { reel: 'reelsOff', audio: 'reelsOff', postsearch: 'search', stories: 'stories', comments: 'comments' };
  var blockEl = null, blockKey = null;
  function showBlock(key, title, text) {
    if (!document.body) return;
    if (blockEl && blockKey === key && blockEl.parentNode) return;
    hideBlock();
    var c = colors();
    blockKey = key;
    blockEl = el('div', 'position:fixed;inset:0;z-index:2147483646;display:flex;flex-direction:column;' +
      'padding:64px 24px 40px;box-sizing:border-box;background:' + c.bg + ';font-family:' + FONT_STACK + ';');
    blockEl.setAttribute('data-il-ui', 'block');
    var middle = el('div', 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;text-align:center;');
    var tile = el('div', 'width:72px;height:72px;border-radius:22px;display:flex;align-items:center;justify-content:center;background:' + c.tint + ';');
    tile.appendChild(icon(BLOCK_ICONS[key] || 'reelsOff', false, 34, c.accent));
    middle.appendChild(tile);
    var words = el('div', 'display:flex;flex-direction:column;gap:10px;align-items:center;');
    words.appendChild(el('div', 'font-size:26px;line-height:32px;font-weight:600;letter-spacing:-0.02em;max-width:300px;color:' + c.fg + ';', title));
    words.appendChild(el('div', 'font-size:16px;line-height:24px;max-width:300px;color:' + c.sub + ';', text));
    middle.appendChild(words);
    blockEl.appendChild(middle);
    var actions = el('div', 'display:flex;flex-direction:column;gap:10px;');
    actions.appendChild(button('Go back', 'primary', function () { hideBlock(); goBack(); }));
    actions.appendChild(button('Open messages', 'secondary', function () { hideBlock(); location.href = '/direct/inbox/'; }));
    blockEl.appendChild(actions);
    document.body.appendChild(blockEl);
    send({ type: 'blocked', what: key });
  }
  function hideBlock() {
    if (blockEl && blockEl.parentNode) blockEl.parentNode.removeChild(blockEl);
    blockEl = null;
    blockKey = null;
  }

  // Small card pinned above Instagram's bottom bar.
  var noticeEl = null, noticeKey = null;
  function showNotice(key, iconName, title, text, actions) {
    if (!document.body) return;
    if (noticeEl && noticeKey === key && noticeEl.parentNode) return;
    hideNotice();
    var c = colors();
    noticeKey = key;
    noticeEl = el('div', 'position:fixed;left:16px;right:16px;bottom:84px;z-index:2147483645;padding:16px;' +
      'border-radius:20px;font-family:' + FONT_STACK + ';background:' + c.card + ';color:' + c.fg + ';' +
      'border:1px solid ' + c.line + ';box-shadow:0 8px 24px rgba(17,17,20,.12);display:flex;flex-direction:column;gap:12px;');
    noticeEl.setAttribute('data-il-ui', 'notice');
    var head = el('div', 'display:flex;align-items:center;gap:12px;');
    var tile = el('div', 'flex-shrink:0;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:' + c.tint + ';');
    tile.appendChild(icon(iconName, false, 20, c.accent));
    head.appendChild(tile);
    var words = el('div', 'display:flex;flex-direction:column;gap:2px;');
    words.appendChild(el('div', 'font-size:16px;font-weight:600;', title));
    if (text) words.appendChild(el('div', 'font-size:14px;line-height:20px;color:' + c.sub + ';', text));
    head.appendChild(words);
    noticeEl.appendChild(head);
    if (actions && actions.length) {
      var row = el('div', 'display:flex;gap:8px;');
      actions.forEach(function (a) {
        var b = button(a[0], a[2] ? 'small' : 'small', function () { location.href = a[1]; });
        if (a[2]) { b.style.background = c.fg; b.style.color = c.bg; }
        b.style.flex = '1';
        row.appendChild(b);
      });
      noticeEl.appendChild(row);
    }
    document.body.appendChild(noticeEl);
  }
  function hideNotice() {
    if (noticeEl && noticeEl.parentNode) noticeEl.parentNode.removeChild(noticeEl);
    noticeEl = null;
    noticeKey = null;
  }

  // ---------------------------------------------------------------------
  // Address guard
  // ---------------------------------------------------------------------
  // Returns null (allowed), {redirect, toast} or {block, title, text}.
  function decide(p, prev) {
    if (alwaysOk(p) || isChatPath(p)) return null;

    // Inside "opened from a chat": only that one thing.
    if (chatCtx) {
      var sameThing = startsWith(p, chatCtx.first) ||
        (chatCtx.reel !== null && reelId(p) === chatCtx.reel);
      if (sameThing) return null;
      if (reelId(p) || isReelsFeed(p)) {
        return { redirect: chatCtx.chat, toast: 'Back to your chat' };
      }
      if (cfg.messagesOnly) {
        return { redirect: chatCtx.chat, toast: 'Messages only is on' };
      }
      // Browsing on from something opened in a chat: normal rules apply.
      setChatCtx(null);
    }

    if (isReelsFeed(p)) return { redirect: '/', toast: 'Reels are off' };
    if (isAudioPage(p)) {
      return { block: 'audio', title: 'Song pages are off',
        text: "A song's page is a feed of reels that use it." };
    }

    if (cfg.messagesOnly) return { redirect: '/direct/inbox/', toast: 'Messages only is on' };

    if (reelId(p)) {
      var fromProfile = prev && (isProfile(prev) || isProfileReelsTab(prev));
      if (cfg.allowProfileReels && fromProfile) return null;
      return { block: 'reel', title: "Only reels you're sent play here",
        text: 'When a friend sends you a reel in a chat, it opens just fine.' };
    }
    if (isProfileReelsTab(p) && !cfg.allowProfileReels) {
      return { redirect: '/' + profileOf(p) + '/', toast: 'Profile reels are off' };
    }
    if (cfg.blockPostSearch && (startsWith(p, '/explore/search/keyword/') ||
        startsWith(p, '/explore/tags/') || startsWith(p, '/explore/locations/'))) {
      return { block: 'postsearch', title: 'Post search is off',
        text: 'Search still finds people. You can change this from the pill.' };
    }
    if (cfg.hideStories && isStory(p)) {
      return { block: 'stories', title: 'Stories are hidden',
        text: 'Stories someone sends you in a chat still open.' };
    }
    if (cfg.hideComments && isCommentsPage(p)) {
      return { block: 'comments', title: 'Comments are hidden', text: 'You can show them again from the pill.' };
    }
    return null;
  }

  function setChatCtx(v) { chatCtx = v; saveJSON(CTX_KEY, v); }

  var lastHref = null;
  function route(force) {
    if (!force && location.href === lastHref) return;
    lastHref = location.href;
    var p = currentPath();
    var prev;
    if (p !== lastPath) {
      prev = lastPath;
      lastPath = p;
      saveJSON(LAST_KEY, p);
      saveJSON(PREV_KEY, prev);
    } else {
      // Same page re-checked (settings change or reload): keep the old "previous".
      prev = loadJSON(PREV_KEY);
    }

    // Back in a chat: forget the last thing opened from it.
    if (isChatPath(p)) {
      if (chatCtx) setChatCtx(null);
    } else if (prev && isThread(prev) && !chatCtx && isSharedThing(p)) {
      // Just opened something from a chat: allow that one thing.
      setChatCtx({ chat: prev, first: p, reel: reelId(p) });
    }

    var d = decide(p, prev);
    var root = document.documentElement;
    if (root) {
      root.classList.toggle('il-explore', !!cfg.blockExplore && p === '/explore/');
      root.classList.toggle('il-profile', isProfile(p));
      root.classList.toggle('il-onereel', !d && !!chatCtx && chatCtx.reel !== null && reelId(p) === chatCtx.reel);
    } else {
      lastHref = null; // check again once the page exists
    }

    if (d && d.redirect) {
      hideBlock();
      saveJSON(TOAST_KEY, { to: norm(d.redirect), text: d.toast || '' });
      go(d.redirect);
    } else if (d && d.block) {
      showBlock(d.block, d.title, d.text);
    } else {
      hideBlock();
    }

    updateNotices(p, d);
    updateDmBar(p);
    send({ type: 'route', path: p, loggedIn: loggedIn() });
  }

  // ---------------------------------------------------------------------
  // Bottom bar on the DM inbox (Instagram's website hides its own there)
  // ---------------------------------------------------------------------
  var ME_KEY = 'il-me';
  function me() { try { return localStorage.getItem(ME_KEY); } catch (e) { return null; } }

  // Learn your username from Instagram's own bottom bar (your profile picture link).
  function rememberMe() {
    var imgs = document.querySelectorAll('a[href] img[alt*="profile picture"]');
    for (var i = 0; i < imgs.length; i++) {
      var a = imgs[i].closest('a');
      var href = norm(a.getAttribute('href') || '');
      if (!isProfile(href)) continue;
      var inNav = a.closest('nav,[role="navigation"]') || a.getBoundingClientRect().top > window.innerHeight - 100;
      if (inNav) {
        try { localStorage.setItem(ME_KEY, profileOf(href)); } catch (e) {}
        return;
      }
    }
  }

  // Same icon set as the app: 24 px grid, round ends.
  var ICONS = {
    home: [['path', { d: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z' }]],
    search: [['circle', { cx: '11', cy: '11', r: '7' }], ['path', { d: 'm20 20-3.5-3.5' }]],
    messages: [['path', { d: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z' }]],
    comments: [['path', { d: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z' }]],
    profile: [['circle', { cx: '12', cy: '8', r: '4' }], ['path', { d: 'M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5' }]],
    reelsOff: [['rect', { x: '3', y: '3', width: '18', height: '18', rx: '4' }], ['path', { d: 'm10 9 5 3-5 3z' }], ['path', { d: 'M4 4l16 16' }]],
    explore: [['circle', { cx: '12', cy: '12', r: '9' }], ['path', { d: 'm15.5 8.5-2 5-5 2 2-5z' }]],
    stories: [['circle', { cx: '12', cy: '12', r: '9', 'stroke-dasharray': '4 3' }], ['circle', { cx: '12', cy: '12', r: '4.5' }]],
    hide: [['path', { d: 'M3 3l18 18' }], ['path', { d: 'M10.6 5.1A9.8 9.8 0 0 1 12 5c5 0 9 4.5 10 7a12 12 0 0 1-2.4 3.4M6.6 6.6A12.6 12.6 0 0 0 2 12c1 2.5 5 7 10 7a9.6 9.6 0 0 0 5.4-1.6' }]],
    back: [['path', { d: 'M9 14 4 9l5-5' }], ['path', { d: 'M4 9h11a5 5 0 0 1 0 10h-3' }]]
  };
  function icon(name, bold, size, color) {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    var px = String(size || 26);
    var attrs = { viewBox: '0 0 24 24', width: px, height: px, fill: 'none', stroke: color || 'currentColor',
      'stroke-width': bold ? '2.4' : (size && size < 24 ? '2.2' : '1.8'), 'stroke-linecap': 'round',
      'stroke-linejoin': 'round', 'aria-hidden': 'true' };
    Object.keys(attrs).forEach(function (k) { svg.setAttribute(k, attrs[k]); });
    (ICONS[name] || ICONS.reelsOff).forEach(function (part) {
      var e = document.createElementNS(NS, part[0]);
      Object.keys(part[1]).forEach(function (k) { e.setAttribute(k, part[1][k]); });
      svg.appendChild(e);
    });
    svg.style.flexShrink = '0';
    return svg;
  }

  var barEl = null, barMe = null;
  function showDmBar() {
    if (!document.body) return;
    var username = me();
    if (barEl && barEl.parentNode && barMe === username) return;
    hideDmBar();
    barMe = username;
    var c = colors();
    barEl = el('div', 'position:fixed;left:0;right:0;bottom:0;height:52px;z-index:2147483640;display:flex;' +
      'align-items:center;justify-content:space-around;background:' + (dark() ? '#000000' : '#FFFFFF') + ';border-top:0.5px solid ' +
      (dark() ? '#262626' : '#dbdbdb') + ';');
    barEl.setAttribute('data-il-ui', 'dmbar');
    var items = [['home', 'Home', '/'], ['search', 'Search', '/explore/'], ['messages', 'Messages', null]];
    if (username) items.push(['profile', 'Profile', '/' + username + '/']);
    items.forEach(function (it) {
      var b = el('a', 'display:flex;align-items:center;justify-content:center;width:56px;height:52px;color:' + c.fg + ';');
      b.setAttribute('aria-label', it[1]);
      b.appendChild(icon(it[0], it[2] === null));
      b.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (it[2]) location.href = it[2];
      }, true);
      barEl.appendChild(b);
    });
    document.body.appendChild(barEl);
  }
  function hideDmBar() {
    if (barEl && barEl.parentNode) barEl.parentNode.removeChild(barEl);
    barEl = null;
  }
  function updateDmBar(p) {
    var onInbox = p === '/direct/' || startsWith(p, '/direct/inbox/') || startsWith(p, '/direct/requests/');
    var show = onInbox && !cfg.messagesOnly;
    if (document.documentElement) document.documentElement.classList.toggle('il-dmbar', show);
    if (show) showDmBar();
    else hideDmBar();
  }

  function updateNotices(p, d) {
    if (d) { hideNotice(); return; }
    if (p === '/' && cfg.hideFeed) {
      showNotice('nofeed', 'hide', 'Your feed is hidden', 'Messages and search still work.',
        [['Messages', '/direct/inbox/', true], ['Search', '/explore/', false]]);
    } else if (p === '/explore/' && cfg.blockExplore) {
      showNotice('explore', 'explore', 'Explore is off', 'Search above still finds people.', []);
    } else {
      hideNotice();
    }
  }

  // Instagram changes pages without reloading, so watch the address itself.
  function wrapHistory(name) {
    var orig = history[name];
    history[name] = function () {
      var r = orig.apply(this, arguments);
      setTimeout(function () { route(false); }, 0);
      return r;
    };
  }
  wrapHistory('pushState');
  wrapHistory('replaceState');
  window.addEventListener('popstate', function () { route(false); });
  setInterval(function () { route(false); }, 400);

  // ---------------------------------------------------------------------
  // Watcher layer
  // ---------------------------------------------------------------------
  function mark(node, reason) {
    if (!node || node.nodeType !== 1) return;
    if (reason) {
      if (node.getAttribute('data-il-hide') !== reason) node.setAttribute('data-il-hide', reason);
    } else if (node.hasAttribute('data-il-hide')) {
      node.removeAttribute('data-il-hide');
    }
  }

  function hasText(node, re) { return re.test(node.textContent || ''); }

  // True when some element inside node has exactly this text as its own words.
  function hasLabel(node, label) {
    try {
      var r = document.evaluate(".//*[normalize-space(text())='" + label + "']", node, null,
        XPathResult.FIRST_ORDERED_NODE_TYPE, null);
      return !!r.singleNodeValue;
    } catch (e) {
      return false;
    }
  }

  function hasFollowButton(article) {
    var bs = article.querySelectorAll('button,div[role="button"]');
    for (var i = 0; i < bs.length && i < 12; i++) {
      if ((bs[i].textContent || '').trim() === 'Follow') return true;
    }
    return false;
  }

  // Climb from a node to the biggest block that doesn't also hold feed posts
  // or Instagram's navigation (so the header and DM button never get hidden).
  function blockAround(node, stopAt) {
    var cur = node;
    for (var i = 0; i < 12 && cur && cur.parentElement; i++) {
      var parent = cur.parentElement;
      if (parent === stopAt || parent === document.body || parent.tagName === 'MAIN') break;
      if (parent.querySelector('article,nav,[role="navigation"],a[href^="/direct/"],input')) break;
      cur = parent;
    }
    return cur;
  }

  var SUGGESTION_XPATH = ".//*[normalize-space(text())='Suggested for you' or " +
    "normalize-space(text())='Suggestions for you' or normalize-space(text())='Suggested posts' or " +
    "normalize-space(text())='Suggested Posts']";
  function findSuggestionLabels(root) {
    var out = [];
    try {
      var r = document.evaluate(SUGGESTION_XPATH, root, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
      for (var i = 0; i < r.snapshotLength; i++) out.push(r.snapshotItem(i));
    } catch (e) {}
    return out;
  }

  // Links that mean "this post is a reel". Song links (/reels/audio/) don't count.
  var REEL_LINK = 'a[href*="/reel/"],a[href*="/reels/"]:not([href*="/reels/audio/"])';

  function reasonForArticle(a, p) {
    var onHome = p === '/';
    var allowedReel = document.documentElement.classList.contains('il-onereel');
    if (onHome && cfg.hideFeed) return 'feed';
    if (!allowedReel && a.querySelector(REEL_LINK)) {
      if (!(cfg.allowProfileReels && (isProfile(p) || isProfileReelsTab(p)))) return 'reel';
    }
    if (cfg.hideAds && hasLabel(a, 'Sponsored')) return 'ad';
    if (onHome && cfg.hideSuggested) {
      if (hasText(a, /Suggested for you|Suggested posts?/i) || hasFollowButton(a)) return 'suggested';
    }
    return null;
  }

  var marked = [];
  var seenObserver = null, seenCount = 0;

  function scan() {
    mountStyle();
    if (!document.body) return;
    var p = currentPath();
    var main = document.querySelector('main') || document.body;

    // Feed posts.
    var articles = document.querySelectorAll('article');
    for (var i = 0; i < articles.length; i++) {
      var a = articles[i];
      mark(a, reasonForArticle(a, p));
      if (p === '/' && !a.hasAttribute('data-il-hide') && !a.__ilWatched && seenObserver) {
        a.__ilWatched = true;
        seenObserver.observe(a);
      }
    }

    // Blocks that sit between posts or above the feed.
    var next = [];
    // Wait until posts exist, so the climb below knows where the feed is.
    if (p === '/' && articles.length > 0) {
      if (cfg.hideSuggested) {
        var labels = findSuggestionLabels(main);
        for (var j = 0; j < labels.length; j++) {
          if (labels[j].closest('article')) continue;
          next.push([blockAround(labels[j], main), 'suggested']);
        }
      }
      if (cfg.hideStories) {
        var candidates = main.querySelectorAll('canvas,[aria-label*="Story by"],[aria-label*="story"]');
        for (var k = 0; k < candidates.length; k++) {
          if (candidates[k].closest('article')) continue;
          next.push([blockAround(candidates[k], main), 'stories']);
          break;
        }
      }
    }
    // Un-hide what is no longer caught (after a setting change), then hide.
    var keep = next.map(function (x) { return x[0]; });
    marked.forEach(function (n) { if (keep.indexOf(n) === -1) mark(n, null); });
    next.forEach(function (x) { mark(x[0], x[1]); });
    marked = keep;

    // Toast left by a redirect on the previous page.
    var pending = loadJSON(TOAST_KEY);
    if (pending && pending.to === p) {
      saveJSON(TOAST_KEY, null);
      if (pending.text) {
        var ic = /^Back/.test(pending.text) ? 'back' : /^Messages/.test(pending.text) ? 'messages' : 'reelsOff';
        toast(pending.text, ic);
      }
    }

    rememberMe();
    if (document.documentElement && document.documentElement.classList.contains('il-dmbar')) showDmBar();

    var li = loggedIn();
    if (li !== lastLoggedIn) { lastLoggedIn = li; send({ type: 'route', path: p, loggedIn: li }); }
  }

  var scanTimer = null;
  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(function () { scanTimer = null; scan(); }, 120);
  }

  // Posts scrolled past on the home feed (for the scroll limit and stats).
  if ('IntersectionObserver' in window) {
    seenObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var t = e.target;
        if (!e.isIntersecting && e.boundingClientRect.bottom < 0 && !t.__ilCounted &&
            !t.hasAttribute('data-il-hide') && currentPath() === '/') {
          t.__ilCounted = true;
          seenCount++;
        }
      });
    });
  }
  setInterval(function () {
    if (seenCount > 0) { send({ type: 'seen', n: seenCount }); seenCount = 0; }
  }, 1000);

  // On the one allowed reel, stop vertical swipes that start on the video.
  var touchY = null, touchX = null, touchOnVideo = false;
  function pointOnVideo(x, y) {
    var vids = document.querySelectorAll('video');
    for (var i = 0; i < vids.length; i++) {
      var r = vids[i].getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true;
    }
    return false;
  }
  document.addEventListener('touchstart', function (e) {
    if (!document.documentElement.classList.contains('il-onereel') || !e.touches[0]) { touchOnVideo = false; return; }
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
    touchOnVideo = pointOnVideo(touchX, touchY);
  }, { capture: true, passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!touchOnVideo || !e.touches[0]) return;
    var dy = Math.abs(e.touches[0].clientY - touchY);
    var dx = Math.abs(e.touches[0].clientX - touchX);
    if (dy > dx) e.preventDefault();
  }, { capture: true, passive: false });

  var lastLoggedIn = null;
  function loggedIn() {
    if (/(^|;\\s*)ds_user_id=/.test(document.cookie)) return true;
    return !!document.querySelector('a[href="/direct/inbox/"],a[href^="/direct/"]');
  }

  // ---------------------------------------------------------------------
  // Start
  // ---------------------------------------------------------------------
  IL.apply = function (next) {
    if (cfg && next.rev < cfg.rev) return;
    cfg = next;
    saveJSON(CFG_KEY, next);
    updateStyle();
    hideNotice();
    route(true);
    scan();
  };
  IL.version = 1;

  updateStyle();
  // Watch the whole document (at document start the <html> element may not exist yet).
  new MutationObserver(function () { mountStyle(); scheduleScan(); }).observe(document, { childList: true, subtree: true });
  function start() { route(true); scan(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
true;
`;
