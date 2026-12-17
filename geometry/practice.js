import { topics } from './topics.js';
import { explorers } from './explore.js';

const catalog = document.getElementById('catalog');
const training = document.getElementById('training');
const topicList = document.getElementById('topics');
const title = document.getElementById('topic-title');
const example = document.querySelector('.example');
const exercise = document.getElementById('exercise');
const explore = document.getElementById('explore');
const exploreHost = document.getElementById('explore-host');
const newSetButton = document.getElementById('new-set');
const sessions = new Map();

let activeTopic;

const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, className, type = 'button') {
  const control = element('button', text, className);
  control.type = type;
  return control;
}

function createSession(topic, previous) {
  const flip = previous ? !previous.flip : Boolean(random(0, 1));
  const tasks = topic.generate({ int: random, flip });
  return { tasks, flip, index: 0, solved: 0, result: null };
}

for (const topic of topics) {
  const link = element('a', '', 'topic-link');
  link.href = '#' + topic.id;
  const icon = element('span', topic.icon, 'topic-symbol');
  icon.setAttribute('aria-hidden', 'true');
  const copy = element('span');
  copy.append(element('strong', topic.title), element('small', topic.description));
  link.append(icon, copy);
  topicList.append(link);
}

function showTopic(focus) {
  activeTopic = topics.find(topic => '#' + topic.id === window.location.hash);
  catalog.hidden = Boolean(activeTopic);
  training.hidden = !activeTopic;
  if (!activeTopic) {
    document.title = 'Геометрия · 7 класс — Корги-бит';
    if (focus) {
      catalog.querySelector('h1').setAttribute('tabindex', '-1');
      catalog.querySelector('h1').focus();
    }
    return;
  }
  title.textContent = activeTopic.title;
  document.title = activeTopic.title + ' — Корги-бит';
  document.getElementById('example-text').textContent = activeTopic.example;
  document.getElementById('example-steps').replaceChildren(...activeTopic.steps.map(step => element('li', step)));
  example.open = false;
  const explorer = explorers[activeTopic.id];
  explore.hidden = !explorer;
  exploreHost.replaceChildren();
  if (explorer) {
    document.getElementById('explore-intro').textContent = explorer.intro;
    explorer.mount(exploreHost);
    explore.open = true;
  }

  if (!sessions.has(activeTopic.id)) sessions.set(activeTopic.id, createSession(activeTopic));
  renderExercise(sessions.get(activeTopic.id));
  if (focus) title.focus();
}

function numberMatches(value, answer, unit) {
  let text = value.trim().toLowerCase();
  if (unit && text.endsWith(unit)) text = text.slice(0, -unit.length).trim();
  return /^\d+(?:[,.]\d+)?$/.test(text) && Number(text.replace(',', '.')) === answer;
}

function renderExercise(session, focus = false) {
  const card = element('section', '', 'exercise-card');
  exercise.replaceChildren(card);
  const task = session.tasks[session.index];
  if (!task) {
    const heading = element('h2', 'Тренировка завершена');
    heading.tabIndex = -1;
    card.append(heading, element('p', 'Решено: ' + session.solved + ' из ' + session.tasks.length + '.'));
    newSetButton.hidden = false;
    if (focus) heading.focus();
    return;
  }

  const top = element('div', '', 'exercise-top');
  const count = 'Задание ' + (session.index + 1) + ' из ' + session.tasks.length;
  const progress = element('progress');
  progress.max = session.tasks.length;
  progress.value = session.index + 1;
  progress.setAttribute('aria-label', count);
  const heading = element('h2', task.prompt);
  heading.tabIndex = -1;
  top.append(element('span', count, 'exercise-count'), progress, heading);
  card.append(top);

  const body = element('div', '', task.diagram || task.slider ? 'exercise-grid' : '');
  const diagram = element('div', '', 'diagram');
  const form = element('form', '', 'answer-form');
  const controls = element('div', '', 'form-actions');
  const feedback = element('p', '', 'feedback-box');
  feedback.setAttribute('role', 'status');
  const check = button('Проверить', 'course-primary', 'submit');
  const hint = button('Подсказка', 'course-secondary');
  const solution = button('Разбор задачи', 'course-secondary');
  controls.append(check, hint, solution);

  if (task.diagram || task.slider) {
    diagram.innerHTML = task.slider ? task.slider.draw(task.slider.start) : task.diagram;
    body.append(diagram);
  }

  let selected = '';
  let isCorrect;
  let disableAnswer;
  let hintText = task.hint;
  const showFeedback = (text, className = '') => {
    feedback.textContent = text;
    feedback.className = 'feedback-box' + (className ? ' ' + className : '');
  };

  if (task.onDiagram) {
    const targets = Array.from(diagram.querySelectorAll('[data-choice]'));
    form.append(element('p', 'Отметь элемент на чертеже и нажми «Проверить».', 'diagram-instruction'));
    for (const target of targets) {
      const select = () => {
        if (target.getAttribute('aria-disabled') === 'true') return;
        selected = target.dataset.choice;
        for (const part of targets) part.setAttribute('aria-pressed', String(part === target));
      };
      target.addEventListener('click', select);
      target.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          select();
        }
      });
    }
    isCorrect = () => task.answer.includes(selected);
    disableAnswer = () => targets.forEach(target => target.setAttribute('aria-disabled', 'true'));
  } else if (task.options) {
    const options = element('fieldset', '', 'option-list');
    options.append(element('legend', 'Выбери ответ'));
    for (const value of task.options) {
      const label = element('label', '');
      const radio = element('input');
      radio.type = 'radio';
      radio.name = 'answer';
      radio.value = value;
      radio.addEventListener('change', () => { selected = value; });
      label.append(radio, document.createTextNode(value));
      options.append(label);
    }
    form.append(options);
    isCorrect = () => selected === task.answer;
    disableAnswer = () => { options.disabled = true; };
  } else {
    const input = element('input');
    const label = element('label', task.slider ? 'Положение прямой' : 'Ответ' + (task.unit ? ' (' + task.unit + ')' : ''));
    input.id = 'answer';
    label.htmlFor = input.id;
    if (task.slider) {
      input.type = 'range';
      input.min = '20';
      input.max = '99';
      input.value = String(task.slider.start);
      selected = input.value;
      const updateSlider = () => {
        selected = input.value;
        diagram.innerHTML = task.slider.draw(Number(selected));
        const count = Number(selected) < task.answer ? 'Две общие точки' : Number(selected) === task.answer ? 'Одна общая точка' : 'Общих точек нет';
        input.setAttribute('aria-valuetext', count);
      };
      input.addEventListener('input', updateSlider);
      updateSlider();
      hintText += ' Ползунок можно двигать клавишами ← и →.';
    } else {
      input.type = 'text';
      input.inputMode = 'decimal';
      input.autocomplete = 'off';
      input.maxLength = 20;
      input.addEventListener('input', () => { selected = input.value.trim(); });
    }
    form.append(label, input);
    isCorrect = () => numberMatches(selected, task.answer, task.unit);
    disableAnswer = () => { input.disabled = true; };
  }

  function finishTask(correct, restore = false) {
    if (!restore) {
      session.result = { correct, selected };
      if (correct) session.solved += 1;
    }
    disableAnswer();
    showFeedback((correct ? 'Верно. ' : '') + task.solution, correct ? 'good' : '');
    const next = button(session.index + 1 < session.tasks.length ? 'Дальше' : 'К результатам', 'course-primary');
    next.addEventListener('click', () => {
      session.index += 1;
      session.result = null;
      renderExercise(session, true);
    });
    controls.replaceChildren(next);
    if (!restore) next.focus();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!selected) {
      showFeedback('Сначала дай ответ.', 'try-again');
    } else if (isCorrect()) {
      finishTask(true);
    } else {
      showFeedback('Пока неверно. ' + hintText, 'try-again');
    }
  });
  hint.addEventListener('click', () => showFeedback(hintText));
  solution.addEventListener('click', () => finishTask(false));

  form.append(controls, feedback);
  body.append(form);
  card.append(body);
  if (session.result) {
    const { correct, selected: savedAnswer } = session.result;
    if (task.onDiagram) {
      for (const target of diagram.querySelectorAll('[data-choice]')) {
        target.setAttribute('aria-pressed', String(target.dataset.choice === savedAnswer));
      }
    } else if (task.options) {
      for (const radio of form.querySelectorAll('input')) radio.checked = radio.value === savedAnswer;
    } else {
      form.querySelector('input').value = savedAnswer;
      if (task.slider) diagram.innerHTML = task.slider.draw(Number(savedAnswer));
    }
    finishTask(correct, true);
  }
  if (focus) heading.focus();
}

newSetButton.addEventListener('click', () => {
  const session = createSession(activeTopic, sessions.get(activeTopic.id));
  sessions.set(activeTopic.id, session);
  renderExercise(session, true);
});
window.addEventListener('hashchange', () => showTopic(true));
showTopic(false);
