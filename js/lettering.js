// Letters and numbers drawn as one thick line, like a route on a map.
// No font file is loaded. Each entry is: width, then the path the line follows.
const Lettering = (() => {
  const SHAPES = {
    y: [10, 'M0 0V5A5 5 0 0 0 10 5M10 0V12A5 5 0 0 1 5 17H2.6'],
    o: [10, 'M5 0A5 5 0 0 1 5 10A5 5 0 0 1 5 0'],
    u: [10, 'M0 0V5A5 5 0 0 0 10 5M10 0V10'],
    p: [10, 'M0 0V17M0 5A5 5 0 0 1 10 5A5 5 0 0 1 0 5'],
    a: [10, 'M10 0V10M10 5A5 5 0 0 0 0 5A5 5 0 0 0 10 5'],
    s: [8.4, 'M8 1.5C7.2 .5 5.9 0 4.3 0C2 0 .5 1 .5 2.6C.5 6 8.4 4 8.4 7.4C8.4 9 6.7 10 4.3 10C2.5 10 .9 9.4 0 8.3'],
    e: [10, 'M0 5H10A5 5 0 1 0 8.4 8.7'],
    d: [10, 'M10 -7V10M10 5A5 5 0 0 0 0 5A5 5 0 0 0 10 5'],
    h: [9.4, 'M0 -7V10M0 4.7A4.7 4.7 0 0 1 9.4 4.7V10'],
    r: [5.4, 'M0 0V10M0 5.4A5.4 5.4 0 0 1 5.4 0'],
    0: [10, 'M0 -2A5 5 0 0 1 10 -2V5A5 5 0 0 1 0 5Z'],
    1: [4, 'M0 -4L4 -7V10'],
    2: [10, 'M0 -2.2A4.9 4.9 0 1 1 8.4 1.3L0 10H10'],
    3: [10, 'M.8 -5C1.8 -6.3 3.2 -7 5 -7C7.6 -7 9.4 -5.4 9.4 -3C9.4 -.6 7.6 1 5 1H3.8M5 1C8 1 10 2.8 10 5.5C10 8.2 8 10 5 10C2.8 10 1 9 0 7.4'],
    4: [10.5, 'M7.5 10V-7L0 5.5H10.5'],
    5: [10, 'M9 -7H1.6L1 0C2 -.9 3.4 -1.3 5 -1.3C8 -1.3 10 .8 10 4.3C10 7.8 8 10 4.8 10C2.7 10 1 9.2 0 7.8'],
    6: [10, 'M8 -7C4 -5 0 -.5 0 5A5 5 0 0 0 10 5A5 5 0 0 0 0 5'],
    7: [10, 'M0 -7H10L3.5 10'],
    8: [10, 'M5 .8A3.9 3.9 0 0 1 5 -7A3.9 3.9 0 0 1 5 .8A4.6 4.6 0 0 1 5 10A4.6 4.6 0 0 1 5 .8'],
    9: [10, 'M2 10C6 8 10 3.5 10 -2A5 5 0 0 0 0 -2A5 5 0 0 0 10 -2'],
    '.': [0, 'M0 10h.01'],
  };
  const GAP = 5.2, LINE = 29, EDGE = 1.7;

  // Several lines of text become one drawing. The "a" can hold a pause button.
  function draw(lines, { pause = false, label = lines.join(' ') } = {}) {
    let marks = '', widest = 0, n = 0;
    lines.forEach((text, row) => {
      let x = 0;
      for (const letter of text) {
        const [width, path] = SHAPES[letter];
        const tuck = letter === 'r' ? 1.6 : 0;                          // an "r" leaves a hole, so close it up
        marks += `<g transform="translate(${x.toFixed(2)} ${row * LINE})" style="--n:${n++}"><path pathLength="1" d="${path}"/>${pause && letter === 'a' ? '<path class="bars" pathLength="1" d="M3.75 3.7V6.3M6.25 3.7V6.3"/>' : ''}</g>`;
        x += width + GAP - tuck;
      }
      widest = Math.max(widest, x - GAP);
    });
    const tall = /[dh\d]/.test(lines[0]) ? -7 : 0, last = lines[lines.length - 1];
    const deep = (lines.length - 1) * LINE + (/[yp]/.test(last) ? 17 : 10);
    const box = [-EDGE, tall - EDGE, widest + EDGE * 2, deep - tall + EDGE * 2].map(v => v.toFixed(2)).join(' ');
    return `<svg class="lettering" viewBox="${box}" role="img" aria-label="${label}">${marks}</svg>`;
  }
  return { draw };
})();
