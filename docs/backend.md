# Course backend

The backend's own guide is the single source of truth for every Adventures game (Band, Orchestra and Music Theory):

**https://trainer-test.thetamusic.com/ssi/tachikawa/ostest/backend/overview.html**

It says what the backend decides (a course's levels, the question types in each level, the questions themselves and their rhythm notation) and how a game asks for questions and saves answers. This repository keeps no copy of it, so nothing here can go out of date: read the page itself before changing `src/backend.js` or the backend part of `src/realm-play.js`.

The sandbox itself, with its test students, is at https://trainer-test.thetamusic.com/ssi/tachikawa/ostest/backend/

## Switching backends

Set `BACKEND_URL` near the top of `src/backend.js` to the full API URL, including the trailing `/api/`. Use the address from the guide for the sandbox or supply your own local or live address. The game calls the API directly and never downloads the guide.

Run `python3 build.py` to rebuild `index.html` or `python3 build.py test` to rebuild the test page.
