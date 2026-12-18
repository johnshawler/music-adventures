# Music Adventures

**One game for every course on the backend: Band 1, Orchestra 1 and Theory 1**

Band, Orchestra and Theory are courses on the course backend, and `?courseid=<id>` picks one by its backend id: https://johnshawler.com/adventures/?courseid=1 (Band 1, the default), `?courseid=2` (Orchestra 1) and `?courseid=5` (Theory 1). The backend decides the rest: a chapter for each of the course's levels, the games each chapter plays (its question types), the course's name and the instruments it offers. Every course climbs the same realm of landmarks below. String players get a fingerboard in the Fingering Trainer, and the viola reads the alto clef. The old addresses (johnshawler.com/band, /orchestra and /theory, and their /test pages) forward here with their course's id (`deploy/forward/`).

On the test page, https://johnshawler.com/adventures/test/, `?studentid=<id>` plays as that test student (their course and instrument), for example https://johnshawler.com/adventures/test/?courseid=1&studentid=3. Its Course and Student menus rewrite the address. The released page ignores `studentid`: the sandbox has no sign-in. With no student, the page plays `?courseid=` (else `DEFAULT_COURSE_ID` in `src/config.js`, Band 1) on that course's default instrument from the backend, and the instrument menu can change it. Its climb is saved in the browser's backend session (`LINK.anonymous` in `src/backend.js`), once the backend accepts this site's session cookie: until then nothing is saved. A student plays the page's course on their own instrument, or the course's default if they have none. The test page never makes up its own questions: a climb starts only when the backend has sent one for every island, and otherwise the title says why.

There are two themes, picked with `?theme=` (the test page's Theme menu): Pixie, the low-poly realm (the default), and `?theme=dragon`, the clay realm with a baby dragon guide (`src/clay*.js`, `src/scene-clay.js`, `src/text3d.js`, brought over from the retired Theory game). Dragon has five clay worlds (Metronome Meadow, Tuba Volcano, Drum Lagoon, Organ Glacier, Piano Key Tower); levels 6 to 12 climb them again in the same order. Only the look changes: games, questions, scores and saved progress are the same in both.

A playable game grown from the High Fantasy *Band Essentials* motion graphic. Each chapter is a climb up a landmark on a stair of floating islands, and each island holds one exercise from the course's games, in turn: Read Rhythms, Fingering Trainer, Write Notes, Read Notes and Terms & Symbols (and Key Signatures where the course's level offers it: Band 1 from Chapter 7), three times round. Theory 1 plays Read Solfege and Read Intervals, with no instrument. A game the backend offers but this one doesn't have yet (Read Scale Degrees, in Theory 1) has a blank island with a Coming soon sign. Reaching the top plays the chapter's own summit scene (the camera turns to the next chapter's landmark on the horizon; Enter skips it), then the movie's ending.

## Chapters

The site opens on a map of the realm: pick a landmark to climb its chapter, or open one directly with `?ch=<n>`. The Map button in the bar goes back to the map. Every chapter is open from the start, and the map shows your best result in each for the chosen instrument.

| Chapter | Unit | Landmark | New in this unit |
| --- | --- | --- | --- |
| 1. The Climb to the Castle | 1 | Mountain citadel | First notes; Unit 1 terms |
| 2. The Great Tree | 2 | Giant hollow tree | Two new notes per instrument; rests in the rhythms; sharp, flat, natural, time signature |
| 3. The Lighthouse at Cloud's End | 3 | Sea-stack lighthouse | One new note per instrument; beamed eighth-note pairs; key signature, half note, half rest. The lamp's beams turn in time with each rhythm and flash on its notes. |
| 4. The Crystal Spire | 4 | Crystal spire on a frozen lake | One new note per instrument (F♯ for alto sax); more eighths; whole note, whole rest, breath mark. Each right answer grows a ringing crystal on the spire. |
| 5. The Falls of Echo | 5 | Cliff beside great waterfalls | New notes per instrument (B♭ and high F for alto sax); 2/4 time; fermata, pick-up note. On the fermata question the falls stop in mid-air. |
| 6. The Deep Mine | 6 | Cavern round a pillar of ore | Low notes (D, E, F for alto sax); 3/4 time; forte, mezzo forte, piano, eighth note, beam. The cave brightens island by island; forte answers boom and piano answers whisper. |
| 7. The Twin Towers | 7 | Low tower and high tower | High F♯ for alto sax; tied notes; allegro, moderato, andante. Adds the sixth game, Key Signatures (its questions come from the backend), so the climb has 18 islands. Both tower bells ring F♯ in octaves. |
| 8. The Sky Harbour | 8 | Airship mooring spire | High G for alto sax; tied notes in 3/4; crescendo, diminuendo. The sails swell on the crescendo question and fall slack on the diminuendo. |
| 9. The Clocktower | 9 | Giant clockwork tower | C♯ for alto sax; dotted halves; measure number, tie, dotted half note, dotted quarter note. The gears turn and click in time with each rhythm. |
| 10. The Storm Peak | 10 | Lightning-struck mountain | Low C for alto sax; tied notes and dotted quarters in 2/4, with accents; accent, first ending, second ending. Lightning strikes on every accented note; the storm clears at the summit. |
| 11. The Dragon's Roost | 11 | Volcano with a dragon's nest | High A and B for alto sax; tied notes and dotted quarters in 3/4; D.C. al Fine, slur. The dragon circles the peak in slur-shaped arcs and settles on its nest at the summit. |
| 12. The Star Observatory | 12 | Observatory above the clouds | High C for alto sax; tied notes, dotted quarters and eighth rests in 4/4; eighth rest. Right answers light stars that form a staff across the sky; at the summit the earlier landmarks light up round the horizon. |

From Chapter 2 on, each game's three exercises use two of the unit's new notes (or terms) and one from earlier units. Chapters are defined in `src/chapters.js`; a chapter's scenery lives in its own file (`src/scene-*.js`). Notes come from each instrument's fingering data in the staging repo: `python3 src/gen-units.py <staging repo> src/units-data.json`.

The release number shows in the top-left corner of the game (v7 and up). It is the `VERSION` constant at the top of `src/realm-game.js`; add one for every release to the public site.

Results are percentages. Every island counts the same toward its game's percentage and the final result: right is one point and wrong is none, and a Read Rhythms island earns the share of its notes tapped right, however many it has. Every note the game plays is at concert pitch for the chosen instrument, so it sits in the B-flat of the music.

Play it at https://johnshawler.com/adventures/ or https://johnshawler.github.io/music-adventures/

## How it is built

- `index.html` is the whole game: one page, three.js from jsDelivr, fonts from Google Fonts, sound synthesized in the browser.
- `src/` holds the parts `index.html` is assembled from:
  - `realm-head.html`: page markup and styles
  - `kits.js`: the stage (rendering) and sound kits from the original animation
  - `realm-game.js`: the world (the island stair, the mountain), the game props, wisp, camera and ending
  - `finale.js`: the twelve chapter finishes, one per chapter, played when a climb ends
  - `realm-play.js`: the game rules, input and painted HUD
  - `realm-tail.js`: the render loop and controls
  - `level1-data.json`: each instrument's Level 1 notes and fingerings
- After editing anything in `src/`, run `python3 build.py` to rebuild `index.html`.
- To release, run `python3 release.py "What changed for the player"`. It adds one to `VERSION`, rebuilds, commits, pushes, and waits until both addresses serve the new version.
- johnshawler.com/band/ is a frozen snapshot of v42, served by its own Worker (`deploy/band-snapshot/`). Never rebuild or replace its page.
- johnshawler.com/adventures/ is the Cloudflare Worker in `deploy/johnshawler-com/`. It passes through the GitHub Pages build, so releases need no redeploy; run `npx wrangler deploy` in that folder only when the Worker's own code changes.
- The course backend is described by its own guide, https://trainer-test.thetamusic.com/ssi/tachikawa/ostest/backend/overview.html, the single source of truth for every Adventures game. To switch backends, set `BACKEND` in `src/config.js` and rebuild the page ([instructions](docs/backend.md)). The game never fetches the guide.
- On the test page, choosing a test student loads the course levels, question types and questions from the backend. The game saves each answer so the student can resume a climb. Reset progress deletes the saved playthrough and keeps the student's learning history. See `src/backend.js` for the connection and `src/realm-play.js` for how the game assigns questions to islands.
- Everything is on the `main` branch. To try a change before releasing it, put it on the test page at https://johnshawler.com/adventures/test/ (the Worker in `deploy/test-page/`). Publish it with `python3 publish-test.py "What changed"`, which commits and pushes the source but leaves `index.html`, the real game, alone. Run `release.py` to bring it to the real game.
- Both scripts add each published change to the [project board](https://github.com/users/johnshawler/projects/1): In Progress while it is only on the test page, Done once it is in the real game.

URL options: `?size=1920x1080` renders at a higher resolution (default 1280x720); `?shadow=4096` uses a sharper shadow map.
