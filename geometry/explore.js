import { ccw, parallelLines, sectorPath } from './diagrams.js';

const toDegrees = value => value * 180 / Math.PI;
const mod = (value, base) => ((value % base) + base) % base;
const fmt = value => value.toFixed(1).replace('.', ',');
const degrees = value => value + '°';
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function layout(host) {
  const body = node('div', '', 'explore-body');
  const box = node('div', '', 'diagram explore-diagram');
  const panel = node('div', '', 'explore-panel');
  const readout = node('div', '', 'explore-readout');
  const controls = node('div', '', 'explore-controls');
  panel.append(readout, controls);
  body.append(box, panel);
  host.replaceChildren(body);
  return { box, readout, controls };
}

function toolButton(text, onClick) {
  const control = node('button', text, 'course-secondary explore-button');
  control.type = 'button';
  control.setAttribute('aria-pressed', 'false');
  control.addEventListener('click', onClick);
  return control;
}

function pressed(buttons, active) {
  buttons.forEach((control, index) => control.setAttribute('aria-pressed', String(index === active)));
}

function svgPoint(box, event) {
  const svg = box.querySelector('svg');
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const result = point.matrixTransform(svg.getScreenCTM().inverse());
  return { x: result.x, y: result.y };
}

// Чертёж перерисовывается целиком при каждом движении. Ручки находятся по data-handle,
// поэтому перетаскивание и клавиши работают без привязки к конкретным узлам.
function interactive(box, { draw, update, pos, move, pick }) {
  let dragging = null;
  const paint = () => {
    const focused = box.querySelector('[data-handle]:focus');
    const id = focused && focused.dataset.handle;
    box.innerHTML = draw();
    if (id) box.querySelector('[data-handle="' + id + '"]').focus();
    update();
  };
  box.addEventListener('pointerdown', event => {
    const target = event.target.closest('[data-pick]');
    if (target && pick) {
      pick(target.dataset.pick);
      paint();
      return;
    }
    const handle = event.target.closest('[data-handle]');
    if (!handle) return;
    dragging = handle.dataset.handle;
    box.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  box.addEventListener('pointermove', event => {
    if (!dragging) return;
    move(dragging, svgPoint(box, event));
    paint();
  });
  const stop = () => { dragging = null; };
  box.addEventListener('pointerup', stop);
  box.addEventListener('pointercancel', stop);
  box.addEventListener('keydown', event => {
    const handle = event.target.closest('[data-handle]');
    const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!handle || !steps) return;
    event.preventDefault();
    const size = event.shiftKey ? 10 : 3;
    const current = pos(handle.dataset.handle);
    move(handle.dataset.handle, { x: current.x + steps[0] * size, y: current.y + steps[1] * size });
    paint();
  });
  paint();
  return { paint };
}

const handleDot = (id, point, name, radius = 10) =>
  '<circle class="handle" data-handle="' + id + '" tabindex="0" role="button" aria-label="' + name
  + '. Перетащи или двигай стрелками" cx="' + point[0] + '" cy="' + point[1] + '" r="' + radius + '"/>';

const wrap = body => '<svg viewBox="0 0 360 230" role="group" aria-label="Интерактивный чертёж">' + body + '</svg>';
const segment = (a, b, className = '') =>
  '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" class="figure-line ' + className + '"/>';
const text = ([x, y], value, className = '') =>
  '<text x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="central" class="' + className + '">' + value + '</text>';

const CENTER = [180, 115];

// Угол оси секущей: прямая симметрична, поэтому нижняя половина плоскости отражается вверх.
function lineAngle(point, min, max) {
  const angle = toDegrees(Math.atan2(CENTER[1] - point.y, point.x - CENTER[0]));
  return Math.round(clamp(angle < 0 ? angle + 180 : angle, min, max));
}

function mountAngles(host) {
  const { box, readout, controls } = layout(host);
  const state = { theta: 62, selected: 0 };
  const names = ['∠1', '∠2', '∠3', '∠4'];
  const size = index => index % 2 ? 180 - state.theta : state.theta;
  const kind = index => {
    const gap = mod(index - state.selected, 4);
    return gap === 0 ? 'xs-base' : gap === 2 ? 'xs-vert' : 'xs-adj';
  };
  const buttons = names.map((name, index) => toolButton(name, () => {
    state.selected = index;
    view.paint();
  }));
  controls.append(node('p', 'Выбери угол:', 'explore-label'), ...buttons);

  const view = interactive(box, {
    draw() {
      const directions = [0, state.theta, 180, 180 + state.theta];
      const sectors = directions.map((from, index) =>
        '<g data-pick="' + index + '">' + sectorPath(CENTER, 64, from, size(index), 'xs ' + kind(index)) + '</g>');
      const labels = directions.map((from, index) => {
        const middle = from + size(index) / 2;
        return text(ccw(CENTER, 38, middle), degrees(size(index))) + text(ccw(CENTER, 82, middle), names[index], 'name');
      });
      return wrap(segment([30, 115], [330, 115]) + segment(ccw(CENTER, 112, state.theta), ccw(CENTER, 112, state.theta + 180))
        + sectors.join('') + labels.join('') + '<circle cx="180" cy="115" r="3.5" class="point"/>'
        + handleDot('t', ccw(CENTER, 112, state.theta), 'Повернуть прямую'));
    },
    update() {
      const [first, second] = [mod(state.selected + 1, 4), mod(state.selected + 3, 4)];
      const vertical = mod(state.selected + 2, 4);
      const value = size(state.selected);
      readout.innerHTML = '<p><span class="sw xs-base"></span><b>' + names[state.selected] + ' = ' + degrees(value) + '</b> — выбранный угол.</p>'
        + '<p><span class="sw xs-vert"></span><b>' + names[vertical] + ' = ' + degrees(size(vertical)) + '</b> — вертикальный, он равен выбранному.</p>'
        + '<p><span class="sw xs-adj"></span><b>' + names[first] + ' = ' + degrees(size(first)) + '</b> и <b>' + names[second]
        + ' = ' + degrees(size(second)) + '</b> — смежные.</p>'
        + '<p class="explore-fact">' + degrees(value) + ' + ' + degrees(size(first)) + ' = ' + degrees(value + size(first)) + ': смежные углы вместе дают развёрнутый угол.</p>';
      pressed(buttons, state.selected);
    },
    pos: () => ({ x: ccw(CENTER, 112, state.theta)[0], y: ccw(CENTER, 112, state.theta)[1] }),
    move: (id, point) => { state.theta = lineAngle(point, 30, 150); },
    pick: index => { state.selected = Number(index); },
  });
}

function mountTriangle(host) {
  const { box, readout, controls } = layout(host);
  const start = () => ({ A: [70, 178], B: [290, 178], C: [215, 52] });
  const presets = {
    'Равнобедренный': { A: [80, 180], B: [280, 180], C: [180, 40] },
    'Прямоугольный': { A: [80, 180], B: [280, 180], C: [80, 50] },
    'Равносторонний': { A: [85, 185], B: [275, 185], C: [180, 20.5] },
  };
  const state = { points: start(), exterior: -1 };
  const names = ['A', 'B', 'C'];
  const classes = ['xs-base', 'xs-vert', 'xs-adj'];
  const area = p => Math.abs((p.B[0] - p.A[0]) * (p.C[1] - p.A[1]) - (p.C[0] - p.A[0]) * (p.B[1] - p.A[1])) / 2;
  const direction = (from, to) => toDegrees(Math.atan2(from[1] - to[1], to[0] - from[0]));
  const corners = () => names.map((name, index) => {
    const here = state.points[name];
    const next = state.points[names[(index + 1) % 3]];
    const previous = state.points[names[(index + 2) % 3]];
    const toNext = direction(here, next);
    const toPrevious = direction(here, previous);
    const gap = mod(toPrevious - toNext, 360);
    return { name, here, next, previous, toNext, toPrevious, from: gap < 180 ? toNext : toPrevious, value: gap < 180 ? gap : 360 - gap };
  });
  const whole = () => {
    const [a, b] = corners().map(corner => Math.round(corner.value));
    return [a, b, 180 - a - b];
  };

  const exteriorButtons = ['Нет', 'При A', 'При B', 'При C'].map((name, index) => toolButton(name, () => {
    state.exterior = index - 1;
    view.paint();
  }));
  controls.append(node('p', 'Внешний угол:', 'explore-label'), ...exteriorButtons);
  controls.append(node('p', 'Готовые треугольники:', 'explore-label'));
  for (const [name, points] of Object.entries(presets)) {
    controls.append(toolButton(name, () => {
      state.points = structuredClone(points);
      view.paint();
    }));
  }

  const view = interactive(box, {
    draw() {
      const values = whole();
      const all = corners();
      const centroid = [0, 1].map(axis => names.reduce((sum, name) => sum + state.points[name][axis], 0) / 3);
      let body = '';
      all.forEach((corner, index) => {
        body += sectorPath(corner.here, 30, corner.from, corner.value, 'xs xs-static ' + classes[index]);
      });
      body += names.map((name, index) => segment(state.points[name], state.points[names[(index + 1) % 3]])).join('');
      if (state.exterior >= 0) {
        const corner = all[state.exterior];
        const along = direction(corner.previous, corner.here);
        const gap = mod(along - corner.toNext, 360);
        body += segment(corner.here, ccw(corner.here, 70, along), 'dashed')
          + sectorPath(corner.here, 42, gap <= 180 ? corner.toNext : along, gap <= 180 ? gap : 360 - gap, 'xs xs-static xs-outer');
        const middle = gap <= 180 ? corner.toNext + gap / 2 : along + (360 - gap) / 2;
        body += text(ccw(corner.here, 56, middle), degrees(180 - values[state.exterior]));
      }
      all.forEach((corner, index) => {
        body += text(ccw(corner.here, 48, corner.from + corner.value / 2), degrees(values[index]), 'inner');
        const away = direction(centroid, corner.here);
        body += text(ccw(corner.here, 26, away), corner.name, 'name');
      });
      body += names.map(name => handleDot(name, state.points[name], 'Вершина ' + name, 9)).join('');
      return wrap(body);
    },
    update() {
      const values = whole();
      const length = (a, b) => Math.hypot(state.points[a][0] - state.points[b][0], state.points[a][1] - state.points[b][1]) / 25;
      const sides = [length('B', 'C'), length('C', 'A'), length('A', 'B')];
      const longest = Math.max(...sides);
      const others = sides.reduce((sum, side) => sum + side, 0) - longest;
      const kinds = [];
      if (values.every(value => value === 60)) kinds.push('равносторонний');
      else if (new Set(values).size < 3) kinds.push('равнобедренный');
      if (values.includes(90)) kinds.push('прямоугольный');
      else if (values.some(value => value > 90)) kinds.push('тупоугольный');
      else kinds.push('остроугольный');
      let html = values.map((value, index) => '<p><span class="sw ' + classes[index] + '"></span>∠' + names[index] + ' = <b>' + degrees(value) + '</b></p>').join('')
        + '<p class="explore-fact">' + values.join('° + ') + '° = 180°. Сумма углов не меняется, как ни тяни вершины.</p>';
      if (state.exterior >= 0) {
        const index = state.exterior;
        const rest = values.filter((_, other) => other !== index);
        html += '<p class="explore-fact"><span class="sw xs-outer"></span>Внешний угол при ' + names[index] + ' = <b>' + degrees(180 - values[index])
          + '</b> = ' + rest.map((value, i) => '∠' + names.filter((_, other) => other !== index)[i] + ' (' + degrees(value) + ')').join(' + ')
          + ': сумма двух внутренних углов, не смежных с ним.</p>';
      }
      html += '<p>Стороны: BC = ' + fmt(sides[0]) + ', CA = ' + fmt(sides[1]) + ', AB = ' + fmt(sides[2]) + '. Самая длинная сторона ' + fmt(longest)
        + ' меньше суммы двух других ' + fmt(others) + '.</p><p>Треугольник ' + kinds.join(' и ') + '.</p>';
      readout.innerHTML = html;
      pressed(exteriorButtons, state.exterior + 1);
    },
    pos: id => ({ x: state.points[id][0], y: state.points[id][1] }),
    move(id, point) {
      const candidate = { ...state.points, [id]: [clamp(point.x, 22, 338), clamp(point.y, 22, 208)] };
      if (area(candidate) >= 1500) state.points = candidate;
    },
  });
}

function mountParallel(host) {
  const { box, readout, controls } = layout(host);
  const state = { theta: 58, tilt: 0, pair: 0 };
  const pairs = [
    { name: 'Соответственные', a: 0, b: 0, rule: 'равны' },
    { name: 'Накрест лежащие', a: 3, b: 1, rule: 'равны' },
    { name: 'Односторонние', a: 3, b: 0, rule: 'в сумме 180°' },
  ];
  const sizeA = index => index % 2 ? 180 - state.theta : state.theta;
  const sizeB = index => index % 2 ? 180 - state.theta + state.tilt : state.theta - state.tilt;
  const buttons = pairs.map((pair, index) => toolButton(pair.name, () => {
    state.pair = index;
    view.paint();
  }));
  const slider = node('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '20';
  slider.value = '0';
  slider.id = 'tilt';
  const sliderLabel = node('label', '', 'explore-label');
  sliderLabel.htmlFor = 'tilt';
  slider.addEventListener('input', () => {
    state.tilt = Number(slider.value);
    view.paint();
  });
  controls.append(node('p', 'Пара углов:', 'explore-label'), ...buttons, sliderLabel, slider);

  const view = interactive(box, {
    draw() {
      const pair = pairs[state.pair];
      return parallelLines({
        angle: state.theta, tilt: state.tilt, handle: true, marked: { a: [pair.a], b: [pair.b] },
        labels: { a: { [pair.a]: degrees(sizeA(pair.a)) }, b: { [pair.b]: degrees(sizeB(pair.b)) } },
      });
    },
    update() {
      const pair = pairs[state.pair];
      const first = sizeA(pair.a);
      const second = sizeB(pair.b);
      const sum = pair.rule === 'равны' ? false : true;
      const holds = sum ? first + second === 180 : first === second;
      const parallel = state.tilt === 0;
      sliderLabel.textContent = 'Наклон прямой b: ' + degrees(state.tilt);
      let html = '<p><span class="sw xs-base"></span>У прямой a: <b>' + degrees(first) + '</b></p>'
        + '<p><span class="sw xs-adj"></span>У прямой b: <b>' + degrees(second) + '</b></p>';
      html += '<p class="explore-fact">' + (sum ? degrees(first) + ' + ' + degrees(second) + ' = ' + degrees(first + second) : degrees(first) + (holds ? ' = ' : ' ≠ ') + degrees(second))
        + (holds ? ': условие выполнено, ' : ': условие нарушено, ') + (parallel ? 'прямые параллельны.' : 'прямые не параллельны.') + '</p>';
      html += '<p>' + (parallel
        ? 'Прямые параллельны, поэтому ' + pair.name.toLowerCase() + ' углы ' + pair.rule + '. Подвигай секущую: значения меняются, а закономерность остаётся.'
        : 'Наклони прямую b обратно в 0°. Если углы равны (или в сумме дают 180°), прямые параллельны. Это признак параллельности.') + '</p>';
      readout.innerHTML = html;
      pressed(buttons, state.pair);
    },
    pos: () => ({ x: ccw(CENTER, 100, state.theta)[0], y: ccw(CENTER, 100, state.theta)[1] }),
    move: (id, point) => { state.theta = lineAngle(point, 35, 145); },
  });
}

export const explorers = {
  angles: {
    intro: 'Потяни за кружок на прямой, чтобы повернуть её. Выбери любой угол и посмотри, что происходит с вертикальным и смежными.',
    mount: mountAngles,
  },
  parallel: {
    intro: 'Двигай секущую и наклоняй вторую прямую. Следи, при каких условиях пары углов остаются равными.',
    mount: mountParallel,
  },
  triangles: {
    intro: 'Тяни вершины A, B и C. Смотри на углы, на внешний угол и на длины сторон.',
    mount: mountTriangle,
  },
};
