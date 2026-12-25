// Every check for the model, the posts and the undo. Open tests.html to run them in a browser.
const Tests = (() => {
  const list = [];
  const test = (name, body) => list.push({ name, body });
  const same = (got, want) => {
    if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`wanted ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  };
  const ok = (truth, message) => { if (!truth) throw new Error(message); };

  // --- helpers used only by the tests ---
  const TOPICS = ['money', 'health', 'friends', 'tech', 'nature', 'food'];
  const MOODS = ['worry', 'outrage', 'wonder', 'comfort'];
  const DECK = TOPICS.flatMap(topic => MOODS.flatMap(mood => [0, 1, 2].map(() => ({ topic, mood, words: 10 }))));

  // Repeatable luck for pretend visitors, separate from the luck inside the model.
  function dice(seed) {
    let s = seed * 7919 + 13;
    const roll = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    roll(); roll();
    const bell = () => Math.sqrt(-2 * Math.log(roll())) * Math.cos(2 * Math.PI * roll());
    return { roll, bell };
  }
  // A pretend visitor: a usual pace, natural wobble, and things that hold them longer.
  function visitor(seed, holds = {}, wobble = 0.45) {
    const d = dice(seed);
    const pace = 2.2 * Math.exp(0.3 * d.bell());
    return post => pace * (holds[post.topic] || 1) * (holds[post.mood] || 1) * Math.exp(wobble * d.bell());
  }
  function scroll(seed, reader, deck = DECK) {
    const session = Feed.begin(deck, seed);
    for (let post = Feed.next(session); post !== null; post = Feed.next(session)) Feed.record(session, reader(deck[post]));
    return session;
  }
  const route = session => session.seen.map(stop => stop.post);
  // The longest of the first 18 pauses, so there is always some feed left after it.
  const longest = session => session.seen.slice(0, 18).reduce((best, stop, i, all) => (stop.seconds > all[best].seconds ? i : best), 0);
  const seeds = n => Array.from({ length: n }, (_, i) => i + 1);
  const share = (items, check) => items.filter(check).length / items.length;

  // --- choosing the next post ---
  test('a feed is 24 posts long', () => same(route(scroll(1, () => 2)).length, 24));
  test('a feed never repeats a post', () => {
    for (const s of seeds(40)) same(new Set(route(scroll(s, visitor(s, { worry: 2 })))).size, 24);
  });
  test('the first eight posts are an even mix of moods', () => {
    for (const s of seeds(20)) {
      const opening = route(scroll(s, visitor(s))).slice(0, 8).map(p => DECK[p].mood);
      same(MOODS.map(m => opening.filter(x => x === m).length), [2, 2, 2, 2]);
    }
  });
  test('the first eight posts touch every topic', () => {
    for (const s of seeds(20)) same(new Set(route(scroll(s, visitor(s))).slice(0, 8).map(p => DECK[p].topic)).size, 6);
  });
  test('the same luck and the same pauses give the same feed', () => {
    same(route(scroll(5, visitor(9, { food: 2 }))), route(scroll(5, visitor(9, { food: 2 }))));
  });
  test('different pauses give a different feed', () => {
    ok(JSON.stringify(route(scroll(5, visitor(9, { food: 3 })))) !== JSON.stringify(route(scroll(5, visitor(9, { worry: 3 })))), 'both feeds were identical');
  });
  test('someone held by one mood is shown well over an even mix of it', () => {
    const shown = seeds(80).map(s => route(scroll(s, visitor(s, { worry: 2.5 }))).slice(8).filter(p => DECK[p].mood === 'worry').length);
    const average = shown.reduce((a, b) => a + b, 0) / shown.length;
    ok(average > 6, `an even mix is 4 of 16, and it only showed ${average.toFixed(1)}`);
  });
  test('the same topic and mood never come twice in a row once the model is choosing', () => {
    for (const s of seeds(40)) {
      const cells = route(scroll(s, visitor(s, { worry: 2.5, money: 2 }))).map(p => DECK[p].topic + DECK[p].mood);
      cells.forEach((cell, i) => ok(i < 9 || cell !== cells[i - 1], `seed ${s} repeated ${cell} at stop ${i + 1}`));
    }
  });
  test('after the last post there is no next post', () => same(Feed.next(scroll(1, () => 2)), null));

  // --- guessing what holds you ---
  const guesses = (n, holds, wobble) => seeds(n).map(s => Feed.verdict(scroll(s, visitor(s, holds, wobble))));
  test('a clear mood is named', () => {
    const right = share(guesses(80, { worry: 2.5 }), v => v.level !== 'none' && v.name === 'worry' && v.kind === 'mood');
    ok(right >= 0.85, `only right for ${Math.round(right * 100)}% of visitors`);
  });
  test('a clear topic is named', () => {
    const right = share(guesses(80, { food: 2.5 }), v => v.level !== 'none' && v.name === 'food' && v.kind === 'topic');
    ok(right >= 0.85, `only right for ${Math.round(right * 100)}% of visitors`);
  });
  test('perfectly even scrolling gets no guess', () => {
    for (const s of seeds(20)) same(Feed.verdict(scroll(s, () => 2)).level, 'none');
  });
  test('quick, even skimming gets no guess', () => {
    const skim = s => { const d = dice(s); return () => 0.9 * Math.exp(0.15 * d.bell()); };
    const quiet = share(seeds(80), s => Feed.verdict(scroll(s, skim(s))).level === 'none');
    ok(quiet >= 0.95, `it guessed for ${Math.round((1 - quiet) * 100)}% of skimmers`);
  });
  test('one long pause is not a habit', () => {
    for (const s of seeds(6)) for (let when = 1; when <= 24; when++) {
      let n = 0;
      const v = Feed.verdict(scroll(s, () => (++n === when ? 12 : 2)));
      ok(v.level === 'none', `seed ${s}: one stop at post ${when} was enough to say ${v.name}`);
    }
  });
  test('it is almost never sure about someone with no habit', () => {
    const wrong = share(guesses(200, {}), v => v.level === 'sure');
    ok(wrong <= 0.04, `it was sure about ${Math.round(wrong * 100)}% of them`);
  });
  test('a fidgety scroller with no habit is guessed at no more than a quarter of the time', () => {
    const fidgety = guesses(200, {}, 0.8);
    const guessed = share(fidgety, v => v.level !== 'none'), sure = share(fidgety, v => v.level === 'sure');
    ok(guessed <= 0.25 && sure <= 0.04, `it guessed for ${Math.round(guessed * 100)}% and was sure about ${Math.round(sure * 100)}%`);
  });
  test('someone who simply reads every word gets no guess, even if one mood has longer posts', () => {
    const wordy = DECK.map(post => ({ ...post, words: post.mood === 'comfort' ? 16 : 8 }));
    for (const s of seeds(20)) same(Feed.verdict(scroll(s, post => 0.6 + 0.25 * post.words, wordy)).level, 'none');
  });
  test('it reports the odds for all ten topics and moods, and the top one is its guess', () => {
    const { chances, name, chance } = Feed.verdict(scroll(3, visitor(3, { food: 2.5 })));
    same(chances.map(c => c.name).sort(), [...TOPICS, ...MOODS].sort());
    same([chances[0].name, chances[0].chance], [name, chance]);
    ok(Math.abs(chances.reduce((sum, c) => sum + c.chance, 0) - 1) < 1e-9, 'the odds do not add up to 1');
    ok(chances.every((c, i) => !i || c.chance <= chances[i - 1].chance), 'the odds are not in order');
  });
  test('the same feed always gets the same guess', () => {
    const session = scroll(3, visitor(3, { wonder: 2 }));
    same(Feed.verdict(session), Feed.verdict(session));
  });
  test('one long distraction counts the same however long it was', () => {
    const drift = away => { let n = 0; return () => (++n === 4 ? away : 2); };
    same(route(scroll(8, drift(12))), route(scroll(8, drift(600))));
  });

  test('it can say how many posts it needed, and the guess never changes after that', () => {
    for (const s of seeds(12)) {
      const session = scroll(s, visitor(s, { worry: 2.5 })), end = Feed.verdict(session), needed = Feed.settled(session);
      const after = n => Feed.verdict({ ...session, seen: session.seen.slice(0, n) });
      if (end.level === 'none') { same(needed, null); continue; }
      ok(needed >= 8 && needed <= 24, `seed ${s} said ${needed}`);
      for (let n = needed; n <= 24; n++) ok(after(n).name === end.name && after(n).level !== 'none', `seed ${s} changed its mind at post ${n}`);
      if (needed > 8) ok(after(needed - 1).name !== end.name || after(needed - 1).level === 'none', `seed ${s} knew before post ${needed}`);
    }
  });
  test('with no guess, there is no post where it settled', () => same(Feed.settled(scroll(1, () => 2)), null));

  // --- the plain facts shown beside the guess ---
  test('the facts are simple averages and counts', () => {
    const session = Feed.begin(DECK, 1);
    session.seen = DECK.slice(0, 24).map((post, i) => ({ post: i, seconds: post.mood === 'worry' ? 6 : 2 }));
    const facts = Feed.facts(session, { kind: 'mood', name: 'worry' });
    same(facts, { usual: 2, longest: 0, held: 6, others: 2, shown: 3, dealt: 16, even: 4 });
  });

  test('one long distraction cannot make the averages point the other way', () => {
    const session = Feed.begin(DECK, 1);
    session.seen = DECK.slice(0, 24).map((post, i) => ({ post: i, seconds: i === 5 ? 600 : post.mood === 'worry' ? 6 : 2 }));
    const { held, others } = Feed.facts(session, { kind: 'mood', name: 'worry' });
    same([held, others.toFixed(3)], [6, ((17 * 2 + 12) / 18).toFixed(3)]);
  });
  test('your usual pause comes from the first eight posts, before the feed starts steering', () => {
    const session = Feed.begin(DECK, 1);
    session.seen = DECK.slice(0, 24).map((_, i) => ({ post: i, seconds: i < 8 ? 2 : 6 }));
    same(Feed.facts(session, { kind: 'mood', name: 'worry' }).usual, 2);
  });

  // --- undoing a pause ---
  test('undoing nothing gives back the feed you saw', () => {
    for (const s of seeds(30)) {
      const session = scroll(s, visitor(s, { worry: 2 }));
      same(Feed.undo(session, []), { route: route(session), lost: [], gained: [] });
    }
  });
  test('undoing a pause leaves every post up to it alone', () => {
    for (const s of seeds(30)) {
      const session = scroll(s, visitor(s, { worry: 2 })), stop = longest(session);
      same(Feed.undo(session, [stop]).route.slice(0, stop + 1), route(session).slice(0, stop + 1));
    }
  });
  test('the posts lost and gained are exactly the difference between the two feeds', () => {
    for (const s of seeds(30)) {
      const session = scroll(s, visitor(s, { food: 2.5 })), before = route(session);
      const after = Feed.undo(session, [longest(session)]);
      same([...before.filter(p => !after.lost.includes(p)), ...after.gained].sort(), [...after.route].sort());
      same(after.lost.length, after.gained.length);
    }
  });
  test('undoing never alters the visit itself', () => {
    const session = scroll(4, visitor(4, { worry: 2.5 })), before = JSON.stringify(session);
    Feed.undo(session, [2, 5, 9]);
    same(JSON.stringify(session), before);
  });
  test('the order you undo pauses in does not matter', () => {
    const session = scroll(6, visitor(6, { worry: 2.5 }));
    same(Feed.undo(session, [3, 9]), Feed.undo(session, [9, 3]));
  });
  test('undoing the top pin changes far more than undoing an ordinary pause', () => {
    const people = seeds(60).map(s => scroll(s, visitor(s, { worry: 2.5 })));
    const effect = pick => people.reduce((sum, session) => sum + Feed.undo(session, [pick(session)]).lost.length, 0) / people.length;
    const ordinary = session => {
      const { usual } = Feed.facts(session, { kind: 'mood', name: 'worry' });
      return session.seen.slice(0, 18).reduce((best, x, i, all) => (Math.abs(x.seconds - usual) < Math.abs(all[best].seconds - usual) ? i : best), 0);
    };
    const pin = effect(session => Feed.pins(session)[0] ?? 23), plain = effect(ordinary);
    ok(pin >= 3 && plain <= 1, `the top pin changed ${pin.toFixed(1)} posts, an ordinary pause changed ${plain.toFixed(1)}`);
  });
  test('the pins mark long pauses that really changed something, biggest change first', () => {
    for (const s of seeds(30)) {
      const session = scroll(s, visitor(s, { worry: 2.5 })), { usual } = Feed.facts(session, { kind: 'mood', name: 'worry' });
      const pins = Feed.pins(session);
      ok(pins.length <= 5, 'more than five pins');
      const changes = pins.map(stop => Feed.undo(session, [stop]).lost.length);
      ok(changes.every(n => n > 0), 'a pin changed nothing');
      ok(pins.every(stop => session.seen[stop].seconds > usual), 'a pin marked a short pause');
      same(changes, [...changes].sort((a, b) => b - a));
    }
  });
  test('someone who never really stops gets no pins', () => {
    for (const s of seeds(20)) {
      const d = dice(s);
      same(Feed.pins(scroll(s, () => 1.5 * (0.95 + 0.1 * d.roll()))), []);
    }
  });
  test('almost everyone with a habit has a pause worth undoing', () => {
    const some = share(seeds(80), s => Feed.pins(scroll(s, visitor(s, { worry: 2 }))).length > 0);
    ok(some >= 0.95, `only ${Math.round(some * 100)}% had one`);
  });

  // --- the posts themselves ---
  const cell = (topic, mood) => POSTS.filter(p => p.topic === topic && p.mood === mood);
  test('there are three posts for every topic in every mood', () => {
    for (const topic of TOPICS) for (const mood of MOODS) same([topic, mood, cell(topic, mood).length], [topic, mood, 3]);
  });
  test('every post is 9 to 12 words, so length cannot explain a pause', () => {
    ok(POSTS.length === 72, `there are ${POSTS.length} posts`);
    for (const p of POSTS) ok(p.words >= 9 && p.words <= 12, `${p.words} words: ${p.text}`);
  });
  test('no mood gets longer posts than another', () => {
    const average = MOODS.map(m => { const w = POSTS.filter(p => p.mood === m).map(p => p.words); return w.reduce((a, b) => a + b, 0) / w.length; });
    ok(Math.max(...average) - Math.min(...average) < 0.4, `average words by mood: ${average.map(a => a.toFixed(2)).join(', ')}`);
  });
  test('every post has its own words, its own name and a reply', () => {
    same([new Set(POSTS.map(p => p.text)).size, new Set(POSTS.map(p => p.name)).size, POSTS.filter(p => p.reply).length], [72, 72, 72]);
  });
  test('the picture depends on the topic, never on the mood', () => {
    ok(POSTS.length === 72, 'no posts yet');
    for (const topic of TOPICS) for (const mood of MOODS) same(cell(topic, mood).map(p => p.scene).sort(), [0, 1, 2]);
  });

  function run() {
    const results = list.map(({ name, body }) => {
      try { body(); return { name, passed: true }; } catch (error) { return { name, passed: false, why: error.message }; }
    });
    return { results, passed: results.filter(r => r.passed).length, total: results.length };
  }
  return { run, test, same, ok, visitor, scroll, route, longest, seeds, share, DECK, TOPICS, MOODS };
})();
