import { circle, intersecting, parallelLines, quadrilateral, triangle, triangleLine } from './diagrams.js';

const degrees = value => value + '°';
const choose = (options, answer) => ({ options, answer });
const number = (answer, unit) => ({ answer, unit });
const task = (prompt, diagram, input, hint, solution) => ({ prompt, diagram, ...input, hint, solution });

function angles({ int, flip }) {
  const x = int(36, 76);
  const known = int(0, 3);
  const rotation = int(-65, 65);
  const names = ['1', '2', '3', '4'];
  const angle = known % 2 ? 180 - x : x;
  const cross = (labels = names, clickable = false) => intersecting({ angle, rotation, known, labels, clickable });
  const marked = (index, value) => names.map((name, i) => i === index ? value : i === known ? degrees(x) : '');
  const vertical = (known + 2) % 4;
  const adjacent = [(known + 1) % 4, (known + 3) % 4];
  const base = int(17, 26);
  const offset = 180 - 5 * base;
  const expressions = names.map((_, i) => i === known ? '2x' : i === adjacent[0] ? '3x + ' + offset : '');
  return [
    task('Отметь угол, вертикальный выделенному углу ' + names[known] + '.', cross(names, true),
      { onDiagram: true, answer: [String(vertical)] }, 'Ищи угол по другую сторону точки пересечения.',
      'Угол ' + names[vertical] + ' лежит напротив выделенного. Стороны этих углов попарно являются противоположными лучами.'),
    task('Отметь любой угол, смежный с выделенным углом ' + names[known] + '.', cross(names, true),
      { onDiagram: true, answer: adjacent.map(String) }, 'Одна сторона должна быть общей, а две другие образуют прямую.',
      'Подходят углы ' + adjacent.map(i => names[i]).join(' и ') + '. Каждый из них вместе с выделенным образует развёрнутый угол.'),
    task('Найди величину угла со знаком вопроса.', cross(marked(vertical, '?')), number(x, '°'),
      'Данный и искомый углы расположены напротив друг друга.', 'Вертикальные углы равны, поэтому искомый угол равен ' + degrees(x) + '.'),
    task('Найди величину смежного угла со знаком вопроса.', cross(marked(adjacent[1], '?')), number(180 - x, '°'),
      'Сложи оба смежных угла и получи развёрнутый угол.', 'Сумма смежных углов равна 180°. Поэтому 180° − ' + degrees(x) + ' = ' + degrees(180 - x) + '.'),
    task('Какое равенство верно для двух подписанных углов?',
      cross(names.map((_, i) => i === known ? 'α' : i === (flip ? vertical : adjacent[0]) ? 'β' : '')),
      choose(['α = β', 'α + β = 180°', 'α + β = 90°'], flip ? 'α = β' : 'α + β = 180°'),
      'Посмотри, находятся ли эти углы напротив друг друга или имеют общую сторону.',
      flip ? 'Углы вертикальные, поэтому α = β.' : 'Углы смежные, поэтому α + β = 180°.'),
    task('Величины смежных углов заданы в градусах. Найди x.',
      intersecting({ angle: known % 2 ? 180 - 2 * base : 2 * base, rotation, known, labels: expressions }), number(base),
      'Приравняй сумму двух выражений к 180.', '2x + 3x + ' + offset + ' = 180, поэтому 5x = ' + 5 * base + ' и x = ' + base + '.'),
  ];
}

const pairKinds = [
  { name: 'соответственные', a: 0, b: 0, hint: 'Углы расположены одинаково относительно прямых и секущей.' },
  { name: 'накрест лежащие', a: 3, b: 1, hint: 'Углы лежат между прямыми по разные стороны от секущей.' },
  { name: 'односторонние', a: 3, b: 0, hint: 'Углы лежат между прямыми по одну сторону от секущей.' },
];

function parallel({ int, flip }) {
  const x = int(38, 76);
  const theta = flip ? 180 - x : x;
  const sizeAt = position => position % 2 ? 180 - theta : theta;
  const figure = (a, b, marked, tilt = 0) => parallelLines({ angle: theta, tilt, labels: { a, b }, marked });
  const pairs = (a, b, kind) => figure({ [kind.a]: a }, { [kind.b]: b }, { a: [kind.a], b: [kind.b] });
  const kind = pairKinds[int(0, 2)];
  const checked = pairKinds[(pairKinds.indexOf(kind) + 1 + int(0, 1)) % 3];
  const sum = checked.name === 'односторонние';
  const given = checked.a % 2 ? int(105, 140) : int(40, 75);
  const shift = int(4, 9) * (int(0, 1) ? 1 : -1);
  const isParallel = !flip;
  const expected = sum ? 180 - given : given;
  const shown = isParallel ? expected : expected + shift;
  const tilt = checked.name === 'соответственные' ? given - shown : checked.name === 'накрест лежащие' ? shown - given : 180 - given - shown;
  const checkFigure = parallelLines({
    angle: checked.a % 2 ? 180 - given : given, tilt, marked: { a: [checked.a], b: [checked.b] },
    labels: { a: { [checked.a]: given + '°' }, b: { [checked.b]: shown + '°' } },
  });
  const k = int(2, 3);
  const equal = int(15, 30);
  const obtuse = int(105, 140);
  const offset = obtuse - k * equal;
  const left = k + 'x + ' + offset;
  const right = (k === 2 ? '' : (k - 1)) + 'x + ' + (offset + equal);
  return [
    task('Прямые a и b параллельны. Найди угол со знаком вопроса. Эти углы называются соответственными.',
      figure({ 0: sizeAt(0) + '°' }, { 0: '?' }, { a: [0], b: [0] }), number(sizeAt(0), '°'),
      'Соответственные углы расположены одинаково относительно прямых a, b и секущей.',
      'При параллельных прямых соответственные углы равны. Ответ: ' + degrees(sizeAt(0)) + '.'),
    task('Прямые a и b параллельны. Найди угол со знаком вопроса. Эти углы называются накрест лежащими.',
      figure({ 3: sizeAt(3) + '°' }, { 1: '?' }, { a: [3], b: [1] }), number(sizeAt(3), '°'),
      'Накрест лежащие углы лежат между прямыми по разные стороны от секущей.',
      'При параллельных прямых накрест лежащие углы равны. Ответ: ' + degrees(sizeAt(3)) + '.'),
    task('Прямые a и b параллельны. Найди угол со знаком вопроса. Эти углы называются односторонними.',
      figure({ 3: sizeAt(3) + '°' }, { 0: '?' }, { a: [3], b: [0] }), number(180 - sizeAt(3), '°'),
      'Односторонние углы лежат между прямыми по одну сторону от секущей.',
      'При параллельных прямых односторонние углы в сумме дают 180°. Поэтому 180° − ' + degrees(sizeAt(3)) + ' = ' + degrees(180 - sizeAt(3)) + '.'),
    task('Как называется пара отмеченных углов α и β?', pairs('α', 'β', kind),
      choose(pairKinds.map(item => item.name), kind.name),
      'Посмотри, где лежат углы: между прямыми или снаружи, по одну сторону секущей или по разные.', kind.hint),
    task('Параллельны ли прямые a и b?', checkFigure, choose(['Да', 'Нет'], isParallel ? 'Да' : 'Нет'),
      sum ? 'Найди сумму односторонних углов.' : 'Сравни величины этих углов.',
      (sum ? given + '° + ' + shown + '° = ' + (given + shown) + '°. ' + (isParallel ? 'Сумма равна 180°, поэтому прямые параллельны.' : 'Сумма не равна 180°, поэтому прямые не параллельны.')
        : given + '° ' + (isParallel ? '=' : '≠') + ' ' + shown + '°. ' + (isParallel ? 'Углы равны, поэтому прямые параллельны.' : 'Углы не равны, поэтому прямые не параллельны.'))),
    task('Прямые a и b параллельны. Накрест лежащие углы равны (' + left + ')° и (' + right + ')°. Найди x.',
      parallelLines({ angle: 180 - obtuse, labels: { a: { 3: left + '°' }, b: { 1: right + '°' } }, marked: { a: [3], b: [1] } }), number(equal),
      'Накрест лежащие углы при параллельных прямых равны. Составь уравнение.',
      left + ' = ' + right + ', поэтому x = ' + equal + '.'),
  ];
}

function triangles({ int, flip }) {
  const a = int(36, 49);
  const b = int(51, 65);
  const c = 180 - a - b;
  const difference = int(6, 14) * 3;
  const base = (180 - difference) / 3;
  const equalSide = int(7, 16);
  const bottom = int(5, equalSide + 2);
  const apex = Math.acos(1 - bottom ** 2 / (2 * equalSide ** 2)) * 180 / Math.PI;
  const half = int(5, 14);
  const short = int(3, 8);
  const middleSide = int(9, 14);
  const longest = short + middleSide + int(-2, 1);
  const draw = (values, labels = [], sides = []) => triangle({ values, angles: labels, sides, reflect: flip });
  return [
    task('Найди ∠C по двум известным углам.', draw([a, b, c], [degrees(a), degrees(b), '?']), number(c, '°'),
      'Сколько градусов в сумме дают три внутренних угла?', '∠C = 180° − ' + degrees(a) + ' − ' + degrees(b) + ' = ' + degrees(c) + '.'),
    task('Найди внешний угол при вершине B (отмечен знаком вопроса). Он образован стороной BC и продолжением стороны AB.',
      triangle({ values: [a, b, c], angles: [degrees(a), '', degrees(c)], reflect: flip, exterior: true }),
      number(180 - b, '°'), 'Внешний угол равен сумме двух внутренних углов, не смежных с ним.',
      'Складываем углы при вершинах A и C: ' + degrees(a) + ' + ' + degrees(c) + ' = ' + degrees(180 - b) + '.'),
    task('В равнобедренном треугольнике ABC стороны AC и BC равны. Угол при C на ' + degrees(difference)
      + ' больше угла при основании. Найди угол при A.', draw([base, base, base + difference], ['x', 'x', 'x + ' + difference]),
      number(base, '°'), 'Обозначь один угол при основании через x. Второй угол при основании тоже равен x.',
      'x + x + (x + ' + difference + ') = 180. Тогда x = ' + base + ', а три угла равны ' + degrees(base) + ', ' + degrees(base) + ' и ' + degrees(base + difference) + '.'),
    task('Периметр равнобедренного треугольника равен ' + (bottom + 2 * equalSide) + ' см, основание AB равно '
      + bottom + ' см. Найди AC.', draw([(180 - apex) / 2, (180 - apex) / 2, apex], [], [bottom + ' см', '', '?']), number(equalSide, 'см'),
      'Вычти длину основания из периметра. Остались две равные стороны.',
      '(' + (bottom + 2 * equalSide) + ' − ' + bottom + ') ÷ 2 = ' + equalSide + ' см.'),
    task('Найди катет AC, если гипотенуза BC равна ' + 2 * half + ' см.', draw([90, 30, 60], ['90°', '30°'], ['', 2 * half + ' см', '?']),
      number(half, 'см'), 'Как катет напротив 30° связан с гипотенузой?', 'Катет AC лежит напротив 30° и равен половине гипотенузы. Его длина ' + half + ' см.'),
    task('Существует ли треугольник со сторонами ' + short + ', ' + middleSide + ' и ' + longest + ' см?', '',
      choose(['Да', 'Нет'], short + middleSide > longest ? 'Да' : 'Нет'),
      'Сравни сумму двух меньших сторон с длиной самой длинной.',
      short + ' + ' + middleSide + ' = ' + (short + middleSide)
        + (short + middleSide > longest ? ' > ' + longest + ', значит, такой треугольник существует.' : ' ≤ ' + longest + ', значит, такой треугольник не существует.')),
  ];
}

const segmentNames = ['медиана', 'биссектриса', 'высота'];

function triangleSegments({ int, flip }) {
  const segment = int(4, 13);
  const angle = int(19, 34);
  const hypotenuse = int(7, 16) * 2;
  const figure = (kind, outside = false) => triangleLine({ kind, outside, reflect: flip });
  const medianFigure = figure('median');
  const bisectorFigure = figure('bisector');
  const heightFigure = triangleLine({ kind: 'height', outside: true, reflect: flip, locate: true });
  return [
    task('Назови отрезок AD по отметкам на чертеже.', medianFigure, choose(segmentNames, 'медиана'),
      'Посмотри, что означают одинаковые засечки на BD и DC.', 'D — середина BC. Отрезок из вершины A к середине противоположной стороны — медиана.'),
    task('Назови отрезок AD по отметкам на чертеже.', bisectorFigure, choose(segmentNames, 'биссектриса'),
      'Одинаковые дуги отмечают равные углы.', '∠BAD = ∠DAC. Отрезок AD делит угол A пополам, поэтому это биссектриса.'),
    task('Отметь основание высоты, проведённой из вершины A.', heightFigure,
      { onDiagram: true, answer: ['P'] }, 'Из A нужно опустить перпендикуляр к прямой BC.',
      'Основание высоты — точка P. Она лежит на продолжении стороны BC.'),
    task('AD — медиана. Если BD = ' + segment + ' см, найди BC.', medianFigure, number(2 * segment, 'см'),
      'Медиана проведена к середине BC.', 'BD = DC. Значит, BC = ' + segment + ' + ' + segment + ' = ' + 2 * segment + ' см.'),
    task('AD — биссектриса. Если ∠BAD = ' + degrees(angle) + ', найди ∠BAC.', bisectorFigure, number(2 * angle, '°'),
      'Угол BAC состоит из двух равных углов.', degrees(angle) + ' + ' + degrees(angle) + ' = ' + degrees(2 * angle) + '.'),
    task('В прямоугольном треугольнике ABC к гипотенузе BC проведена медиана AD. BC = '
      + hypotenuse + ' см. Найди AD.', triangle({ values: [90, 37, 53], angles: ['90°'], reflect: flip, median: true }),
      number(hypotenuse / 2, 'см'), 'Вспомни свойство медианы к гипотенузе.',
      'Медиана, проведённая к гипотенузе прямоугольного треугольника, равна её половине. AD = ' + hypotenuse / 2 + ' см.'),
  ];
}

function quadrilaterals({ int, flip }) {
  const a = int(51, 74);
  const b = int(5, 12);
  const lengthDifference = int(3, 8);
  const length = b + lengthDifference;
  const perimeter = 2 * (length + b);
  const side = int(4, 14);
  const rectangle = quadrilateral({ reflect: flip, sides: [length + ' см', '?'] });
  const tilted = quadrilateral({ angle: a, reflect: flip, parallelogram: true, angles: [degrees(a), '?'] });
  return [
    task('Найди ∠C четырёхугольника ABCD.', quadrilateral({ angle: a, reflect: flip, angles: ['90°', degrees(180 - a), '?', '90°'] }),
      number(a, '°'), 'Диагональ делит выпуклый четырёхугольник на два треугольника. Сложи суммы их углов.',
      'Сумма внутренних углов равна 360°. Значит, ∠C = 360° − 90° − ' + degrees(180 - a) + ' − 90° = ' + degrees(a) + '.'),
    task('Периметр прямоугольника ' + perimeter + ' см, длина ' + length + ' см. Найди ширину.', rectangle,
      number(b, 'см'), 'Половина периметра — сумма длины и ширины.',
      perimeter + ' ÷ 2 − ' + length + ' = ' + b + ' см.'),
    task('Длина прямоугольника на ' + lengthDifference + ' см больше ширины, а периметр равен ' + perimeter
      + ' см. Обозначь ширину через x и найди её.', quadrilateral({ reflect: flip, sides: ['x + ' + lengthDifference, 'x'] }),
      number(b, 'см'), 'Сложи две ширины и две длины.',
      '2(x + x + ' + lengthDifference + ') = ' + perimeter + '. Тогда 4x = ' + 4 * b + ' и ширина равна ' + b + ' см.'),
    task('Найди периметр квадрата со стороной ' + side + ' см.', '',
      number(4 * side, 'см'), 'У квадрата четыре равные стороны.', '4 · ' + side + ' = ' + 4 * side + ' см.'),
    task('На вырост. Найди ∠B параллелограмма ABCD.', tilted, number(180 - a, '°'),
      'Соседние углы параллелограмма являются односторонними углами при параллельных прямых.',
      'Сумма соседних углов параллелограмма равна 180°. ∠B = 180° − ' + degrees(a) + ' = ' + degrees(180 - a) + '.'),
    task('На вырост. В ромбе длина стороны AB равна ' + side + ' см. Какое утверждение следует из определения ромба?', '',
      choose(['BC = ' + side + ' см', 'Диагональ AC = ' + side + ' см', 'Угол A равен 90°'], 'BC = ' + side + ' см'),
      'Что известно о четырёх сторонах любого ромба?', 'У ромба все стороны равны, поэтому BC = AB = ' + side + ' см.'),
  ];
}

function circles({ int }) {
  const rotation = int(-32, 32);
  const radius = int(5, 19);
  const distance = int(39, 61);
  const relation = int(0, 2);
  const positions = ['Секущая', 'Касательная', 'Общих точек нет'];
  const figure = circle({ rotation, segments: true, labels: true });
  const lineFigure = value => circle({ rotation: rotation / 2 - 40, distance: value });
  return [
    task('Какой из отрезков на чертеже является радиусом?', figure, choose(['AB', 'OC', 'CD'], 'OC'),
      'Один конец радиуса находится в центре.', 'OC соединяет центр O с точкой C на окружности.'),
    task('Какой из отрезков на чертеже является диаметром?', figure, choose(['AB', 'OC', 'CD'], 'AB'),
      'Диаметр — хорда, проходящая через центр.', 'A и B лежат на окружности, а отрезок AB проходит через O.'),
    task('Какая хорда на чертеже не проходит через центр?', figure, choose(['AB', 'OC', 'CD'], 'CD'),
      'У обоих концов хорды должны быть точки на окружности.', 'У отрезка CD оба конца лежат на окружности, и он не проходит через O.'),
    task('Диаметр окружности равен ' + 2 * radius + ' см. Найди радиус.', figure, number(radius, 'см'),
      'Диаметр состоит из двух радиусов, лежащих на одной прямой.', 2 * radius + ' ÷ 2 = ' + radius + ' см.'),
    task('Как расположена синяя прямая относительно окружности?', lineFigure([distance, 73, 84][relation]),
      choose(positions, positions[relation]), 'Посчитай общие точки прямой и окружности.',
      ['У секущей две общие точки с окружностью.', 'У касательной ровно одна общая точка с окружностью.',
        'Расстояние от центра до прямой больше радиуса, поэтому общих точек нет.'][relation]),
    task('Передвинь синюю прямую так, чтобы она касалась окружности.', '', { slider: { start: distance, draw: lineFigure }, answer: 73 },
      'Добейся ровно одной общей точки. Следи за длиной пунктирного отрезка.',
      'В положении касательной расстояние от центра до прямой равно радиусу. Радиус к точке касания перпендикулярен прямой.'),
  ];
}

export const topics = [
  {
    id: 'angles', icon: '∠', title: 'Смежные и вертикальные углы',
    description: 'Находи пары углов и вычисляй их величины.',
    example: 'Две прямые пересекаются. Один из углов равен 68°. Найдём вертикальный и смежный с ним углы.',
    steps: ['Вертикальный угол лежит напротив данного и равен 68°.', 'У смежных углов общая сторона, а две другие образуют прямую.', 'Смежный угол равен 180° − 68° = 112°.'],
    generate: angles,
  },
  {
    id: 'parallel', icon: '∥', title: 'Параллельные прямые',
    description: 'Соответственные, накрест лежащие и односторонние углы.',
    example: 'Прямые a и b параллельны, секущая образует с прямой a угол 65°. Найдём углы при прямой b.',
    steps: ['Соответственный угол при прямой b равен 65°.', 'Накрест лежащий с углом 115° тоже равен 115°.', 'Односторонние углы в сумме дают 180°: 65° + 115° = 180°.'],
    generate: parallel,
  },
  {
    id: 'triangles', icon: '△', title: 'Углы и стороны треугольника',
    description: 'Вычисляй углы и стороны разных треугольников.',
    example: 'В треугольнике углы A и B равны 43° и 65°. Найдём внутренний и внешний углы при C.',
    steps: ['Сумма внутренних углов треугольника равна 180°.', '∠C = 180° − 43° − 65° = 72°.', 'Внешний угол при C равен 180° − 72° = 108°.'],
    generate: triangles,
  },
  {
    id: 'triangle-segments', icon: '⊥', title: 'Медиана, биссектриса и высота',
    description: 'Читай отметки на чертеже и применяй свойства отрезков.',
    example: 'В треугольнике ABC из вершины A проведён отрезок AD к прямой BC.',
    steps: ['Если D — середина BC, AD является медианой.', 'Если ∠BAD = ∠DAC, AD является биссектрисой угла A.', 'Если AD перпендикулярен прямой BC, AD является высотой. Точка D может лежать на продолжении BC.'],
    generate: triangleSegments,
  },
  {
    id: 'quadrilaterals', icon: '◇', title: 'Четырёхугольники',
    description: 'Углы, периметр и две задачи на вырост.',
    example: 'В выпуклом четырёхугольнике известны три угла: 80°, 95° и 105°.',
    steps: ['Проведи диагональ и получи два треугольника.', 'Сумма внутренних углов четырёхугольника равна 180° + 180° = 360°.', 'Четвёртый угол равен 360° − 80° − 95° − 105° = 80°.'],
    generate: quadrilaterals,
  },
  {
    id: 'circles', icon: '○', title: 'Окружность и круг',
    description: 'Отличай радиус, хорду и диаметр. Исследуй касательную.',
    example: 'Радиус окружности равен 6 см. Рассмотрим прямую, которая проходит на расстоянии 6 см от центра.',
    steps: ['Расстояние от центра до прямой измеряем по перпендикуляру.', 'Оно равно радиусу, поэтому у прямой и окружности одна общая точка.', 'Такая прямая называется касательной.'],
    generate: circles,
  },
];
