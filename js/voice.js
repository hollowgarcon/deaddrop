// Who says what, and when. Recorded lines (ElevenLabs), one speaker at a time.
import * as A from './audio.js';
const R = (a, b) => a + Math.random() * (b - a);
export const TXT = {
  voss: { r0: 'Nothing personal, Kade. The board wants you gone.', r2: 'The tower keeps what was here before.', r3: 'Every floor down is another year back.', r5: 'Climb back up, Kade. Please.', r6: 'There is nothing below this. Stop.', r7: 'I said there was nothing below. I never said it was empty.',
    m0: 'Ten years I signed your checks. I know how you move, Kade.', m1: 'Those people died before you were born. Strange how they still bleed.', m2: 'I watched this show as a boy. He always won.', m3: 'Kray never surrendered. I’ve had lunch with him. Dull man.', m4: 'Everyone who fell from this tower landed somewhere. I just started collecting.', m5: 'How long have you been falling? My watch says four minutes.', m6: 'That man has never lost a duel. I would know. I lost one.',
    a0: 'Brandt was expensive. Fine. Let’s see how deep you go.', a1: 'You shot Silvio? I liked Silvio.', a2: 'And we’re off the air.', a3: 'You’re enjoying this. Admit it.', a4: 'Stop dropping, Kade. I can’t see you down there.', a5: 'Something down there is holding your rope. It isn’t me.', a6: 'So you beat him. Then it has to be me.',
    in: 'Hello, Kade. I brought my own rope.', e1: 'You’re not the only one who learned to use a blade.', e2: 'Let’s go back further. Or forward. I lose track.', e3: 'House rules, Kade. And the house is mine!', e4: 'Home again. One of us is staying here.', t1: 'I trained you better than that.', t2: 'You always drop your left shoulder.', t3: 'The board didn’t ask for this. I did!', t4: 'Look down! There’s still no ground!', t5: 'You could have just fallen, like everyone else.', s1: 'Good. There you are.', s2: 'That one hurt. Congratulations.', s3: 'You’re not supposed to win this!', win: 'Goodbye, Kade. Again.', win2: 'Get up. I’m not finished.', die: 'Let go of the rope, Kade. It’s quiet down here.', again: 'Same time tomorrow, Kade?' },
  kade: { r1: 'Voss, why is there a casino under your office?', r4: 'You knew what this place was.', k0: 'Then you know I don’t miss.', duel: 'You talk too much, Voss.', end: 'I’ll take the stairs.' },
  brandt: { in: 'Kade. You should’ve taken the stairs.', t1: 'Hold still and this is quick!', t2: 'This shield has stopped better men than you.', t3: 'You’re getting tired. I can hear it on the rope.', s1: 'Lucky shot!', s2: 'Is that all you’ve got?', half: 'All units, on me! Now!', win: 'Target’s down. Somebody call Voss.', die: 'Voss said you’d be easy.' },
  pitboss: { in: 'Hey! Nobody hangs out on Silvio’s windows!', t1: 'Pick a Silvio, any Silvio!', t2: 'The house always wins, pal.', t3: 'You’re bleeding on my windows!', s1: 'Ow! This is Italian silk!', s2: 'Okay. Now I’m mad!', half: 'Deal him out, boys! All the way out!', win: 'And that’s the game, folks.', die: 'I should’ve folded.' },
  host: { in: 'And we’re live! Give it up for tonight’s unlucky contestant!', t1: 'Don’t touch that dial!', t2: 'Ooh, so close! But no prize.', t3: 'Smile! You’re on every set in America!', s1: 'Not the face!', s2: 'Cut! Cut! Go to commercial!', half: 'Ratings are dropping. Time to kill off a character.', win: 'And that’s our show, folks!', die: 'Please stand by.', western: 'Howdy, partner!', space: 'Meanwhile, in outer space!', cook: 'And now, something’s burning!', horror: 'Tonight’s feature. You, screaming.' },
  general: { in: 'A single man on a rope. They insult me.', t1: 'You have no cover out there. None!', t2: 'Every window is a firing position!', t3: 'Dig in? There is nowhere to dig!', s1: 'I have been hit before!', s2: 'Hold the line! Hold it!', half: 'Throw everything at him. Everything!', win: 'Mark him off the map.', die: 'The war was almost won.', raid: 'Bombers! Bring down the whole wall!', gun: 'Load the field gun!' },
  illusionist: { in: 'Watch the man on the rope. He is about to vanish.', t1: 'Which one of me is real? Ask the mirror.', t2: 'You’re looking at the wrong hand.', t3: 'Applause would be polite.', s1: 'You weren’t supposed to see that!', s2: 'Clever. Very clever.', half: 'For my next trick, I’ll need a body.', win: 'And like that, he’s gone.', die: 'That mirror never could keep a secret.' },
  captain: { in: 'So you’re what’s been scratching at my hull!', t1: 'Swing, damn you! Swing!', t2: 'The sea’s patient, boy. I’m not!', t3: 'I’ve drowned prettier than you!', s1: 'You’ll pay for that in teeth!', s2: 'Is that all the powder you have?', half: 'Enough guns! I’ll gut you myself!', win: 'Feed him to the deep.', die: 'Take the wheel, lad. I’m done.', side: 'Give him the broadside!' },
  shogun: { in: 'You have come a long way down.', t1: 'Do not take your eyes off the blade.', t2: 'Too slow!', t3: 'The wind is carrying your end.', s1: 'Well struck.', s2: 'Not yet!', half: 'Now I fight in earnest!', win: 'Rest in peace.', die: 'It was a good fight.' },
};
const BOSS = ['brandt', 'pitboss', 'host', 'general', 'illusionist', 'captain', 'shogun', 'voss'], ARR = [['voss', 'r0'], ['kade', 'r1'], ['voss', 'r2'], ['voss', 'r3'], ['kade', 'r4'], ['voss', 'r5'], ['voss', 'r6'], ['voss', 'r7']];
// importance: 3 is story and always gets said, 2 is a reaction, 1 is a taunt and gives way to anything
export class Voice {
  constructor(g) { A.voxPre(ARR.slice(0, 2).map((a) => a.join('_'))); this.g = g; this.q = []; this.cur = null; this.reset(); }
  reset() { this.bag = []; this.taunt = 5; this.sn = 0; this.sT = 0; this.half = 0; }
  load(k) { const n = []; for (const w of [BOSS[k], 'voss', 'kade']) for (const id in TXT[w] || {}) { const c = id[0], d = +id.slice(1); if (w === BOSS[k] || (c === 'r' && d === k) || (c === 'm' && d === k) || (c === 'a' && d === k) || (k === 0 && id === 'k0') || (k === 7 && w === 'kade' && !/\d/.test(id))) n.push(w + '_' + id); } const first = ARR[k].join('_'); A.voxLoad([first, ...n.filter((x) => x !== first)]); if (ARR[k + 1]) A.voxPre([ARR[k + 1].join('_')]); }
  say(w, id, p = 1, wait = 0) {
    const t = TXT[w]?.[id]; if (!t) return; const c = this.cur; if (p < 3) { if (this.q.length || (c && c.p >= p)) return; if (c) this.stop(); } else { if (c && c.p < 3) this.stop(); this.q = this.q.filter((x) => x.p === 3); }
    this.q.push({ w, id, p, t, wait });
  }
  stop() { A.voxStop(); this.cur = null; this.g.subtitle(''); }
  hush() { this.q = []; if (this.cur) this.stop(); else this.g.subtitle(''); }
  tick(dt) {
    if (this.cur && (this.cur.d -= dt) <= 0) { this.cur = null; this.g.subtitle(''); } this.sT -= dt;
    if (!this.cur && this.q.length && (this.q[0].wait -= dt) <= 0 && !(A.voxWait(this.q[0].w + '_' + this.q[0].id) && (this.q[0].hold = (this.q[0].hold || 0) + dt) < 5)) { const l = this.cur = this.q.shift(), b = this.g.boss, d = A.vox(l.w + '_' + l.id, l.w === BOSS[this.g.k] && b && l.id[0] !== 'r' ? b.pan() * 0.6 : 0); l.d = d ? d + 0.3 : 1.4 + l.t.length * 0.05; this.g.subtitle(l.t); }
    const b = this.g.boss; if (!b?.alive || this.g.state !== 'play') return; const w = b.type; if (!this.half && b.hp < b.max * (w === 'captain' ? 0.55 : 0.5)) { this.half = 1; this.say(w, 'half', 3); }
    if (!this.cur && !this.q.length && (this.taunt -= dt) < 0) { this.taunt = w === 'voss' ? R(5, 7.5) : R(6.5, 10); if (!this.bag.length) this.bag = Object.keys(TXT[w]).filter((k) => /^t\d/.test(k)).sort(() => Math.random() - 0.5); this.say(w, this.bag.pop(), 1); }
  }
  // ---- cues from the game
  arrive(k) { this.reset(); this.load(k); this.say(...ARR[k], 3, k ? 0.4 : 0.8); }
  floor(k) { this.say('voss', 'm' + k, 3, 0.8); if (k === 0) this.say('kade', 'k0', 3, 0.2); }
  enter(b) { this.reset(); this.say(b.type, 'in', 3); if (b.type === 'voss') this.say('kade', 'duel', 3, 0.25); }
  hit(b) { if (this.sT > 0) return; this.sT = 3.5; const n = b.type === 'voss' ? 3 : 2; this.say(b.type, 's' + (this.sn++ % n + 1), 2); }
  down() { const b = this.g.boss; if (b?.alive) this.say(b.type, 'win', 3); }
  up() { if (this.g.boss?.type === 'voss') this.say('voss', 'win2', 3); }
  dead(b, k) { this.q = []; if (this.cur) this.stop(); this.say(b.type, 'die', 3); if (b.type === 'voss') this.say('kade', 'end', 3, 0.7); else this.say('voss', 'a' + k, 3, 0.35); }
}
