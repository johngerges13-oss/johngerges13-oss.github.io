/* Fills the page from profile.json. No personal details belong in this file. */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, className, content) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    [].concat(content === undefined || content === null ? [] : content).forEach(function (child) { node.append(child); });
    return node;
  }
  // Reads "about.title" style paths; returns '' when anything is missing.
  function get(data, path) {
    var value = path.split('.').reduce(function (o, key) { return o === undefined || o === null ? undefined : o[key]; }, data);
    return value === undefined || value === null ? '' : value;
  }
  function list(data, path) { var v = get(data, path); return Array.isArray(v) ? v : []; }

  /* ---------- Load ---------- */
  fetch('profile.json', { cache: 'no-cache' })
    .then(function (response) {
      if (!response.ok) throw new Error('profile.json was not found (error ' + response.status + ').');
      return response.text();
    })
    .then(function (text) {
      try { return JSON.parse(text.replace(/^\uFEFF/, '')); }
      catch (e) { throw new Error('profile.json has a typing mistake. Look for a missing comma, quote or bracket. Details: ' + e.message); }
    })
    .then(render)
    .catch(function (error) {
      var box = $('load-error');
      box.textContent = location.protocol === 'file:'
        ? 'Browsers can’t load profile.json when index.html is opened by double-clicking. Right-click preview.ps1 and choose “Run with PowerShell” to see the site on this computer.'
        : error.message;
      box.hidden = false;
      $('page').hidden = true;
      console.error(error);
    });

  /* ---------- Render ---------- */
  function rows(items, key) {
    return items.map(function (item) {
      var lines = (item[key] || []).map(function (line) { return el('span', '', line); });
      return el('div', '', [el('dt', '', item.label), el('dd', '', lines)]);
    });
  }
  // Sections with no entries disappear, along with their menu link.
  function fill(sectionId, listId, nodes) {
    $(listId).replaceChildren.apply($(listId), nodes);
    if (!nodes.length) {
      $(sectionId).hidden = true;
      document.querySelectorAll('a[href="#' + sectionId + '"]').forEach(function (a) { a.hidden = true; });
    }
  }
  function link(node, href, text) {
    if (!href) { (node.closest('li') || node).hidden = true; return; }
    node.href = href;
    if (text) node.textContent = text;
  }

  function render(data) {
    document.querySelectorAll('[data-text]').forEach(function (node) {
      var text = get(data, node.dataset.text);
      node.textContent = text;
      if (!text) node.hidden = true;
    });

    document.title = get(data, 'browserTab.title') || get(data, 'name') || 'Portfolio';
    document.querySelector('meta[name="description"]').content = get(data, 'browserTab.description');
    setIcon(get(data, 'initials'));

    var photo = $('photo');
    if (get(data, 'photo')) { photo.src = data.photo; photo.alt = get(data, 'photoDescription'); } else $('photo-frame').hidden = true;
    document.querySelectorAll('[data-cv]').forEach(function (a) { link(a, get(data, 'cv')); });

    $('skills-list').replaceChildren.apply($('skills-list'), rows(list(data, 'about.skills'), 'items'));

    fill('results', 'results-list', list(data, 'results.items').map(function (item) {
      return el('li', '', [el('strong', '', item.figure), el('p', '', item.text)]);
    }));

    fill('accounts', 'accounts-list', list(data, 'accounts.groups').map(function (group) {
      return el('div', '', [
        el('h3', '', group.label),
        el('ul', '', (group.names || []).map(function (name) { return el('li', '', name); }))
      ]);
    }));

    fill('experience', 'experience-list', list(data, 'experience.companies').map(function (company) {
      var roles = (company.roles || []).map(function (role, i) {
        var head = [el('span', 'dates', role.dates), el('h4', '', role.title)];
        var body = el('div');
        if (role.summary) body.append(el('p', 'scope', role.summary));
        if (role.points && role.points.length) {
          body.append(el('ul', '', role.points.map(function (point) { return el('li', '', point); })));
        }
        // A role with nothing more to say is a plain line; the others open and close.
        if (!body.childNodes.length) return el('div', 'role', el('div', 'role-head', head));
        var details = el('details', 'role', [el('summary', 'role-head', head), el('div', 'role-body', body)]);
        details.open = i === 0;
        return details;
      });
      return el('div', 'company', [el('header', '', [el('h3', '', company.name), el('p', '', company.dates)])].concat(roles));
    }));

    fill('recommendations', 'recommendations-list', list(data, 'recommendations.items').map(function (item) {
      return el('figure', '', [
        el('blockquote', '', '“' + item.quote + '”'),
        el('figcaption', '', [el('b', '', item.name), el('span', '', item.role)])
      ]);
    }));

    link($('recommendations-link'), get(data, 'recommendations.link'), get(data, 'recommendations.linkText') || 'Read more');

    fill('education', 'education-list', rows(list(data, 'education.items'), 'lines'));

    var email = get(data, 'contact.email'), phone = String(get(data, 'contact.phone'));
    link($('email'), email && 'mailto:' + email, email);
    $('copy-email').hidden = !email;
    link($('phone'), phone && 'tel:' + phone.replace(/[^\d+]/g, ''), phone);
    link($('linkedin'), get(data, 'contact.linkedin'));

    $('page').hidden = false;
    setUpPage();
    if (get(data, 'map.dots')) {
      $('map').setAttribute('aria-label', get(data, 'map.description'));
      window.accountMap.start($('map'), data.map);
    } else {
      $('map-figure').hidden = true;
    }
    if (location.hash.length > 1) {
      var target = $(location.hash.slice(1));
      if (target) target.scrollIntoView();
    }
  }

  function setIcon(initials) {
    if (!initials) return;
    var c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = c.height = 64;
    x.fillStyle = '#4c1527'; x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#e3c595'; x.font = '34px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(initials, 32, 35, 58);
    document.querySelector('link[rel="icon"]').href = c.toDataURL();
  }

  /* ---------- Menu, theme, copy ---------- */
  function setUpPage() {
    var header = document.querySelector('.site-header');
    var toTop = $('to-top'), ring = $('ring'), menu = $('menu'), menuBtn = $('menu-toggle');
    var menuLinks = Array.prototype.filter.call(menu.querySelectorAll('a'), function (a) { return !a.hidden; });
    var sections = Array.prototype.filter.call(document.querySelectorAll('main > section'), function (s) { return !s.hidden; });

    function onScroll() {
      var y = window.scrollY, max = root.scrollHeight - window.innerHeight;
      header.classList.toggle('scrolled', y > 8);
      toTop.classList.toggle('show', y > window.innerHeight * 0.6);
      ring.style.strokeDashoffset = 1 - (max > 0 ? Math.min(1, y / max) : 0);
      // Underline the menu link of the section being read.
      var current = sections[0];
      sections.forEach(function (s) { if (s.getBoundingClientRect().top < window.innerHeight * 0.4) current = s; });
      if (max > 0 && y >= max - 2) current = sections[sections.length - 1];
      menuLinks.forEach(function (a) {
        if (a.getAttribute('href') === '#' + current.id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    toTop.addEventListener('click', function () {
      window.scrollTo(0, 0);
      document.querySelector('.brand').focus({ preventScroll: true });
    });
    function setMenu(open) {
      menu.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
    }
    menuBtn.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
    });

    var themeBtn = $('theme-toggle');
    function syncTheme() {
      themeBtn.setAttribute('aria-label', 'Switch to ' + (root.dataset.theme === 'dark' ? 'light' : 'dark') + ' theme');
      document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
    }
    themeBtn.addEventListener('click', function () {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
      syncTheme();
      window.accountMap.redraw();
    });
    syncTheme();

    var copyBtn = $('copy-email'), status = $('copy-status'), email = $('email');
    copyBtn.addEventListener('click', function () {
      function show(label, message) {
        copyBtn.textContent = label;
        status.textContent = message;
        setTimeout(function () { copyBtn.textContent = 'Copy email'; status.textContent = ''; }, 2500);
      }
      function selectInstead() {
        window.getSelection().selectAllChildren(email);
        show('Press Ctrl+C', 'Email address selected. Press Ctrl+C to copy it.');
      }
      if (!navigator.clipboard) { selectInstead(); return; }
      navigator.clipboard.writeText(email.textContent).then(function () { show('Copied', 'Email address copied'); }, selectInstead);
    });
  }
})();
