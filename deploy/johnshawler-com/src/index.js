// Serves johnshawler.com/adventures/ (Music Adventures) from the GitHub Pages build of this repository, so a release pushed to GitHub shows
// up at both addresses together, with no redeploy. Nothing is cached here: browsers ask each time, and get a short
// "not modified" answer when they already have the current release. The game is one self-contained page; ?ch=<n> and
// the other options are read by the page itself. /adventures redirects to /adventures/.
// The test page that used to be at /adventures/test/ is gone; its links open the game.
const UPSTREAM = 'https://johnshawler.github.io/music-adventures/';
const plain = (status, text, more = {}) => new Response(text, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...more } });

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/adventures') return Response.redirect(url.origin + '/adventures/' + url.search, 301);
    if (url.pathname === '/adventures/test' || url.pathname === '/adventures/test/') return Response.redirect(url.origin + '/adventures/' + url.search, 302);
    if (request.method !== 'GET' && request.method !== 'HEAD') return plain(405, 'Method not allowed', { allow: 'GET, HEAD' });
    const snapshot = /^\/adventures\/index-v[1-9]\d*\.html$/.test(url.pathname);
    if (url.pathname !== '/adventures/' && url.pathname !== '/adventures/index.html' && !snapshot) return plain(404, 'Not found');
    const ask = new Headers(), since = request.headers.get('if-modified-since');
    if (since) ask.set('if-modified-since', since);
    const upstream = await fetch(snapshot ? UPSTREAM + url.pathname.slice('/adventures/'.length) : UPSTREAM, { headers: ask });
    if (snapshot && upstream.status === 404) return plain(404, 'Not found');
    if (upstream.status !== 200 && upstream.status !== 304) return plain(502, 'Music Adventures is not available right now.');
    const headers = new Headers({ 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
    const made = upstream.headers.get('last-modified'); if (made) headers.set('last-modified', made);
    return new Response(upstream.status === 304 || request.method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers });
  },
};
