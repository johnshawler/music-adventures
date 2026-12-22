# Course backend

The backend's own guide is the single source of truth for every Adventures game (Band, Orchestra and Music Theory):

**https://trainer-test.thetamusic.com/ssi/tachikawa/ostest/backend/overview.html**

It says what the backend decides (a course's levels, the question types in each level, the questions themselves and their rhythm notation) and how a game asks for questions and saves answers. This repository keeps no copy of it, so nothing here can go out of date: read the page itself before changing `src/backend.js` or the backend part of `src/realm-play.js`.

The sandbox itself, with its test students, is at https://trainer-test.thetamusic.com/ssi/tachikawa/ostest/backend/

## Switching backends

Set `BACKEND` in `src/config.js` to the full API URL, including the trailing `/api/`. Use the address from the guide for the sandbox or supply your own local or live address. The game calls the API directly and never downloads the guide.

Run `python3 build.py` to rebuild `index.html` or `python3 build.py test` to write `local-test.html`, a local copy with the development controls.

## Instruments

Instrument ids differ between backends, so the game has none written in. It loads `instruments.php` from the same backend and matches each id's `key` to an instrument in `src/units-data.json`. The menu lists only the course's instruments. If the list can't be loaded, or a student's instrument isn't on the course, the title says so and nothing else is chosen in its place.

## Test students

Test students (`?sandbox&studentid=<id>`, or the menu in the local test build) are the backend's dummy accounts. With one chosen, every request includes `sandbox`, as the guide asks. Outside sandbox mode, the game checks `identity.php` with the browser's session credentials: a logged-in student uses their saved playthrough and sends an answer with each save. A visitor without a student identity uses the backend's anonymous browser-session playthrough. If identity cannot be checked, the game stops rather than assuming the visitor is anonymous.
