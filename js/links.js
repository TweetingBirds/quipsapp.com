// quipsapp.com/links/ (scripts/build-links.mjs): shows the week from links/links.json
// whose window (data-from up to data-until, UTC) holds the visitor's clock, any pinned
// card (a launch card) inside its own window, and inside
// it each card whose own window has started (an issue once it's sent, a post's link
// once the post is out). Hides the build-time fallback while a week is live. Without
// this script, or when no week is live, the fallback issue and the standing links show.
(function () {
    function live(el, now) {
        var from = Date.parse(el.getAttribute('data-from') || '');
        var until = Date.parse(el.getAttribute('data-until') || '');
        return (isNaN(from) || from <= now) && (isNaN(until) || now < until);
    }
    function refresh() {
        var now = Date.now();
        document.querySelectorAll('.links-pinned-card').forEach(function (card) {
            card.hidden = !live(card, now);
        });
        var current = null;
        document.querySelectorAll('.links-week').forEach(function (week) {
            var on = !current && live(week, now);
            if (on) current = week;
            week.hidden = !on;
        });
        var fallback = document.querySelector('.links-default');
        if (fallback) fallback.hidden = !!current;
        var scope = current || fallback;
        if (!scope) return;
        scope.querySelectorAll('.qu-archive-item[data-from], .qu-archive-item[data-until]').forEach(function (card) {
            card.hidden = !live(card, now);
        });
        var heading = scope.querySelector('.links-posts-heading');
        if (heading) {
            heading.hidden = !Array.prototype.some.call(scope.querySelectorAll('.links-post'), function (a) { return !a.hidden; });
        }
    }
    refresh();
    setInterval(refresh, 60000);
})();
