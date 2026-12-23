// Settings for this frontend; rebuild index.html after changing them.
const FRONTEND = 'adventures'; // Identifier used in backend requests.

let BACKEND_HOST = window.location.origin;
if ( ! BACKEND_HOST.includes('thetamusic.com')) {
  BACKEND_HOST = 'https://trainer-test.thetamusic.com';
}

const BACKEND = BACKEND_HOST + '/ssi/tachikawa/ostest/backend/api/'; // Backend API base URL.
const DEFAULT_COURSE_ID = 1;
const FINGERINGS = BACKEND_HOST + '/ssi/tachikawa/exercise/php/fingerpositions.php'; // Where the fingering editor's data is read from.
