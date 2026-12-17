import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../../../' + path, import.meta.url), 'utf8');
const story = read('storyline/STORYLINE.md');
const idea = read('idea/IDEA.md');
const spec = read('SPEC.md');
const count = JSON.parse(read('storyline/scenes.json')).scenes;
const [timeline, style] = story.split('\n## Scenes\n')[1].split('\n## Look and sound\n');
const [intro, ...scenes] = timeline.split(/^### Scene /m);
const scene = n => scenes[n - 1];
const action = n => scene(n).split('**Voice**')[0];
const range = text => text.match(/^\*\*(\d+)–(\d+) seconds/m).slice(1).map(Number);
const quotes = text => [...text.matchAll(/“([^”]+)”/g)].map(m => m[1]);

test('The shorter revenue scene leaves no gap or overlap before the return to the shop', () => {
  assert.equal(scenes.length, count);
  let cut = 0;
  for (const [i, text] of scenes.entries()) {
    const id = String(i + 1).padStart(2, '0');
    assert.equal(text.slice(0, 2), id);
    const [start, end] = range(text);
    assert.equal(start, cut, 'Cut into Scene ' + id);
    assert.ok(end > start, 'Duration of Scene ' + id);
    cut = end;
  }
  const limits = idea.match(/a video of (\d+) to (\d+) minutes/).slice(1).map(Number);
  assert.ok(limits[0] * 60 <= cut && cut <= limits[1] * 60);
  assert.equal(cut, Number(intro.match(/run for (\d+) seconds/)[1]));
});

test('Each scene has one shared read and both compositions, including the revised ending', () => {
  assert.match(idea, /Portrait \+ landscape/);
  for (const text of scenes) {
    assert.equal([...text.matchAll(/^\*\*Voice\*\* “[^”]+”$/gm)].length, 1, text.slice(0, 2));
    assert.match(text, /\*\*Portrait\*\* \S.+?\*\*Landscape\*\* \S.+/s);
  }
  assert.equal(timeline.match(/^\*\*Closing voice\*\*/gm)?.length, 1);
  assert.match(style, /9:16 and 16:9/);
});

test('The first tap rule survives author approval, voting and the Factory test', () => {
  assert.match(action(3), /“Hivemind”.*“Dream Room”.*“Post”/s);
  assert.match(action(4), /“Show who tapped first\.”.*“Ice · Ben”/s);
  assert.match(action(5), /“One item, one name”.*“Ice · Ben”.*“Approve”.*“Community vote”.*“Vote passed”/s);
  assert.match(action(6), /“Factory”.*“Build”.*“Test”.*Ben’s first/s);
  const result = ['Ice · Ben', 'I’ll bring cups', 'Cups · Liv'];
  for (const n of [1, 6]) assert.deepEqual(quotes(action(n)).filter(q => result.includes(q)), result);
});

test('Only the accepted test earns the illustrated UBAI reward', () => {
  assert.deepEqual(scenes.filter(text => /\bUBAI\b/.test(text)).map(text => text.slice(0, 2)), ['07']);
  assert.match(action(7), /“Test accepted”.*“Reward approved”.*official UBAI coin/s);
  assert.match(scene(7), /member who checked the app earns a UBAI reward/);
});

test('The post-launch share is one conditional sentence, distinct from the test reward', () => {
  assert.match(story.split('## Audience and aim')[0], /After Launch, one sentence about revenue/);
  assert.deepEqual(scenes.filter(text => /\brevenue\b/i.test(text)).map(text => text.slice(0, 2)), ['09']);
  const line = 'If the app earns net revenue, every eligible contributor gets a share in HANS.';
  assert.deepEqual(quotes(scene(9)), [line]);
  assert.doesNotMatch(scene(8) + scene(9), /guarantee|payout/i);
});

test('The community chooses the name before launch and Liv shares that same app', () => {
  assert.match(action(1), /“A fictional example”/);
  const launch = action(8);
  const winner = launch.match(/community’s choice, “([^”]+)”/)[1];
  assert.match(launch, /“Naming contest”.*community’s choice.*“Live”/s);
  const entries = launch.split('“Naming contest”')[1].split('community’s choice')[0];
  assert.ok(quotes(entries).includes(winner), 'Winning name was one of the entries');
  assert.ok(story.split('## Audience and aim')[0].includes('“' + winner + '”'));
  assert.ok(scene(8).includes('picks ‘' + winner + '’'));
  assert.deepEqual(quotes(action(10)).slice(0, 3), ['Share', winner, 'Next week’s host']);
});

test('The revised invitation agrees in the voice and picture and stays readable to the last frame', () => {
  const oldLine = idea.match(/^Closing line — (.+)$/m)[1];
  const invitation = 'Build it. Launch it. All with HANS Society.';
  assert.ok(!timeline.includes(oldLine));
  assert.equal(scene(10).match(/\*\*Closing voice\*\* “([^”]+)”/)[1], invitation);
  const address = spec.match(/^https:\/\/([^\s]+)$/m)[1];
  const credit = spec.match(/\*\*Use this credit\*\* · “([^”]+)”/)[1];
  const frame = action(10).match(/At (\d+) seconds, cut to navy\.(.*)through (\d+) seconds/);
  assert.match(frame[2], /official white H/);
  assert.deepEqual(quotes(frame[2]), [invitation, address, credit]);
  const [start, end] = range(scene(10));
  assert.ok(Number(frame[1]) > start);
  assert.equal(Number(frame[3]), end);
  assert.equal(end - Number(frame[1]), 8);
  assert.match(style, /eight-second end frame/);
});
