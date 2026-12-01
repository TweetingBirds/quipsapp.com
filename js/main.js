/**
 * Quips Marketing Website
 * Main JavaScript - Theme toggle, smooth scroll, animations
 */

(function() {
    'use strict';

    // ===== Theme Management =====
    const THEME_KEY = 'quips-theme';
    const DARK_CLASS = 'dark-theme';
    const LIGHT_CLASS = 'light-theme';

    // Get system preference
    function getSystemTheme() {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    // Get stored theme or null if not set (localStorage can throw when
    // storage is blocked, e.g. some private-browsing modes)
    function getStoredTheme() {
        try {
            return localStorage.getItem(THEME_KEY);
        } catch (e) {
            return null;
        }
    }

    // Apply theme to document
    function applyTheme(theme) {
        const body = document.body;
        if (theme === 'dark') {
            body.classList.remove(LIGHT_CLASS);
            body.classList.add(DARK_CLASS);
        } else {
            body.classList.remove(DARK_CLASS);
            body.classList.add(LIGHT_CLASS);
        }
    }

    // Get current active theme
    function getCurrentTheme() {
        return document.body.classList.contains(DARK_CLASS) ? 'dark' : 'light';
    }

    // Initialize theme on page load
    function initTheme() {
        const storedTheme = getStoredTheme();
        // Use stored preference if exists, otherwise use system preference
        const theme = storedTheme || getSystemTheme();
        applyTheme(theme);
    }

    // Apply a specific theme and remember the preference
    function setTheme(theme) {
        applyTheme(theme);
        try {
            localStorage.setItem(THEME_KEY, theme);
        } catch (e) { /* storage blocked — theme still applies this page */ }
    }

    // Toggle theme and save preference
    function toggleTheme() {
        const currentTheme = getCurrentTheme();
        setTheme(currentTheme === 'dark' ? 'light' : 'dark');
    }

    // Listen for system theme changes (only applies if user hasn't set manual preference)
    function watchSystemTheme() {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        mediaQuery.addEventListener('change', (e) => {
            // Only auto-switch if user hasn't set a manual preference
            if (!getStoredTheme()) {
                applyTheme(e.matches ? 'dark' : 'light');
            }
        });
    }

    // ===== Smooth Scroll =====
    function initSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function(e) {
                const href = this.getAttribute('href');
                if (href === '#') return; // Skip placeholder links

                const target = document.querySelector(href);
                if (target) {
                    e.preventDefault();
                    const headerOffset = 80;
                    const elementPosition = target.getBoundingClientRect().top;
                    const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

                    window.scrollTo({
                        top: offsetPosition,
                        behavior: 'smooth'
                    });
                }
            });
        });
    }

    // ===== Scroll Animations =====
    function initScrollAnimations() {
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('fade-in-up');
                    observer.unobserve(entry.target);
                }
            });
        }, observerOptions);

        // Observe feature cards
        document.querySelectorAll('.feature-card').forEach((card, index) => {
            card.style.opacity = '0';
            card.style.animationDelay = `${index * 0.1}s`;
            observer.observe(card);
        });

        // Observe screenshot wrappers
        document.querySelectorAll('.screenshot-wrapper').forEach((wrapper, index) => {
            wrapper.style.opacity = '0';
            wrapper.style.animationDelay = `${index * 0.15}s`;
            observer.observe(wrapper);
        });
    }

    // ===== Screenshot Gallery (manifest-driven) =====
    // Builds the "See it in action" gallery from images/screenshots.json so
    // adding/removing a screen is a data change, not an HTML edit. Each entry
    // renders a light + dark image pair (toggled by the active theme via CSS),
    // and entries are grouped into one tab per platform (iPhone / iPad / Mac).
    async function initScreenshotGallery() {
        const container = document.getElementById('screenshots-gallery');
        if (!container) return;

        const manifestUrl = container.dataset.manifest || 'images/screenshots.json';

        let manifest;
        try {
            const response = await fetch(manifestUrl);
            manifest = await response.json();
        } catch (error) {
            console.error('Error loading screenshots manifest:', error);
            return; // Leave the <noscript> fallback in place.
        }

        const screens = (manifest && manifest.gallery) || [];
        if (!screens.length) return;

        // Platform order comes from the manifest, not from the order screens
        // happen to appear in — the tabs should read iPhone, iPad, Mac even if
        // a screen is appended out of order. A manifest with no "platforms"
        // (the pre-2.0 shape) is a single unlabelled iPhone group, which
        // renders exactly as the gallery did before tabs existed.
        const platforms = (manifest.platforms || []).filter(
            platform => screens.some(screen => platformOf(screen) === platform.id)
        );
        const groups = platforms.length
            ? platforms.map(platform => ({ ...platform, screens: screens.filter(s => platformOf(s) === platform.id) }))
            : [{ id: 'iphone', label: '', screens }];

        // Clear the no-JS fallback now that we can render the real gallery.
        container.innerHTML = '';

        // Reveal-on-scroll for the wrappers we create (mirrors initScrollAnimations).
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('fade-in-up');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

        const tablist = document.createElement('div');
        tablist.className = 'screenshots-tabs';
        tablist.setAttribute('role', 'tablist');
        tablist.setAttribute('aria-label', 'Screenshot platform');

        const tabs = [];
        const panels = [];

        groups.forEach((group, groupIndex) => {
            const panel = document.createElement('div');
            panel.className = 'screenshots-row';
            panel.id = `screenshots-panel-${group.id}`;
            panel.setAttribute('role', 'tabpanel');
            panel.setAttribute('aria-label', group.label || 'Screenshots');
            panel.hidden = groupIndex !== 0;

            group.screens.forEach((screen, index) => {
                const wrapper = document.createElement('div');
                wrapper.className = 'screenshot-wrapper';
                wrapper.style.opacity = '0';
                wrapper.style.animationDelay = `${index * 0.15}s`;

                const lightImg = makeGalleryImage(screen, 'light', group);
                const darkImg = makeGalleryImage(screen, 'dark', group);

                // If a screenshot hasn't been generated yet, hide the whole slot
                // so the live site never shows a broken-image icon — and if that
                // empties a platform, drop its tab too rather than offering one
                // that opens onto nothing.
                const onError = () => {
                    wrapper.remove();
                    if (!panel.querySelector('.screenshot-wrapper')) removeGroup(group.id);
                };
                lightImg.addEventListener('error', onError);
                darkImg.addEventListener('error', onError);

                const label = document.createElement('span');
                label.className = 'screenshot-label';
                label.textContent = screen.label || '';

                wrapper.append(lightImg, darkImg, label);
                panel.appendChild(wrapper);
                observer.observe(wrapper);
            });

            panels.push(panel);

            if (!group.label) return;   // single unlabelled group: no tab to draw

            const tab = document.createElement('button');
            tab.type = 'button';
            tab.className = 'screenshots-tab';
            tab.textContent = group.label;
            tab.id = `screenshots-tab-${group.id}`;
            tab.dataset.platform = group.id;
            tab.setAttribute('role', 'tab');
            tab.setAttribute('aria-controls', panel.id);
            tab.setAttribute('aria-selected', String(groupIndex === 0));
            // Roving tabindex: only the selected tab is in the tab order, and
            // the arrow keys move between them (the ARIA tabs pattern).
            tab.tabIndex = groupIndex === 0 ? 0 : -1;
            tab.addEventListener('click', () => selectTab(group.id));
            tab.addEventListener('keydown', onTabKeydown);
            panel.setAttribute('aria-labelledby', tab.id);
            tabs.push(tab);
            tablist.appendChild(tab);
        });

        function selectTab(platformId, { focus = false } = {}) {
            tabs.forEach(tab => {
                const selected = tab.dataset.platform === platformId;
                tab.setAttribute('aria-selected', String(selected));
                tab.tabIndex = selected ? 0 : -1;
                if (selected && focus) tab.focus();
            });
            panels.forEach(panel => {
                panel.hidden = panel.id !== `screenshots-panel-${platformId}`;
                // A hidden panel keeps whatever the reader scrolled it to; the
                // row is centered when it fits, so reset it to the start rather
                // than reopening mid-row.
                if (!panel.hidden) panel.scrollLeft = 0;
            });
        }

        function onTabKeydown(event) {
            const visible = tabs.filter(tab => !tab.hidden);
            const step = { ArrowRight: 1, ArrowLeft: -1, Home: -Infinity, End: Infinity }[event.key];
            if (step === undefined) return;
            event.preventDefault();
            const current = visible.indexOf(event.currentTarget);
            let next;
            if (step === -Infinity) next = 0;
            else if (step === Infinity) next = visible.length - 1;
            else next = (current + step + visible.length) % visible.length;
            selectTab(visible[next].dataset.platform, { focus: true });
        }

        function removeGroup(platformId) {
            const tab = tabs.find(t => t.dataset.platform === platformId);
            const panel = panels.find(p => p.id === `screenshots-panel-${platformId}`);
            if (panel) panel.remove();
            if (!tab) return;
            const wasSelected = tab.getAttribute('aria-selected') === 'true';
            tab.hidden = true;
            const remaining = tabs.filter(t => !t.hidden);
            // One platform left is not a choice; drop the tab strip entirely.
            if (remaining.length <= 1) tablist.hidden = true;
            if (wasSelected && remaining.length) selectTab(remaining[0].dataset.platform);
        }

        if (tabs.length > 1) container.appendChild(tablist);
        panels.forEach(panel => container.appendChild(panel));
    }

    // Entries predating the multi-platform manifest carry no "platform"; they
    // were all iPhone, so that is what an absent field means.
    function platformOf(screen) {
        return screen.platform || 'iphone';
    }

    function makeGalleryImage(screen, mode, group) {
        const img = document.createElement('img');
        img.src = `images/${screen[mode]}`;
        img.alt = screen.alt || screen.label || 'Quips screenshot';
        img.loading = 'lazy';
        img.className = `gallery-screenshot screenshot-${mode} is-${group.id}`;
        // A pose that is not the platform's usual shape (the Duo's closed and
        // half-open shots) names a variant, which the stylesheet sizes separately.
        if (screen.variant) img.classList.add(`is-${group.id}-${screen.variant}`);
        // Framed shots carry their own bezel and shadow in the PNG; unframed
        // ones (iPad, Mac) get the rounded corner and shadow from CSS, which
        // would double up if applied to a bezel. Framing is the default —
        // every screenshot was framed before the manifest could say otherwise.
        if (group.frame === false) img.classList.add('is-unframed');
        return img;
    }

    // ===== Header Scroll Effect =====
    function initHeaderScroll() {
        const header = document.querySelector('.header');
        let lastScroll = 0;

        window.addEventListener('scroll', () => {
            const currentScroll = window.pageYOffset;

            if (currentScroll > 50) {
                header.style.boxShadow = 'var(--shadow-md)';
            } else {
                header.style.boxShadow = 'none';
            }

            lastScroll = currentScroll;
        });
    }

    // ===== Navigation Menu =====
    function initNavMenu() {
        const menuToggle = document.getElementById('menuToggle');
        const navDropdown = document.getElementById('navDropdown');

        if (!menuToggle || !navDropdown) return;

        // Toggle menu on button click
        menuToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = menuToggle.classList.contains('open');
            menuToggle.classList.toggle('open');
            navDropdown.classList.toggle('open');
            menuToggle.setAttribute('aria-expanded', !isOpen);
        });

        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!menuToggle.contains(e.target) && !navDropdown.contains(e.target)) {
                menuToggle.classList.remove('open');
                navDropdown.classList.remove('open');
                menuToggle.setAttribute('aria-expanded', 'false');
            }
        });

        // Close menu on escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && menuToggle.classList.contains('open')) {
                menuToggle.classList.remove('open');
                navDropdown.classList.remove('open');
                menuToggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    // ===== Copyright Year =====
    function updateCopyrightYear() {
        const yearSpan = document.getElementById('copyright-year');
        if (yearSpan) {
            yearSpan.textContent = new Date().getFullYear();
        }
    }

    // ===== Signup Forms (newsletter + email course) =====
    // Both kinds of form post to /api/subscribe, a Cloudflare Worker
    // (workers/signup) that checks a Turnstile token and only then passes the
    // address to MailerLite. No MailerLite script, no tracker. Double opt-in is
    // on, so every accepted signup makes MailerLite email a confirmation to
    // whatever was typed, and bots were using that to mail strangers. They
    // posted straight to MailerLite's form endpoint, whose URL used to be in
    // this file, so the page checks below never ran for them; the Worker's
    // Turnstile check is the one they cannot skip. The page checks stay as a
    // first filter, and none of them tells a bot it was caught:
    //
    //  - The <form action> is the page's own URL, so a crawler that replays the
    //    form HTML gets nothing. The endpoints live here, keyed by data-signup.
    //  - A honeypot input (`website`), moved off-screen and aria-hidden, so
    //    people and assistive tech never meet it. A bot that fills it gets the
    //    normal success screen and nothing is sent.
    //  - A minimum time between page load and submit. Same treatment. A form
    //    that arrived prefilled from the email course (see below) swaps the
    //    clock for proof of a person: a trusted tap, click or keypress inside
    //    that form. A prefilled address makes a very fast, honest tap likely,
    //    and a timer alone would drop it as a bot.
    //  - An email shape check. This one is for people: a typo gets the browser's
    //    own validation bubble instead of a confirmation email to nowhere.
    //  - Cloudflare Turnstile, in "interaction-only" mode: most people see
    //    nothing, and a puzzle appears only when Cloudflare is unsure. Its
    //    script loads the first time someone focuses or taps inside a signup
    //    form, so just visiting a page sends nothing to Turnstile. The token
    //    is minted for this form's kind (its "action") and checked by the
    //    Worker, which rejects a token from another site or form.
    const SIGNUP_ENDPOINT = '/api/subscribe';
    const SIGNUP_KINDS = ['newsletter', 'course'];
    // Public site key of the quipsapp.com Turnstile widget (not a secret).
    const TURNSTILE_SITE_KEY = '0x4AAAAAAGMq_IgbUITJK7GV';
    const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    const SIGNUP_ERROR_TEXT = "Sorry, that didn't go through. Please try again, or email nate@quipsapp.com and I'll add you by hand.";
    const SIGNUP_MIN_MS = 3000;
    const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const pageLoadedAt = Date.now();

    function isPlausibleEmail(value) {
        return value.length <= 254 && EMAIL_PATTERN.test(value);
    }

    // The email course's last message links to
    //   quote-unquote.html#email=<address>
    // so a reader can join the newsletter in two taps. The address rides in
    // the fragment, which browsers never send to a server or in a Referer.
    // It is untrusted input: read it, decode it, check it with the same test
    // the form uses, and only ever assign it to an input's .value. Whatever
    // it contains, the fragment is then removed from the address bar, so a
    // copied URL or a screenshot cannot carry the address. Nothing is sent
    // until the person taps Subscribe. Returns the address, or '' if the
    // fragment held no email key or an unusable value.
    function takeEmailFromFragment() {
        const params = location.hash.replace(/^#/, '').split('&');
        const pair = params.find(part => part.slice(0, 6).toLowerCase() === 'email=');
        if (pair === undefined) return '';

        // Drop the fragment whatever it held. Wrapped because some embedded
        // or sandboxed contexts throw on history changes.
        try {
            history.replaceState(null, '', location.pathname + location.search);
        } catch (e) { /* the address stays in the bar; nothing else depends on it */ }

        let value = '';
        try {
            // decodeURIComponent leaves '+' alone, which is right: MailerLite
            // inserts the raw address, so a '+' is part of it (name+tag@...),
            // while an encoded form arrives as %2B or %40.
            value = decodeURIComponent(pair.slice(6)).trim();
        } catch (e) {
            return ''; // malformed %-escape
        }
        return isPlausibleEmail(value) ? value : '';
    }

    // Loads the Turnstile script once, on first need. Resolves to the
    // turnstile object, or rejects if it is blocked or fails to load.
    let turnstileLoading = null;
    function loadTurnstile() {
        if (window.turnstile) return Promise.resolve(window.turnstile);
        if (!turnstileLoading) {
            turnstileLoading = new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = TURNSTILE_SCRIPT;
                script.async = true;
                script.onload = () => window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile missing'));
                script.onerror = () => {
                    turnstileLoading = null; // let a later attempt retry
                    script.remove();
                    reject(new Error('turnstile blocked'));
                };
                document.head.appendChild(script);
            });
        }
        return turnstileLoading;
    }

    // One widget per form, rendered on first need into a slot appended to the
    // form. getToken() runs the check and resolves to a fresh, single-use
    // token (Turnstile tokens are good for one verification).
    function makeTurnstile(form, kind) {
        let widgetId = null;
        let pending = null;
        const slot = document.createElement('div');
        slot.className = 'signup-turnstile';
        form.appendChild(slot);

        async function ensureWidget() {
            const turnstile = await loadTurnstile();
            if (widgetId === null) {
                widgetId = turnstile.render(slot, {
                    sitekey: TURNSTILE_SITE_KEY,
                    action: kind,
                    appearance: 'interaction-only',
                    execution: 'execute',
                    callback: token => { if (pending) { pending.resolve(token); pending = null; } },
                    'error-callback': () => { if (pending) { pending.reject(new Error('turnstile error')); pending = null; } return true; },
                    'timeout-callback': () => { if (pending) { pending.reject(new Error('turnstile timeout')); pending = null; } }
                });
            }
            return turnstile;
        }

        return {
            warm() { ensureWidget().catch(() => {}); },
            async getToken() {
                const turnstile = await ensureWidget();
                turnstile.reset(widgetId);
                return new Promise((resolve, reject) => {
                    pending = { resolve, reject };
                    turnstile.execute(widgetId);
                });
            }
        };
    }

    function initSignupForms() {
        document.querySelectorAll('form[data-signup]').forEach(form => {
            const kind = form.getAttribute('data-signup');
            if (!SIGNUP_KINDS.includes(kind)) return;
            const challenge = makeTurnstile(form, kind);
            // Load Turnstile once a person is at the form, not on page load.
            ['focusin', 'pointerdown'].forEach(type => {
                form.addEventListener(type, () => challenge.warm(), { once: true, passive: true });
            });

            const emailInput = form.querySelector('input[type="email"]');
            const nameInput = form.querySelector('input[name="fields[name]"]');
            const honeypot = form.querySelector('input[name="website"]');
            const submitBtn = form.querySelector('.newsletter-submit, .course-submit-btn');
            const loadingBtn = form.querySelector('.newsletter-loading, .course-loading-btn');

            // Only forms that opt in with data-prefill="fragment" read the
            // address from the URL (quote-unquote.html).
            let prefilled = false;
            let sawPerson = false;
            if (emailInput && form.getAttribute('data-prefill') === 'fragment') {
                const address = takeEmailFromFragment();
                if (address) {
                    emailInput.value = address; // .value only, never markup
                    prefilled = true;
                    const note = form.parentElement.querySelector('[data-prefill-note]');
                    if (note) note.hidden = false;
                    // A trusted event inside this form is a person at it:
                    // script-made events are not isTrusted.
                    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(type => {
                        form.addEventListener(type, evt => {
                            if (evt.isTrusted) sawPerson = true;
                        }, { capture: true, passive: true });
                    });
                }
            }

            // One polite live region per form for a failed signup; cleared on
            // the next try.
            const errorLine = document.createElement('p');
            errorLine.className = 'signup-error';
            errorLine.setAttribute('role', 'status');
            errorLine.hidden = true;
            form.appendChild(errorLine);

            function showError(text) {
                errorLine.textContent = text;
                errorLine.hidden = false;
            }

            function setLoading(loading) {
                if (loading) errorLine.hidden = true;
                if (!submitBtn || !loadingBtn) return;
                submitBtn.style.display = loading ? 'none' : 'inline-flex';
                loadingBtn.style.display = loading ? 'inline-flex' : 'none';
            }

            function showSuccess() {
                if (kind === 'course') {
                    const hero = document.querySelector('.course-hero');
                    const success = document.querySelector('.course-success');
                    if (hero && success) {
                        hero.style.display = 'none';
                        success.style.display = 'block';
                        document.querySelectorAll('.course-section').forEach(section => {
                            section.style.display = 'none';
                        });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                } else {
                    const wrapper = form.closest('.newsletter-wrapper') || document;
                    const body = wrapper.querySelector('.newsletter-body');
                    const success = wrapper.querySelector('.newsletter-success');
                    if (body && success) {
                        // A reader arriving from the course is already a
                        // confirmed subscriber, and MailerLite sends no second
                        // confirmation to one, so "check your inbox" alone
                        // would leave them waiting for nothing.
                        const line = success.querySelector('[data-prefilled-text]');
                        if (prefilled && line) line.textContent = line.getAttribute('data-prefilled-text');
                        body.style.display = 'none';
                        success.style.display = 'block';
                    }
                }
            }

            if (emailInput) {
                // A custom message set on submit sticks until the value changes.
                emailInput.addEventListener('input', () => emailInput.setCustomValidity(''));
            }

            form.addEventListener('submit', async function(e) {
                e.preventDefault();

                const email = emailInput ? emailInput.value.trim() : '';
                if (!isPlausibleEmail(email)) {
                    if (emailInput) {
                        emailInput.setCustomValidity('Please enter a valid email address.');
                        emailInput.reportValidity();
                    }
                    return;
                }

                setLoading(true);

                const filledHoneypot = honeypot && honeypot.value !== '';
                const tooFast = Date.now() - pageLoadedAt < SIGNUP_MIN_MS &&
                    !(prefilled && sawPerson);
                if (filledHoneypot || tooFast) {
                    // Look like a real submission: the usual pause, then success.
                    await new Promise(resolve => setTimeout(resolve, 600 + Math.random() * 600));
                    showSuccess();
                    return;
                }

                try {
                    const token = await challenge.getToken();
                    // Built field by field, so nothing else in the form is sent.
                    const response = await fetch(SIGNUP_ENDPOINT, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            kind,
                            email,
                            name: nameInput ? nameInput.value.trim() : '',
                            token
                        })
                    });
                    if (!response.ok) throw new Error(`signup ${response.status}`);
                    showSuccess();
                } catch (error) {
                    setLoading(false);
                    showError(SIGNUP_ERROR_TEXT);
                }
            });
        });
    }

    // ===== Homepage FAQ Accordion =====
    // Accessible accordion for the static FAQ list on index.html. Each
    // question is a <button aria-expanded aria-controls> paired with a
    // hidden answer panel. One panel open at a time.
    function initHomeFaq() {
        const toggles = document.querySelectorAll('.faq .faq-toggle');
        if (!toggles.length) return;

        toggles.forEach(toggle => {
            toggle.addEventListener('click', () => {
                const expanded = toggle.getAttribute('aria-expanded') === 'true';

                // Close any other open panel first (one open at a time).
                toggles.forEach(other => {
                    if (other === toggle) return;
                    other.setAttribute('aria-expanded', 'false');
                    const otherPanel = document.getElementById(other.getAttribute('aria-controls'));
                    if (otherPanel) otherPanel.hidden = true;
                });

                toggle.setAttribute('aria-expanded', String(!expanded));
                const panel = document.getElementById(toggle.getAttribute('aria-controls'));
                if (panel) panel.hidden = expanded;
            });
        });
    }

    // ===== App Store Deep Link (collection CTAs) =====
    // Post-launch, collection page App Store badges carry a
    // data-collection-id and try the native `quips://public-collection/<id>`
    // deep link first (for users who already have the app installed),
    // falling back to the badge's normal /go/appstore.html href if the app
    // doesn't open within DEEP_LINK_TIMEOUT_MS. Detection: if opening the
    // scheme backgrounds the tab (visibilitychange/pagehide fires) before the
    // timeout, the app handled it and the fallback navigation is skipped.
    // Only the generated pages from scripts/build-collections.mjs carry
    // data-collection-id; collection.html renders its badge after load.
    const DEEP_LINK_TIMEOUT_MS = 1500;

    function openInQuips(link) {
        const collectionId = link.dataset.collectionId;
        const fallbackUrl = link.getAttribute('href');
        if (!collectionId || !fallbackUrl) return;

        let appOpened = false;
        const markOpened = () => {
            if (document.hidden) appOpened = true;
        };
        document.addEventListener('visibilitychange', markOpened);
        window.addEventListener('pagehide', markOpened);

        window.location.href = `quips://public-collection/${encodeURIComponent(collectionId)}`;

        setTimeout(() => {
            document.removeEventListener('visibilitychange', markOpened);
            window.removeEventListener('pagehide', markOpened);
            if (!appOpened) {
                window.location.href = fallbackUrl;
            }
        }, DEEP_LINK_TIMEOUT_MS);
    }

    function initDeepLinkBadges() {
        document.querySelectorAll('.app-store-badge[data-collection-id]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                openInQuips(link);
            });
        });
    }

    // ===== Timestamp Guard =====
    // <a hidden data-publish-at="2026-10-22T13:00:00Z"> stays hidden until that
    // moment, so a link to an issue can merge before the issue is sent. It is
    // revealed on load once the time has passed, or at that time if the page is
    // still open. Without JS it stays hidden. An optional data-expire-at hides it
    // again from that moment (links.html uses it for each week's post links).
    function initPublishGuards() {
        const later = (ms, fn) => { if (ms > 0 && ms < 2147483647) setTimeout(fn, ms); };
        document.querySelectorAll('[data-publish-at]').forEach(node => {
            const at = Date.parse(node.dataset.publishAt);
            if (isNaN(at)) return;
            const until = Date.parse(node.dataset.expireAt || '');
            const now = Date.now();
            if (!isNaN(until) && until <= now) return;
            if (at <= now) {
                node.hidden = false;
            } else {
                later(at - now, () => { node.hidden = false; });
            }
            if (!isNaN(until)) later(until - now, () => { node.hidden = true; });
        });
    }

    // ===== Initialize =====
    function init() {
        // Theme
        initTheme();
        watchSystemTheme();

        // Theme toggle button
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', toggleTheme);
        }

        // Inline theme links (e.g. "light mode" / "dark mode" in copy)
        document.querySelectorAll('.theme-inline-link').forEach(link => {
            link.addEventListener('click', () => setTheme(link.dataset.theme));
        });

        // Other features
        initNavMenu();
        initSmoothScroll();
        initScreenshotGallery();
        initScrollAnimations();
        initHeaderScroll();
        updateCopyrightYear();
        initSignupForms();
        initHomeFaq();
        initDeepLinkBadges();
        initLightbox();
        initPublishGuards();
    }

    // Image lightbox: <a data-lightbox="id" href="full.jpg"><img thumb></a> opens the
    // full image in a dialog, and #id in the URL opens it on load (the email deep link).
    // Without JS the link just opens the image.
    function initLightbox() {
        const links = document.querySelectorAll('a[data-lightbox]');
        if (!links.length || typeof HTMLDialogElement === 'undefined') return;

        const dialog = document.createElement('dialog');
        dialog.className = 'lightbox';
        dialog.setAttribute('aria-label', 'Enlarged image');
        dialog.innerHTML = '<button type="button" class="lightbox-close" aria-label="Close">&times;</button><img class="lightbox-image" alt="">';
        document.body.appendChild(dialog);
        const image = dialog.querySelector('.lightbox-image');

        function open(link) {
            const thumb = link.querySelector('img');
            image.src = link.href;
            image.alt = thumb ? thumb.alt : '';
            if (!dialog.open) dialog.showModal();
            dialog.scrollTop = 0;
        }

        function openFromHash() {
            const id = decodeURIComponent(location.hash.slice(1));
            const link = id && document.querySelector('a[data-lightbox="' + CSS.escape(id) + '"]');
            if (link) open(link);
        }

        links.forEach(link => link.addEventListener('click', event => {
            event.preventDefault();
            open(link);
        }));
        dialog.addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => {
            image.removeAttribute('src');
            if (location.hash) history.replaceState(null, '', location.pathname + location.search);
        });
        window.addEventListener('hashchange', openFromHash);
        openFromHash();
    }

    // Run when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
