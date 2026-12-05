// Written bar descriptions and atlas explanations use the selected score or
// listening exercise. No second playback timeline is created.
const Reading = (() => {
  function value(raw) {
    const [n, d = 1] = String(raw).split('/').map(Number);
    return n / d;
  }

  function fraction(n) {
    const whole = Math.floor(n + 1e-8);
    const remainder = n - whole;
    if (Math.abs(remainder) < 1e-8) return String(whole);
    // With sixteenths and triplets in a dotted-quarter pulse, a beat can
    // contain halves, thirds, fourths, sixths or twelfths.
    for (const denominator of [2, 3, 4, 6, 8, 12, 16, 18, 24]) {
      const numerator = Math.round(remainder * denominator);
      if (Math.abs(remainder * denominator - numerator) < 1e-7) {
        return (whole ? whole + ' + ' : '') + numerator + '/' + denominator;
      }
    }
    throw new Error('Unrepresented written duration: ' + n);
  }

  function labVoices(exercise, bar) {
    const voices = exercise.voices.map(part => {
      if (!part) return [];
      const layers = Array.isArray(part) ? part : [part];
      return layers.map(layer => layer.split('|')[bar - 1].trim().split(/\s+/).map(token => {
        const [notes, d = 1] = token.split(':');
        return {p: notes === '-' ? [] : notes.split('+'), d};
      }));
    });
    // The suspension is engraved as two tied noteheads at the harmony
    // change. Playback keeps the same finger down across that boundary.
    if (bar === 1 && exercise.openingTieAfter) {
      const line = voices[0][0], note = line.shift(), first = exercise.openingTieAfter;
      line.unshift({...note, d: first, tie: 'start'}, {...note, d: value(note.d) - first, tie: 'stop'});
    }
    return voices;
  }

  function describeBar(score, exercise, bar, side) {
    const measure = score?.bars[bar - 1];
    const time = measure?.time || score?.time || exercise.time || (exercise.pulse === 1.5 ? [6, 8] : [exercise.beats, 4]);
    const pulse = time[1] === 8 && time[0] >= 6 && time[0] % 3 === 0 ? 1.5 : 1;
    const voices = measure ? [[measure.rh], [measure.lh]] : labVoices(exercise, bar);
    const hands = [];
    voices.forEach((layers, h) => {
      const label = h ? 'Left hand' : 'Right hand';
      if (side !== 'both' && side !== (h ? 'lh' : 'rh')) return;
      if (!layers.length) {
        hands.push({label, lines: []});
        return;
      }
      const lines = layers.map(layer => {
        let offset = 0;
        return layer.map(note => {
          const length = value(note.d);
          const beat = fraction(1 + offset / pulse);
          offset += length;
          return {beat, length: fraction(length / pulse), notes: note.p, fingers: note.f, tie: note.tie,
            symbol: note.symbol, slurStart: note.slur_start, slurStop: note.slur_stop};
        });
      });
      hands.push({label, lines});
    });
    return {time, pulse, hands, dynamic: measure?.dynamic, words: measure?.words};
  }

  function pitchText(note) {
    return note.replace(/#{2}|b{2}|#|b/g, symbol =>
      ({'#': '-sharp ', 'b': '-flat ', '##': '-double-sharp ', 'bb': '-double-flat '})[symbol]);
  }

  function atlasPitch(key, midi) {
    const scale = key.scale.rh;
    const index = scale.midi.findIndex(p => (midi - p) % 12 === 0);
    if (index < 0) return undefined;
    const octaves = (midi - scale.midi[index]) / 12;
    return scale.notes[index].replace(/\d+$/, n => String(Number(n) + octaves));
  }

  function rhythmCells(exercise) {
    const hands = ['R', 'L'].map(h => exercise.events.filter(([at,,, side]) => at < exercise.beats && side === h));
    const [r, l] = hands.map(events => events.length);
    let a = r, b = l;
    while (b) [a, b] = [b, a % b];
    const count = r * l / a;
    return Array.from({length: count}, (_, i) => {
      const attacks = events => events.some(([at]) => Math.abs(at * count / exercise.beats - i) < 1e-7);
      return {R: attacks(hands[0]), L: attacks(hands[1])};
    });
  }

  function voicePaths(sequence) {
    const groups = [0, sequence.width].map(at => sequence.events.filter(e => e.at === at).sort((a, b) => a.m - b.m));
    return groups[0].map((from, i) => ({from: from.label, to: groups[1][i].label, steps: groups[1][i].m - from.m}));
  }

  function barHTML(source, exercise, bar, side) {
    const b = describeBar(source, exercise, bar, side);
    const directions = [b.dynamic && 'Dynamic ' + b.dynamic, b.words].filter(Boolean).join(' · ');
    const lead = '<p>' + b.time.join('/') + ' time. Count one ' + (b.pulse === 1.5 ? 'dotted-quarter' : 'quarter') +
      ' note per beat.' + (directions ? ' ' + esc(directions) + '.' : '') + '</p>';
    return lead + b.hands.map(hand => '<h3>' + hand.label + '</h3>' +
      (hand.lines.length ? hand.lines.map((line, i) => {
        const rows = line.map(entry => {
          const held = entry.tie === 'stop' || entry.tie === 'continue';
          const names = entry.notes.map((n, j) => pitchText(n) + (entry.fingers?.[j] ? ' (finger ' + entry.fingers[j] + ')' : ''));
          const text = names.length ? (held ? 'Continue holding ' : 'Play ') + names.join(' + ') : 'Rest';
          const markings = [entry.tie === 'start' || entry.tie === 'continue' ? 'tie forward' : '',
            entry.symbol, entry.slurStart ? 'start slur' : '', entry.slurStop ? 'end slur' : ''].filter(Boolean);
          return '<tr><th scope="row">' + entry.beat + '</th><td>' + esc(text) +
            (markings.length ? ' · ' + esc(markings.join(', ')) : '') + '</td><td>' + entry.length + '</td></tr>';
        }).join('');
        return '<table><caption>' + hand.label + (hand.lines.length > 1 ? ', voice ' + (i + 1) : '') +
          ' · bar ' + bar + '</caption><thead><tr><th scope="col">Beat</th><th scope="col">What to play</th>' +
          '<th scope="col">Length in beats</th></tr></thead><tbody>' + rows + '</tbody></table>';
      }).join('') : '<p>Rest through this bar.</p>')).join('');
  }

  function atlas(key, degree, position, sequence, side) {
    if (!degree) {
      const scale = key.scale[side === 'lh' ? 'lh' : 'rh'];
      const steps = scale.midi.slice(1).map((m, i) => m - scale.midi[i]);
      const halfSteps = line => steps.flatMap((step, i) => step === 1 ?
        [pitchText(line.notes[i]) + ' to ' + pitchText(line.notes[i + 1])] : []).join(' and ');
      const halves = side === 'both' ? 'In the right hand, ' + halfSteps(key.scale.rh) + '. In the left hand, ' + halfSteps(key.scale.lh) : halfSteps(scale);
      return {
        summary: 'Find the half steps in this scale',
        prompt: 'Play the scale upward. Which two pairs take you directly to the next piano key?',
        answer: halves + '. Count every neighboring key, including the black keys. The gaps in ' +
          key.name.replace(/#/g, '♯').replace(/b/g, '♭') + ' are ' + steps.join(', ') + ' half steps. Together they span ' +
          (scale.midi[7] - scale.midi[0]) + ' half steps, one octave.',
      };
    }
    const triad = key.triads[degree - 1], root = triad.positions[0], shape = triad.positions[position];
    const role = ['root', 'third', 'fifth'][position];
    const lowest = sequence.events.reduce((a, b) => a.m <= b.m ? a : b);
    const next = triad.positions[(position + 1) % 3].notes[0].replace(/\d+$/, '');
    const rootName = root.notes[0].replace(/\d+$/, '');
    const movement = side === 'both' ? 'move the bottom note of each hand’s three-note shape up one octave'
      : 'move the bottom note of the shape up one octave';
    let comparison;
    if (key.mode === 'minor' && degree === 5) {
      const third = root.notes[1].replace(/\d+$/, '');
      const raised = third[0] + ({b: '', '': '#', '#': '##'})[third.slice(1)];
      const whiteKey = ['C', '', 'D', '', 'E', 'F', '', 'G', '', 'A', '', 'B'][(root.midi[1] + 1) % 12];
      const target = pitchText(raised).trim() + (whiteKey && whiteKey !== raised ? ' (the ' + whiteKey + ' key)' : '');
      const name = pitchText(rootName).trim();
      comparison = 'On your piano, play ' + name + ' minor (v). Raise its third, ' + pitchText(third).trim() +
        ' (scale degree 7), one half step to ' + target + '. Keep the other two notes to hear ' + name +
        ' major (V). Try each chord before the tonic and listen for the difference.';
    }
    return {
      summary: 'Hear the root and the bass',
      prompt: 'Play this shape. Name its lowest note, then predict which note name will be lowest if you ' + movement + '.',
      answer: pitchText(lowest.label) + ' is lowest. It is the ' + role + ' of the chord. The root is ' + pitchText(rootName).trim() +
        ' in every inversion. From bottom to top, the gaps in this shape are ' + (shape.midi[1] - shape.midi[0]) +
        ' then ' + (shape.midi[2] - shape.midi[1]) + ' half steps. The next bass note is ' +
        pitchText(next).trim() + '. ' + (position === 2 ? 'You arrive at root position an octave above the starting root-position diagram.' :
          'Try the next position and listen for the change of bass.'),
      comparison,
    };
  }
  function atlasSelection(key, degree, position, side, ink) {
    const page = degree ? key.triads[degree - 1].page : key.page;
    const crop = degree ? ink.atlasWindows.positions[position] : ink.atlasWindows.scales[side];
    const marks = ink.diagrams[page].filter(m => m.degree === degree && m.pos === position &&
      (m.hand === '*' || side === 'both' || m.hand === side[0].toUpperCase()));
    const box = ink.boxes[page][marks[0].index];
    return {page, region: {left: box.left + box.w * crop.left, top: box.top + box.h * crop.top,
      w: box.w * crop.w, h: box.h * crop.h}, marks: marks.map(m => ({...m,
        x: (m.x - crop.left) / crop.w, y: (m.y - crop.top) / crop.h, w: m.w / crop.w, h: m.h / crop.h}))};
  }
  return {describeBar, barHTML, atlas, atlasPitch, atlasSelection, rhythmCells, voicePaths};
})();
if (typeof module !== 'undefined') module.exports = Reading;
