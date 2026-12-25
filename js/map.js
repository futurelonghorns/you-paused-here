// The route map: every post is a stop, bigger where you stopped longer.
// Grey is the even mix at the start. Magenta is what the feed chose for you.
// Blue is what it would have chosen instead.
const RouteMap = (() => {
  const ROW = 112, TOP = 66;

  // Stops run left to right, then back again, like a folded line on a map.
  function layout(count, width) {
    const columns = width < 560 ? 4 : width < 880 ? 6 : 8, cell = width / columns;
    const spots = Array.from({ length: count }, (_, i) => {
      const row = Math.floor(i / columns), column = i % columns;
      return { x: ((row % 2 ? columns - 1 - column : column) + 0.5) * cell, y: TOP + row * ROW };
    });
    return { spots, cell, height: TOP + (Math.ceil(count / columns) - 1) * ROW + 52 };
  }
  function lineThrough(spots, from, to, cell) {
    let d = `M${spots[from].x} ${spots[from].y}`;
    for (let i = from + 1; i <= to; i++) {
      const a = spots[i - 1], b = spots[i];
      if (a.y === b.y) d += `L${b.x} ${b.y}`;
      else {
        const out = a.x + (a.x > cell * 1.5 ? 1 : -1) * cell * 0.58;       // a round bend at the end of a row
        d += `C${out} ${a.y} ${out} ${b.y} ${b.x} ${b.y}`;
      }
    }
    return d;
  }

  const one = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  let watchers = [];                                                       // from the last feed, if there was one
  function mount({ map, panel, swaps, session, verdict, facts, label, calm }) {
    watchers.forEach(watcher => watcher.disconnect());
    map.classList.remove('arrived');
    const { posts, seen } = session, count = seen.length;
    const held = post => verdict.level !== 'none' && posts[post][verdict.kind] === verdict.name;
    const pins = Feed.pins(session), undone = new Set(), most = Math.max(...seen.map(s => s.seconds));
    let place, latest = null, replaced = new Map();

    map.innerHTML = '<svg aria-hidden="true"><path class="opening" pathLength="1"/><path class="chosen" pathLength="1"/><path class="instead"/></svg>';
    const svg = map.querySelector('svg'), [opening, chosen, instead] = svg.querySelectorAll('path');
    const list = map.appendChild(element('ol'));
    const stops = seen.map(({ post, seconds }, i) => {
      const button = element('button', 'stop');
      button.type = 'button';
      button.style.setProperty('--r', `${Math.max(8, 24 * Math.sqrt(seconds / most)).toFixed(1)}px`);
      button.style.setProperty('--n', i);
      button.append(element('span', 'disc'));
      if (i < Feed.OPENING) button.classList.add('early');
      const longest = i === facts.longest && Feed.isRealStop(session, seen[i]);
      if (pins.includes(i) || longest) button.append(element('span', 'seconds', longest ? `${seconds.toFixed(1)} s, your longest` : `${seconds.toFixed(1)} s`));
      if (pins.includes(i)) {
        const pin = element('span', 'pin');
        pin.innerHTML = '<svg viewBox="0 0 30 38" aria-hidden="true"><path d="M15 37C8 27 2 21.5 2 14A13 13 0 0 1 28 14C28 21.5 22 27 15 37Z"/><path class="bars" d="M11.5 9.5v9M18.5 9.5v9"/></svg>';
        button.append(pin);
        button.classList.add('pinned');
      }
      button.addEventListener('click', () => {
        const first = !undone.size;
        undone.has(i) ? undone.delete(i) : undone.add(i);
        latest = i;
        update(true);
        if (first) keepMapInView();
      });
      list.appendChild(element('li')).append(button);
      return button;
    });

    // The explanation slides up from the bottom, so move the map clear of it.
    function keepMapInView() {
      const covered = map.getBoundingClientRect().bottom - panel.getBoundingClientRect().top;
      const room = map.getBoundingClientRect().top - 12;
      if (covered > 0 && room > 0) scrollBy({ top: Math.min(covered, room), behavior: calm ? 'auto' : 'smooth' });
    }
    function draw() {
      place = layout(count, map.clientWidth);
      map.style.height = `${place.height}px`;
      svg.setAttribute('viewBox', `0 0 ${map.clientWidth} ${place.height}`);
      stops.forEach((button, i) => { button.style.left = `${place.spots[i].x}px`; button.style.top = `${place.spots[i].y}px`; });
      // The opening posts are fixed, so an undone pause can only bend the route after them.
      const ready = Feed.OPENING - 1, end = count - 1, split = undone.size ? Math.max(ready, Math.min(...undone)) : end;
      opening.setAttribute('d', lineThrough(place.spots, 0, ready, place.cell));
      chosen.setAttribute('d', split > ready ? lineThrough(place.spots, ready, split, place.cell) : '');
      instead.setAttribute('d', split < end ? lineThrough(place.spots, split, end, place.cell) : '');
    }

    function update(moving) {
      const before = replaced, result = Feed.undo(session, [...undone]);
      replaced = new Map(result.lost.map((post, i) => [seen.findIndex(stop => stop.post === post), result.gained[i]]));
      draw();
      stops.forEach((button, i) => {
        const post = replaced.has(i) ? replaced.get(i) : seen[i].post;
        button.classList.toggle('held', held(post));
        button.classList.toggle('changed', replaced.has(i));
        button.classList.toggle('undone', undone.has(i));
        button.setAttribute('aria-pressed', undone.has(i));
        button.setAttribute('aria-label', `Post ${i + 1}. You stopped ${seen[i].seconds.toFixed(1)} seconds on: ${posts[seen[i].post].text} ${undone.has(i) ? 'Put this pause back.' : 'Undo this pause.'}`);
        if (moving && !calm && before.get(i) !== replaced.get(i)) {
          button.firstChild.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(90deg)' }, { transform: 'rotateY(0)' }], { duration: 440, delay: 26 * Math.abs(i - latest), easing: 'ease-in-out' });
        }
      });
      explain(result);
    }

    function makeButton(text, className, action) {
      const node = element('button', `button ${className}`, text);
      node.type = 'button';
      node.addEventListener('click', action);
      return node;
    }
    function swapped(gone, came) {
      const item = element('div', 'swap');
      item.append(element('p', 'saw', posts[gone].text), element('p', 'not-seen', posts[came].text));
      return item;
    }
    function undoEveryPin() {
      const first = !undone.size;
      pins.forEach(pin => undone.add(pin));
      latest = pins[0];
      update(true);
      if (first) keepMapInView();
      panel.querySelector('button').focus({ preventScroll: true });        // the pressed button is gone, so move to "Put them back"
    }

    function explain({ lost, gained, route }) {
      panel.replaceChildren();
      swaps.replaceChildren();
      const actions = element('div', 'actions'), taken = [...undone].sort((a, b) => a - b);
      if (!taken.length) {
        panel.append(element('p', 'result', pins.length ? 'Tap a pin to undo that pause.'
          : 'No single long pause changed your feed, so there is nothing to pin. You can still tap any stop to try it.'));
        if (pins.length > 1) panel.append(makeButton('Undo every pin', 'plain', undoEveryPin));
        return;
      }

      // The headline, one real swap, and what to do next.
      const only = taken.length === 1 ? seen[taken[0]].seconds : null, after = count - 1 - taken[0];
      const total = taken.reduce((sum, stop) => sum + seen[stop].seconds, 0).toFixed(1);
      panel.append(element('p', 'result', lost.length
        ? `Undo those ${total} seconds, and ${lost.length} of these posts might never have reached you.`
        : only === null ? 'The same posts would still have reached you.'
        : !after ? 'That was the last post, so there was nothing left to change.'
        : Math.abs(only - facts.usual) < facts.usual * 0.3 ? `The same posts would still have reached you. That pause was close to your usual ${facts.usual.toFixed(1)} seconds.`
        : after <= 6 ? `The same posts would still have reached you. Only ${one(after, 'post')} came after it${pins.some(pin => pin < taken[0]) ? ', so try an earlier pin' : ''}.`
        : 'The same posts would still have reached you without it.'));
      const now = route.slice(Feed.OPENING).filter(held).length, steered = verdict.level !== 'none' && now !== facts.shown;
      const drift = `${label.start} in its ${facts.dealt} picks: ${steered ? `${facts.shown} becomes ${now}` : `still ${now}`}. An even mix is about ${Math.round(facts.even)}.`;
      if (lost.length) panel.append(only === null && steered ? element('p', 'drift', drift) : swapped(lost[0], gained[0]));
      actions.append(makeButton(taken.length > 1 ? 'Put them back' : 'Put it back', 'quiet', () => {
        const [back] = undone;
        undone.clear();
        update(true);
        stops[back].focus({ preventScroll: true });                          // this button is gone now, so hand focus back
      }));
      if (pins.some(pin => !undone.has(pin))) actions.append(makeButton('Undo every pin', 'plain', undoEveryPin));
      panel.append(actions);

      // Everything that changed, further down the page.
      if (!lost.length) return;
      swaps.append(element('h3', '', 'What changed'));
      for (const stop of taken) swaps.append(element('p', '', `You undid ${seen[stop].seconds.toFixed(1)} seconds on “${posts[seen[stop].post].text}”`));
      if (verdict.level !== 'none') swaps.append(element('p', '', drift));
      lost.forEach((gone, i) => swaps.append(swapped(gone, gained[i])));
      swaps.append(element('p', 'note', 'This is an estimate, because nobody knows how long you would have stopped on posts you never saw. The blue stops show which posts were swapped, not their exact new order.'));
    }

    update(false);
    let width = map.clientWidth;
    const resized = new ResizeObserver(() => { if (map.clientWidth && map.clientWidth !== width) { width = map.clientWidth; draw(); } });
    const reached = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { map.classList.add('arrived'); reached.disconnect(); }
    }, { threshold: 0.25 });
    watchers = [resized, reached];
    watchers.forEach(watcher => watcher.observe(map));
  }
  return { mount };
})();
