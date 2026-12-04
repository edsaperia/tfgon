// Tech for Good Organisers Network: the page's only script.
// Folding sections, the events list, the directory and its map, and the
// application form. The words of events and communities live in /docs/data.
(function () {
  'use strict';

  var config = window.TFGON_CONFIG || {};
  var OPEN_AT_START = []; // every fold starts folded: Past Events, each directory entry, the past communities

  // --- Small helpers -------------------------------------------------------

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === 'text') node.textContent = attrs[key];
      else if (key === 'className') node.className = attrs[key];
      else node.setAttribute(key, attrs[key]);
    });
    (children || []).forEach(function (child) {
      if (child == null) return;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return node;
  }

  function link(href, text) {
    return el('a', { href: href, text: text || href.replace(/^https?:\/\//, '').replace(/\/$/, '') });
  }

  function tbc(text) {
    return el('span', { className: 'tbc', text: text || 'To be confirmed' });
  }

  // Words Ed still has to supply are written in [square brackets].
  function addressNode(address) {
    if (/^\[.*\]$/.test(address)) return el('span', { className: 'placeholder', text: address });
    return el('a', { href: 'mailto:' + address, text: address });
  }

  // --- Folding -------------------------------------------------------------

  function toggleFor(body) {
    return document.querySelector('.fold-toggle[aria-controls="' + body.id + '"]');
  }

  function setOpen(toggle, open) {
    var body = document.getElementById(toggle.getAttribute('aria-controls'));
    toggle.setAttribute('aria-expanded', String(open));
    if (open) body.removeAttribute('hidden');
    else body.setAttribute('hidden', '');
    var entry = toggle.closest('.community');
    if (entry) {
      // Several entries may be open at once (Ed, 2026-11-29, question 47 b).
      entry.classList.toggle('is-open', open);
      var pin = document.querySelector('.pin[aria-controls="' + body.id + '"]');
      if (pin) pin.setAttribute('aria-expanded', String(open));
    }
    scheduleLeaderLines();
  }

  function setUpFold(toggle) {
    var body = document.getElementById(toggle.getAttribute('aria-controls'));
    setOpen(toggle, OPEN_AT_START.indexOf(body.id) !== -1);
    toggle.addEventListener('click', function () {
      setOpen(toggle, toggle.getAttribute('aria-expanded') !== 'true');
    });
  }

  // The statement above can change height when its lines are re-fitted (fonts
  // arriving, resizing). Until the visitor scrolls, keep a just-revealed
  // section in view.
  var lastReveal = null;
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (type) {
    window.addEventListener(type, function () { lastReveal = null; }, { passive: true });
  });
  function keepRevealedInView() {
    // Only the visitor's own input (wheel, touch, keys, clicks) ends this:
    // the browser may itself shift the scroll position as the statement grows.
    if (lastReveal) lastReveal.target.scrollIntoView({ block: 'start' });
  }

  // Open every fold that contains the element with this id, then show it.
  function reveal(id, options) {
    var target = id && document.getElementById(id);
    if (!target) return false;
    var node = target;
    while (node) {
      if (node.classList && node.classList.contains('fold-body')) {
        var toggle = toggleFor(node);
        if (toggle) setOpen(toggle, true);
      }
      node = node.parentElement;
    }
    // A section's or entry's own body opens too.
    var ownToggle = target.querySelector('.fold-toggle');
    if (ownToggle && ownToggle.closest('.past-events, .community, .past') === target) setOpen(ownToggle, true);
    if (!options || options.scroll !== false) {
      target.scrollIntoView({ block: 'start' });
      lastReveal = { target: target };
    }
    return true;
  }

  var HASH_ALIASES = { contact: 'join' }; // #contact leads to the contact form
  function revealFromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    id = HASH_ALIASES[id] || id;
    if (id) reveal(id);
  }

  // A link to the hash already in the address bar fires no hashchange, so
  // links inside the page reveal their target themselves.
  document.addEventListener('click', function (event) {
    var a = event.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (id && id === decodeURIComponent(location.hash.slice(1))) reveal(id);
  });
  window.addEventListener('hashchange', revealFromHash);

  // --- Events --------------------------------------------------------------

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function parseDay(iso) { return new Date(iso + 'T00:00:00Z'); }
  // British style, no weekday: "3 March 2027".
  function dayText(d) { return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }

  function todayIso() {
    var now = new Date();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  }

  // A quarter-only date, "2027-Q2", spans its quarter: 1 April to 30 June 2027.
  function quarterSpan(q) {
    var m = /^(\d{4})-Q([1-4])$/.exec(q || '');
    if (!m) return null;
    var year = Number(m[1]), n = Number(m[2]);
    var pad = function (v) { return String(v).padStart(2, '0'); };
    var lastDay = new Date(Date.UTC(year, n * 3, 0)).getUTCDate();
    return { year: year, n: n, first: year + '-' + pad(n * 3 - 2) + '-01', last: year + '-' + pad(n * 3) + '-' + pad(lastDay) };
  }

  function firstDay(event) { var q = quarterSpan(event.quarter); return event.start || (q && q.first) || ''; }
  function lastDay(event) { var q = quarterSpan(event.quarter); return event.end || event.start || (q && q.last) || ''; }

  function eventDate(event) {
    var q = quarterSpan(event.quarter);
    if (!event.start) return q ? 'Q' + q.n + ' ' + q.year : 'Date to be confirmed';
    var start = parseDay(event.start);
    if (!event.end || event.end === event.start) return dayText(start);
    var end = parseDay(event.end);
    if (start.getUTCMonth() === end.getUTCMonth() && start.getUTCFullYear() === end.getUTCFullYear()) {
      return start.getUTCDate() + '–' + dayText(end);
    }
    return start.getUTCDate() + ' ' + MONTHS[start.getUTCMonth()] + ' – ' + dayText(end);
  }

  // The date, the name and, when there is one, a sentence (Ed, 2026-12-04).
  function eventItem(event, upcoming) {
    var date = event.start
      ? el('time', { className: 'event-date', datetime: event.start, text: eventDate(event) })
      : el('span', { className: 'event-date', text: eventDate(event) });
    // An icon at the left: a place's picture, or the network's mark for "logo".
    // With none, the space stays empty so every box keeps one text edge (Ed, 2026-12-04).
    var icon = event.icon
      ? el('img', { src: event.icon === 'logo' ? 'img/mark-plain.svg' : 'img/icons/' + event.icon + '.svg', alt: '', width: '48', height: '48' })
      : null;
    return el('li', { className: 'event' + (upcoming ? ' event-upcoming' : '') }, [
      el('span', { className: 'event-icon' }, [icon]),
      el('div', { className: 'event-text' }, [
        date,
        el('h4', { className: 'event-title', text: event.name }),
        // one sentence about it, when the data has one (Ed, 2026-12-04)
        event.about ? el('p', { className: 'event-about', text: event.about }) : null
      ])
    ]);
  }

  function renderEvents(events) {
    var today = todayIso();
    var upcoming = events.filter(function (e) { return !lastDay(e) || lastDay(e) >= today; });
    var past = events.filter(function (e) { return upcoming.indexOf(e) === -1; });
    // Newest first in both lists, as Ed listed them; undated meetings first of all.
    var newestFirst = function (a, b) {
      var x = firstDay(a), y = firstDay(b);
      if (!x || !y) return x ? 1 : y ? -1 : 0;
      return x < y ? 1 : x > y ? -1 : 0;
    };
    upcoming.sort(newestFirst);
    past.sort(newestFirst);

    var upcomingList = document.getElementById('events-upcoming');
    var pastList = document.getElementById('events-past');
    upcomingList.replaceChildren.apply(upcomingList, upcoming.length
      ? upcoming.map(function (e) { return eventItem(e, true); })
      : [el('li', { className: 'tbc', text: 'No meetings are planned yet.' })]);
    pastList.replaceChildren.apply(pastList, past.map(function (e) { return eventItem(e, false); }));
  }

  // --- Directory -----------------------------------------------------------

  function listJoin(items) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  }

  function organiserParts(person) {
    var parts = [];
    if (person.photo) parts.push(el('img', { src: person.photo, alt: '', width: '40', height: '40', className: 'organiser-photo' }));
    parts.push(person.name);
    if (person.email) parts.push(' (', el('a', { href: 'mailto:' + person.email, text: person.email }), ')');
    return parts;
  }

  // One organiser: "Organiser" and the name as plain text. Two or more:
  // "Organisers" and a list (Ed, 2026-11-29).
  function organisersFact(people) {
    if (!people.length) return ['Organisers', tbc('Not yet named')];
    if (people.length === 1) return ['Organiser', el('span', {}, organiserParts(people[0]))];
    return ['Organisers', el('ul', { className: 'organisers' }, people.map(function (p) { return el('li', {}, organiserParts(p)); }))];
  }

  function entryFor(community) {
    var bodyId = 'community-' + community.id + '-body';
    var toggle = el('button', { type: 'button', className: 'fold-toggle', 'aria-expanded': 'false', 'aria-controls': bodyId }, [
      el('span', { className: 'fold-chevron', 'aria-hidden': 'true' }),
      el('span', { className: 'community-name', text: community.name })
    ]);
    var facts = [
      ['Region', document.createTextNode(community.region)],
      community.runBy ? ['Run by', document.createTextNode(community.runBy)] : null,
      ['Website', community.website ? link(community.website) : tbc()],
      organisersFact(community.organisers)
    ].filter(Boolean);
    var dl = el('dl', { className: 'entry-facts' });
    facts.forEach(function (fact) { dl.append(el('dt', { text: fact[0] }), el('dd', {}, [fact[1]])); });

    var item = el('li', { className: 'community', id: 'community-' + community.id }, [
      el('h3', { className: 'fold-heading' }, [toggle]),
      el('div', { className: 'fold-body', id: bodyId }, [dl])
    ]);
    return item;
  }

  function pinFor(community, svg) {
    var pin = el('button', {
      type: 'button',
      className: 'pin',
      'aria-controls': 'community-' + community.id + '-body',
      'aria-expanded': 'false',
      'data-community': community.id,
      'aria-label': community.name + ', ' + community.region,
      title: community.name
    });
    if (!community.pin.online) {
      // The pin's x and y are in the mark's own grid; the map shows part of it.
      var box = svg.viewBox.baseVal;
      pin.style.left = ((community.pin.x - box.x) / box.width * 100) + '%';
      pin.style.top = ((community.pin.y - box.y) / box.height * 100) + '%';
    }
    pin.addEventListener('click', function () {
      var entry = document.getElementById('community-' + community.id);
      reveal(entry.id, { scroll: false });
      entry.scrollIntoView({ block: 'nearest' });
      entry.querySelector('.fold-toggle').focus({ preventScroll: true });
    });
    return pin;
  }

  function pastItem(community) {
    var meta = [community.region].filter(Boolean);
    var names = community.organisers.map(function (p) { return p.name; });
    if (names.length) meta.push((names.length > 1 ? 'Organisers: ' : 'Organiser: ') + listJoin(names));
    return el('li', { className: 'past-item', id: 'community-' + community.id }, [
      el('h4', { text: community.name }),
      el('p', { className: 'past-meta', text: meta.join(' · ') }),
      community.website ? el('p', {}, [link(community.website)]) : null
    ]);
  }

  function renderDirectory(communities) {
    var onMap = communities.filter(function (c) { return c.status === 'member'; });
    // Past communities in alphabetical order (the coordinator's call, 2026-11-30).
    var past = communities.filter(function (c) { return c.status === 'past'; })
      .sort(function (a, b) { return a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }); });
    // The list follows the data file's order, which is chosen so that no two
    // leader lines cross; online communities (no circle, no line) go last.
    var onlineLast = function (c) { return c.pin && c.pin.online ? 1 : 0; };
    var ordered = onMap.slice().sort(function (a, b) { return onlineLast(a) - onlineLast(b); });

    var svg = document.querySelector('#map .map-drawing');
    var list = document.getElementById('community-list');
    var pins = document.getElementById('map-pins');

    var entries = [];
    ordered.forEach(function (community) {
      entries.push(entryFor(community));
      if (!community.pin.online) pins.appendChild(pinFor(community, svg)); // online: no circle
    });
    list.replaceChildren.apply(list, entries);
    list.querySelectorAll('.fold-toggle').forEach(setUpFold);

    var pastList = document.getElementById('past-list');
    pastList.replaceChildren.apply(pastList, past.map(pastItem));
    document.querySelector('.past').hidden = !past.length;

    setUpLeaderLines();
  }

  // --- Leader lines: desktop only ------------------------------------------
  // A line from each circle on the map to the left edge of its entry in the
  // list. Redrawn whenever anything that moves the circles or entries changes:
  // folding, resizing, fonts loading.

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var desktop = window.matchMedia('(min-width: 52rem)');
  var linesFrame = 0;

  function scheduleLeaderLines() {
    if (linesFrame) return;
    linesFrame = requestAnimationFrame(function () { linesFrame = 0; drawLeaderLines(); });
  }

  function drawLeaderLines() {
    var layer = document.getElementById('leader-lines');
    if (!layer) return;
    var layout = layer.parentElement;
    if (!desktop.matches || layout.offsetParent === null) { layer.replaceChildren(); return; }
    var origin = layout.getBoundingClientRect();
    layer.setAttribute('viewBox', '0 0 ' + origin.width + ' ' + origin.height);
    var shapes = [];
    document.querySelectorAll('#map .pin').forEach(function (pin) {
      var id = pin.getAttribute('data-community');
      var entry = document.getElementById('community-' + id);
      if (!entry) return;
      var p = pin.getBoundingClientRect();
      var h = entry.querySelector('.fold-toggle').getBoundingClientRect();
      var x1 = p.left + p.width / 2 - origin.left, y1 = p.top + p.height / 2 - origin.top;
      var x2 = h.left - origin.left, y2 = h.top + h.height / 2 - origin.top;
      var open = entry.classList.contains('is-open');
      var line = document.createElementNS(SVG_NS, 'line');
      [['x1', x1], ['y1', y1], ['x2', x2], ['y2', y2], ['data-community', id]].forEach(function (a) { line.setAttribute(a[0], a[1]); });
      if (open) line.setAttribute('class', 'is-open');
      var dot = document.createElementNS(SVG_NS, 'circle');
      [['cx', x2], ['cy', y2], ['r', 3]].forEach(function (a) { dot.setAttribute(a[0], a[1]); });
      if (open) dot.setAttribute('class', 'is-open');
      shapes.push(line, dot);
    });
    layer.replaceChildren.apply(layer, shapes);
  }

  function setUpLeaderLines() {
    var layer = document.getElementById('leader-lines');
    if (!layer) return;
    if (window.ResizeObserver) {
      var watcher = new ResizeObserver(scheduleLeaderLines);
      watcher.observe(layer.parentElement);
      watcher.observe(document.getElementById('community-list'));
      watcher.observe(document.getElementById('map'));
    }
    window.addEventListener('resize', scheduleLeaderLines);
    if (desktop.addEventListener) desktop.addEventListener('change', scheduleLeaderLines);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleLeaderLines);
    scheduleLeaderLines();
  }

  // --- The statement: every line the same width -----------------------------
  // Each line is sized so its glyphs span the statement's width exactly.

  function fitStatement() {
    var block = document.querySelector('#intro .lockup');
    if (!block) return;
    var width = block.getBoundingClientRect().width;
    if (!width) return;
    block.querySelectorAll('.ln').forEach(function (line) {
      line.style.fontSize = '100px';
      var range = document.createRange();
      range.selectNodeContents(line);
      line.style.transform = '';
      var size = 100;
      // Text does not scale perfectly evenly (hinting, letter-spacing in em),
      // so correct a few times until the line is within half a pixel.
      for (var i = 0; i < 6; i++) {
        var w = range.getBoundingClientRect().width;
        if (Math.abs(w - width) < 0.5) break;
        size = size * width / w;
        line.style.fontSize = size + 'px';
      }
      // Some renderers place letters on whole pixels, so the width moves in
      // steps; a last, tiny horizontal scale closes the gap exactly.
      var rest = range.getBoundingClientRect().width;
      if (rest && Math.abs(rest - width) >= 0.5) {
        line.style.transformOrigin = '0 50%';
        line.style.transform = 'scaleX(' + (width / rest) + ')';
      }
    });
    spaceStatementLines(block);
    keepRevealedInView();
  }

  // Space the lines so no letter on one touches a letter on the next (Ed,
  // 2026-11-30), keeping the block tight: each line's ink is measured from
  // the font (canvas), placed against the line's baseline (a zero-size marker).
  var inkCanvas = null;
  // How far the drawn letters reach above and below the baseline: draw the
  // text off-screen and scan for pixels at least half covered. (The font's own
  // bounding-box metrics are close but uneven by a pixel or two between faces.)
  function inkOf(ctx, text, font, size) {
    ctx.font = font;
    var m = ctx.measureText(text);
    // drawn at the screen's own pixel density, so a phone is measured as finely as it is shown
    var r = Math.max(1, Math.min(4, window.devicePixelRatio || 1));
    var pad = Math.ceil(size * 0.6), w = Math.ceil((m.width + 2 * pad) * r), h = Math.ceil(size * 2.2 * r);
    if (!w || !h) return { size: size, ascent: m.actualBoundingBoxAscent, descent: m.actualBoundingBoxDescent };
    inkCanvas.width = w; inkCanvas.height = h;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    ctx.font = font; ctx.fillStyle = '#000'; ctx.textBaseline = 'alphabetic';
    var base = Math.round(size * 1.3);
    ctx.fillText(text, pad, base);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    var data = ctx.getImageData(0, 0, w, h).data, top = -1, bottom = -1;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) { if (data[(y * w + x) * 4 + 3] >= 128) { if (top < 0) top = y; bottom = y; break; } }
    }
    if (top < 0) return { size: size, ascent: m.actualBoundingBoxAscent, descent: m.actualBoundingBoxDescent };
    return { size: size, ascent: base - top / r, descent: (bottom + 1) / r - base };
  }
  function spaceStatementLines(block) {
    var lines = Array.prototype.slice.call(block.querySelectorAll('.ln'));
    if (!lines.length) return;
    inkCanvas = inkCanvas || document.createElement('canvas');
    var ctx = inkCanvas.getContext('2d');
    if (!ctx || !ctx.measureText) return;
    var ink = lines.map(function (line) {
      line.style.marginTop = '0px';
      var mark = line.querySelector('.ln-base');
      if (!mark) { mark = document.createElement('span'); mark.className = 'ln-base'; mark.setAttribute('aria-hidden', 'true'); line.insertBefore(mark, line.firstChild); }
      var s = getComputedStyle(line);
      return inkOf(ctx, line.textContent, s.fontStyle + ' ' + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily, parseFloat(s.fontSize));
    });
    // One visible gap for the whole block, relative to its width, so the
    // rhythm is even (Ed, 2026-11-30, question 64 b).
    var want = Math.max(3, 0.025 * block.getBoundingClientRect().width);

    // The mark: centred above the block, about 1.5 times the first line's
    // capital height, the same visible gap above the first line.
    var markImg = block.closest('.statement-inner') && block.closest('.statement-inner').querySelector('.statement-mark');
    if (markImg) {
      var first = getComputedStyle(lines[0]);
      var cap = inkOf(ctx, 'H', first.fontStyle + ' ' + first.fontWeight + ' ' + first.fontSize + ' ' + first.fontFamily, parseFloat(first.fontSize)).ascent;
      if (cap > 0) { markImg.style.height = (1.5 * cap) + 'px'; markImg.style.width = 'auto'; }
    }

    var baselines = lines.map(function (line) { return line.querySelector('.ln-base').getBoundingClientRect().bottom; });
    // Place each baseline where the gap above it is 'want', then round it to a
    // whole device pixel, as the browser will draw it there anyway.
    var dpr = window.devicePixelRatio || 1;
    var snap = function (v) { return Math.round(v * dpr) / dpr; };
    var shift = 0, prevBottom = null;
    if (markImg) {
      // the mark's file has a hairline of padding round the facets (0.08 of 8.96)
      var mr = markImg.getBoundingClientRect();
      prevBottom = mr.bottom - mr.height * 0.08 / 8.96;
    }
    for (var i = 0; i < lines.length; i++) {
      if (prevBottom === null) { prevBottom = baselines[0] + ink[0].descent; continue; }
      var target = snap(prevBottom + want + ink[i].ascent); // where this baseline should be
      var margin = target - (baselines[i] + shift);
      lines[i].style.marginTop = margin + 'px';
      shift += margin;
      prevBottom = target + ink[i].descent;
    }
  }

  function setUpStatement() {
    var block = document.querySelector('#intro .lockup');
    if (!block) return;
    fitStatement();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitStatement);
    if (document.fonts && document.fonts.load) document.fonts.load('italic 20px "Instrument Serif"').then(fitStatement, function () {});
    if (window.ResizeObserver) new ResizeObserver(fitStatement).observe(block);
    else window.addEventListener('resize', fitStatement);
  }

  // --- Application form ----------------------------------------------------

  function setUpForm() {
    var form = document.getElementById('apply-form');
    var status = document.getElementById('apply-status');
    // One box for the event links, one link per line (Ed, 2026-11-29).
    var linksBox = document.getElementById('apply-links');
    var submit = form.querySelector('button[type="submit"]');
    var messageBox = document.getElementById('apply-message');
    // When the form became usable: sent as elapsedMs, so the intake function
    // can drop anything sent in under 3 seconds (Ed, 2026-12-04, question 67 a).
    var readyAt = (window.performance && performance.now) ? performance.now() : Date.now();
    // "I want to join the network" reveals the application part (Ed, 2026-11-30).
    var joinBox = document.getElementById('apply-join');
    var joinPart = document.getElementById('apply-join-part');
    var groupBox = document.getElementById('apply-group');
    function syncJoin() {
      var on = joinBox.checked;
      joinBox.setAttribute('aria-expanded', String(on));
      joinPart.hidden = !on;
      linksBox.required = on;
      messageBox.required = !on;
      submit.textContent = on ? 'Send application' : 'Send message';
    }
    joinBox.addEventListener('change', syncJoin);
    syncJoin();

    function clearErrors() {
      form.querySelectorAll('.field-error').forEach(function (n) { n.remove(); });
      form.querySelectorAll('[aria-invalid]').forEach(function (n) {
        n.removeAttribute('aria-invalid');
        n.setAttribute('aria-describedby', (n.getAttribute('aria-describedby') || '').replace(/\s*\S+-error$/, ''));
      });
    }

    function markError(input, message) {
      var errorId = input.id + '-error';
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', ((input.getAttribute('aria-describedby') || '') + ' ' + errorId).trim());
      input.insertAdjacentElement('afterend', el('span', { className: 'field-error', id: errorId, text: message }));
    }

    function validate() {
      clearErrors();
      var problems = [];
      var name = form.elements.name, email = form.elements.email;
      if (!name.value.trim()) problems.push([name, 'Enter your name.']);
      if (!email.value.trim()) problems.push([email, 'Enter an email address we can reply to.']);
      else if (!email.checkValidity()) problems.push([email, 'Enter an email address like name@example.org.']);
      var joining = joinBox.checked;
      var message = messageBox.value.trim();
      if (!joining && !message) problems.push([messageBox, 'Write a message.']);
      var links = linksBox.value.split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean);
      var groupName = groupBox.value.trim();
      if (joining) {
        if (!links.length) problems.push([linksBox, 'Add a link to at least one event you’ve organised.']);
        else if (links.some(function (l) { return !/^https?:\/\/\S+\.\S+$/.test(l); })) {
          problems.push([linksBox, 'Enter a full web address, starting with https://']);
        }
      }
      problems.forEach(function (p) { markError(p[0], p[1]); });
      if (problems.length) problems[0][0].focus();
      if (problems.length) return null;
      var sent = { name: name.value.trim(), email: email.value.trim(), message: message, join: joining };
      if (joining) sent.eventLinks = links;
      // optional; only when joining and given (Ed, 2026-12-04)
      if (joining && groupName) sent.groupName = groupName.slice(0, 120);
      // optional; only when joining (Ed, 2026-12-04, question 68 b)
      var postcode = form.elements.postcode.value.trim().slice(0, 10);
      if (joining && postcode) sent.postcode = postcode;
      var now = (window.performance && performance.now) ? performance.now() : Date.now();
      sent.elapsedMs = Math.max(0, Math.round(now - readyAt));
      return sent;
    }

    function showFailure(reason) {
      status.className = 'form-status is-error';
      status.replaceChildren(
        el('p', {}, [el('strong', { text: 'Your message has not been sent.' }), ' ' + reason]),
        el('p', {}, ['Please email it to ', addressNode(config.fallbackEmail || ''), ' instead.'])
      );
      status.focus();
    }

    function showSuccess() {
      status.className = 'form-status is-success';
      status.replaceChildren(
        el('p', {}, [el('strong', { text: 'Thank you. Your message has been sent.' })]),
        el('p', { text: 'We’ll reply to the email address you gave.' })
      );
      status.focus();
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      status.className = 'form-status';
      status.replaceChildren();
      var application = validate();
      if (!application) return;

      // The trap field is hidden from people; only bots fill it in.
      if (form.elements.website.value) {
        showFailure('Something went wrong with the form.');
        return;
      }
      var endpoint = (config.applicationEndpoint || '').trim();
      if (!endpoint) {
        showFailure('Online applications are not switched on yet.');
        return;
      }

      submit.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Sending…';
      var controller = new AbortController();
      var timer = setTimeout(function () { controller.abort(); }, 20000);
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(application),
        signal: controller.signal
      }).then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        form.reset();
        syncJoin();
        showSuccess();
      }).catch(function () {
        showFailure('Sending failed.');
      }).finally(function () {
        clearTimeout(timer);
        submit.disabled = false;
      });
    });
  }

  // --- Start ---------------------------------------------------------------

  document.querySelectorAll('.fold-toggle').forEach(setUpFold);
  setUpStatement();
  setUpForm();

  function loadJson(path) {
    return fetch(path).then(function (r) {
      if (!r.ok) throw new Error(path + ': HTTP ' + r.status);
      return r.json();
    });
  }

  Promise.all([
    loadJson('data/events.json').then(function (d) { renderEvents(d.events); }, function () {
      document.getElementById('events-upcoming').replaceChildren(el('li', { className: 'tbc', text: 'The events list could not be loaded.' }));
    }),
    loadJson('data/communities.json').then(function (d) { renderDirectory(d.communities); }, function () {
      document.getElementById('community-list').replaceChildren(el('li', { className: 'tbc', text: 'The directory could not be loaded.' }));
    })
  ]).then(function () {
    document.documentElement.setAttribute('data-ready', '');
    revealFromHash();
  });
})();
