// The old addresses of Orchestra and Theory, now courses of Music Adventures: each forwards to /adventures/
// with its course's id, keeping the rest of the address (?ch= and the like). The same code runs as each old game's Worker
// (deploy/forward/*.jsonc, deployed by deploy/forward/deploy.sh), so those Workers' routes stay where they were.
const COURSE = { orchestra: 2, theory: 5 };
export default {
  async fetch(request) {
    const url = new URL(request.url), [, game] = url.pathname.split('/');
    const to = new URL('/adventures/', url.origin);
    url.searchParams.forEach((v, k) => { if (k !== 'game' && k !== 'courseid') to.searchParams.append(k, v); });
    to.searchParams.set('courseid', COURSE[game] || 1);
    return Response.redirect(to.toString(), 302);
  },
};
