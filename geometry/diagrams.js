const radians = degrees => degrees * Math.PI / 180;
const polar = ([x, y], length, angle) => [x + length * Math.cos(radians(angle)), y + length * Math.sin(radians(angle))];
export const ccw = ([x, y], length, angle) => [x + length * Math.cos(radians(angle)), y - length * Math.sin(radians(angle))];
export const sectorPath = (center, length, from, size, className) => {
  const start = ccw(center, length, from);
  const end = ccw(center, length, from + size);
  return '<path class="' + className + '" d="M ' + center.join(' ') + ' L ' + start.join(' ') + ' A ' + length + ' ' + length
    + ' 0 ' + (size > 180 ? 1 : 0) + ' 0 ' + end.join(' ') + ' Z"/>';
};
const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

const svg = (body, description = 'Чертёж к задаче') =>
  '<svg viewBox="0 0 360 230" role="group" aria-label="' + description + '">' + body + '</svg>';
const line = (a, b, style = '') =>
  '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" class="figure-line ' + style + '"/>';
const point = ([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="3" class="point"/>';
const label = ([x, y], text) => text
  ? '<text x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="central">' + text + '</text>'
  : '';
const hotspot = ([x, y], text, id, type = 'Угол') =>
  '<g class="diagram-option" role="button" tabindex="0" aria-pressed="false" aria-label="' + type + ' ' + text
    + '" data-choice="' + id + '"><rect x="' + (x - 17) + '" y="' + (y - 16) + '" width="34" height="32" rx="8"/>'
    + label([x, y], text) + '</g>';

export function intersecting({ angle, rotation, known, labels, clickable = false }) {
  const center = [180, 115];
  const directions = [rotation, rotation + angle, rotation + 180, rotation + 180 + angle, rotation + 360];
  const rays = directions.slice(0, 4).map(direction => line(center, polar(center, 104, direction)));
  const sectors = labels.map((text, index) => {
    const start = directions[index];
    const end = directions[index + 1];
    const position = polar(center, 70, (start + end) / 2);
    if (clickable && index !== known) return hotspot(position, text, index);
    if (index !== known) return label(position, text);
    const a = polar(center, 37, start);
    const b = polar(center, 37, end);
    return '<path class="sector" d="M ' + center.join(' ') + ' L ' + a.join(' ')
      + ' A 37 37 0 0 1 ' + b.join(' ') + ' Z"/>' + label(position, text);
  });
  return svg(rays.join('') + sectors.join('') + point(center), 'Две пересекающиеся прямые');
}

function fit(points, reflect) {
  const xs = points.map(p => p[0]);
  const ys = points.map(p => p[1]);
  const center = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const scale = Math.min(248 / (Math.max(...xs) - Math.min(...xs)), 146 / (Math.max(...ys) - Math.min(...ys)));
  return points.map(([x, y]) => [180 + (x - center[0]) * scale * (reflect ? -1 : 1), 115 + (y - center[1]) * scale]);
}

function towards(a, b, distance) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = Math.hypot(dx, dy);
  return [a[0] + dx * distance / length, a[1] + dy * distance / length];
}

function exteriorAngle(a, b, c) {
  const along = towards(a, b, Math.hypot(b[0] - a[0], b[1] - a[1]) + 56);
  const start = towards(b, c, 38);
  const end = towards(b, along, 38);
  const cross = (c[0] - b[0]) * (along[1] - b[1]) - (c[1] - b[1]) * (along[0] - b[0]);
  const mid = towards(b, middle(start, end), 25);
  return line(b, along, 'dashed')
    + '<path class="sector" d="M ' + b.join(' ') + ' L ' + start.join(' ') + ' A 38 38 0 0 ' + (cross > 0 ? 1 : 0) + ' ' + end.join(' ') + ' Z"/>'
    + label(mid, '?');
}

function polygon(points, vertexNames, angles, sides = []) {
  const center = [points.reduce((sum, p) => sum + p[0], 0) / points.length,
    points.reduce((sum, p) => sum + p[1], 0) / points.length];
  return points.map((vertex, index) => {
    const next = points[(index + 1) % points.length];
    const previous = points[(index + points.length - 1) % points.length];
    const direction = middle(towards(vertex, previous, 1), towards(vertex, next, 1));
    const halfSide = middle(vertex, next);
    return line(vertex, next)
      + label(towards(vertex, center, -17), vertexNames[index])
      + label(towards(vertex, direction, 34), angles[index])
      + label(towards(halfSide, center, -17), sides[index]);
  }).join('');
}

export function triangle({ values, angles = [], sides = [], reflect = false, median = false, exterior = false }) {
  const [a, b, c] = values.map(radians);
  const height = Math.sin(a) * Math.sin(b) / Math.sin(c);
  const points = fit([[0, 0], [1, 0], [height / Math.tan(a), -height]], reflect);
  const [vertex, left, apex] = points;
  const foot = middle(left, apex);
  const medianLine = median ? line(vertex, foot, 'figure-accent') + point(foot) + label(towards(foot, vertex, -17), 'D') : '';
  return svg(polygon(points, ['A', 'B', 'C'], angles, sides) + medianLine + (exterior ? exteriorAngle(vertex, left, apex) : ''),
    exterior ? 'Треугольник ABC с внешним углом при вершине B' : 'Треугольник ABC');
}

export function quadrilateral({ angle = 90, angles = [], sides = [], reflect = false, parallelogram = false }) {
  const shift = .55 / Math.tan(radians(angle));
  const points = fit([[0, 0], [1, 0], [1 + shift, .55], [parallelogram ? shift : 0, .55]], reflect);
  return svg(polygon(points, ['A', 'B', 'C', 'D'], angles, sides), 'Четырёхугольник ABCD');
}

export function triangleLine({ kind, outside = false, reflect = false, locate = false }) {
  const mirror = ([x, y]) => [reflect ? 360 - x : x, y];
  const a = mirror(outside ? [43, 45] : [124, 45]);
  const b = mirror([82, 171]);
  const c = mirror([277, 171]);
  const ab = Math.hypot(a[0] - b[0], a[1] - b[1]);
  const ac = Math.hypot(a[0] - c[0], a[1] - c[1]);
  const median = middle(b, c);
  const foot = [a[0], b[1]];
  const bisector = towards(b, c, Math.abs(c[0] - b[0]) * ab / (ab + ac));
  const d = { median, height: foot, bisector }[kind];
  const marks = {
    median: () => [middle(b, d), middle(d, c)].map(([x, y]) => line([x - 3, y + 5], [x + 3, y - 5])).join(''),
    height: () => {
      const offset = reflect ? -12 : 12;
      return line([d[0] + offset, d[1]], [d[0] + offset, d[1] - 12])
        + line([d[0] + offset, d[1] - 12], [d[0], d[1] - 12]);
    },
    bisector: () => {
      const arc = (u, v) => {
        const first = towards(a, u, 24);
        const second = towards(a, v, 24);
        return '<path class="figure-line" d="M ' + first.join(' ') + ' A 24 24 0 0 '
          + (reflect ? '1 ' : '0 ') + second.join(' ') + '"/>';
      };
      return arc(b, d) + arc(d, c);
    },
  };
  const names = label([a[0], a[1] - 14], 'A') + label([b[0], b[1] + 20], 'B') + label([c[0], c[1] + 20], 'C');
  const extension = outside ? line(b, d, 'dashed') : '';
  if (locate) {
    const candidates = [foot, middle(b, c), towards(b, c, 145)];
    const candidateNames = reflect ? ['P', 'R', 'Q'] : ['P', 'Q', 'R'];
    const targets = candidates.map(([x, y], i) => point([x, y]) + hotspot([x, y + 34], candidateNames[i], candidateNames[i], 'Точка'));
    const candidateVertices = label([a[0], a[1] - 14], 'A') + label([b[0], b[1] + 16], 'B') + label([c[0], c[1] + 16], 'C');
    return svg(line(a, b) + line(b, c) + line(c, a) + candidateVertices + extension + targets.join(''),
      'Треугольник ABC с тремя точками на прямой BC и её продолжении');
  }
  return svg(line(a, b) + line(b, c) + line(c, a) + names + extension
    + line(a, d, 'figure-accent') + point(d) + label([d[0], d[1] + 20], 'D') + marks[kind](),
  'Треугольник ABC с отрезком AD');
}

export function circle({ rotation = 0, segments = false, labels = false, distance, radius = 73 }) {
  const center = [180, 115];
  const a = polar(center, radius, rotation);
  const b = polar(center, radius, rotation + 180);
  const c = polar(center, radius, rotation + 68);
  const d = polar(center, radius, rotation + 128);
  const name = (position, text) => label(towards(position, center, -13), text);
  let body = '<circle cx="180" cy="115" r="' + radius + '" class="figure-line"/>';
  if (distance !== undefined) {
    const foot = polar(center, distance, rotation);
    body += line(polar(foot, 89, rotation + 90), polar(foot, 89, rotation - 90), 'figure-accent');
    body += line(center, foot, 'dashed') + point(foot);
    if (distance === radius) {
      const along = polar(foot, 11, rotation + 90);
      const inward = polar(foot, 11, rotation + 180);
      body += line(along, polar(along, 11, rotation + 180)) + line(inward, polar(inward, 11, rotation + 90));
    }
  }
  if (segments) {
    body += line(a, b) + line(c, d) + line(center, c);
    body += labels ? name(a, 'A') + name(b, 'B') + name(c, 'C') + name(d, 'D') : '';
  }
  return svg(body + point(center) + label([center[0] - 9, center[1] + 14], 'O'), 'Окружность с центром O');
}

// Две прямые a и b и секущая. Углы при каждой прямой нумеруются от 0 до 3 против часовой стрелки,
// начиная с угла между правым лучом прямой и верхней частью секущей.
export function parallelLines({ angle, tilt = 0, labels = {}, marked = {}, handle = false }) {
  const center = [180, 115];
  const half = 40 / Math.sin(radians(angle));
  const upper = ccw(center, half, angle);
  const lower = ccw(center, half, angle + 180);
  const aDirections = [0, angle, 180, angle + 180];
  const bDirections = [tilt, angle, tilt + 180, angle + 180];
  const lineAt = (point, direction, name) => {
    const [x0, y0] = ccw(point, 320, direction);
    const [x1, y1] = ccw(point, 320, direction + 180);
    const edge = 24;
    const y = point[1] - (edge - point[0]) * Math.tan(radians(direction));
    return line([x0, y0], [x1, y1]) + label([edge, y - 14], name);
  };
  const angles = (point, directions, kind) => directions.map((from, index) => {
    const size = ((directions[(index + 1) % 4] - from) % 360 + 360) % 360;
    const marks = (marked[kind] || []).includes(index);
    const shape = marks ? sectorPath(point, 38, from, size, 'xs ' + (kind === 'a' ? 'xs-base' : 'xs-adj')) : '';
    return shape + label(ccw(point, 54, from + size / 2), (labels[kind] || [])[index]);
  }).join('');
  const body = lineAt(upper, 0, 'a') + lineAt(lower, tilt, 'b')
    + line(ccw(center, 100, angle), ccw(center, 100, angle + 180), 'figure-accent')
    + angles(upper, aDirections, 'a') + angles(lower, bDirections, 'b') + point(upper) + point(lower)
    + (handle ? '<circle class="handle" data-handle="t" tabindex="0" role="button" aria-label="Повернуть секущую" cx="'
      + ccw(center, 100, angle)[0] + '" cy="' + ccw(center, 100, angle)[1] + '" r="10"/>' : '');
  return svg(body, 'Две прямые и секущая');
}
