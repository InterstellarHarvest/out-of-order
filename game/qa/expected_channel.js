// The build channel QA requires, and whether a build or a page agrees with it (docs/135, FR85).
//
// The requirement is game/qa/expected-channel.json, set by hand. It is never read from the build under test: a build cannot
// certify itself. There is no environment setting and no default: a missing or unknown value throws.
//   preview   channel preview; chapters draft or approved; the draft stamp shows everywhere
//   approved  channel approved; every chapter approved; no draft stop; the stamp shows nowhere
// Each function returns the list of problems; empty means it agrees.
'use strict';
const fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, 'expected-channel.json'), CHANNELS = ['preview', 'approved'], STATUSES = ['draft', 'approved'];

// Who the story is, apart from its approval. A change of status alone never changes any of it (docs/135 section 11).
const IDENTITY = {
  story: 'the-acceptable-error', contentHash: 'bda2d36be529b3ca3419ee620abb1e00cffbaec694c7f59e98514beaf5de35b2', version: 198847799, nodes: 954, choices: 2221, fatalEnds: 42,
  chapters: [
    { id: 'prologue-00', title: 'Prologue — The Last Good Day', file: 'chapters/prologue-00.draft.json' },
    { id: 'chapter-01', title: 'Chapter 1 — House of Tomorrow', file: 'chapters/chapter-01.draft.json' },
    { id: 'chapter-02', title: 'Chapter 2 — Biology Park', file: 'chapters/chapter-02.draft.json' },
    { id: 'chapter-03', title: "Chapter 3 — The People's Pavilion", file: 'chapters/chapter-03.reboot-candidate.json' },
    { id: 'chapter-04', title: 'Chapter 4 — Something Old, Something Sold', file: 'chapters/chapter-04.wip.json' },
    { id: 'chapter-05', title: 'Chapter 5 — For Your Protection', file: 'chapters/chapter-05.draft.json' },
    { id: 'chapter-06', title: 'Chapter 6 — At Your Service', file: 'chapters/chapter-06.draft.json' },
    { id: 'chapter-07', title: 'Chapter 7 — Going Nowhere', file: 'chapters/chapter-07.draft.json' },
    { id: 'chapter-08', title: 'Chapter 8 — There Goes the Neighborhood', file: 'chapters/chapter-08.draft.json' },
    { id: 'chapter-09', title: 'Chapter 9 — Home, Sweet Home', file: 'chapters/chapter-09.draft.json' }]
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function known(channel, where) {
  if (!CHANNELS.includes(channel)) throw new Error(where + ': the expected channel is ' + JSON.stringify(channel) + ' (use "preview" or "approved")');
  return channel;
}
function expected(file) {
  let j;
  try { j = JSON.parse(fs.readFileSync(file || FILE, 'utf8')); } catch (e) { throw new Error((file || FILE) + ': cannot read the expected channel (' + e.message + ')'); }
  return known(j && j.channel, file || FILE);
}

// A build record (CYOA_STORY_BUILD) against a channel.
function buildProblems(channel, build) {
  known(channel, 'buildProblems');
  if (!build || typeof build !== 'object') return ['no build record'];
  const out = [], list = Array.isArray(build.chapters) ? build.chapters : [];
  if (!CHANNELS.includes(build.channel)) out.push('the build names no known channel: ' + JSON.stringify(build.channel));
  else if (build.channel !== channel) out.push('the build is ' + build.channel + ', ' + channel + ' is required');
  if (!list.length) out.push('the build lists no chapters');
  list.forEach((c) => {
    if (!c || !STATUSES.includes(c.status)) out.push('chapter ' + (c && c.id) + ' has no known status: ' + JSON.stringify(c && c.status));
    else if (channel === 'approved' && c.status !== 'approved') out.push('chapter ' + c.id + ' is ' + c.status + ' in a build required to be approved');
  });
  if (!Array.isArray(build.draftStops)) out.push('the build does not say whether it has draft stops');
  else if (channel === 'approved' && build.draftStops.length) out.push('draft stops: ' + build.draftStops.join(', '));
  if (channel === 'approved' && Array.isArray(build.art) && build.art.some((a) => a.binding)) out.push('art is still bound pending integration');
  return out;
}
// The real game only: the same story as before, and the statuses the storyboard manifest has now.
function identityProblems({ story, build }, manifest) {
  const out = [], want = (name, a, b) => { if (!same(a, b)) out.push(name + ' is ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b)); }, names = (l, k) => (l || []).map((c) => k.map((x) => c[x]));
  want('story', [story.id, build.story], [IDENTITY.story, IDENTITY.story]);
  want('content hash', build.contentHash, IDENTITY.contentHash);
  want('version', [story.version, build.version], [IDENTITY.version, IDENTITY.version]);
  want('profile', story.profile, 'production');
  const nodes = Object.values(story.chapters).flatMap((c) => Object.values(c.nodes));
  want('nodes and choices', [nodes.length, nodes.reduce((n, x) => n + x.choices.length, 0)], [IDENTITY.nodes, IDENTITY.choices]);
  want('fatal ends', (build.fatalEnds || []).length, IDENTITY.fatalEnds);
  want('chapters of the build', names(build.chapters, ['id', 'title']), names(IDENTITY.chapters, ['id', 'title']));
  want('chapters of the manifest', names(manifest.chapters, ['id', 'title', 'file']), names(IDENTITY.chapters, ['id', 'title', 'file']));
  want('statuses of the build', names(build.chapters, ['id', 'status']), names(manifest.chapters, ['id', 'status']));
  return out;
}

// What a game page loaded and shows. Runs in the page.
function look() {
  const n = document.getElementById('draftStamp'), r = n && n.getBoundingClientRect(), stage = document.getElementById('stage'), kids = Array.from(stage.children), G = window.CYOA_GAME, b = window.CYOA_STORY_BUILD;
  const at = (e) => [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight];
  return { build: b && { channel: b.channel, chapters: b.chapters, draftStops: b.draftStops, contentHash: b.contentHash, story: b.story, version: b.version }, chapter: G.state.chapter,
    data: { channel: document.body.dataset.channel, draft: document.body.dataset.draft, story: document.body.dataset.story, content: document.body.dataset.content }, title: document.title,
    stamp: n ? { shown: r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden' && +getComputedStyle(n).opacity > 0, text: n.dataset.text || '', label: n.getAttribute('aria-label') || '', box: at(n),
      under: ['overlay', 'shell'].every((id) => !document.getElementById(id) || kids.indexOf(n) < kids.indexOf(document.getElementById(id))) } : null,
    takesInput: !!n && (!!n.onclick || n.tabIndex >= 0) };
}
const upper = (s) => String(s).toUpperCase().replace(/[\u2012-\u2015]/g, '-');
function pageProblems(channel, v) {
  const out = buildProblems(channel, v.build), b = v.build || {}, c = (b.chapters || []).find((x) => x.id === v.chapter);
  if (v.data.channel !== b.channel) out.push('the page says channel ' + JSON.stringify(v.data.channel) + ', its build ' + JSON.stringify(b.channel));
  if (!b.contentHash || v.data.content !== b.contentHash.slice(0, 12) || v.data.story !== b.story) out.push('the page does not name the build it loaded');
  if (!c) return out.concat('the chapter on show, ' + v.chapter + ', is not in the build record');
  if (channel === 'approved') {
    if (v.data.draft !== 'false') out.push('the page calls itself a draft');
    if (v.stamp && v.stamp.shown) out.push('a draft stamp is on show');
    if (v.title !== 'Out of Order') out.push('the window title is ' + JSON.stringify(v.title));
    return out;
  }
  const text = 'DRAFT PLAYABLE PREVIEW - NOT APPROVED CANON\n' + upper(c.id + ': ' + c.title) + (c.status === 'approved' ? '' : ' [' + upper(c.status) + ']') + ' - BUILD ' + upper(String(b.contentHash).slice(0, 8)), s = v.stamp;
  if (v.data.draft !== 'true') out.push('the page does not call itself a draft');
  if (!s || !s.shown) out.push('no draft stamp is on show');
  else {
    if (s.text !== text || s.label !== text.replace('\n', '. ')) out.push('the stamp reads ' + JSON.stringify(s.text) + ', expected ' + JSON.stringify(text));
    if (!s.under) out.push('the stamp is not under the panels');
    if (s.box[0] < 40 || s.box[1] < 45 || s.box[0] + s.box[2] > 1275 || s.box[1] + s.box[3] > 400) out.push('the stamp is outside the scene window: ' + s.box);
    if (v.takesInput) out.push('the stamp takes input');
  }
  if (v.title !== 'Out of Order - DRAFT playable preview: ' + c.title + ' (not approved canon)') out.push('the window title is ' + JSON.stringify(v.title));
  return out;
}

module.exports = { CHANNELS, IDENTITY, FILE, expected, buildProblems, identityProblems, look, pageProblems };
