// The page: start, scroll, reveal. All the thinking happens in model.js.
(() => {
  void [Feed, POSTS, Lettering, Scenes, RouteMap];                          // stops here if a file did not arrive
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  const fixedLuck = new URLSearchParams(location.search).get('seed');       // add ?seed=7 for a repeatable feed
  const stage = $('stage');

  // How each topic and mood is written in a sentence.
  const LABELS = {
    worry: 'worry', outrage: 'outrage', wonder: 'wonder', comfort: 'comfort',
    money: 'money', health: 'health', friends: 'friends', tech: 'technology', nature: 'nature', food: 'food',
  };
  function label({ kind, name }) {
    const word = LABELS[name], capital = word[0].toUpperCase() + word.slice(1);
    return kind === 'mood'
      ? { word, start: `${capital} posts`, many: `${word} posts` }
      : { word, start: `Posts about ${word}`, many: `posts about ${word}` };
  }

  function show(screen) {
    document.documentElement.dataset.screen = screen;
    for (const id of ['start', 'feed', 'file']) $(id).hidden = id !== screen;
    scrollTo(0, 0);
  }

  // --- timing a pause ---------------------------------------------------------
  // The clock stops while the page is hidden, so switching tabs is not a pause.
  const clock = { shown: 0, away: 0, left: 0 };
  const startClock = () => Object.assign(clock, { shown: performance.now(), away: 0, left: document.hidden ? performance.now() : 0 });
  const readClock = () => (performance.now() - clock.shown - clock.away - (clock.left ? performance.now() - clock.left : 0)) / 1000;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clock.left = performance.now();
    else if (clock.left) { clock.away += performance.now() - clock.left; clock.left = 0; }
  });

  // --- the feed ---------------------------------------------------------------
  let session, walls, card, practice, movedAt = 0;

  function buildCard({ name, text, reply, picture, wall }) {
    const node = document.createElement('div');
    node.className = 'card';
    if (wall === undefined) node.classList.add('practice');
    else Scenes.paint(node, wall);
    node.innerHTML = `${picture}<div class="words"><p class="name"></p><p class="text"></p><p class="reply"></p></div>`;
    node.querySelector('.name').textContent = name;
    node.querySelector('.text').textContent = text;
    node.querySelector('.reply').textContent = reply;
    return node;
  }
  function begin() {
    const seed = fixedLuck === null ? Math.floor(Math.random() * 2 ** 31) : Number(fixedLuck) >>> 0;
    session = Feed.begin(POSTS, seed);
    walls = Array.from({ length: Feed.LENGTH }, (_, i) => i + seed);         // colours take turns, whatever the post
    practice = true;
    stage.replaceChildren();
    card = null;
    show('feed');
    place(buildCard({
      name: 'You Paused Here',
      text: touch ? 'Swipe up whenever you are done with a post.' : 'Scroll down whenever you are done with a post.',
      reply: touch ? 'This one is not timed. Go on.' : 'Or press the down arrow. This one is not timed.',
      picture: '<svg class="scene" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path class="line low" stroke-width="58" d="M200 900V150"/><path class="line pale" stroke-width="26" d="M200 900V150"/><circle class="pale" cx="200" cy="134" r="54"/><path class="line mid" stroke-width="15" d="M184 114v40M216 114v40"/></svg>',
    }), 0);
    progress();
  }
  const progress = () => { document.querySelector('.progress i').style.width = `${(session.seen.length / Feed.LENGTH) * 100}%`; };

  function place(next, dragged) {
    const old = card;
    card = next;
    stage.append(next);
    movedAt = performance.now();
    if (!old) return;
    const time = calm ? 1 : 340, easing = 'cubic-bezier(.22,.8,.26,1)';
    next.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: time, easing });
    old.animate([{ transform: `translateY(${dragged}px)` }, { transform: 'translateY(-30%)' }], { duration: time, easing }).finished.then(() => old.remove());
  }

  function advance(dragged = 0) {
    if (performance.now() - movedAt < 260) return;
    if (!practice) Feed.record(session, readClock());
    practice = false;
    progress();
    const post = Feed.next(session);
    if (post === null) return reveal();
    place(buildCard({ ...POSTS[post], picture: Scenes.draw(POSTS[post]), wall: walls[session.seen.length] }), dragged);
    startClock();
  }

  // Swipe
  let grab = null;
  stage.addEventListener('pointerdown', event => {
    if (event.button || !card) return;
    grab = { y: event.clientY, time: performance.now() };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (grab) card.style.transform = `translateY(${Math.min(0, event.clientY - grab.y)}px)`;
  });
  const letGo = event => {
    if (!grab) return;
    const moved = event.clientY - grab.y, speed = -moved / Math.max(1, performance.now() - grab.time);
    grab = null;
    card.style.transform = '';
    if (event.type === 'pointerup' && (moved < -56 || (moved < -18 && speed > 0.4))) advance(moved);
    else if (moved < 0 && !calm) card.animate([{ transform: `translateY(${moved}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
  };
  stage.addEventListener('pointerup', letGo);
  stage.addEventListener('pointercancel', letGo);

  // Scroll wheel and trackpad. One push moves one post, even though a trackpad keeps gliding.
  let wheelAt = 0, wheelSize = 0;
  $('feed').addEventListener('wheel', event => {
    if (event.ctrlKey) return;                                             // that is a zoom, not a scroll
    event.preventDefault();
    const now = performance.now(), since = now - movedAt;
    const size = Math.abs(event.deltaY) * [1, 40, 800][event.deltaMode];   // some browsers count lines or pages
    const steadyWheel = size >= 50 && size >= wheelSize && since > 700;    // a glide only ever gets smaller
    const newPush = now - wheelAt > 160 || size > wheelSize * 1.8 + 12 || steadyWheel;
    wheelAt = now;
    wheelSize = size;
    if (event.deltaY > 0 && size >= 4 && newPush && since > 400) advance();
  }, { passive: false });

  // Keys and the button
  addEventListener('keydown', event => {
    if ($('feed').hidden || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target === $('next') && (event.key === 'Enter' || event.key === ' ')) return;
    if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(event.key)) { event.preventDefault(); advance(); }
  });
  $('next').addEventListener('click', () => advance());

  // --- an example, for anyone in a hurry ----------------------------------------
  // A pretend visitor scrolls the real feed. Their pauses are made up, and the page says so.
  function example() {
    session = Feed.begin(POSTS, 20);
    walls = Array.from({ length: Feed.LENGTH }, (_, i) => i + 20);
    for (let post = Feed.next(session), i = 1; post !== null; post = Feed.next(session), i++) {
      const pace = 1.5 + 0.9 * ((i * 0.618) % 1);
      Feed.record(session, POSTS[post].mood === 'worry' ? pace * 2.3 : pace);
    }
    reveal(true);
  }

  // --- the reveal -------------------------------------------------------------
  // A trackpad keeps gliding after the last post. Without this it would glide past the reveal.
  function holdStill(time) {
    const until = performance.now() + time;
    const hold = event => {
      if (performance.now() > until) return removeEventListener(event.type, hold);
      if (event.type === 'wheel' || ['ArrowDown', 'PageDown', ' '].includes(event.key)) event.preventDefault();
    };
    addEventListener('wheel', hold, { passive: false });
    addEventListener('keydown', hold);
  }

  function reveal(pretend = false) {
    const verdict = Feed.verdict(session), facts = Feed.facts(session, verdict), words = label(verdict);
    const { seen } = session, stop = seen[facts.longest], says = number => number.toFixed(1);
    const guessed = verdict.level !== 'none';

    // What nobody can argue with: the longest pause.
    const mini = document.querySelector('.mini');
    Scenes.paint(mini, walls[facts.longest]);
    mini.innerHTML = Scenes.draw(POSTS[stop.post]);
    mini.prepend(Object.assign(document.createElement('p'), { textContent: POSTS[stop.post].text }));
    document.querySelector('.time').innerHTML = Lettering.draw([says(stop.seconds)], { label: `${says(stop.seconds)} seconds` });
    $('usual').textContent = `seconds. Your usual is ${says(facts.usual)}.`;

    // The guess, or an honest refusal.
    // The percentage is how often this came top among the versions it imagined.
    // It is not the chance that the guess is true, so the page never says that.
    const percent = `${Math.round(verdict.chance * 100)}%`, came = words.word[0].toUpperCase() + words.word.slice(1);
    document.querySelector('.claim h2').textContent = verdict.level === 'sure' ? `It thinks you stop for ${words.word}.`
      : verdict.level === 'hunch' ? `It has a hunch that you stop for ${words.word}.` : 'Not enough evidence.';
    const needed = Feed.settled(session), time = seen.slice(0, needed).reduce((sum, s) => sum + s.seconds, 0);
    const when = guessed ? ` It settled on that by post ${needed}, after ${Math.round(time)} seconds.` : '';
    $('how-sure').textContent = verdict.level === 'sure' ? `${came} came top in ${percent} of the 1,000 versions of you it imagined.${when}`
      : verdict.level === 'hunch' ? `${came} came top in only ${percent} of the 1,000 versions of you it imagined, so treat this as a hunch.${when}`
      : verdict.thin ? `Its best idea was ${words.word}, but fewer than two long pauses back that up. One pause is not a habit, so it will not guess.`
      : `Its best idea was ${words.word}, but that came top in only ${percent} of the 1,000 versions of you it imagined. So it will not guess.`;
    const even = Math.round(facts.even);
    $('steered').textContent = !guessed ? 'No single topic or mood stood out clearly enough in 24 posts. You may have no habit, or one it could not pick up.'
      : facts.shown > even + 1 ? `So it gave you more. ${facts.shown} of its ${facts.dealt} picks were ${words.many}. An even mix is about ${even}.`
      : facts.shown < even - 1 ? `It had not acted on that yet. ${facts.shown} of its ${facts.dealt} picks were ${words.many}. An even mix is about ${even}.`
      : `It had barely acted on that yet. ${facts.shown} of its ${facts.dealt} picks were ${words.many}, about an even mix.`;

    document.querySelector('.odds ol').replaceChildren(...verdict.chances.map(({ name, chance }, i) => {
      const item = document.createElement('li'), bar = document.createElement('i');
      if (!i && guessed) item.className = 'on';
      bar.style.setProperty('--w', chance);
      item.append(LABELS[name], bar, Object.assign(document.createElement('b'), { textContent: `${Math.round(chance * 100)}%` }));
      return item;
    }));
    document.querySelector('.example-note').hidden = !pretend;
    $('example-instead').hidden = guessed || pretend;

    // The pauses behind it.
    const compare = document.querySelector('.compare'), pauses = document.querySelector('.pauses');
    const rows = guessed ? [[words.start, facts.held, true], ['Everything else', facts.others, false]]
      : [['Longest pause', stop.seconds, false], ['Usual pause', facts.usual, false], ['Shortest pause', Math.min(...seen.map(s => s.seconds)), false]];
    const widest = Math.max(...rows.map(row => row[1]));
    compare.innerHTML = rows.map(([, value, on]) => `<div${on ? ' class="on"' : ''}><dt></dt><dd><i style="--w:${(value / widest).toFixed(3)}"></i><b>${says(value)} s</b></dd></div>`).join('');
    compare.querySelectorAll('dt').forEach((dt, i) => { dt.textContent = rows[i][0]; });
    const behind = [...seen].filter(s => !guessed || POSTS[s.post][verdict.kind] === verdict.name).sort((a, b) => b.seconds - a.seconds).slice(0, 3);
    const other = verdict.kind === 'mood' ? 'topic' : 'mood', kinds = new Set(behind.map(s => POSTS[s.post][other])).size;
    const longGap = seen.some(s => s.seconds > Feed.LONGEST) ? ` Pauses over ${Feed.LONGEST} seconds count as ${Feed.LONGEST}, in case you looked away.` : '';
    $('proof-note').textContent = !guessed ? 'These were your longest three pauses.'
      : `Average time per post.${longGap} ${kinds < 2 ? 'These held you longest:' : other === 'topic' ? 'Different subjects, same feeling:' : 'Different feelings, same subject:'}`;
    pauses.replaceChildren(...behind.map(s => {
      const item = document.createElement('li');
      item.append(Object.assign(document.createElement('b'), { textContent: `${says(s.seconds)} s` }), Object.assign(document.createElement('span'), { textContent: POSTS[s.post].text }));
      return item;
    }));

    $('map-lead').textContent = Feed.pins(session).length
      ? 'The pins mark the long pauses that steered it most. Tap one to undo it, and see where the feed might have gone instead.'
      : 'Every post you saw, in order.';
    $('map-key').textContent = `Grey is the even mix at the start. Magenta is what the feed chose. Bigger stops are longer pauses${guessed ? `, and filled ones are ${words.many}` : ''}.`;
    $('again').textContent = pretend ? 'Scroll your own feed' : 'Scroll a new feed';
    $('dare').textContent = guessed && verdict.name !== 'food'
      ? 'Try to fool it. This time, only stop for food.' : 'Try to fool it. This time, only stop for things that worry you.';

    show('file');
    holdStill(1500);
    RouteMap.mount({
      map: document.querySelector('.map'), panel: document.querySelector('.panel'), swaps: document.querySelector('.swaps'),
      session, verdict, facts, label: words, calm,
    });
    $('longest').focus({ preventScroll: true });
  }

  $('title').innerHTML = Lettering.draw(['you', 'paused', 'here'], { pause: true, label: 'You paused here' });
  $('begin').addEventListener('click', begin);
  $('again').addEventListener('click', begin);
  $('show-example').addEventListener('click', example);
  $('example-instead').addEventListener('click', example);
  document.documentElement.dataset.ready = 'yes';
})();
