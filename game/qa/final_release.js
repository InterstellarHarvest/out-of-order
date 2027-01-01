// The final release artwork corrections (game docs/121, storyboard docs/162) on top of the chapter art records.
//
// Each chapter's provenance file keeps the record of the image that was approved with the chapter. Fourteen of those images
// were later corrected at the same path, with the owner's approval; art/final_release.provenance.json holds the corrected
// bytes and names the bytes they supersede. `current(records)` returns the records as they must be installed now:
//   - a record of a corrected file must name exactly the superseded bytes (it throws otherwise), and then expects the
//     corrected ones, from the approved package;
//   - every other record is returned as it is.
// So a suite that compares files with its records still pins every byte: nothing is skipped or allowed.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const PROV = JSON.parse(fs.readFileSync(path.join(ROOT, 'art/final_release.provenance.json'), 'utf8'));
const byPath = new Map(PROV.images.filter((r) => r.supersedes).map((r) => [r.path, r]));

function current(records) {
  return records.map((r) => {
    const c = byPath.get(r.path);
    if (!c) return r;
    const blob = r.gitBlob || r.sourceGitBlob;
    if (r.sha256 !== c.supersedes.sha256 || (blob && blob !== c.supersedes.gitBlob)) throw new Error(r.path + ': ' + c.issue + ' supersedes ' + c.supersedes.sha256 + ', but this record names ' + r.sha256);
    const now = { ...r, sha256: c.sha256, bytes: c.bytes, colorType: c.colorType, correctedBy: c.issue };
    if (r.gitBlob) now.gitBlob = c.gitBlob;
    if (r.sourceGitBlob) now.sourceGitBlob = c.gitBlob;
    if (r.source && typeof r.source === 'object') now.source = c.source;
    if (r.registered) now.registered = c.registered;
    // A reuse that was corrected has a picture of its own now.
    if (r.reuse) { delete now.reuse; now.reuseBefore = r.reuse; }
    return now;
  });
}
// The SHA-256 a production file must have now, given the one it was approved with.
const sha = (file, approved) => current([{ path: file, sha256: approved }])[0].sha256;
// The same for a git blob: an older record of the file must name the superseded blob.
function gitBlob(file, approved) {
  const c = byPath.get(file);
  if (!c) return approved;
  if (approved !== c.supersedes.gitBlob) throw new Error(file + ': ' + c.issue + ' supersedes blob ' + c.supersedes.gitBlob + ', but this record names ' + approved);
  return c.gitBlob;
}

// The built story as it was before the corrections: every recorded binding change (game/qa/fixtures/final_release_bindings.json)
// undone, and nothing else. It throws when the story does not hold exactly the recorded correction, so a suite that compares
// `before(story)` with an earlier game main still pins every node, state and path.
const BINDINGS = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/final_release_bindings.json'), 'utf8')).bindings;
function before(story) {
  const s = JSON.parse(JSON.stringify(story));
  for (const b of BINDINGS) {
    const at = b.at.slice(0, -1).reduce((o, k) => o[k], s), key = b.at[b.at.length - 1];
    if (JSON.stringify(at[key]) !== JSON.stringify(b.now)) throw new Error('final release binding ' + b.at.join(' > ') + ' is not the recorded one');
    if ('was' in b) at[key] = b.was; else delete at[key];
  }
  return s;
}

module.exports = { PROV, BINDINGS, before, byPath, current, sha, gitBlob, added: PROV.images.filter((r) => !r.supersedes) };
