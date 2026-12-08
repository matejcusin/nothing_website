/* =========================================================
   NOTHING – script.js
========================================================= */
(function () {
    'use strict';

    const $ = (s, el = document) => el.querySelector(s);
    const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const store = {
        get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
        set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
        del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
    };

    /* ---------- 1. GLYPH SCROLL INDIKATOR, PROGRESS, HEADER, TO-TOP ---------- */
    const scrollBar = $('#glyph-scroll-bar');
    const glyphHud = $('.glyph-hud');
    const glyphBtn = $('#glyph-toggle');
    const topProgress = $('#top-progress');
    const header = $('header');
    const toTop = $('#to-top');

    function onScroll() {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
        if (scrollBar) scrollBar.style.height = progress + '%';
        if (topProgress) topProgress.style.width = progress + '%';
        if (header) header.classList.toggle('scrolled', scrollTop > 20);
        if (toTop) toTop.classList.toggle('show', scrollTop > 700);
        // Glyph indikator zasveti, dokler se pomikaš
        if (glyphHud) {
            glyphHud.classList.add('glyph-scrolling');
            clearTimeout(onScroll._t);
            onScroll._t = setTimeout(() => glyphHud.classList.remove('glyph-scrolling'), 220);
        }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    function triggerGlyphFlash() {
        if (!glyphHud) return;
        glyphHud.classList.add('glyph-flash');
        setTimeout(() => glyphHud.classList.remove('glyph-flash'), 450);
    }
    if (glyphBtn) glyphBtn.addEventListener('click', triggerGlyphFlash);

    $$('a, .phone-card, .feature').forEach(el => {
        el.addEventListener('mouseenter', () => {
            if (!glyphHud) return;
            glyphHud.classList.add('glyph-pulse');
            setTimeout(() => glyphHud.classList.remove('glyph-pulse'), 200);
        });
    });

    if (toTop) toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

    /* ---------- 2. MOBILNI MENI + AKTIVNA POVEZAVA ---------- */
    const menuBtn = $('#menu-toggle');
    const navLinks = $('#nav-links');
    const backdrop = $('#nav-backdrop');

    function setMenu(open) {
        if (!menuBtn || !navLinks) return;
        navLinks.classList.toggle('open', open);
        if (backdrop) backdrop.classList.toggle('show', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? 'Zapri meni' : 'Odpri meni');
        document.body.style.overflow = open ? 'hidden' : '';
    }
    if (menuBtn) menuBtn.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
    if (backdrop) backdrop.addEventListener('click', () => setMenu(false));
    $$('.nav-links a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    window.addEventListener('resize', () => { if (window.innerWidth > 1280) setMenu(false); });

    const sections = $$('main section[id]');
    const linkMap = new Map($$('.nav-links a').map(a => [a.getAttribute('href').slice(1), a]));
    if ('IntersectionObserver' in window) {
        const spy = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (e.isIntersecting) {
                    linkMap.forEach(a => a.classList.remove('active'));
                    const link = linkMap.get(e.target.id);
                    if (link) link.classList.add('active');
                }
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        sections.forEach(s => spy.observe(s));
    }

    /* ---------- 3. REVEAL ANIMACIJE ---------- */
    const revealEls = $$('.reveal');
    revealEls.forEach((el, i) => {
        // rahlo zamikanje sosednjih elementov v istih mrežah
        const sibs = el.parentElement ? Array.from(el.parentElement.children).filter(c => c.classList.contains('reveal')) : [];
        el.style.setProperty('--d', (Math.min(sibs.indexOf(el), 5) * 0.08) + 's');
    });
    function done(el) {
        // po animaciji odstranimo razred, da hover transform spet deluje
        setTimeout(() => { el.classList.remove('reveal', 'in'); el.style.removeProperty('--d'); }, 1200);
    }
    if ('IntersectionObserver' in window && !reduceMotion) {
        const io = new IntersectionObserver((entries, obs) => {
            entries.forEach(e => {
                if (e.isIntersecting) { e.target.classList.add('in'); done(e.target); obs.unobserve(e.target); }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        revealEls.forEach(el => io.observe(el));
    } else {
        revealEls.forEach(el => el.classList.add('in'));
    }

    /* ---------- 4. COUNT-UP ŠTEVILKE ---------- */
    $$('[data-count]').forEach(el => {
        const target = parseInt(el.dataset.count, 10);
        if (reduceMotion) { el.textContent = target; return; }
        const start = performance.now();
        const dur = 1400;
        (function tick(now) {
            const t = Math.min((now - start) / dur, 1);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = Math.round(target * eased);
            if (t < 1) requestAnimationFrame(tick);
        })(start);
    });

    /* ---------- 5. DOT-MATRIX CANVAS V HERO ---------- */
    const canvas = $('#matrix-canvas');
    const hero = $('.hero');
    if (canvas && hero) {
        const ctx = canvas.getContext('2d');
        const mouse = { x: -1000, y: -1000 };
        let heroVisible = true;
        let t0 = 0;

        function resizeCanvas() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = hero.offsetWidth * dpr;
            canvas.height = hero.offsetHeight * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        hero.addEventListener('mousemove', e => {
            const r = hero.getBoundingClientRect();
            mouse.x = e.clientX - r.left;
            mouse.y = e.clientY - r.top;
        });
        hero.addEventListener('mouseleave', () => { mouse.x = -1000; mouse.y = -1000; });
        hero.addEventListener('touchmove', e => {
            const r = hero.getBoundingClientRect();
            mouse.x = e.touches[0].clientX - r.left;
            mouse.y = e.touches[0].clientY - r.top;
        }, { passive: true });

        if ('IntersectionObserver' in window) {
            new IntersectionObserver(en => { heroVisible = en[0].isIntersecting; if (heroVisible) requestAnimationFrame(draw); })
                .observe(hero);
        }

        function draw(ts) {
            if (!heroVisible) return;
            const w = hero.offsetWidth, h = hero.offsetHeight;
            ctx.clearRect(0, 0, w, h);
            const spacing = 24, maxDist = 140;
            const time = (ts || 0) / 1000;

            for (let x = spacing / 2; x < w; x += spacing) {
                for (let y = spacing / 2; y < h; y += spacing) {
                    const dx = mouse.x - x, dy = mouse.y - y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    ctx.beginPath();
                    if (dist < maxDist) {
                        const k = 1 - dist / maxDist;
                        ctx.arc(x, y, 1.2 + k * 2.5, 0, Math.PI * 2);
                        ctx.fillStyle = dist < 45
                            ? `rgba(230, 57, 57, ${0.4 + k * 0.6})`
                            : `rgba(255, 255, 255, ${0.15 + k * 0.85})`;
                    } else {
                        // počasen "dihajoč" val čez mrežo, ko miška ni v bližini
                        const wave = reduceMotion ? 0 : Math.sin(time * 0.9 + x * 0.012 + y * 0.01) * 0.5 + 0.5;
                        ctx.arc(x, y, 1.1 + wave * 0.35, 0, Math.PI * 2);
                        const g = 38 + Math.round(wave * 22);
                        ctx.fillStyle = `rgb(${g},${g},${g})`;
                    }
                    ctx.fill();
                }
            }
            requestAnimationFrame(draw);
        }
        requestAnimationFrame(draw);
    }

    /* ---------- 6. NOTHING OS DEMO ---------- */
    const osControls = $$('.os-control');
    const osHome = $('#os-home');
    const osLock = $('#os-lock');
    const unlockBtn = $('#os-unlock-btn');
    const btToggle = $('#os-bt-toggle');
    const musicToggle = $('#os-music-toggle');
    const musicIcon = $('#os-music-icon');

    function switchOsScreen(screen) {
        osControls.forEach(c => c.classList.toggle('active', c.dataset.screen === screen));
        if (!osHome || !osLock) return;
        osHome.classList.toggle('active', screen === 'home');
        osLock.classList.toggle('active', screen !== 'home');
    }
    osControls.forEach(b => b.addEventListener('click', () => switchOsScreen(b.dataset.screen)));
    if (unlockBtn) unlockBtn.addEventListener('click', () => switchOsScreen('home'));

    if (btToggle) {
        btToggle.addEventListener('click', () => {
            btToggle.classList.toggle('active');
            const status = btToggle.querySelector('small');
            status.textContent = btToggle.classList.contains('active') ? 'Povezano · 85%' : 'Izklopljeno';
        });
    }
    if (musicToggle && musicIcon) {
        musicToggle.addEventListener('click', () => {
            const playing = musicToggle.classList.toggle('playing');
            musicIcon.textContent = playing ? '❚❚' : '▶';
        });
    }

    // Prava ura na zaklenjenem / domačem zaslonu
    const days = ['NED', 'PON', 'TOR', 'SRE', 'ČET', 'PET', 'SOB'];
    const months = ['JAN.', 'FEB.', 'MAR.', 'APR.', 'MAJ', 'JUN.', 'JUL.', 'AVG.', 'SEP.', 'OKT.', 'NOV.', 'DEC.'];
    function updateClock() {
        const d = new Date();
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        const clock = $('.os-clock');
        const date = $('.os-date');
        const homeTime = $('#os-home .os-status > span');
        if (clock) clock.textContent = hh + ':' + mm;
        if (date) date.textContent = `${days[d.getDay()]}, ${d.getDate()}. ${months[d.getMonth()]}`;
        if (homeTime) homeTime.textContent = hh + ':' + mm;
        const hourHand = $('.hour-hand');
        const minHand = $('.minute-hand');
        if (hourHand) hourHand.style.transform = `translateX(-50%) rotate(${(d.getHours() % 12) * 30 + d.getMinutes() * 0.5}deg)`;
        if (minHand) minHand.style.transform = `translateX(-50%) rotate(${d.getMinutes() * 6}deg)`;
    }
    updateClock();
    setInterval(updateClock, 15000);

    /* ---------- 7. PRIMERJALNIK + FINDER ---------- */
    const PHONES = [
        { id: 'p2',   name: 'Phone (2)',      year: 2023, size: 6.7,  hz: 120, panel: 'OLED',   chip: 'Snapdragon 8+ Gen 1',  cam: '50 + 50 MP',            mah: 4700, w: 45, price: 649, cur: '€' },
        { id: 'p2a',  name: 'Phone (2a)',     year: 2024, size: 6.7,  hz: 120, panel: 'AMOLED', chip: 'Dimensity 7200 Pro',   cam: '50 + 50 MP (spredaj 32 MP)', mah: 5000, w: 45, price: 329, cur: '€' },
        { id: 'p2ap', name: 'Phone (2a) Plus',year: 2024, size: 6.7,  hz: 120, panel: 'AMOLED', chip: 'Dimensity 7350 Pro',   cam: '50 + 50 MP (spredaj 50 MP)', mah: 5000, w: 50, price: 399, cur: '$' },
        { id: 'p3',   name: 'Phone (3)',      year: 2025, size: 6.67, hz: 120, panel: 'AMOLED', chip: 'Snapdragon 8s Gen 4',  cam: '4 × 50 MP',             mah: 5150, w: null, price: 799, cur: '€' },
        { id: 'p3a',  name: 'Phone (3a)',     year: 2025, size: 6.77, hz: 120, panel: 'AMOLED', chip: 'Snapdragon 7s Gen 3',  cam: '50 + 50 + 8 MP',        mah: 5000, w: null, price: 329, cur: '€' },
        { id: 'p3ap', name: 'Phone (3a) Pro', year: 2025, size: 6.77, hz: 120, panel: 'AMOLED', chip: 'Snapdragon 7s Gen 3',  cam: '50 + 50 + 8 MP',        mah: 5000, w: null, price: 459, cur: '€' },
        { id: 'p4a',  name: 'Phone (4a)',     year: 2026, size: 6.78, hz: 120, panel: 'AMOLED', chip: 'Snapdragon 7s Gen 4',  cam: '50 + 50 + 8 MP',        mah: 5080, w: 50, price: 349, cur: '€' },
        { id: 'p4ap', name: 'Phone (4a) Pro', year: 2026, size: 6.83, hz: 144, panel: 'AMOLED', chip: 'Snapdragon 7 Gen 4',   cam: '50 + 50 + 8 MP',        mah: 5080, w: 50, price: 479, cur: '€' },
        { id: 'p4b',  name: 'Phone (4b)',     year: 2026, size: 6.77, hz: 120, panel: 'AMOLED', chip: 'Snapdragon 6 Gen 4',   cam: '50 + 8 MP (spredaj 16 MP)', mah: 5200, w: 33, price: 329, cur: '€' }
    ];

    const selA = $('#cmp-a');
    const selB = $('#cmp-b');
    const cmpTable = $('#cmp-table');

    function fmtPrice(p) { return p.cur === '€' ? `${p.price} €` : `${p.price} $`; }
    function fmtNum(n) { return String(n).replace('.', ','); }

    function renderCompare() {
        if (!selA || !selB || !cmpTable) return;
        const a = PHONES.find(p => p.id === selA.value);
        const b = PHONES.find(p => p.id === selB.value);
        if (!a || !b) return;

        const sameCur = a.cur === b.cur;
        const better = (va, vb, higher = true) => {
            if (va == null || vb == null || va === vb) return [false, false];
            return higher ? [va > vb, vb > va] : [va < vb, vb < va];
        };

        const rows = [
            ['Leto', a.year, b.year, [false, false]],
            ['Zaslon', a.panel, b.panel, [false, false]],
            ['Velikost', fmtNum(a.size) + '"', fmtNum(b.size) + '"', better(a.size, b.size)],
            ['Osveževanje', a.hz + ' Hz', b.hz + ' Hz', better(a.hz, b.hz)],
            ['Procesor', a.chip, b.chip, [false, false]],
            ['Kamere', a.cam, b.cam, [false, false]],
            ['Baterija', a.mah + ' mAh', b.mah + ' mAh', better(a.mah, b.mah)],
            ['Polnjenje', a.w ? a.w + ' W' : '–', b.w ? b.w + ' W' : '–', better(a.w, b.w)],
            ['Začetna cena', fmtPrice(a), fmtPrice(b), sameCur ? better(a.price, b.price, false) : [false, false]]
        ];

        cmpTable.innerHTML = '';
        const thead = document.createElement('thead');
        const hr = document.createElement('tr');
        ['LASTNOST', a.name.toUpperCase(), b.name.toUpperCase()].forEach(t => {
            const th = document.createElement('th'); th.textContent = t; hr.appendChild(th);
        });
        thead.appendChild(hr);
        const tbody = document.createElement('tbody');
        rows.forEach(([label, va, vb, [wa, wb]]) => {
            const tr = document.createElement('tr');
            const td0 = document.createElement('td'); td0.textContent = label;
            const td1 = document.createElement('td'); td1.textContent = va; if (wa) td1.className = 'win';
            const td2 = document.createElement('td'); td2.textContent = vb; if (wb) td2.className = 'win';
            tr.append(td0, td1, td2); tbody.appendChild(tr);
        });
        cmpTable.append(thead, tbody);
    }

    if (selA && selB) {
        PHONES.forEach(p => {
            selA.add(new Option(p.name, p.id));
            selB.add(new Option(p.name, p.id));
        });
        selA.value = 'p3a';
        selB.value = 'p4a';
        selA.addEventListener('change', renderCompare);
        selB.addEventListener('change', renderCompare);
        renderCompare();
    }

    const findBtn = $('#find-btn');
    const findResult = $('#find-result');
    if (findBtn && findResult) {
        findBtn.addEventListener('click', () => {
            const budget = $('#find-budget').value;
            const pref = $('#find-pref').value;
            // vsi cenovno primerljivi modeli (v €); $ model preračunamo grobo kot ≈ 1:1 – zato ga izpustimo
            let pool = PHONES.filter(p => p.cur === '€');
            const ranges = { low: [0, 350], mid: [350, 600], high: [600, 9999] };
            let [lo, hi] = ranges[budget];
            let list = pool.filter(p => p.price >= lo && p.price <= hi);
            if (budget === 'low') list = pool.filter(p => p.price <= 350);
            if (!list.length) list = pool;

            const score = {
                value:   p => (p.mah / 100 + p.hz / 10 + p.year - 2020) / p.price,
                camera:  p => (p.id === 'p3' ? 5 : p.id === 'p3ap' || p.id === 'p4ap' ? 4.5 : p.id === 'p4a' || p.id === 'p3a' ? 4 : 3) + p.year / 5000,
                battery: p => p.mah + (p.w || 0),
                display: p => p.hz * 10 + p.size * 10
            }[pref];
            const best = list.slice().sort((x, y) => score(y) - score(x))[0];

            const why = {
                value: 'najboljše razmerje med ceno in specifikacijami v tvojem proračunu',
                camera: 'najbolj vsestranski sistem kamer v tvojem proračunu',
                battery: 'največja baterija in hitro polnjenje v tvojem proračunu',
                display: 'najhitrejši in največji zaslon v tvojem proračunu'
            }[pref];

            findResult.innerHTML = '';
            const s = document.createElement('strong'); s.textContent = best.name + ' · ' + fmtPrice(best);
            const sp = document.createElement('span'); sp.textContent = 'Predlog: ' + why + '.';
            findResult.append(s, sp);
            findResult.classList.add('show');
            selA.value = best.id; renderCompare();
        });
    }

    /* ---------- 8. KONTAKTNI OBRAZEC ---------- */
    const form = $('#contact-form');
    if (form) {
        const status = $('#form-status');
        const setInvalid = (input, bad) => input.closest('.form-field').classList.toggle('invalid', bad);
        const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

        form.addEventListener('submit', e => {
            e.preventDefault();
            const name = $('#c-name'), email = $('#c-email'), msg = $('#c-msg'), consent = $('#c-consent');
            const bad = [
                !name.value.trim(),
                !emailOk(email.value.trim()),
                msg.value.trim().length < 10
            ];
            setInvalid(name, bad[0]); setInvalid(email, bad[1]); setInvalid(msg, bad[2]);
            const noConsent = !consent.checked;
            $('#consent-error').style.display = noConsent ? 'block' : 'none';
            if (bad.some(Boolean) || noConsent) {
                const first = form.querySelector('.invalid input, .invalid textarea');
                if (first) first.focus();
                return;
            }
            // Brez zaledja: pripravimo mailto, da sporočilo dejansko pride do prejemnika
            const subject = encodeURIComponent('[Nothing Concept] ' + $('#c-topic').value);
            const body = encodeURIComponent(`Ime: ${name.value}\nE-pošta: ${email.value}\n\n${msg.value}`);
            status.className = 'form-status ok';
            status.textContent = 'Hvala, ' + name.value.trim() + '! Odpira se tvoj e-poštni odjemalec za pošiljanje sporočila.';
            window.location.href = `mailto:matej.cusin12@gmail.com?subject=${subject}&body=${body}`;
            form.reset();
        });
        form.addEventListener('input', e => {
            const f = e.target.closest('.form-field');
            if (f) f.classList.remove('invalid');
        });
    }

    /* ---------- 9. NOVIČNIK ---------- */
    const nlForm = $('#newsletter-form');
    if (nlForm) {
        const nlMsg = $('#nl-msg');
        nlForm.addEventListener('submit', e => {
            e.preventDefault();
            const v = $('#nl-email').value.trim();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
                nlMsg.className = 'newsletter-msg err';
                nlMsg.textContent = 'Vnesi veljaven e-poštni naslov.';
                return;
            }
            store.set('nothing_newsletter', '1');
            nlMsg.className = 'newsletter-msg';
            nlMsg.textContent = 'Prijava zabeležena (demo). Hvala! ●';
            nlForm.reset();
            triggerGlyphFlash();
        });
    }

    /* ---------- 10. MODALI ---------- */
    let lastFocus = null;
    function openModal(name) {
        const m = $('#modal-' + name);
        if (!m) return;
        lastFocus = document.activeElement;
        m.classList.add('open');
        document.body.style.overflow = 'hidden';
        const c = $('.modal-close', m); if (c) c.focus();
    }
    function closeModals() {
        $$('.modal.open').forEach(m => m.classList.remove('open'));
        document.body.style.overflow = '';
        if (lastFocus) lastFocus.focus();
    }
    document.addEventListener('click', e => {
        const t = e.target.closest('[data-modal]');
        if (t) { e.preventDefault(); openModal(t.dataset.modal); return; }
        if (e.target.classList.contains('modal') || e.target.closest('.modal-close')) closeModals();
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') { closeModals(); setMenu(false); }
    });

    /* ---------- 11. PIŠKOTKI ---------- */
    const banner = $('#cookie-banner');
    if (banner) {
        const choice = store.get('nothing_cookie');
        if (!choice) setTimeout(() => banner.classList.add('show'), 1500);
        const save = v => { store.set('nothing_cookie', v); banner.classList.remove('show'); };
        $('#cookie-accept').addEventListener('click', () => save('all'));
        $('#cookie-decline').addEventListener('click', () => save('necessary'));
        const reopen = $('#cookie-settings');
        if (reopen) reopen.addEventListener('click', () => { store.del('nothing_cookie'); banner.classList.add('show'); });
    }

    /* ---------- 12. SERIJE: samo ena odprta naenkrat v istem seznamu ---------- */
    $$('.series-accordion-list').forEach(list => {
        const boxes = $$('details.series-box', list);
        boxes.forEach(b => b.addEventListener('toggle', () => {
            if (b.open) boxes.forEach(o => { if (o !== b) o.open = false; });
        }));
    });
    // odpri serijo, če povezava vodi nanjo
    const firstPhones = $('#phones details.series-box');
    if (firstPhones) firstPhones.open = true;

	/* ---------- 13. DOSTOPNOST ---------- */
	function initAccessibility() {
		const toggleBtn = document.getElementById('accessibility-toggle');
		if (!toggleBtn || document.getElementById('accessibility-panel')) return;

		const KEY = 'nothing_a11y';
		const ZOOMS = [1, 1.15, 1.3];
		const CLASSES = {
			contrast: 'a11y-high-contrast',
			font: 'a11y-readable-font',
			links: 'a11y-underline-links',
			motion: 'a11y-reduce-motion'
		};
		const root = document.documentElement;

		// shranjene nastavitve (ali sistemska izbira "manj gibanja")
		let saved = null;
		try { saved = JSON.parse(store.get(KEY)); } catch (e) { saved = null; }
		const state = { text: 0, contrast: false, font: false, links: false, motion: false };
		if (saved && typeof saved === 'object') {
			state.text = Math.max(0, Math.min(ZOOMS.length - 1, parseInt(saved.text, 10) || 0));
			Object.keys(CLASSES).forEach(k => { state[k] = saved[k] === true; });
		} else if (reduceMotion) {
			state.motion = true;
		}

		const panel = document.createElement('div');
		panel.id = 'accessibility-panel';
		panel.className = 'accessibility-panel';
		panel.setAttribute('role', 'region');
		panel.setAttribute('aria-label', 'Nastavitve dostopnosti');
		panel.innerHTML = `
			<p class="a11y-title">NASTAVITVE DOSTOPNOSTI</p>
			<div class="a11y-row" role="group" aria-label="Velikost pisave">
				<span>Velikost pisave</span>
				<div class="a11y-size-controls">
					<button type="button" id="a11y-text-minus" aria-label="Manjša pisava">A−</button>
					<output id="a11y-text-value" aria-live="polite">100%</output>
					<button type="button" id="a11y-text-plus" aria-label="Večja pisava">A+</button>
				</div>
			</div>
			<button type="button" class="a11y-toggle" data-key="contrast" aria-pressed="false">
				<span>Visok kontrast</span><strong data-state>IZKLOPLJENO</strong>
			</button>
			<button type="button" class="a11y-toggle" data-key="font" aria-pressed="false">
				<span>Berljiva pisava</span><strong data-state>IZKLOPLJENO</strong>
			</button>
			<button type="button" class="a11y-toggle" data-key="links" aria-pressed="false">
				<span>Podčrtane povezave</span><strong data-state>IZKLOPLJENO</strong>
			</button>
			<button type="button" class="a11y-toggle" data-key="motion" aria-pressed="false">
				<span>Manj animacij</span><strong data-state>IZKLOPLJENO</strong>
			</button>
			<button type="button" id="a11y-reset-btn">
				<span>Ponastavi vse</span><strong>↺</strong>
			</button>
		`;
		document.body.appendChild(panel);

		const minus = panel.querySelector('#a11y-text-minus');
		const plus = panel.querySelector('#a11y-text-plus');
		const valueEl = panel.querySelector('#a11y-text-value');
		const resetBtn = panel.querySelector('#a11y-reset-btn');

		function persist() { store.set(KEY, JSON.stringify(state)); }

		function apply() {
			root.style.setProperty('--a11y-zoom', String(ZOOMS[state.text]));
			root.classList.toggle('a11y-text-zoom', state.text > 0);
			Object.keys(CLASSES).forEach(k => root.classList.toggle(CLASSES[k], state[k]));

			panel.querySelectorAll('.a11y-toggle').forEach(btn => {
				const on = state[btn.dataset.key];
				btn.setAttribute('aria-pressed', String(on));
				btn.querySelector('[data-state]').textContent = on ? 'VKLOPLJENO' : 'IZKLOPLJENO';
			});
			valueEl.textContent = Math.round(ZOOMS[state.text] * 100) + '%';
			minus.disabled = state.text === 0;
			plus.disabled = state.text === ZOOMS.length - 1;

			const anyOn = state.text > 0 || Object.keys(CLASSES).some(k => state[k]);
			toggleBtn.classList.toggle('a11y-active', anyOn);
		}

		function setOpen(open, returnFocus) {
			panel.classList.toggle('is-open', open);
			toggleBtn.setAttribute('aria-expanded', String(open));
			if (open) {
				const first = panel.querySelector('button:not(:disabled)');
				if (first) first.focus();
			} else if (returnFocus) {
				toggleBtn.focus();
			}
		}

		toggleBtn.addEventListener('click', () => setOpen(!panel.classList.contains('is-open'), false));

		minus.addEventListener('click', () => {
			if (state.text > 0) state.text--;
			apply(); persist();
			if (minus.disabled) plus.focus();
		});
		plus.addEventListener('click', () => {
			if (state.text < ZOOMS.length - 1) state.text++;
			apply(); persist();
			if (plus.disabled) minus.focus();
		});

		panel.querySelectorAll('.a11y-toggle').forEach(btn => {
			btn.addEventListener('click', () => {
				const k = btn.dataset.key;
				state[k] = !state[k];
				apply(); persist();
			});
		});

		resetBtn.addEventListener('click', () => {
			state.text = 0;
			Object.keys(CLASSES).forEach(k => { state[k] = false; });
			apply();
			store.del(KEY);
		});

		document.addEventListener('click', e => {
			if (panel.classList.contains('is-open') && !panel.contains(e.target) && !toggleBtn.contains(e.target)) {
				setOpen(false, false);
			}
		});
		document.addEventListener('keydown', e => {
			if (e.key === 'Escape' && panel.classList.contains('is-open')) setOpen(false, true);
		});

		apply();
	}
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', initAccessibility);
	} else {
		initAccessibility();
	}

})();
