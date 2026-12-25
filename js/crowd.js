// How good is it? This scrolls the real feed with pretend visitors whose habit is known,
// so the guess and the undo can both be marked. Every number in the README comes from here.
const Crowd = (() => {
  const { visitor, scroll } = Tests;
  const NAMES = [...Feed.TOPICS, ...Feed.MOODS];
  const mean = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
  const habitOf = seed => NAMES[seed % NAMES.length];                      // every topic and mood takes a turn
  const holds = (seed, hold) => (hold > 1 ? { [habitOf(seed)]: hold } : {});

  // One visitor. "hold" is how much longer their habit keeps them. "wobble" is how erratic they are.
  function person(seed, hold, wobble = 0.45) {
    const session = scroll(seed, visitor(seed, holds(seed, hold), wobble), POSTS);
    const guess = Feed.verdict(session), [pin] = Feed.pins(session, 1), changes = stop => Feed.undo(session, [stop]).lost.length;
    return {
      level: guess.level,
      right: guess.level !== 'none' && hold > 1 && guess.name === habitOf(seed),
      pin: pin === undefined ? null : changes(pin),
      any: mean(Array.from({ length: 18 }, (_, stop) => changes(stop))),
    };
  }
  function summary(people) {
    const percent = check => Math.round((people.filter(check).length / people.length) * 100);
    return {
      people: people.length,
      right: percent(p => p.right),
      rightButHunch: percent(p => p.right && p.level === 'hunch'),
      wrong: percent(p => p.level !== 'none' && !p.right),
      refused: percent(p => p.level === 'none'),
      wronglySure: people.filter(p => p.level === 'sure' && !p.right).length,
      pinChanges: mean(people.filter(p => p.pin !== null).map(p => p.pin)).toFixed(1),
      anyChanges: mean(people.map(p => p.any)).toFixed(1),
    };
  }

  // Undo has to guess how long you would have stopped on posts you never saw. Here every post
  // has a known pause, so the feed that really would have followed can be compared with it.
  function undoCheck(seed, hold) {
    const reader = visitor(seed, holds(seed, hold)), known = new Map(POSTS.map(post => [post, reader(post)]));
    const session = scroll(seed, post => known.get(post), POSTS), [pin] = Feed.pins(session, 1);
    if (pin === undefined) return null;
    const undone = POSTS[session.seen[pin].post], usual = Feed.facts(session, { kind: 'mood', name: 'worry' }).usual;
    const truth = scroll(seed, post => (post === undone ? usual : known.get(post)), POSTS).seen.map(stop => stop.post);
    const before = session.seen.map(stop => stop.post), { gained } = Feed.undo(session, [pin]);
    return { shown: gained.length, correct: gained.filter(post => truth.includes(post)).length, truly: truth.filter(post => !before.includes(post)).length };
  }
  return { person, summary, undoCheck };
})();
