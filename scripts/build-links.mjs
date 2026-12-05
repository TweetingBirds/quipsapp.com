#!/usr/bin/env node
// Build script: renders /links/index.html, the page the Instagram bio links to,
// from links/links.json.
//
// Instagram stories auto-publish from Buffer, so they carry no link sticker: they
// say "link in bio" in the art, and this page is that link. It shows, in order:
//   1. Quote Unquote: the newest issue that has gone out. Issues come from the
//      archive in quote-unquote.html (number, title, blurb, data-publish-at), so a
//      new issue takes this spot at its send time with no edit here.
//   2. From this week's posts: the week from links/links.json whose window holds
//      the visitor's clock. Each link can have its own "from", so a link shows up
//      when its post goes out.
//   3. The standing links: App Store, subscribe, collections, What's New.
//
// Above all of that, links/links.json can list "pinned" cards: a launch or other
// short-lived news card with its own from and until (US Eastern), e.g. "New in
// Quips 2.2" for the two weeks after a release. A pinned card may link to the App
// Store through /go/appstore.html with a "placement" (it becomes ?p=..., and the
// App Store campaign token website-<placement>); go/appstore.html must allow it.
//
// links/links.json lists the social weeks: week (the Monday, YYYY-MM-DD) and links,
// each with title, text, href (a root-relative site path like
// /collections/new-year.html, no query string), an optional label (the eyebrow,
// e.g. "Tue Dec 1") and an optional from (US Eastern, "2026-12-01T19:00", usually
// the post's time). A week goes live at 12:00 AM US Eastern on its Monday, or at
// its own "from", and stays until the next week goes live; the last week stays for
// seven days. The weekly social plan task adds each new week before its posts go
// out, so the page needs no hand upkeep.
//
// Every week is built into the page, hidden, with its start and end as UTC
// timestamps; js/links.js shows the one that covers now and unhides the cards in
// it whose own window has started. When no week is live, or without JavaScript,
// the page shows the latest issue (as of now with JavaScript, as of the build
// without) and the standing links.
//
// Output is gitignored and built in CI (.github/actions/build-site), like the
// other generated pages. Run locally with: node scripts/build-links.mjs
// (add --check to validate links/links.json without writing).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, 'links', 'links.json');
const OUTPUT = path.join(ROOT, 'links', 'index.html');
const ARCHIVE = path.join(ROOT, 'quote-unquote.html');
const ZONE = 'America/New_York';
const WEEK_FIELDS = new Set(['week', 'from', 'links']);
const LINK_FIELDS = new Set(['label', 'title', 'text', 'href', 'from']);
const PINNED_FIELDS = new Set(['label', 'title', 'text', 'href', 'placement', 'from', 'until']);
const APP_STORE = '/go/appstore.html';
const DAY = 24 * 60 * 60 * 1000;

const problems = [];

function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function decode(text) {
    return text
        .replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
        .replace(/\s+/g, ' ').trim();
}

// Offset of US Eastern from UTC (ms) at a given UTC instant.
function easternOffset(utcMs) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
        timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]));
    const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
    return asUtc - utcMs;
}

// "2026-12-01T19:00" or "2026-12-01" in US Eastern -> UTC ms.
function eastern(value, where) {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(value || '');
    if (!m) {
        problems.push(`${where}: "${value}" isn't YYYY-MM-DD or YYYY-MM-DDTHH:MM (US Eastern, no offset)`);
        return null;
    }
    const naive = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
    let utc = naive - easternOffset(naive);
    utc = naive - easternOffset(utc); // settle across a DST change
    return utc;
}

function stamp(ms) {
    return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function shortDate(ms) {
    return new Intl.DateTimeFormat('en-US', { timeZone: ZONE, month: 'short', day: 'numeric' }).format(new Date(ms));
}

// Issues from the archive list in quote-unquote.html, oldest first.
function loadIssues() {
    const html = fs.readFileSync(ARCHIVE, 'utf8');
    const issues = [];
    const re = /<a class="qu-archive-item" href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g;
    let m;
    while ((m = re.exec(html))) {
        const at = /data-publish-at="([^"]+)"/.exec(m[2]);
        const num = /<span class="qu-archive-number">([\s\S]*?)<\/span>/.exec(m[3]);
        const title = /<h3>([\s\S]*?)<\/h3>/.exec(m[3]);
        const blurb = /<p>([\s\S]*?)<\/p>/.exec(m[3]);
        issues.push({
            href: '/' + m[1].replace(/^\//, ''),
            at: at ? Date.parse(at[1]) : 0,
            number: num ? decode(num[1]) : '',
            title: title ? decode(title[1]) : '',
            blurb: blurb ? decode(blurb[1]) : '',
        });
    }
    if (!issues.length) problems.push('quote-unquote.html: found no archive items');
    return issues.sort((a, b) => a.at - b.at);
}

function collectionIds() {
    const manifest = path.join(ROOT, 'collections.json');
    if (!fs.existsSync(manifest)) return null; // not pulled (local run without data)
    const data = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    const list = Array.isArray(data) ? data : (data.collections || []);
    return new Set(list.map((c) => (typeof c === 'string' ? c : c.id)).filter(Boolean));
}

function checkHref(href, where, ids) {
    if (typeof href !== 'string' || !href.startsWith('/') || href.startsWith('//')) {
        problems.push(`${where}.href: "${href}" must be a root-relative site path like /collections/new-year.html`);
        return;
    }
    if (/[?]/.test(href)) {
        problems.push(`${where}.href: "${href}" has a query string; links are plain URLs, no tracking`);
        return;
    }
    const file = href.split('#')[0];
    const coll = /^\/collections\/([a-z0-9-]+)\.html$/.exec(file);
    if (coll) {
        if (ids && !ids.has(coll[1])) problems.push(`${where}.href: no collection "${coll[1]}" in collections.json`);
        return;
    }
    const local = path.join(ROOT, file.endsWith('/') ? file + 'index.html' : file);
    if (!fs.existsSync(local)) problems.push(`${where}.href: ${file} isn't a page in this repo`);
}

function loadWeeks() {
    const source = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
    const ids = collectionIds();
    const weeks = [];
    let previous = null;
    (source.weeks || []).forEach((week, i) => {
        const where = `weeks[${i}]`;
        const extra = Object.keys(week).filter((k) => !WEEK_FIELDS.has(k));
        if (extra.length) problems.push(`${where}: unknown field(s) ${extra.join(', ')}`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(week.week || '')) {
            problems.push(`${where}.week: "${week.week}" isn't a YYYY-MM-DD date`);
            return;
        }
        const [y, mo, d] = week.week.split('-').map(Number);
        if (new Date(Date.UTC(y, mo - 1, d)).getUTCDay() !== 1) problems.push(`${where}.week: ${week.week} isn't a Monday`);
        if (previous && week.week <= previous) problems.push(`${where}.week: weeks must be in date order, once each`);
        previous = week.week;
        const from = week.from ? eastern(week.from, `${where}.from`) : eastern(week.week, `${where}.week`);
        if (from === null) return;
        const links = [];
        (week.links || []).forEach((link, j) => {
            const lw = `${where}.links[${j}]`;
            const bad = Object.keys(link).filter((k) => !LINK_FIELDS.has(k));
            if (bad.length) problems.push(`${lw}: unknown field(s) ${bad.join(', ')}`);
            for (const k of ['title', 'text', 'href']) {
                if (typeof link[k] !== 'string' || !link[k].trim()) problems.push(`${lw}.${k}: required`);
            }
            checkHref(link.href, lw, ids);
            const at = link.from ? eastern(link.from, `${lw}.from`) : null;
            links.push({ ...link, at });
        });
        weeks.push({ monday: week.week, from, links });
    });
    weeks.forEach((w, i) => {
        w.until = weeks[i + 1] ? weeks[i + 1].from : w.from + 7 * DAY;
        if (w.until <= w.from) problems.push(`week ${w.monday}: starts after the next week does`);
        w.links.forEach((l) => {
            if (l.at !== null && (l.at < w.from || l.at >= w.until)) {
                problems.push(`week ${w.monday}: link "${l.title}" has a from outside its week`);
            }
        });
    });
    return weeks;
}

// Placements go/appstore.html accepts, read from its ALLOWED_PLACEMENTS list.
function placements() {
    const html = fs.readFileSync(path.join(ROOT, 'go', 'appstore.html'), 'utf8');
    const m = /ALLOWED_PLACEMENTS = \[([^\]]*)\]/.exec(html);
    return new Set(m ? m[1].split(',').map((x) => x.trim().replace(/^'|'$/g, '')) : []);
}

function loadPinned() {
    const source = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
    const ids = collectionIds();
    const allowed = placements();
    return (source.pinned || []).map((card, i) => {
        const where = `pinned[${i}]`;
        const bad = Object.keys(card).filter((k) => !PINNED_FIELDS.has(k));
        if (bad.length) problems.push(`${where}: unknown field(s) ${bad.join(', ')}`);
        for (const k of ['title', 'text', 'href', 'from', 'until']) {
            if (typeof card[k] !== 'string' || !card[k].trim()) problems.push(`${where}.${k}: required`);
        }
        checkHref(card.href, where, ids);
        let href = card.href;
        if (card.placement !== undefined) {
            if (card.href !== APP_STORE) problems.push(`${where}.placement: only for href ${APP_STORE}`);
            else if (!allowed.has(card.placement)) problems.push(`${where}.placement: "${card.placement}" isn't in ALLOWED_PLACEMENTS in go/appstore.html`);
            else href = `${APP_STORE}?p=${card.placement}`;
        }
        const from = eastern(card.from, `${where}.from`);
        const until = eastern(card.until, `${where}.until`);
        if (from !== null && until !== null && until <= from) problems.push(`${where}: until must be after from`);
        return { ...card, href, from, until };
    });
}

function pinnedCard(card) {
    return `                <a class="qu-archive-item links-pinned-card" href="${escapeHtml(card.href)}" data-from="${stamp(card.from)}" data-until="${stamp(card.until)}" hidden>
                    <span class="qu-archive-number">${escapeHtml(card.label || '')}</span>
                    <div class="qu-archive-item-body">
                        <h3>${escapeHtml(card.title)}</h3>
                        <p>${escapeHtml(card.text)}</p>
                    </div>
                </a>`;
}

function issueCard(issue, attrs = '') {
    return `                <a class="qu-archive-item links-issue" href="${escapeHtml(issue.href)}"${attrs}>
                    <span class="qu-archive-number">${escapeHtml(issue.number)}</span>
                    <div class="qu-archive-item-body">
                        <h3>${escapeHtml(issue.title)}</h3>
                        <p>${escapeHtml(issue.blurb)}</p>
                    </div>
                </a>`;
}

function linkCard(link) {
    const attrs = link.at !== null ? ` data-from="${stamp(link.at)}" hidden` : '';
    return `                <a class="qu-archive-item links-post" href="${escapeHtml(link.href)}"${attrs}>
                    <span class="qu-archive-number">${escapeHtml(link.label || '')}</span>
                    <div class="qu-archive-item-body">
                        <h3>${escapeHtml(link.title)}</h3>
                        <p>${escapeHtml(link.text)}</p>
                    </div>
                </a>`;
}

// The issue cards for a stretch of time: the latest issue at `from`, then each
// issue sent before `until`, each shown from its send time until the next one's.
function issueCards(issues, from, until) {
    const out = issues.filter((x) => x.at <= from).slice(-1)
        .concat(issues.filter((x) => x.at > from && x.at < until));
    return out.map((issue, k) => {
        const next = out[k + 1];
        const start = k === 0 ? null : issue.at;
        let attrs = '';
        if (start !== null) attrs += ` data-from="${stamp(start)}"`;
        if (next) attrs += ` data-until="${stamp(next.at)}"`;
        if (start !== null) attrs += ' hidden';
        return issueCard(issue, attrs);
    }).join('\n');
}

function weekBlock(week, issues) {
    const end = week.from + 6 * DAY;
    const links = week.links.length ? `
                <h2 class="links-heading links-posts-heading">From this week’s posts</h2>
${week.links.map(linkCard).join('\n')}` : '';
    return `            <section class="links-week qu-archive-list" data-from="${stamp(week.from)}" data-until="${stamp(week.until)}" aria-label="Week of ${shortDate(week.from)}" hidden>
                <h2 class="links-heading">Quote Unquote · ${shortDate(week.from)}–${shortDate(end)}</h2>
${issueCards(issues, week.from, week.until)}${links}
            </section>`;
}

// Header and footer come from quote-unquote.html so the page matches the site;
// relative paths become root-relative because this page lives in /links/.
function shell() {
    const html = fs.readFileSync(ARCHIVE, 'utf8');
    const rooted = (s) => s.replace(/(href|src)="(?!https?:|\/|#|mailto:|data:)([^"]+)"/g, '$1="/$2"');
    const theme = /<body[^>]*>\s*(<script>[\s\S]*?<\/script>)/.exec(html);
    const header = /<!-- Header -->[\s\S]*?<\/header>/.exec(html);
    const footer = /<footer class="footer">[\s\S]*?<\/footer>/.exec(html);
    if (!theme || !header || !footer) problems.push('quote-unquote.html: couldn\'t find the theme script, header or footer to reuse');
    return {
        theme: theme ? theme[1] : '',
        header: header ? rooted(header[0]) : '',
        footer: footer ? rooted(footer[0]) : '',
    };
}

function render(weeks, issues, pinned) {
    const { theme, header, footer } = shell();
    const now = Date.now();
    const desc = 'Links from the Quips Instagram: this week’s Quote Unquote, the posts behind “link in bio”, and the Quips app for iPhone, iPad and Mac.';
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; form-action 'self'; base-uri 'self'; object-src 'none';">
    <meta name="robots" content="noindex">
    <meta name="description" content="${escapeHtml(desc)}">
    <link rel="canonical" href="https://quipsapp.com/links/">

    <!-- Open Graph / Social -->
    <meta property="og:title" content="Links — Quips">
    <meta property="og:description" content="${escapeHtml(desc)}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="https://quipsapp.com/links/">
    <meta property="og:image" content="https://quipsapp.com/images/og-image.png">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">

    <!-- Twitter -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="Links — Quips">
    <meta name="twitter:description" content="${escapeHtml(desc)}">
    <meta name="twitter:image" content="https://quipsapp.com/images/og-image.png">

    <title>Links — Quips</title>

    <!-- Favicon -->
    <link rel="icon" type="image/png" sizes="64x64" href="/images/favicon-64.png">
    <link rel="apple-touch-icon" href="/images/apple-touch-icon.png">

    <link rel="stylesheet" href="/css/fonts.css">
    <link rel="stylesheet" href="/css/styles.css">
    <link rel="stylesheet" href="/css/links.css">

    <meta name="apple-itunes-app" content="app-id=6752503448, app-argument=https://quipsapp.com/links/">

    <!-- Cloudflare Web Analytics (manual beacon; skip if auto-injected)
    <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "TODO"}'></script>
    -->

    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "Tweeting Birds",
      "url": "https://quipsapp.com/",
      "logo": "https://quipsapp.com/images/app-icon.png",
      "email": "nate@quipsapp.com"
    }
    </script>
    <script src="/js/links.js" defer></script>
</head>
<body class="light-theme">
    <!-- Generated by scripts/build-links.mjs from links/links.json. Don't edit here. -->
    ${theme}
    ${header}

    <section class="qu-section links-page">
        <div class="container">
            <h1 class="qu-section-title">Links</h1>
            <p class="links-intro">Hi, I’m Nate. I make Quips, and every Thursday I trace one famous quote back to where it really came from.</p>

${pinned.length ? `            <!-- Pinned cards from links/links.json, hidden; js/links.js shows each during its window. -->
            <div class="qu-archive-list links-pinned">
${pinned.map(pinnedCard).join('\n')}
            </div>

` : ''}            <!-- Every week from links/links.json, hidden. js/links.js shows the one that covers now. -->
${weeks.map((w) => weekBlock(w, issues)).join('\n')}

            <!-- Shown when no week is live, or without JavaScript. -->
            <div class="qu-archive-list links-default">
                <h2 class="links-heading">Quote Unquote</h2>
${issueCards(issues, now, Infinity)}
            </div>

            <div class="qu-archive-list links-standing">
                <h2 class="links-heading">Everything else</h2>
                <a class="btn btn-primary links-btn" href="/go/appstore.html?p=bio">Get Quips on the App Store</a>
                <a class="btn btn-secondary links-btn" href="/quote-unquote.html">Subscribe to Quote Unquote (free)</a>
                <a class="btn btn-secondary links-btn" href="/quote-unquote.html#archive">Every Quote Unquote issue</a>
                <a class="btn btn-secondary links-btn" href="/collections.html">Browse the verified quote collections</a>
                <a class="btn btn-secondary links-btn" href="/releases.html">What’s new in Quips</a>
            </div>
        </div>
    </section>

    ${footer}

    <!-- Scripts -->
    <script src="/js/main.js"></script>
</body>
</html>
`;
}

const check = process.argv.includes('--check');
const issues = loadIssues();
const weeks = loadWeeks();
const pinned = loadPinned();
const page = render(weeks, issues, pinned);
if (problems.length) {
    console.error(`build-links: links/links.json has ${problems.length} problem(s):\n${problems.map((p) => `  • ${p}`).join('\n')}`);
    process.exit(1);
}
if (check) {
    console.log(`build-links: ok (${weeks.length} week(s), ${pinned.length} pinned, ${issues.length} issues)`);
} else {
    fs.writeFileSync(OUTPUT, page);
    console.log(`build-links: wrote links/index.html (${weeks.length} week(s), ${issues.length} issues)`);
}
