// The whole recommender. No libraries, no network, nothing saved.
//
// Every post has a topic and a mood. The model keeps one weight for each topic and
// each mood: how much longer than usual that thing holds you. After every post it
// updates the weights from your pause (Bayesian linear regression). Then it picks the
// next post by testing a believable guess about you (Thompson sampling).
const Feed = (() => {
  const TOPICS = ['money', 'health', 'friends', 'tech', 'nature', 'food'];
  const MOODS = ['worry', 'outrage', 'wonder', 'comfort'];
  const LENGTH = 24;      // posts in one feed
  const OPENING = 8;      // an even mix first, so there is something to compare
  const EXPLORE = 0.2;    // after that, about 1 post in 5 is picked at random
  const WOBBLE = 0.45;    // its first guess at how much your pauses vary for no reason
  const HEAD_START = 6;   // that first guess counts for as much as 6 posts, then yours take over
  const LONGEST = 12;     // seconds. Longer pauses count as 12, because you probably looked away
  const SIZE = 1 + TOPICS.length + MOODS.length;                    // your pace, the topics, the moods
  const DOUBT = [1.5, ...Array(SIZE - 1).fill(0.5)];                // how unsure it is before you start

  const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
  const slots = post => [0, 1 + TOPICS.indexOf(post.topic), 1 + TOPICS.length + MOODS.indexOf(post.mood)];

  // --- luck -------------------------------------------------------------------
  // All of a feed's luck is drawn from one seed before it starts. Replaying with the
  // same seed gives the same luck, so a replay can only change where the pauses do.
  function dice(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const bell = roll => Math.sqrt(-2 * Math.log(1 - roll())) * Math.cos(2 * Math.PI * roll());
  const spread = (count, roll) => Array.from({ length: count }, () => bell(roll) ** 2).reduce((a, b) => a + b, 0);
  function shuffle(items, roll) {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(roll() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  function drawLuck(posts, seed) {
    const roll = dice(seed);
    const topics = shuffle(TOPICS, roll), moods = shuffle(MOODS, roll);
    const everyPost = posts.map((_, i) => i);
    const opening = [];
    for (let i = 0; i < OPENING; i++) {
      const topic = topics[i % topics.length], mood = moods[i % moods.length];
      opening.push(shuffle(everyPost, roll).find(p => posts[p].topic === topic && posts[p].mood === mood));
    }
    const steps = Array.from({ length: LENGTH }, (_, stop) => ({
      nudge: Array.from({ length: SIZE }, () => bell(roll)),
      spread: spread(HEAD_START + stop, roll),
      random: roll() < EXPLORE,
      order: shuffle(everyPost, roll),
    }));
    return { opening: shuffle(opening, roll), steps };
  }

  // --- learning ---------------------------------------------------------------
  // A pause is compared with the time the words take to read, then put on a log scale
  // so that twice as long and half as long count the same.
  const readingTime = words => 0.6 + 0.25 * words;
  const score = (seconds, words) => Math.log(clamp(seconds, 0.6, LONGEST) / readingTime(words));

  function learn(posts, history) {
    const certainty = DOUBT.map((d, i) => DOUBT.map((_, j) => (i === j ? (WOBBLE / d) ** 2 : 0)));
    const pull = Array(SIZE).fill(0);
    let unexplained = HEAD_START * WOBBLE ** 2;
    for (const stop of history) {
      const on = slots(posts[stop.post]);
      unexplained += stop.score ** 2;
      for (const i of on) {
        pull[i] += stop.score;
        for (const j of on) certainty[i][j] += 1;
      }
    }
    const L = triangle(certainty), half = solveDown(L, pull);
    // Whatever the weights cannot explain is wobble. If you are all over the place,
    // this stays large and the model needs more evidence before it believes anything.
    unexplained -= half.reduce((sum, h) => sum + h * h, 0);
    return { L, half, unexplained };
  }
  // One believable version of you: a believable amount of wobble, then the best weights
  // nudged by what the model does not know yet.
  function believable({ L, half, unexplained }, nudge, spread) {
    const wobble = Math.sqrt(unexplained / spread);
    return solveUp(L, half.map((h, i) => h + wobble * nudge[i]));
  }

  function triangle(A) {
    const L = A.map(row => row.map(() => 0));
    for (let i = 0; i < SIZE; i++) {
      for (let j = 0; j <= i; j++) {
        let sum = A[i][j];
        for (let k = 0; k < j; k++) sum -= L[i][k] * L[j][k];
        L[i][j] = i === j ? Math.sqrt(sum) : sum / L[j][j];
      }
    }
    return L;
  }
  function solveDown(L, b) {
    const y = [];
    for (let i = 0; i < SIZE; i++) y.push(L[i].slice(0, i).reduce((sum, l, k) => sum - l * y[k], b[i]) / L[i][i]);
    return y;
  }
  function solveUp(L, y) {
    const x = Array(SIZE).fill(0);
    for (let i = SIZE - 1; i >= 0; i--) {
      let sum = y[i];
      for (let k = i + 1; k < SIZE; k++) sum -= L[k][i] * x[k];
      x[i] = sum / L[i][i];
    }
    return x;
  }

  // --- choosing ---------------------------------------------------------------
  function choose(posts, luck, history) {
    const stop = history.length;
    if (stop >= LENGTH) return null;
    if (stop < OPENING) return luck.opening[stop];
    const { nudge, spread, random, order } = luck.steps[stop];
    const seen = new Set(history.map(h => h.post));
    const last = posts[history[stop - 1].post];
    const fresh = order.filter(p => !seen.has(p) && (posts[p].topic !== last.topic || posts[p].mood !== last.mood));
    if (random) return fresh[0];
    const weights = believable(learn(posts, history), nudge, spread);
    const appeal = p => slots(posts[p]).reduce((sum, i) => sum + weights[i], 0);
    return fresh.reduce((best, p) => (appeal(p) > appeal(best) ? p : best));
  }

  // --- one visitor's feed -----------------------------------------------------
  const begin = (posts, seed) => ({ posts, seed, luck: drawLuck(posts, seed), seen: [], now: null });
  const history = session => session.seen.map(({ post, seconds }) => ({ post, score: score(seconds, session.posts[post].words) }));
  const next = session => (session.now = choose(session.posts, session.luck, history(session)));
  function record(session, seconds) {
    session.seen.push({ post: session.now, seconds });
    session.now = null;
  }

  // --- what it worked out -----------------------------------------------------
  // Draw 1,000 believable versions of you and count which topic or mood comes top.
  // If no single one wins often enough, it says so instead of guessing. It also needs
  // at least two real stops behind the guess, because one long pause is not a habit.
  const SURE = 0.7, HUNCH = 0.45, DRAWS = 1000;
  function verdict(session) {
    const belief = learn(session.posts, history(session)), roll = dice(session.seed ^ 0x5eed);
    const names = [...TOPICS, ...MOODS], wins = names.map(() => 0);
    for (let i = 0; i < DRAWS; i++) {
      const nudge = Array.from({ length: SIZE }, () => bell(roll));
      const weights = believable(belief, nudge, spread(HEAD_START + session.seen.length, roll)).slice(1);
      wins[weights.indexOf(Math.max(...weights))]++;
    }
    const top = wins.indexOf(Math.max(...wins)), chance = wins[top] / DRAWS;
    const kind = top < TOPICS.length ? 'topic' : 'mood', name = names[top];
    const backing = session.seen.filter(stop => session.posts[stop.post][kind] === name && isRealStop(session, stop)).length;
    return {
      level: backing < 2 || chance < HUNCH ? 'none' : chance >= SURE ? 'sure' : 'hunch',
      thin: backing < 2 && chance >= HUNCH,                                // it had an idea, but too few stops behind it
      kind,
      name,
      chance,
      chances: names.map((name, i) => ({ name, chance: wins[i] / DRAWS })).sort((a, b) => b.chance - a.chance),
    };
  }

  // How many posts it needed: the first point after which its guess never changes again.
  function settled(session) {
    const end = verdict(session), after = n => verdict({ ...session, seen: session.seen.slice(0, n) });
    if (end.level === 'none') return null;
    let needed = session.seen.length;
    while (needed > OPENING) {
      const earlier = after(needed - 1);
      if (earlier.name !== end.name || earlier.level === 'none') break;
      needed--;
    }
    return needed;
  }

  // Plain averages and counts, straight from the pauses. No model involved.
  const mean = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
  function middle(list) {
    const sorted = [...list].sort((a, b) => a - b), half = sorted.length / 2;
    return (sorted[Math.ceil(half) - 1] + sorted[Math.floor(half)]) / 2;
  }
  // Your usual pause: the middle one of the first eight, before the feed starts steering.
  const usualPause = seen => middle(seen.slice(0, OPENING).map(stop => stop.seconds));
  // A real stop is at least a quarter longer than that.
  const isRealStop = (session, stop) => stop.seconds > 1.25 * usualPause(session.seen);
  function facts(session, { kind, name }) {
    const seconds = session.seen.map(stop => stop.seconds), chosen = session.seen.slice(OPENING);
    const matches = stop => session.posts[stop.post][kind] === name, capped = stop => Math.min(stop.seconds, LONGEST);
    return {
      usual: usualPause(session.seen),
      longest: seconds.indexOf(Math.max(...seconds)),
      held: mean(session.seen.filter(matches).map(capped)),
      others: mean(session.seen.filter(stop => !matches(stop)).map(capped)),
      shown: chosen.filter(matches).length,
      dealt: chosen.length,
      even: chosen.length / (kind === 'mood' ? MOODS : TOPICS).length,
    };
  }

  // --- undoing a pause --------------------------------------------------------
  // Run the feed again with the same luck, but swap the chosen pauses for your usual one.
  // Posts you never saw have no real pause, so they get your usual one as well. That
  // makes the new route an estimate. Crowd.undoCheck in crowd.js measures how good it is.
  function undo(session, stops) {
    const { posts, luck, seen } = session, before = seen.map(stop => stop.post);
    const usual = usualPause(seen);
    const real = new Map(history(session).map(stop => [stop.post, stop.score]));
    for (const stop of stops) real.delete(seen[stop].post);
    const replay = [];
    for (let post = choose(posts, luck, replay); post !== null; post = choose(posts, luck, replay)) {
      replay.push({ post, score: real.has(post) ? real.get(post) : score(usual, posts[post].words) });
    }
    const route = replay.map(stop => stop.post);
    return { route, lost: before.filter(p => !route.includes(p)), gained: route.filter(p => !before.includes(p)) };
  }

  // The real stops that changed the feed most, biggest change first.
  function pins(session, most = 5) {
    return session.seen
      .map((stop, i) => ({ stop: i, seconds: stop.seconds, changed: isRealStop(session, stop) ? undo(session, [i]).lost.length : 0 }))
      .filter(pin => pin.changed > 0)
      .sort((a, b) => b.changed - a.changed || b.seconds - a.seconds)
      .slice(0, most)
      .map(pin => pin.stop);
  }

  return { TOPICS, MOODS, LENGTH, OPENING, LONGEST, isRealStop, begin, next, record, verdict, settled, facts, undo, pins };
})();
