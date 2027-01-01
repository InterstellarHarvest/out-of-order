// Are all 42 approved deaths there, each once and no other (docs/134, FR82)? The fixed list of ids is
// fixtures/expected-fatalities.json; the popup list under test is never compared with itself.
//   compare(ids)     what is wrong with a list of ids: { missing, twice, unexpected, ok }
//   fromStory(story) the deaths the story itself has: its nodes that end the game and offer only BEGIN AGAIN,
//                    without the two surviving endings
'use strict';
const { fatalities: EXPECTED, survivors: SURVIVORS } = require('./fixtures/expected-fatalities.json');

function compare(ids) {
  const missing = EXPECTED.filter((id) => !ids.includes(id)), unexpected = [...new Set(ids.filter((id) => !EXPECTED.includes(id)))], twice = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
  return { missing, twice, unexpected, ok: EXPECTED.length === 42 && new Set(EXPECTED).size === 42 && !missing.length && !twice.length && !unexpected.length };
}
function fromStory(story) {
  const last = Object.entries(story.chapters).flatMap(([c, ch]) => Object.entries(ch.nodes).filter(([, n]) => n.end && n.choices.every((x) => x.restart)).map(([id]) => c + ':' + id));
  return { fatalities: last.filter((id) => !SURVIVORS.includes(id)), survivors: SURVIVORS.filter((id) => last.includes(id)) };
}
module.exports = { EXPECTED, SURVIVORS, compare, fromStory };
