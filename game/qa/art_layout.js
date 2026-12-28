// The art/ move of docs/118: older receipts, pinned bindings and builds name an image by its path before the move
// (art/layout-map.json `from`). now(path) is where that image lives today; relocate(value) does it for every string of a
// parsed document. was(path) and before(value) go the other way, so a hash or blob pinned before the move still proves the same
// content; beforeText(text) does it inside a text file. A path the map does not know comes back unchanged.
'use strict';
const MAP = require('../../art/layout-map.json');
const ALL = MAP.moved.concat(MAP.documents); // the images, and the two provenance files that sat beside them
const TO = new Map(ALL.map((m) => [m.from, m.to]));
const now = (p) => TO.get(p) || p;
const FROM = new Map(ALL.map((m) => [m.to, m.from]));
const was = (p) => FROM.get(p) || p;
const each = (fn) => function walk(v) {
  return typeof v === 'string' ? fn(v) : Array.isArray(v) ? v.map(walk)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
};
const relocate = each(now), before = each(was);
const beforeText = (t) => t.replace(/art\/[A-Za-z0-9_./-]+\.(?:png|json)/g, was);
module.exports = { MAP, now, relocate, was, before, beforeText };
