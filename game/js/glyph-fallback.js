// Typographic glyph fallbacks for the approved bitmap faces (game issue #27). PRESENTATION ONLY.
//
// The approved faces (the locked atlas and the baked Dialogue / Labels / Objective faces) draw printable
// ASCII only. Canonical text keeps its own characters everywhere it is stored (story, transcript, saves);
// when a face has no glyph for one of these characters, the renderer draws the listed ASCII glyph instead,
// exactly as the death popups already do for dashes (game/content/end-presentations.review.js
// glyphFallback, docs/98). The story importer accepts a character only if every face it is drawn in has it
// or has its fallback. No glyph is invented and no approved font art changes.
(function (root) {
  'use strict';
  var FALLBACK = {
    '—': '-', // em dash
    '–': '-', // en dash
    '’': "'", // right single quotation mark (typographic apostrophe)
    '‘': "'", // left single quotation mark
    'è': 'e', // e grave (boutonniere)
    // Chapter 5 (docs/109, Nate's ruling 3 of 2026-12-04): two signage characters no approved face has.
    '>': '-', // the arrow in LENS OBSTRUCTED -> CLEANING SUSPENDED. (ch5_rest_lens, ch5_rest_rear_hatch)
    '/': '-', // PERIMETER MOTOR — RUN / STOP. (fence_drainage, fence_building_service_room)
    // Chapter 6 (docs/114; owner ruling 2026-12-09): the facilities sign BREAKFAST · LUNCHEON · DINNER (ch6_arrival).
    '·': '-',
    // Chapter 7 (docs/116; owner ruling 1 of 2026-12-19): the taxi fare sign (25¢ / 10¢, ch7_taxi_fare_sign) and the
    // spoken card *SIGH* (ch7_car_manual_empty).
    '¢': 'c',
    '*': '-',
    // Chapter 9 (docs/119): the two reasons written on the bath card, WRITE “ALREADY WET.” and WRITE “PERSONAL.” (ch9_decline).
    // Every face has the straight double quotation mark.
    '“': '"', // left double quotation mark
    '”': '"' // right double quotation mark
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = FALLBACK;
  else root.CYOA_GLYPH_FALLBACK = FALLBACK;
})(this);
