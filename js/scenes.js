// The pictures. Three for each topic, shared by all four moods, so a picture can never
// give away the mood. Everything is flat shapes in four tones of one colour.
const Scenes = (() => {
  const bar = (x, y, w, h, r, tone) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${tone}"/>`;
  const dot = (x, y, r, tone) => `<circle cx="${x}" cy="${y}" r="${r}" class="${tone}"/>`;
  const shape = (d, tone, extra = '') => `<path d="${d}" class="${tone}" ${extra}/>`;
  const line = (d, tone, width) => `<path d="${d}" class="line ${tone}" stroke-width="${width}"/>`;
  const stack = (x, floor, count) => Array.from({ length: count }, (_, i) => bar(x, floor - 17 * (i + 1), 78, 14, 7, i % 3 === 1 ? 'mid' : 'pale')).join('');
  const grid = (columns, rows, tone) => Array.from({ length: columns * rows }, (_, i) =>
    bar(56 + (i % columns) * 50, 34 + Math.floor(i / columns) * 50, 38, 38, 9, tone(i))).join('');

  const DRAWINGS = {
    money: [
      () => dot(292, 108, 86, 'low') + stack(62, 268, 6) + stack(160, 268, 11) + stack(258, 268, 4) + dot(306, 148, 42, 'pale') + dot(306, 148, 27, 'mid') + bar(30, 268, 340, 8, 4, 'mid'),
      () => dot(120, 210, 108, 'low') + `<g transform="rotate(7 200 160)">${shape('M128 18H272V270L254 254L236 270L218 254L200 270L182 254L164 270L146 254L128 270Z', 'pale')}${bar(150, 46, 74, 11, 5, 'mid')}${[78, 102, 126].map((y, i) => bar(150, y, 52 + i * 9, 8, 4, 'wall') + bar(226, y, 24, 8, 4, 'wall')).join('')}${bar(150, 164, 100, 5, 2, 'mid')}${bar(150, 188, 40, 17, 8, 'wall')}${bar(204, 188, 46, 17, 8, 'mid')}</g>`,
      () => dot(286, 214, 96, 'low') + `<g transform="rotate(-15 200 160)">${bar(112, 92, 214, 134, 18, 'mid')}</g><g transform="rotate(6 200 160)">${bar(84, 88, 214, 134, 18, 'pale')}${bar(84, 112, 214, 26, 0, 'wall')}${bar(104, 160, 44, 32, 7, 'mid')}${bar(214, 178, 62, 10, 5, 'mid')}</g>`,
    ],
    health: [
      () => bar(196, 22, 154, 150, 14, 'low') + dot(290, 84, 34, 'pale') + dot(274, 74, 30, 'low') + bar(36, 118, 22, 158, 11, 'mid') + bar(48, 206, 316, 46, 18, 'mid') + bar(66, 172, 92, 48, 22, 'pale') + shape('M150 252V214Q150 188 178 188H338Q364 188 364 214V252Z', 'pale') + shape('M150 252V228H364V252Z', 'low') + bar(350, 236, 16, 42, 8, 'mid'),
      () => dot(200, 156, 128, 'low') + line('M16 170H112L134 128L164 224L200 72L232 204L252 170H318', 'pale', 14) + dot(330, 170, 17, 'mid'),
      () => dot(150, 170, 112, 'low') + shape('M108 56H234L220 264Q219 272 210 272H132Q123 272 122 264Z', 'mid') + shape('M113 126H229L220 264Q219 272 210 272H132Q123 272 122 264Z', 'pale') + bar(132, 142, 13, 96, 6, 'mid') + `<g transform="rotate(-32 300 214)">${bar(256, 196, 88, 36, 18, 'pale')}${shape('M300 196H326A18 18 0 0 1 326 232H300Z', 'mid')}</g>` + `<g transform="rotate(24 304 270)">${bar(270, 256, 68, 28, 14, 'mid')}</g>`,
    ],
    friends: [
      () => shape('M52 48H232Q262 48 262 78V146Q262 176 232 176H128L84 214V176H82Q52 176 52 146V78Q52 48 82 48Z', 'mid') + shape('M172 112H330Q358 112 358 140V212Q358 240 330 240H326V276L284 240H172Q144 240 144 212V140Q144 112 172 112Z', 'pale') + [206, 251, 296].map(x => dot(x, 176, 13, 'wall')).join(''),
      () => dot(200, 140, 132, 'low') + dot(136, 122, 50, 'mid') + shape('M42 420V292Q42 188 136 188Q230 188 230 292V420Z', 'mid') + dot(258, 136, 50, 'pale') + shape('M164 420V292Q164 202 258 202Q352 202 352 292V420Z', 'pale'),
      () => bar(24, 246, 352, 14, 7, 'low') + line('M112 104Q96 80 112 58T112 16', 'low', 11) + line('M276 116Q260 92 276 70T276 28', 'low', 11) + line('M160 158H178Q198 158 198 180T178 202H160', 'mid', 13) + shape('M62 128H164V206Q164 246 124 246H102Q62 246 62 206Z', 'mid') + line('M232 170H218Q198 170 198 190T218 210H232', 'pale', 13) + shape('M226 140H328V206Q328 246 288 246H266Q226 246 226 206Z', 'pale'),
    ],
    tech: [
      () => grid(6, 5, i => (i === 15 ? 'pale' : [3, 9, 13, 22, 26].includes(i) ? 'mid' : 'low')) + dot(225, 153, 34, 'pale') + dot(225, 153, 15, 'wall'),
      () => [156, 124].map(r => `<circle cx="200" cy="150" r="${r}" class="line low" stroke-width="13"/>`).join('') + bar(128, 28, 144, 246, 56, 'mid') + dot(200, 122, 54, 'pale') + dot(200, 122, 24, 'wall') + dot(209, 113, 7, 'pale') + [0, 1, 2].map(i => bar(168, 200 + i * 17, 64, 7, 3, 'wall')).join(''),
      () => bar(78, 50, 244, 166, 16, 'mid') + bar(92, 64, 216, 138, 7, 'wall') + bar(116, 124, 168, 20, 10, 'low') + bar(116, 124, 162, 20, 10, 'pale') + bar(164, 160, 72, 9, 4, 'mid') + shape('M40 224H360L346 252Q343 258 336 258H64Q57 258 54 252Z', 'pale') + bar(168, 224, 64, 9, 4, 'mid'),
    ],
    nature: [
      () => dot(214, 132, 82, 'pale') + shape('M-1200 158Q-1150 128 -1100 158T-1000 158T-900 158T-800 158T-700 158T-600 158T-500 158T-400 158T-300 158T-200 158T-100 158T0 158T100 158T200 158T300 158T400 158T500 158T600 158T700 158T800 158T900 158T1000 158T1100 158T1200 158T1300 158T1400 158T1500 158T1600 158V900H-1200Z', 'mid') + shape('M-1200 206Q-1150 180 -1100 206T-1000 206T-900 206T-800 206T-700 206T-600 206T-500 206T-400 206T-300 206T-200 206T-100 206T0 206T100 206T200 206T300 206T400 206T500 206T600 206T700 206T800 206T900 206T1000 206T1100 206T1200 206T1300 206T1400 206T1500 206T1600 206V900H-1200Z', 'low') + shape('M-1200 254Q-1150 232 -1100 254T-1000 254T-900 254T-800 254T-700 254T-600 254T-500 254T-400 254T-300 254T-200 254T-100 254T0 254T100 254T200 254T300 254T400 254T500 254T600 254T700 254T800 254T900 254T1000 254T1100 254T1200 254T1300 254T1400 254T1500 254T1600 254V900H-1200Z', 'mid'),
      () => dot(296, 74, 40, 'mid') + shape('M-1200 250Q-700 150 -260 232Q96 124 214 214Q420 120 700 220T1600 200V900H-1200Z', 'low') + [[86, 214, 74], [150, 236, 104], [252, 226, 84], [322, 236, 116]].map(([x, y, h], i) => bar(x - 5, y - 24, 10, 58, 5, 'mid') + shape(`M${x} ${y - h}L${x + h * 0.42} ${y}H${x - h * 0.42}Z`, i % 2 ? 'pale' : 'mid')).join('') + shape('M-1200 280Q-560 220 0 276Q130 224 252 262Q520 216 860 270T1600 250V900H-1200Z', 'mid'),
      () => dot(252, 84, 46, 'pale') + shape('M-1200 174L-1010 92L-860 150L-700 70L-520 160L-380 104L-230 156L-110 116L0 160L74 98L136 152L190 112L268 160L330 126L420 164L560 84L700 150L860 98L1040 160L1240 88L1600 174Z', 'low') + bar(-1200, 173, 2800, 727, 0, 'low') + [[196, 192, 112], [172, 212, 150], [214, 232, 84], [184, 252, 120], [224, 272, 58]].map(([x, y, w], i) => bar(x, y, w, 9, 4, i % 2 ? 'mid' : 'pale')).join('') + [[40, 206, 70], [66, 244, 84], [326, 226, 48]].map(([x, y, w]) => bar(x, y, w, 9, 4, 'mid')).join('') + [[62, 44], [128, 72], [342, 34]].map(([x, y]) => dot(x, y, 4, 'pale')).join(''),
    ],
    food: [
      () => dot(200, 154, 128, 'low') + ['M146 122Q126 92 146 66T146 14', 'M200 110Q180 80 200 54T200 6', 'M254 122Q234 92 254 66T254 14'].map(d => line(d, 'mid', 12)).join('') + bar(58, 146, 284, 22, 11, 'mid') + shape('M72 164H328Q328 262 246 270H154Q72 262 72 164Z', 'pale') + bar(150, 268, 100, 13, 6, 'mid'),
      () => bar(262, 140, 138, 28, 14, 'mid') + dot(164, 154, 128, 'low') + dot(164, 154, 106, 'wall') + shape('M92 130Q96 74 152 82Q196 56 226 96Q262 128 240 168Q250 218 200 220Q160 250 126 216Q74 206 92 130Z', 'pale') + dot(166, 148, 35, 'mid') + dot(155, 137, 8, 'pale'),
      () => dot(200, 146, 124, 'low') + bar(104, 86, 192, 48, 14, 'pale') + bar(104, 126, 192, 38, 0, 'mid') + bar(104, 160, 192, 40, 0, 'pale') + shape('M104 100Q104 86 118 86H282Q296 86 296 100V120Q284 138 272 120Q260 146 248 122Q236 138 224 120Q212 150 200 122Q188 138 176 120Q164 144 152 122Q140 138 128 120Q116 136 104 120Z', 'mid') + dot(200, 70, 17, 'pale') + bar(72, 200, 256, 15, 7, 'mid') + shape('M184 215H216L230 262H170Z', 'mid') + bar(146, 260, 108, 13, 6, 'mid'),
    ],
  };
  // Dark wall, slightly lighter, middle tone, pale tone. Walls are dealt at random, never by topic or mood.
  const WALLS = [
    ['#0d3b38', '#16564f', '#3e9c86', '#cdefdd'],
    ['#35123f', '#51205f', '#a05cb5', '#f2d9f7'],
    ['#54171b', '#772529', '#d4694f', '#ffe0cd'],
    ['#122454', '#1d3a7e', '#5b86e0', '#d7e5ff'],
    ['#37330c', '#524c14', '#b59f32', '#f7edb8'],
    ['#3b2117', '#5a3425', '#c28454', '#fbe6d2'],
  ];
  const draw = post => `<svg class="scene" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${DRAWINGS[post.topic][post.scene]()}</svg>`;
  const paint = (element, wall) => WALLS[wall % WALLS.length].forEach((tone, i) => element.style.setProperty(['--wall', '--low', '--mid', '--pale'][i], tone));
  return { draw, paint, walls: WALLS.length };
})();
