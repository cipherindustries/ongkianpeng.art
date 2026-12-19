/*
 * Yi: the hexagram logic for ongkianpeng.art
 * Runs in Node (build, CMS) and in the browser (CMS live preview).
 *
 * A work's hexagram is read from six questions, bottom line to top line.
 * Lines 1–3, the Inner Field (lower trigram): how the work is made,
 * structured and held together.
 * Lines 4–6, the Outer Field (upper trigram): how the work behaves in the
 * world and addresses its audience.
 * Each answer is yang (1) or yin (0). A line marked "in transition" is a
 * changing line: the work is then also read through a second hexagram.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Yi = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Trigrams. Keys are line values bottom to top (1 = yang).
  const TRIGRAMS = {
    '111': { name: 'Qian', zh: '乾', image: 'Heaven', quality: 'the creative, unbroken force that keeps moving' },
    '000': { name: 'Kun', zh: '坤', image: 'Earth', quality: 'receptive ground that holds and yields' },
    '100': { name: 'Zhen', zh: '震', image: 'Thunder', quality: 'a sudden stirring that sets things in motion' },
    '010': { name: 'Kan', zh: '坎', image: 'Water', quality: 'flow that passes through danger without losing itself' },
    '001': { name: 'Gen', zh: '艮', image: 'Mountain', quality: 'stillness that knows where to stop' },
    '011': { name: 'Xun', zh: '巽', image: 'Wind', quality: 'gentle penetration, slow and persistent' },
    '101': { name: 'Li', zh: '離', image: 'Fire', quality: 'clarity that clings to what it lights' },
    '110': { name: 'Dui', zh: '兌', image: 'Lake', quality: 'an open surface that gathers and reflects' }
  };
  const ORDER = ['111', '100', '010', '001', '000', '011', '101', '110'];
  // King Wen number for [lower][upper], both indexed by ORDER.
  const KING_WEN = [
    [1, 34, 5, 26, 11, 9, 14, 43], [25, 51, 3, 27, 24, 42, 21, 17], [6, 40, 29, 4, 7, 59, 64, 47], [33, 62, 39, 52, 15, 53, 56, 31],
    [12, 16, 8, 23, 2, 20, 35, 45], [44, 32, 48, 18, 46, 57, 50, 28], [13, 55, 63, 22, 36, 37, 30, 49], [10, 54, 60, 41, 19, 61, 38, 58]
  ];

  // [Chinese, pinyin, English name, a short reading in plain words]
  const HEXAGRAMS = [null,
    ['乾', 'Qian', 'The Creative', 'pure initiative, a force that does not rest'],
    ['坤', 'Kun', 'The Receptive', 'pure receptivity, the ground that lets things grow'],
    ['屯', 'Zhun', 'Difficulty at the Beginning', 'the tangle of first growth, before form is found'],
    ['蒙', 'Meng', 'Youthful Folly', 'not yet knowing, and the openness that comes with it'],
    ['需', 'Xu', 'Waiting', 'patience held in the face of something not yet arrived'],
    ['訟', 'Song', 'Conflict', 'forces pulling apart, and the need to stop short of a fight'],
    ['師', 'Shi', 'The Army', 'many parts organised around one purpose'],
    ['比', 'Bi', 'Holding Together', 'things drawing close and finding a centre'],
    ['小畜', 'Xiao Chu', 'The Taming Power of the Small', 'small, gentle restraints that gather force over time'],
    ['履', 'Lü', 'Treading', 'careful steps on uncertain ground'],
    ['泰', 'Tai', 'Peace', 'heaven and earth in exchange, things flowing freely'],
    ['否', 'Pi', 'Standstill', 'a world where exchange has stopped'],
    ['同人', 'Tong Ren', 'Fellowship', 'common cause found in the open'],
    ['大有', 'Da You', 'Possession in Great Measure', 'abundance held with clarity'],
    ['謙', 'Qian', 'Modesty', 'height that chooses to sit low'],
    ['豫', 'Yu', 'Enthusiasm', 'a movement that carries others with it'],
    ['隨', 'Sui', 'Following', 'adapting to the moment instead of forcing it'],
    ['蠱', 'Gu', 'Work on What Has Been Spoiled', 'repairing what was damaged by neglect'],
    ['臨', 'Lin', 'Approach', 'drawing near, a season that is growing'],
    ['觀', 'Guan', 'Contemplation', 'looking closely, and being looked at'],
    ['噬嗑', 'Shi He', 'Biting Through', 'cutting through an obstacle to reach what is joined'],
    ['賁', 'Bi', 'Grace', 'form and ornament, and what lies beneath them'],
    ['剝', 'Bo', 'Splitting Apart', 'erosion from below, a time of things falling away'],
    ['復', 'Fu', 'Return', 'the turning point, when light begins to come back'],
    ['無妄', 'Wu Wang', 'Innocence', 'acting without calculation, in step with what is'],
    ['大畜', 'Da Chu', 'The Taming Power of the Great', 'great energy held and stored'],
    ['頤', 'Yi', 'The Corners of the Mouth', 'nourishment, and what we choose to take in'],
    ['大過', 'Da Guo', 'Preponderance of the Great', 'a beam bending under too much weight'],
    ['坎', 'Kan', 'The Abysmal', 'water on water, moving through danger by staying true'],
    ['離', 'Li', 'The Clinging', 'fire on fire, brightness that depends on what it burns'],
    ['咸', 'Xian', 'Influence', 'mutual attraction, being moved by another'],
    ['恆', 'Heng', 'Duration', 'what lasts by renewing itself'],
    ['遯', 'Dun', 'Retreat', 'withdrawing in time, to keep what matters'],
    ['大壯', 'Da Zhuang', 'The Power of the Great', 'strength in motion, and the restraint it needs'],
    ['晉', 'Jin', 'Progress', 'the sun rising over the earth'],
    ['明夷', 'Ming Yi', 'Darkening of the Light', 'light hidden inside darkness, kept alive'],
    ['家人', 'Jia Ren', 'The Family', 'the small circle where order begins'],
    ['睽', 'Kui', 'Opposition', 'difference held side by side'],
    ['蹇', 'Jian', 'Obstruction', 'an obstacle that asks you to turn around'],
    ['解', 'Xie', 'Deliverance', 'tension released, a storm that clears the air'],
    ['損', 'Sun', 'Decrease', 'giving something up so that something else can grow'],
    ['益', 'Yi', 'Increase', 'gain that flows downward and spreads'],
    ['夬', 'Guai', 'Breakthrough', 'a resolve that finally breaks through'],
    ['姤', 'Gou', 'Coming to Meet', 'an unexpected encounter'],
    ['萃', 'Cui', 'Gathering Together', 'many converging on one place'],
    ['升', 'Sheng', 'Pushing Upward', 'slow growth, like a tree from the earth'],
    ['困', 'Kun', 'Oppression', 'a lake drained dry, exhaustion and endurance'],
    ['井', 'Jing', 'The Well', 'a shared source that does not run out'],
    ['革', 'Ge', 'Revolution', 'shedding an old skin, change whose time has come'],
    ['鼎', 'Ding', 'The Caldron', 'the vessel that transforms what is placed in it'],
    ['震', 'Zhen', 'The Arousing', 'shock, thunder that wakes'],
    ['艮', 'Gen', 'Keeping Still', 'stillness, mountain on mountain'],
    ['漸', 'Jian', 'Development', 'gradual progress, step by step'],
    ['歸妹', 'Gui Mei', 'The Marrying Maiden', 'a relation entered on uneven terms'],
    ['豐', 'Feng', 'Abundance', 'fullness at its peak, knowing it will pass'],
    ['旅', 'Lü', 'The Wanderer', 'the traveller, a guest in other places'],
    ['巽', 'Xun', 'The Gentle', 'wind on wind, influence that penetrates'],
    ['兌', 'Dui', 'The Joyous', 'lake on lake, openness and exchange'],
    ['渙', 'Huan', 'Dispersion', 'what was frozen dissolving and spreading'],
    ['節', 'Jie', 'Limitation', 'the measure that gives a thing its shape'],
    ['中孚', 'Zhong Fu', 'Inner Truth', 'an empty centre that lets truth through'],
    ['小過', 'Xiao Guo', 'Preponderance of the Small', 'attention to small things, flying low'],
    ['既濟', 'Ji Ji', 'After Completion', 'everything in its place, and the care that order needs'],
    ['未濟', 'Wei Ji', 'Before Completion', 'the moment before the crossing is finished']
  ];

  // The six questions, bottom to top. The line names follow the places of a
  // hexagram: ground, centre, threshold, approach, governance, horizon.
  // yang / yin: the answer shown in the CMS.
  // phrase: how the answer reads in the generated text, [yin, yang].
  // tags: keywords in a work's medium or tags that suggest an answer.
  const FIELDS = [
    { name: 'The Inner Field', lines: 'Lines 1 to 3', about: 'How the work is made, structured and held together.' },
    { name: 'The Outer Field', lines: 'Lines 4 to 6', about: 'How the work behaves in the world and addresses its audience.' }
  ];
  const QUESTIONS = [
    { key: 'materiality', place: 'first', label: 'Ground', theme: 'Materiality',
      ask: 'Does the work assert physical mass, or does it move through ephemeral flows?',
      yang: 'Tangible: kinetic machines, sculpture, built structures, matter with weight',
      yin: 'Immaterial: light, projection, sound, code, VR or atmosphere',
      phrase: ['carried by ephemeral flows', 'anchored in physical mass'],
      tags: { yang: ['installation', 'kinetic', 'sculpture', 'sculptural', 'object', 'objects', 'machine', 'robot', 'plotter', 'physical', 'mechanical', 'steel', 'architectural', 'water'],
              yin: ['video', 'film', 'animation', 'vr', 'xr', 'ar', 'digital', 'web', 'screen', 'projection', 'light', 'sound', 'sonic', 'code', 'computational', 'atmospheric', 'virtual'] } },
    { key: 'agency', place: 'second', label: 'Centre', theme: 'Agency',
      ask: 'Is the form authored and fixed by you, or does it emerge through systems beyond your hand?',
      yang: 'Authored: composed, scripted, edited or choreographed by you',
      yin: 'Emergent: generative, AI, algorithmic, driven by live data, weather, water or chance',
      phrase: ['emerging through systems beyond the artist\u2019s hand', 'authored and directed by the artist'],
      tags: { yang: ['film', 'video', 'animation', 'edition', 'photograph', 'scripted', 'choreographed', 'writing', 'single-channel'],
              yin: ['generative', 'ai', 'generative ai', 'autonomous', 'algorithmic', 'machine learning', 'real-time', 'simulation', 'agent', 'data', 'sensor', 'live', 'chance', 'weather'] } },
    { key: 'boundary', place: 'third', label: 'Threshold', theme: 'Boundary',
      ask: 'Does the work keep a distinct frame, or dissolve into its surroundings?',
      yang: 'Framed: a screen, an object, a stage, a single channel',
      yin: 'Porous: immersive, site-responsive, expanded cinema, spilling into the room or landscape',
      phrase: ['porous to its surroundings', 'held within a distinct frame'],
      tags: { yang: ['screen', 'print', 'wall', 'single-channel', 'book', 'web', 'object', 'objects', 'stage', 'film', 'writing'],
              yin: ['immersive', 'site-specific', 'site-responsive', 'installation', 'vr', 'xr', 'environment', 'spatial', 'room', 'expanded cinema', 'projection', 'landscape', 'public'] } },
    { key: 'encounter', place: 'fourth', label: 'Approach', theme: 'Encounter',
      ask: 'Does the work ask the visitor to act, or invite stillness and reception?',
      yang: 'Active: interactive, participatory, worn, or changed by the visitor\u2019s presence',
      yin: 'Receptive: contemplative, durational, watched or listened to',
      phrase: ['inviting stillness and reception', 'asking the visitor to act'],
      tags: { yang: ['interactive', 'participatory', 'participation', 'xr', 'vr', 'ar', 'game', 'sensor', 'performance', 'workshop', 'headset', 'wearable', 'helmet', 'responsive'],
              yin: ['film', 'video', 'screening', 'single-channel', 'durational', 'contemplative', 'meditative', 'observational', 'loop', 'print', 'writing', 'asemic', 'photograph', 'painting'] } },
    { key: 'temporality', place: 'fifth', label: 'Governance', theme: 'Temporality',
      ask: 'Does the work project outward into speculation, or turn inward toward memory and trace?',
      yang: 'Speculative: future-facing, world-building, design fiction',
      yin: 'Mnemonic: archival, geological, classical or mythic, excavating what has passed',
      phrase: ['turned inward toward memory and trace', 'projecting outward into speculation'],
      tags: { yang: ['speculative', 'future', 'futures', 'fiction', 'utopia', 'dystopia', 'sci-fi', 'design fiction', 'prototype', 'scenario', 'forecast', 'world-building', 'worldbuilding'],
              yin: ['memory', 'archive', 'archival', 'history', 'historical', 'loss', 'mourning', 'heritage', 'documentary', 'ruin', 'ruins', 'myth', 'ritual', 'tradition', 'daoist', 'classical', 'geological', 'deep time', 'fossil', 'asemic'] } },
    { key: 'scale', place: 'top', label: 'Horizon', theme: 'Scale',
      ask: 'Does the work reach toward planetary and cosmological systems, or stay with the intimate and bodily?',
      yang: 'Planetary: ecological, hydrological, more-than-human, cosmotechnical',
      yin: 'Intimate: bodily, domestic, human-scaled',
      phrase: ['rooted in the intimate and bodily', 'reaching toward planetary systems'],
      tags: { yang: ['ecology', 'ecological', 'climate', 'ocean', 'water', 'planetary', 'anthropocene', 'flood', 'disaster', 'hydrological', 'environment', 'cosmotechnics', 'cosmological', 'sky', 'river', 'sea', 'more-than-human', 'multispecies'],
              yin: ['intimate', 'personal', 'memory', 'body', 'bodily', 'domestic', 'somatic', 'writing', 'asemic'] } }
  ];

  // The questions changed on 17 December 2026 (version 2). Answers saved under
  // the first set are carried over where a question survives: line 1 stays,
  // the old Space and Agency lines move and turn over (they asked the opposite
  // way round), the old Kin line is dropped and Encounter starts unanswered.
  // Carried-over works are marked to check again.
  const QV = 2;
  function migrate(work) {
    if (!work || work.qv === QV) return work;
    const old = Array.isArray(work.lines) ? work.lines : [];
    const g = (i) => old[i] || {};
    const keep = (l) => ({ value: l.value === 'yang' || l.value === 'yin' ? l.value : '', changing: !!l.changing });
    const flip = (l) => ({ value: l.value === 'yang' ? 'yin' : l.value === 'yin' ? 'yang' : '', changing: !!l.changing });
    if (old.some((l) => l && (l.value || l.changing))) {
      work.lines = [keep(g(0)), flip(g(2)), flip(g(1)), { value: '', changing: false }, keep(g(4)), keep(g(5))];
      work.checked = false;
    }
    work.qv = QV;
    return work;
  }

  const LINE_NAMES = ['first', 'second', 'third', 'fourth', 'fifth', 'top'];

  function hexagramOf(bits) {
    const lower = bits.slice(0, 3).join('');
    const upper = bits.slice(3, 6).join('');
    const number = KING_WEN[ORDER.indexOf(lower)][ORDER.indexOf(upper)];
    const h = HEXAGRAMS[number];
    return { number, zh: h[0], pinyin: h[1], name: h[2], reading: h[3], lower, upper, bits: bits.slice() };
  }

  // A short reading for the footer: the hexagram, its inner (lower) and outer (upper) trigram, and where changing lines lead.
  // bits: six 0/1 values, bottom line first. changing: indexes (0 to 5) of changing lines.
  function footReading(bits, changing) {
    const h = hexagramOf(bits), lo = TRIGRAMS[h.lower], up = TRIGRAMS[h.upper];
    const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    let t = 'Reading: ' + h.number + ' ' + h.zh + ' ' + h.name + ', ' + h.reading + '. Within, ' + lo.image.toLowerCase() + ': ' + lo.quality + '. Without, ' + up.image.toLowerCase() + ': ' + up.quality + '.';
    const ch = (changing || []).filter((i) => i >= 0 && i < 6);
    if (ch.length) {
      const r = hexagramOf(bits.map((b, i) => (ch.indexOf(i) >= 0 ? 1 - b : b)));
      t += ' ' + cap(ch.length === 1 ? 'the ' + LINE_NAMES[ch[0]] + ' line is changing' : ['', '', 'two', 'three', 'four', 'five', 'all six'][ch.length] + ' lines are changing') + ', turning it toward ' + r.number + ' ' + r.name + '.';
    }
    return t;
  }

  function bitsOf(number) {
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) {
      if (KING_WEN[a][b] === number) return (ORDER[a] + ORDER[b]).split('').map(Number);
    }
    throw new Error('No hexagram ' + number);
  }

  function words(work) {
    const parts = [].concat(work.tags || [], work.medium ? [work.medium] : []);
    return ' ' + parts.join(' ').toLowerCase().replace(/[^a-z0-9\- ]+/g, ' ') + ' ';
  }

  // Suggest an answer for one question from the work's medium and tags.
  // Returns { value: 0|1, from: [matched words] }, or value null when nothing matches.
  function suggest(work, q) {
    const w = words(work);
    const hit = (list) => list.filter((t) => w.includes(' ' + t + ' ') || w.includes(' ' + t + 's '));
    const ya = hit(q.tags.yang), yi = hit(q.tags.yin);
    if (ya.length === 0 && yi.length === 0) return { value: null, from: [] };
    return ya.length >= yi.length ? { value: 1, from: ya } : { value: 0, from: yi };
  }

  /*
   * The function that places a work on its hexagram.
   * work.lines: optional array of six answers, bottom to top, each
   *   { value: 'yang' | 'yin' | '' , changing: true|false }.
   *   An empty value falls back to the suggestion from medium and tags,
   *   and then to yin (the receptive default).
   * Returns the hexagram, the line-by-line reading, and the relating
   * hexagram when any line is changing.
   */
  function place(work) {
    const given = Array.isArray(work.lines) ? work.lines : [];
    const lines = QUESTIONS.map((q, i) => {
      const g = given[i] || {};
      let value, source, from = [];
      if (g.value === 'yang' || g.value === 'yin') { value = g.value === 'yang' ? 1 : 0; source = 'answered'; }
      else {
        const s = suggest(work, q);
        if (s.value === null) { value = 0; source = 'default'; }
        else { value = s.value; source = 'suggested'; from = s.from; }
      }
      return { index: i, key: q.key, label: q.label, value, changing: !!g.changing, source, from, phrase: q.phrase[value] };
    });
    const bits = lines.map((l) => l.value);
    const primary = hexagramOf(bits);
    const changing = lines.filter((l) => l.changing).map((l) => l.index);
    const relating = changing.length ? hexagramOf(bits.map((b, i) => (changing.includes(i) ? 1 - b : b))) : null;
    const yang = bits.reduce((a, b) => a + b, 0);
    return { primary, relating, lines, changing, yang, light: yang > 3 || (yang === 3 && bits[0] === 1) };
  }

  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const yy = (b) => (b ? 'yang' : 'yin');
  const listJoin = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

  /*
   * The text that explains why a work sits under its hexagram.
   * Built only from the answers, so it stays honest to what was said
   * about the work. Returns an array of paragraphs (plain text).
   */
  function explain(work, placed) {
    const p = placed || place(work);
    const h = p.primary;
    const lo = TRIGRAMS[h.lower], up = TRIGRAMS[h.upper];
    const L = p.lines;
    const title = work.title || 'This work';
    const out = [];
    out.push(`${title} sits under hexagram ${h.number}, ${h.zh} ${h.pinyin}, ${h.name}: ${h.reading}.`);
    out.push(`Read from the ground up, its first three lines, the inner field, describe how the work is made and held together. It is ${L[0].phrase}, ${L[1].phrase}, and ${L[2].phrase}. ` +
      `These lines, ${yy(L[0].value)}, ${yy(L[1].value)} and ${yy(L[2].value)}, form ${lo.image} (${lo.zh} ${lo.name}): ${lo.quality}.`);
    out.push(`The upper three lines, the outer field, describe how it meets the world and its audience. It is ${L[3].phrase}, ${L[4].phrase}, and ${L[5].phrase}. ` +
      `Together they form ${up.image} (${up.zh} ${up.name}): ${up.quality}.`);
    const relation = h.lower === h.upper
      ? `With ${lo.image} doubled, how the work is made and how it meets the world are the same movement.`
      : `${cap(up.image)} above ${lo.image}: the hexagram holds the meeting of the two.`;
    out.push(relation);
    if (p.relating) {
      const names = p.changing.map((i) => LINE_NAMES[i]);
      out.push(`The ${listJoin(names)} line${names.length > 1 ? 's are' : ' is'} in transition, so the work also points toward hexagram ${p.relating.number}, ${p.relating.zh} ${p.relating.pinyin}, ${p.relating.name}: ${p.relating.reading}.`);
    }
    return out;
  }

  return { TRIGRAMS, ORDER, KING_WEN, HEXAGRAMS, FIELDS, QUESTIONS, QV, migrate, LINE_NAMES, hexagramOf, footReading, bitsOf, suggest, place, explain };
});
