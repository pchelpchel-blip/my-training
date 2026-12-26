'use strict';
const ORIGINAL_DAYS=[
{name:'Груди + трицепс',ex:[['Жим гантелей лежачи',8,3,10,12,75,'pair'],['Жим гантелей на похилій лавці 20–30°',6,3,10,12,75,'pair'],['Віджимання від лавки або підлоги',0,2,8,12,60,'body'],['Розгинання руки з-за голови',4,2,10,12,45,'single'],['Французький жим гантелей лежачи',3,2,10,12,60,'pair']]},
{name:'Спина + біцепс',ex:[['Тяга гантелі однією рукою',9,3,10,12,60,'single'],['Тяга двох гантелей у нахилі',7,3,10,12,75,'pair'],['Зворотні розведення у нахилі',2,2,12,15,45,'pair'],['Згинання рук на біцепс стоячи',5,3,10,12,60,'pair'],['Молоткові згинання',5,2,10,12,60,'pair']]},
{name:'Ноги + прес',ex:[['Присідання з гантеллю біля грудей',10,3,10,12,75,'single'],['Румунська тяга',8,3,10,12,75,'pair'],['Випади назад',4,2,8,10,60,'pair'],['Підйом на носки',7,2,15,20,45,'pair'],['Зворотні скручування',0,2,12,15,30,'body'],['Планка (секунди)',0,2,25,40,30,'time']]},
{name:'Груди + плечі',ex:[['Жим лежачи нейтральним хватом',7,3,10,12,75,'pair'],['Жим гантелей сидячи',5,3,8,12,75,'pair'],['Підйом гантелей через сторони',2,3,12,15,45,'pair'],['Розведення гантелей лежачи',3,2,12,15,60,'pair'],['Зворотні розведення на похилій лавці',2,2,12,15,45,'pair']]},
{name:'Спина + руки',ex:[['Тяга гантелі однією рукою',9,3,10,12,60,'single'],['Тяга двох гантелей у нахилі',7,2,10,12,75,'pair'],['Згинання рук на похилій лавці',4,2,10,12,60,'pair'],['Молоткові згинання',5,2,10,12,60,'pair'],['Розгинання рук із гантелями лежачи',3,3,10,12,60,'pair']]},
{name:'Кардіо + прес',ex:[['Швидка ходьба (хвилини)',0,1,20,25,0,'time'],['Dead bug (на бік)',0,2,10,10,30,'body'],['Зворотні скручування',0,2,12,15,30,'body'],['Бічна планка (секунди на бік)',0,2,20,30,30,'time'],['Мобільність (хвилини)',0,1,3,5,0,'time']]},
{name:'Відновлення',ex:[]}
];
// Earlier schedules are still used to interpret the exercise slots in saved workouts.
const PREVIOUS_DAYS = ORIGINAL_DAYS.slice();
PREVIOUS_DAYS[0] = { ...PREVIOUS_DAYS[0], ex: [ORIGINAL_DAYS[0].ex[0], ...ORIGINAL_DAYS[0].ex.slice(2)] };
PREVIOUS_DAYS[2] = {
  name: 'Прес + стабілізація',
  ex: [ORIGINAL_DAYS[5].ex[1], ...ORIGINAL_DAYS[2].ex.slice(4), ORIGINAL_DAYS[5].ex[3]]
};
PREVIOUS_DAYS[3] = {
  ...ORIGINAL_DAYS[3],
  ex: [ORIGINAL_DAYS[3].ex[0], ['Жим гантелей стоячи', 5, 3, 8, 12, 75, 'pair'], ...ORIGINAL_DAYS[3].ex.slice(2, 4)]
};
PREVIOUS_DAYS[4] = { ...ORIGINAL_DAYS[4], ex: [...ORIGINAL_DAYS[4].ex.slice(0, 2), ...ORIGINAL_DAYS[4].ex.slice(3)] };
PREVIOUS_DAYS[5] = ORIGINAL_DAYS[6];

const PREVIOUS_REVISIONS = ['_v3', '', '_v2', '_v3', '_v3', '_v2', ''];
const DAILY_REVISION = '_v4';
const TRAVEL_DAY = 7;

function sessionKey(date, dayIndex, short, revision = DAILY_REVISION) {
  return date + '_' + dayIndex + revision + (short ? '_short' : '');
}

const KEY='my-training-v1';let state;try{state=JSON.parse(localStorage.getItem(KEY))}catch{};state=state&&typeof state==='object'?state:{};state.logs ||= {};state.weights ||= [{date:localDate(),weight:93}];state.profile ||= {start:93,target:84,waist:'',pushups:''};state.startDate ||=localDate();let page='home',activeExercise=0,day=(new Date().getDay()+6)%7,sessionDate=localDate(),timerInterval=null,historyKey=null;

let shortMode = false;
let openedWorkoutKey = null;
let selectedExercise = '';
let exerciseMetric = 'kg';
let measurementsOpen = false;
let backupStatus = '';

const TECHNIQUES = [
  [["dumbbell-bench-press"], ["Ляж на рівну лавку. Постав стопи на підлогу, зведи лопатки й тримай гантелі над грудьми.", "Повільно опусти гантелі до боків грудей. Лікті спрямовуй трохи до тулуба, зап’ястки тримай над ліктями.", "Виштовхни гантелі знову над грудьми. Стопи та сідниці залишаються на опорі."]],
  [["push-up", "incline-push-up"], ["Постав долоні трохи ширше плечей на стійку лавку або підлогу. Випрями тіло від голови до п’ят.", "Зігни лікті й наблизь груди до опори. Таз рухається разом із грудьми.", "Відштовхнись долонями до початкового положення."]],
  [["dumbbell-single-arm-overhead-tricep-extension"], ["Сядь або стань рівно. Підніми одну гантель над головою, лікоть спрямований вгору.", "Зігни лікоть і опусти гантель за голову в комфортному діапазоні. Плече залишається на місці.", "Випрями руку без ривка. Виконай підхід і другою рукою."]],
  [["dumbbell-skullcrusher"], ["Ляж на лавку й підніми гантелі над плечима долонями одна до одної.", "Зігни лікті, опускаючи гантелі по боках голови. Верхню частину рук тримай майже нерухомо.", "Випрями лікті й поверни гантелі над плечі."]],
  [["dumbbell-single-arm-row"], ["Обіпрись вільною долонею на стійку лавку, нахили корпус. Гантель у другій руці вільно звисає під плечем.", "Потягни лікоть до таза. Не повертай грудну клітку вбік.", "Повільно опусти гантель і повтори другою рукою."]],
  [["dumbbell-row-bilateral"], ["Трохи зігни коліна, відведи таз назад і нахили корпус. Гантелі звисають під плечима.", "Потягни обидва лікті назад уздовж тулуба до рівня ребер.", "Повільно випрями руки, зберігаючи нахил і положення спини."]],
  [["dumbbell-rear-delt-fly"], ["Відведи таз назад і нахили корпус. Легкі гантелі звисають під плечима, лікті трохи зігнуті.", "Розведи руки в боки, поки вони приблизно зрівняються з тулубом. Не знизуй плечима.", "Плавно опусти руки, зберігаючи той самий кут у ліктях."]],
  [["dumbbell-curl"], ["Стань рівно, руки з гантелями вздовж тулуба, долоні вперед.", "Зігни лікті й підніми гантелі до плечей. Лікті залишаються біля боків.", "Повільно випрями руки. Не розгойдуй корпус."]],
  [["dumbbell-hammer-curl"], ["Стань рівно, гантелі біля стегон. Долоні дивляться одна на одну.", "Зігни лікті, піднімаючи гантелі без повороту зап’ясть.", "Опусти гантелі до стегон, тримаючи лікті біля тулуба."]],
  [["reverse-crunch"], ["Ляж на спину, підніми ноги та зігни коліна приблизно під прямим кутом.", "Підкрути таз до ребер, щоб крижі трохи відірвалися від підлоги.", "Повільно опусти таз. Не підкидай ноги для розгону."]],
  [["forearm-plank"], ["Постав передпліччя на підлогу, лікті під плечима. Обіпрись на носки й підніми коліна.", "Тримай тіло в одній лінії, напруживши живіт і сідниці. Дихай рівно.", "Закінчи підхід, опустивши коліна на підлогу."]],
  [["dumbbell-overhead-press"], ["Стань рівно, стопи на ширині таза. Тримай гантелі на рівні плечей, лікті під зап’ястками.", "Вижми гантелі над головою. Тримай корпус рівно, без поштовху ногами.", "Під контролем опусти гантелі до плечей."]],
  [["dumbbell-lateral-raise"], ["Стань рівно, гантелі біля стегон, лікті злегка зігнуті.", "Підніми руки через боки приблизно до рівня плечей. Корпус залишається нерухомим.", "Опусти гантелі повільно, зберігаючи невеликий згин у ліктях."]],
  [["dumbbell-chest-fly"], ["Ляж на рівну лавку й підніми гантелі над грудьми, долоні одна до одної, лікті трохи зігнуті.", "Плавно розведи руки в боки до комфортного розтягнення в грудях. Кут у ліктях майже не змінюється.", "Зведи руки по тій самій дузі над грудьми."]],
  [["dead-bug"], ["Ляж на спину. Підніми руки над плечима, коліна над тазом, зігни ноги під прямим кутом.", "Повільно опусти одну руку за голову й витягни протилежну ногу вперед. Зупинись до того, як поперек почне відриватися.", "Поверни руку й ногу, потім зміни бік."]],
  [["elbow-side-plank"], ["Ляж на бік. Постав лікоть під плечем, випрями ноги й поклади одну стопу на іншу.", "Підніми таз, щоб плечі, таз і стопи утворили пряму лінію. Дихай рівно.", "Опусти таз після завершення часу й повтори на іншому боці."]],
  [["dumbbell-neutral-bench-press"], ["Ляж на рівну лавку, стопи на підлозі. Тримай гантелі над грудьми долонями одна до одної.", "Опусти гантелі до боків грудей, тримаючи лікті ближче до тулуба, а зап’ястки над ліктями.", "Вижми гантелі над грудьми, зберігаючи хват."]],
];

const PREVIOUS_TECHNIQUES = [
  [0, 1, 2, 3],
  [4, 5, 6, 7, 8],
  [14, 9, 10, 15],
  [16, 11, 12, 13],
  [4, 5, 8, 3],
  [],
  [],
];

const CATALOG = new Map();
PREVIOUS_DAYS.forEach((planDay, dayIndex) => planDay.ex.forEach((exercise, index) => {
  const technique = PREVIOUS_TECHNIQUES[dayIndex][index];
  if (!CATALOG.has(technique)) CATALOG.set(technique, exercise);
}));
CATALOG.set(17, ['Підйом гантелей перед собою', 3, 2, 10, 15, 45, 'pair']);
TECHNIQUES[17] = [['dumbbell-front-raise'], [
  'Стань рівно, гантелі перед стегнами, лікті трохи зігнуті.',
  'Плавно підніми гантелі перед собою до рівня плечей.',
  'Опусти гантелі без розгойдування корпусу.'
]];
CATALOG.set(18, ['Зворотні розведення сидячи', 2, 2, 12, 15, 45, 'pair']);
TECHNIQUES[18] = [['dumbbell-seated-rear-delt-fly'], [
  'Сядь на край горизонтальної лавки. Нахили корпус уперед, гантелі звисають.',
  'Злегка зігни лікті й розведи руки в сторони до рівня тулуба.',
  'Повільно опусти гантелі, зберігаючи положення корпусу.'
]];
CATALOG.set(19, ['Відтискання від підлоги', 0, 2, 6, 12, 60, 'body']);
TECHNIQUES[19] = [['push-up'], [
  'Постав долоні трохи ширше плечей. Спирайся на носки або коліна й тримай тулуб рівно.',
  'Зігни лікті й плавно наблизь груди до підлоги. Тримай лікті трохи ближче до тулуба.',
  'Відштовхнись долонями, зберігаючи положення таза й спини.'
]];

function dailyTemplate(name, slots, light = false) {
  return {
    name, light,
    techniques: slots.map(([id]) => id),
    ex: slots.map(([id, count]) => {
      const exercise = [...CATALOG.get(id)];
      if (count !== undefined) exercise[2] = count;
      return exercise;
    })
  };
}

const DAYS = [
  dailyTemplate('Груди + трицепс', [[0], [13], [2], [9]]),
  dailyTemplate('Спина + біцепс', [[4], [5, 2], [7, 2], [14]]),
  dailyTemplate('Плечі · бічні й задні дельти', [[12, 2], [18], [15]], true),
  dailyTemplate('Груди · нейтральний хват', [[16], [1], [3], [10]]),
  dailyTemplate('Спина + руки', [[5], [4, 2], [8], [9]]),
  dailyTemplate('Плечі · легке тренування', [[11, 2], [12, 1], [14]], true),
  dailyTemplate('Спина · легке тренування', [[5, 2], [6, 1], [15]], true),
  dailyTemplate('У відрядженні · кор і відтискання', [[19], [14], [9], [10]])
];

function workoutTemplate(session) {
  return session.schedule === DAILY_REVISION ? DAYS[session.day] : PREVIOUS_DAYS[session.day];
}

function plannedTechniques(session) {
  return workoutTemplate(session).techniques ?? PREVIOUS_TECHNIQUES[session.day];
}

const REPLACEMENT_GROUPS = [
  [0, 1, 13, 16, 19], [2, 3], [4, 5], [6, 18], [7, 8], [9, 14], [10, 15], [11, 12, 17]
];

function fitsEquipment(session, id) {
  return session.day !== TRAVEL_DAY || [9, 10, 14, 15, 19].includes(id);
}

function techniqueId(session, index) {
  const planned = plannedTechniques(session);
  return index < planned.length ? session.substitutions?.[index] ?? planned[index] :
    session.extraExercises?.[index - planned.length];
}

function sessionExercises(session) {
  const planned = workoutTemplate(session).ex.map((exercise, index) =>
    CATALOG.get(session.substitutions?.[index]) ?? exercise);
  return [...planned, ...(session.extraExercises ?? []).map(id => CATALOG.get(id))];
}

function replacementIds(session, index) {
  const original = plannedTechniques(session)[index];
  return (REPLACEMENT_GROUPS.find(group => group.includes(original)) ?? [])
    .filter(id => id !== techniqueId(session, index) && fitsEquipment(session, id));
}

function replacementButton(session, index) {
  const sets = session.sets[index];
  if (session.finished || !sets?.length || sets.some(set => set.done) || !replacementIds(session, index).length) return '';
  return `<button class="secondary quiet" data-replace="${index}">Замінити вправу</button>`;
}

function equipmentLabel(exercise) {
  return ({ pair: 'Дві гантелі', single: 'Одна гантель', time: 'На час', body: 'Власна вага' })[exercise[6]];
}

function exerciseTechnique(session, exerciseIndex) {
  const [videos, steps] = TECHNIQUES[techniqueId(session, exerciseIndex)];
  const labels = ['Початкове положення', 'Рух', 'Завершення'];
  const links = videos.map((slug, index) => {
    const label = videos.length === 1 ? 'Відео техніки' : index === 0 ? 'Відео · від підлоги' : 'Відео · від лавки';
    return `<a class="secondary technique-demo" href="https://musclewiki.com/exercise/${slug}" target="_blank" rel="noopener">${label} ↗</a>`;
  }).join('');
  return `<div class="technique-videos">${links}</div><ol class="technique-steps">${steps.map((step, i) =>
    `<li><strong>${labels[i]}</strong><p>${escapeHtml(step)}</p></li>`).join('')}</ol>`;
}

function openDialog(title, content, button) {
  el('modal').innerHTML = `<dialog class="modal-card technique-dialog" aria-labelledby="dialog-title">
    <button class="secondary close" data-action="closemodal">Закрити ×</button>
    <h2 id="dialog-title">${escapeHtml(title)}</h2>${content}
  </dialog>`;
  const dialog = el('modal').querySelector('dialog');
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (button.isConnected) button.focus();
  }, { once: true });
  dialog.showModal();
}

function openTechnique(index, button) {
  const session = previewSession();
  openDialog(sessionExercises(session)[index][0], exerciseTechnique(session, index), button);
}

function newSetCount(exercise, short) {
  const planned = exercise[2];
  return short || weekNum() <= 2 ? Math.min(2, planned) : planned;
}

function availableExercises(session) {
  const included = new Set(session.sets.flatMap((sets, index) =>
    sets.length ? [techniqueId(session, index)] : []));
  return [...CATALOG.entries()].filter(([id]) => !included.has(id) && fitsEquipment(session, id));
}

function addExerciseButton(session) {
  if (session.finished || !availableExercises(session).length) return '';
  return '<button class="secondary" data-action="choose-exercise">Додати вправу</button>';
}

function addSetButton(session, index) {
  if (session.finished || !session.sets[index]?.length) return '';
  const [name] = sessionExercises(session)[index];
  return `<button class="secondary" data-add-set="${index}" aria-label="+1 підхід · ${escapeHtml(name)}">+1 підхід</button>`;
}

function openExerciseCatalog(session, button) {
  const choices = availableExercises(session)
    .sort(([, a], [, b]) => a[0].localeCompare(b[0], 'uk'))
    .map(([id, exercise]) => `<button class="secondary replacement-choice" data-add-exercise="${id}">
      <strong>${escapeHtml(exercise[0])}</strong><small>${equipmentLabel(exercise)}</small></button>`).join('');
  if (choices) openDialog('Додати вправу', `<div class="stack">${choices}</div>`, button);
}

function appendExercise(session, id) {
  const [, exercise] = availableExercises(session).find(([candidate]) => candidate === id) ?? [];
  if (session.finished || !exercise) return false;
  const reps = exercise[3];
  const kg = startingWeight(session, exercise);
  const planned = workoutTemplate(session).ex.length;
  while (session.sets.length < planned) session.sets.push([]);
  session.extraExercises ??= [];
  session.extraExercises.push(id);
  session.sets.push(Array.from({ length: newSetCount(exercise, session.short) }, () => ({ kg, reps, done: false })));
  save();
  return true;
}

function openReplacement(index, button) {
  const session = previewSession();
  const original = plannedTechniques(session)[index];
  const choices = replacementIds(session, index).map(id => {
    const exercise = id === original ? workoutTemplate(session).ex[index] : CATALOG.get(id);
    const name = id === original ? `Повернути: ${exercise[0]}` : exercise[0];
    const repeated = session.sets.some((sets, slot) => slot !== index && sets.length && techniqueId(session, slot) === id);
    return `<button class="secondary replacement-choice" data-replace-with="${index}:${id}">
      <strong>${escapeHtml(name)}</strong><small>${equipmentLabel(exercise)}${repeated ? ' · Уже є в цьому занятті' : ''}</small></button>`;
  }).join('');
  openDialog('Замінити вправу на сьогодні', `<div class="stack">${choices}</div>`, button);
}

function replaceExercise(index, id) {
  const session = getSession();
  if (session.finished || !session.sets[index]?.length || session.sets[index].some(set => set.done) ||
      !replacementIds(session, index).includes(id)) return;
  session.substitutions ??= {};
  if (id === plannedTechniques(session)[index]) delete session.substitutions[index];
  else session.substitutions[index] = id;

  const exercise = sessionExercises(session)[index];
  const reps = exercise[3];
  const kg = startingWeight(session, exercise);
  session.sets[index] = session.sets[index].map(() => ({ kg, reps, done: false }));
  if (session.effort) delete session.effort[index];
  save();
  el('modal').querySelector('dialog')?.close();
  render();
  if (page === 'guided') window.scrollTo(0, 0);
}

function dateLabel(date){return new Date(date+'T12:00').toLocaleDateString('uk-UA',{day:'numeric',month:'short'})}
function localDate(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function save(){localStorage.setItem(KEY,JSON.stringify(state))}function el(id){return document.getElementById(id)}function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}function weekNum(){return Math.max(1,Math.floor((new Date(localDate()+'T12:00')-new Date(state.startDate+'T12:00'))/604800000)+1)}
function scheduledWorkoutKey(date, dayIndex, short) {
  const key = sessionKey(date, dayIndex, short);
  if (state.logs[key] || dayIndex === TRAVEL_DAY) return key;
  const previous = sessionKey(date, dayIndex, short, PREVIOUS_REVISIONS[dayIndex]);
  const log = state.logs[previous];
  return log && !log.finished && log.sets.some(sets => sets.length) ? previous : key;
}

function selectedWorkoutKey() {
  return openedWorkoutKey ?? scheduledWorkoutKey(sessionDate, day, shortMode);
}

function getSession() {
  return state.logs[selectedWorkoutKey()] ??= createSession(sessionDate, day, shortMode);
}

function previewSession() {
  return state.logs[selectedWorkoutKey()] ?? createSession(sessionDate, day, shortMode);
}

function createSession(date, dayIndex, short) {
  const session = { date, day: dayIndex, schedule: DAILY_REVISION, finished: false, ...(short ? { short: true } : {}) };
  const { ex } = workoutTemplate(session);
  session.sets = ex.map((exercise, index) => {
    if (short && index > 1 && index !== ex.length - 1) return [];
    const reps = exercise[3];
    const count = newSetCount(exercise, short);
    const kg = startingWeight(session, exercise);
    return Array.from({ length: count }, () => ({ kg, reps, done: false }));
  });
  return session;
}

function startingWeight(session, exercise) {
  if (!weighted(exercise)) return 0;
  const previous = previousExercise(session, exercise, false);
  const kg = Number(previous?.sets.find(set => set.done)?.kg ?? exercise[1]);
  return practicalLoad(exercise[6], workoutTemplate(session).light ? kg * 0.75 : kg);
}
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

function workoutDate(session) {
  if (session.performedOn) return session.performedOn;
  // Older records could store the template's weekday as the workout date.
  const completed = new Date(session.completedAt);
  return session.finished && session.completedAt && Number.isFinite(completed.getTime()) &&
    !incomingWorkout(session.date, session.day) ? localDate(completed) : session.date;
}

function compareWorkouts(a, b) {
  return workoutDate(b).localeCompare(workoutDate(a)) || (b.completedAt ?? '').localeCompare(a.completedAt ?? '');
}

function workoutsOn(date) {
  return Object.entries(state.logs).filter(([, session]) => session.finished && workoutDate(session) === date)
    .sort(([, a], [, b]) => compareWorkouts(a, b));
}

function startOptions(date, planDay, saved = workoutsOn(date)) {
  return [false, true].map(short => {
    const key = scheduledWorkoutKey(date, planDay, short);
    const draft = state.logs[key];
    const inProgress = draft && !draft.finished &&
      (draft.startedAt || draft.substitutions || draft.extraExercises?.length || draft.sets.some(sets => sets.some(set => set.done)));
    const completed = saved.find(([, session]) => session.schedule === DAILY_REVISION &&
      session.day === planDay && !!session.short === short);
    const label = inProgress ? (short ? 'Продовжити коротке тренування' : 'Продовжити тренування') :
      completed || draft?.finished ? (short ? 'Переглянути коротке тренування' : 'Переглянути тренування') :
      short ? 'Маю лише 15 хвилин' : 'Почати тренування';
    return { short, inProgress, label, review: completed?.[0], draft };
  });
}

function home() {
  const now = new Date();
  const today = localDate(now);
  const todayIndex = (now.getDay() + 6) % 7;
  const workout = DAYS[todayIndex];
  const date = now.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' });
  const monday = new Date(now);
  monday.setDate(now.getDate() - todayIndex);
  const weekStart = localDate(monday);
  const completedDates = new Set(Object.values(state.logs).filter(s => s.finished)
    .map(workoutDate).filter(date => date >= weekStart && date <= today));
  const plans = new Set(calendarMoves().filter(move => move.to === today).map(move => move.day));
  const savedToday = workoutsOn(today);
  const outgoing = movedWorkout(today, todayIndex);
  if (!outgoing && workout.ex.length) plans.add(todayIndex);
  DAYS.forEach(({ ex }, planDay) => {
    if (planDay !== TRAVEL_DAY && ex.length && startOptions(today, planDay, savedToday).some(option => option.inProgress)) plans.add(planDay);
  });
  if (!plans.size && !outgoing) plans.add(todayIndex);
  const week = WEEKDAYS.map((label, index) => {
    const weekday = dayInWeek(weekStart, index);
    const completed = completedDates.has(weekday);
    const status = completed ? ' · тренування виконано' : '';
    return `<li><button type="button" class="${completed ? 'week-done' : 'week-day'}" data-week-date="${weekday}"
      ${weekday === today ? 'aria-current="date"' : ''}><span aria-hidden="true">${label}${completed ? ' ✓' : ''}</span>
      <span class="sr-only">${label}, ${dateLabel(weekday)}${status}</span></button></li>`;
  }).join('');

  return `<header class="today-header">
    <span class="brand"><span class="brand-mark" aria-hidden="true"></span>My Training</span>
    <span class="muted">Тиждень ${weekNum()}</span>
  </header>
  <p class="today-date">${date}</p>
  <h1 class="page-title">Сьогодні</h1>
  ${[...plans].map(planDay => homeWorkoutCard(today, planDay, savedToday)).join('')}
  ${outgoing ? `<section class="card"><p>${workout.name} · перенесено на ${dateLabel(outgoing.to)}.</p></section>` : ''}
  <button class="secondary choose-workout" data-choose-workout="${today}">Обрати інше тренування</button>
  ${!plans.has(TRAVEL_DAY) ? travelShortcut(today, savedToday) : ''}
  <section class="today-week">
    <div class="row"><h2>Цього тижня</h2><span class="muted">Днів із тренуванням · ${completedDates.size}</span></div>
    <ol class="week-days" aria-label="Тренування цього тижня">${week}</ol>
  </section>`;
}

function homeWorkoutCard(date, planDay, saved) {
  const workout = DAYS[planDay];
  const move = incomingWorkout(date, planDay);
  const [full, short] = startOptions(date, planDay, saved);
  const options = short.inProgress && !full.inProgress ? [short, full] : [full, short];
  const launch = `data-plan-day="${planDay}" data-plan-date="${date}"`;
  return `<section class="today-hero">
    ${move ? `<p class="today-details">Перенесено з ${dateLabel(move.from)}</p>` : ''}
    <h2>${workout.name}</h2>
    <p class="today-details">${workout.ex.length} ${workout.ex.length < 5 ? 'вправи' : 'вправ'} ·
      ${planDay === TRAVEL_DAY ? 'без спорядження' : workout.light ? 'легше навантаження' : 'до 30 хв'} · розминка 5 хв</p>
    ${options.map(({ short, inProgress, label, review, draft }, index) => `<button class="${index ? 'secondary' : 'primary'}"
      ${review && !inProgress ? `data-review="${escapeHtml(review)}"` : `data-action="${short ? 'short' : 'train'}" ${launch}`}>
      ${label}${inProgress && workoutTemplate(draft).name !== workout.name ? ` · ${workoutTemplate(draft).name}` : ''}
      ${index ? '' : ' <span aria-hidden="true">→</span>'}</button>`).join('')}
  </section>`;
}

function travelShortcut(date, saved) {
  const options = startOptions(date, TRAVEL_DAY, saved);
  const option = options.find(item => item.inProgress) ?? options.find(item => item.review) ?? options[0];
  const label = option.inProgress ? 'Продовжити тренування у відрядженні' :
    option.review ? 'Переглянути тренування у відрядженні' : 'У відрядженні · без спорядження';
  return `<button class="secondary choose-workout" data-action="${option.short ? 'short' : 'train'}"
    data-plan-day="${TRAVEL_DAY}" data-plan-date="${date}">${label}</button>`;
}

function openWorkoutPicker(date, button) {
  const options = DAYS.map(({ name, ex }, index) => ex.length ? `<option value="${index}">${name}</option>` : '').join('');
  openDialog('Обрати тренування', `<form class="stack" id="workout-picker">
    <label class="field">Дата тренування<input name="date" type="date" value="${date}" required></label>
    <div class="field"><label for="picker-program">Програма</label><select id="picker-program" name="day">${options}</select></div>
    <div class="field"><label for="picker-format">Формат</label><select id="picker-format" name="format"><option value="full">Повне</option><option value="short">Коротке · 15 хв</option></select></div>
    <button class="primary" type="submit">Відкрити тренування</button>
  </form>`, button);
}

function openCalendarDay(date, button) {
  const items = workoutsOn(date).map(([key, session]) => `<button class="secondary replacement-choice" data-review="${escapeHtml(key)}">
    <strong>${escapeHtml(workoutName(key, session))}</strong><small>${session.short ? 'Коротке' : 'Повне'} тренування</small></button>`).join('');
  openDialog(dateLabel(date), `<div class="stack">${items || '<p class="hint">За цей день немає завершених тренувань.</p>'}
    <button class="primary" data-choose-workout="${date}">Обрати тренування на цей день</button></div>`, button);
}

function workoutSets(session) {
  return session.sets.flatMap((sets, exercise) =>
    sets.map((set, index) => ({ set, exercise, index, total: sets.length })));
}

function setLabel(item) {
  return `Підхід ${item.index + 1} із ${item.total}`;
}

const weightFormatter = new Intl.NumberFormat('uk-UA');

function weighted(exercise) {
  return exercise[6] === 'pair' || exercise[6] === 'single';
}

function repsUnit(exercise) {
  if (exercise[6] !== 'time') return 'повт.';
  return exercise[0].includes('хвилини') ? 'хв' : 'с';
}

function setResult(exercise, set) {
  const amount = `${weightFormatter.format(set.reps)} ${repsUnit(exercise)}`;
  return weighted(exercise) ? `${weightFormatter.format(set.kg)} кг × ${amount}` : amount;
}

function logExercises(key, session) {
  return oldPlanRecord(key, session) ? ORIGINAL_DAYS[session.day].ex : sessionExercises(session);
}

function exerciseHistory(name) {
  return Object.entries(state.logs)
    .filter(([, session]) => session.finished)
    .map(([key, session]) => {
      const index = logExercises(key, session).findIndex((exercise, slot) =>
        exercise[0] === name && session.sets[slot]?.some(set => set.done));
      return { session, index, sets: session.sets[index] };
    })
    .filter(({ sets }) => sets?.some(set => set.done))
    .sort(({ session: a }, { session: b }) => compareWorkouts(a, b));
}

function previousExercise(session, exercise, light = Boolean(workoutTemplate(session).light)) {
  const date = workoutDate(session);
  return exerciseHistory(exercise[0]).find(({ session: previous }) => previous !== session &&
    Boolean(workoutTemplate(previous).light) === light &&
    (workoutDate(previous) < date || (workoutDate(previous) === date && previous.completedAt &&
      previous.completedAt < (session.completedAt ?? new Date().toISOString()))));
}

function workoutSummary(session) {
  const exercises = sessionExercises(session);
  const completed = workoutSets(session).filter(item => item.set.done).length;
  let compared = 0;
  const improvements = exercises.flatMap((exercise, exerciseIndex) => {
    const previous = previousExercise(session, exercise);
    if (!previous) return [];
    const gains = (session.sets[exerciseIndex] ?? []).flatMap((set, index) => {
      const baseline = previous.sets[index];
      if (!set.done || !baseline?.done) return [];
      compared++;
      const weightGain = weighted(exercise) ? Number(set.kg) - Number(baseline.kg) : 0;
      const repsGain = Number(set.reps) - Number(baseline.reps);
      if (weightGain < 0 || repsGain < 0 || (weightGain === 0 && repsGain === 0)) return [];
      return [{ set, baseline, index }];
    });
    const gain = gains[0];
    if (!gain) return [];
    return [`<li><strong>${escapeHtml(exercise[0])}</strong><span>Підхід ${gain.index + 1} ·
      ${setResult(exercise, gain.baseline)} → ${setResult(exercise, gain.set)}</span></li>`];
  });
  const detail = compared ? 'У зіставлених підходах не зафіксовано покращення.' :
    'Ще немає попередніх підходів для порівняння.';
  const advice = exercises.flatMap((exercise, index) => {
    const recommendation = trainingAdvice(session, index);
    if (!recommendation) return [];
    return [`<li><strong>${escapeHtml(exercise[0])}</strong>
      <span>${escapeHtml(recommendation.title)} · ${setResult(exercise, recommendation)}</span>
      <span>${escapeHtml(recommendation.reason)}</span></li>`];
  });
  return `<section class="card workout-summary">
    <h2>Підсумок тренування</h2>
    <p>${completed} виконаних підходів</p>
    ${improvements.length ? `<h3>Що покращилося</h3><ul>${improvements.join('')}</ul>` : `<p class="hint">${detail}</p>`}
    ${advice.length ? `<h3>На наступне заняття</h3><ul>${advice.join('')}</ul>` : ''}
  </section>`;
}

function undoSetButton(session) {
  const last = session.lastCompleted ?? session.rest;
  if (session.finished || !last || !session.sets[last.exercise]?.[last.index]?.done) return '';
  return '<button class="secondary quiet" data-action="undo-set">Скасувати останній підхід</button>';
}

function nextWeightLabel(session, next) {
  const equipment = sessionExercises(session)[next.exercise][6];
  const kg = Number(next.set.kg);
  if (equipment !== 'pair' && equipment !== 'single' || kg === 0) return 'Без гантелей';
  const weight = weightFormatter.format(kg);
  return equipment === 'pair' ? `2 гантелі по ${weight} кг` : `1 гантель · ${weight} кг`;
}

function setNumberField(item, field, label, step, max, equipment = '', rest = false) {
  const target = `${item.exercise}:${item.index}:${field}`;
  const name = field === 'kg' ? 'вагу' : field === 'reps' && step === 1 ? label.toLowerCase() : 'час';
  return `<div class="number-field">
    <label class="number-label" for="set-${target}">${label}</label>
    <div class="number-control"${equipment ? ` data-equipment="${equipment}"` : ''}>
      <button class="step-button" type="button" data-step="-${step}" aria-label="Зменшити ${name}">−</button>
      <input id="set-${target}" type="number" inputmode="${field === 'kg' ? 'decimal' : 'numeric'}"
        min="0" max="${max}" step="${field === 'kg' ? 'any' : '1'}"
        value="${escapeHtml(item.set[field])}" data-set="${target}"${rest ? ' data-rest-weight' : ''}>
      <button class="step-button" type="button" data-step="${step}" aria-label="Збільшити ${name}">+</button>
    </div>
  </div>`;
}

function restTimer(session, current, effort = '') {
  const rest = session.rest;
  if (session.finished || !current || !rest || rest.until <= Date.now()) return '';
  const exercises = sessionExercises(session);
  const [from] = exercises[rest.exercise];
  const nextExercise = exercises[current.exercise];
  const [to] = nextExercise;
  const weightLabel = nextExercise[6] === 'pair' ? 'Кг на гантель' : 'Вага гантелі, кг';
  const previous = { index: rest.index, total: session.sets[rest.exercise].length };
  const heading = page === 'guided' ? 'h1' : 'h2';
  return `<section class="timer rest-card" aria-label="Відпочинок між підходами">
    <div class="rest-clock">
      <${heading} class="rest-title">Відпочинок</${heading}>
      <strong id="timer-count" role="timer" aria-label="Залишилось часу"></strong>
      <p class="muted">Завершено · ${setLabel(previous)}${rest.exercise === current.exercise ? '' : ` · ${from}`}</p>
      <button class="secondary" data-action="extend-rest" aria-label="Додати 30 секунд відпочинку">+30 с</button>
    </div>
    ${effort}
    <div class="rest-next">
      <div class="row"><strong class="rest-next-label">Далі</strong><small>${setLabel(current)}</small></div>
      <h3>${to}</h3>
      <p class="rest-next-weight" id="rest-next-weight">${nextWeightLabel(session, current)}</p>
      ${weighted(nextExercise) ? `<small id="rest-plate-layout">${plateLayout(nextExercise[6], Number(current.set.kg))}</small>` : ''}
      ${weighted(nextExercise) ? setNumberField(current, 'kg', weightLabel, 1, 100, nextExercise[6], true) : ''}
      ${page === 'guided' ? `<button class="secondary quiet rest-technique" data-info="${current.exercise}">Техніка й відео <span aria-hidden="true">↗</span></button>` : ''}
    </div>
    <button class="primary" data-action="stoptimer">Почати наступний підхід зараз <span aria-hidden="true">→</span></button>
  </section>`;
}

function effortControl(session, index) {
  const sets = session.sets[index];
  if (session.finished || !sets?.length || !sets.every(set => set.done)) return '';
  const [name] = sessionExercises(session)[index];
  const selected = session.effort?.[index];
  return `<fieldset class="effort-control">
    <legend>Як було? <span class="muted">${escapeHtml(name)}</span></legend>
    <div>${Object.entries(EFFORT_LABELS).map(([value, label]) =>
      `<button type="button" class="secondary" data-effort="${index}:${value}" aria-pressed="${selected === value}">${label}</button>`).join('')}</div>
  </fieldset>`;
}

function guidedEfforts(session, includeLatest = false) {
  if (session.finished) return '';
  const pending = session.sets.flatMap((sets, slot) =>
    sets.length && sets.every(set => set.done) && !session.effort?.[slot] ? [slot] : []);
  const latest = (session.lastCompleted ?? session.rest)?.exercise;
  const lastControl = includeLatest && latest !== undefined ? effortControl(session, latest) : '';
  const primary = lastControl ? latest : pending.at(-1);
  if (primary === undefined) return '';
  const others = pending.filter(slot => slot !== primary);
  return `${lastControl || effortControl(session, primary)}
    ${others.length ? `<details class="effort-pending">
      <summary>Інші вправи без оцінки · ${others.length}</summary>
      ${others.map(slot => effortControl(session, slot)).join('')}
    </details>` : ''}`;
}

function adviceCard(session, index) {
  if (session.finished) return '';
  const advice = trainingAdvice(session, index);
  if (!advice) return '';
  const exercise = sessionExercises(session)[index];
  return `<details class="training-advice">
    <summary>Порада · ${escapeHtml(advice.title)}</summary>
    <p><strong>${setResult(exercise, advice)}</strong></p>
    <p class="hint">${escapeHtml(advice.reason)}</p>
    <button class="secondary" data-apply-advice="${index}">Застосувати до підходів</button>
  </details>`;
}

function guidedWorkout() {
  const session = getSession();
  const queue = workoutSets(session);
  const current = queue.find(item => !item.set.done);
  const done = queue.filter(item => item.set.done).length;
  const { name: planName, light } = workoutTemplate(session);
  const title = shortMode ? `${planName} · 15 хв` : planName;
  const addExercise = addExerciseButton(session);
  const header = `<header class="guided-header row">
    <button class="secondary quiet" data-action="leave-guided">← Сьогодні</button>
    <span class="muted">${done}/${queue.length} підходів</span>
  </header>
  <progress class="guided-progress" aria-label="Виконано підходів" aria-valuemax="${queue.length}" value="${done}" max="${queue.length || 1}"></progress>`;
  if (session.finished || !current) {
    return `<section class="guided">${header}
      <div class="guided-content guided-summary"><div class="eyebrow">${title}</div>
      <h1>${session.finished ? 'Тренування збережено' : 'Усі підходи виконано'}</h1>
      <p class="muted">${dateLabel(workoutDate(session))} · ${done} з ${queue.length} підходів</p>
      ${session.finished ? workoutSummary(session) : guidedEfforts(session, true)}</div>
      <footer class="guided-controls">
        <div class="workout-edit-actions">${addSetButton(session, session.lastCompleted?.exercise ?? queue.at(-1)?.exercise)}${addExercise}</div>
        ${session.finished ? '<button class="primary" data-action="leave-guided">На головну</button>' :
          '<button class="primary" data-action="finish">Завершити тренування</button>'}
        ${session.finished ? workoutDateEdit(selectedWorkoutKey(), session) : undoSetButton(session)}
        <button class="secondary quiet" data-action="open-plan">Відкрити список вправ</button>
      </footer></section>`;
  }

  const links = `<div class="guided-links">
    ${undoSetButton(session)}
    <button class="secondary quiet" data-action="open-plan">Список вправ</button>
  </div>`;
  const rest = restTimer(session, current, guidedEfforts(session, true));
  if (rest) {
    return `<section class="guided guided-rest">${header}
      <div id="timer-host">${rest}</div>
      <footer class="guided-controls">
        <div class="workout-edit-actions">${addSetButton(session, session.rest.exercise)}${addExercise}</div>
        ${links}
      </footer>
    </section>`;
  }

  const { exercise, index } = current;
  const exerciseData = sessionExercises(session)[exercise];
  const [name, , , , , , equipment] = exerciseData;
  const previous = previousExercise(session, exerciseData);
  const previousSet = previous?.sets[index];
  const exerciseOrder = [...new Set(queue.map(item => item.exercise))];
  const repsLabel = equipment !== 'time' ? 'Повторення' : repsUnit(exerciseData) === 'хв' ? 'Хвилини' : 'Секунди';
  return `<section class="guided">${header}
    <div class="guided-content">
      <div class="row guided-position"><span>Вправа ${exerciseOrder.indexOf(exercise) + 1} з ${exerciseOrder.length}</span>
        <strong class="current-set">${setLabel(current)}</strong></div>
      <h1>${name}</h1>
      ${previousSet?.done ? `<div class="previous-set row"><span>Минулого разу <small>${dateLabel(workoutDate(previous.session))}</small></span>
        <strong>${setResult(exerciseData, previousSet)}</strong></div>` : ''}
      ${guidedEfforts(session)}
      <details class="guided-technique">
        <summary>Техніка й відео</summary>
        ${exerciseTechnique(session, exercise)}
      </details>
      ${adviceCard(session, exercise)}
      ${replacementButton(session, exercise)}
      ${done === 0 ? `<p class="hint">Розминка 5 хв · присідання з власною вагою та рухи для плечей.
        ${light ? 'Залишай 3–4 повторення в запасі.' : ''}</p>` : ''}
    </div>
    <footer class="guided-controls">
      <div class="guided-fields">
        ${weighted(exerciseData) ? setNumberField(current, 'kg', equipment === 'pair' ? 'Кг на гантель' : 'Вага, кг', 1, 100, equipment) : ''}
        ${setNumberField(current, 'reps', repsLabel, repsLabel === 'Секунди' ? 5 : 1, 999)}
      </div>
      <button class="primary" data-complete="${exercise}:${index}" aria-label="Завершити підхід ${index + 1}">Готово <span aria-hidden="true">✓</span></button>
      <div class="workout-edit-actions">${addSetButton(session, exercise)}${addExercise}</div>
      ${links}
    </footer>
  </section>`;
}

function openTodayWorkout(short, button) {
  launchWorkout(button.dataset.planDate, Number(button.dataset.planDay), short);
}

function launchWorkout(date, planDay, short) {
  openedWorkoutKey = null;
  sessionDate = date;
  day = planDay;
  shortMode = short;
  activeExercise = 0;
  const option = startOptions(date, planDay)[Number(short)];
  if (option.review && !option.inProgress) {
    openSavedWorkout(option.review, true);
    return;
  }
  page = DAYS[day].ex.length ? 'guided' : 'plan';
  if (page === 'guided') startGuidedSession();
  render();
  window.scrollTo(0, 0);
}

function startGuidedSession() {
  openedWorkoutKey = selectedWorkoutKey();
  const session = getSession();
  if (!session.finished && !session.startedAt) {
    session.startedAt = new Date().toISOString();
    save();
  }
}

function openMove(button) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const today = localDate();
  const suggested = sessionDate === today ? localDate(tomorrow) : today;
  openDialog('Перенести заняття', `<div class="stack">
    <p>${workoutTemplate(previewSession()).name} · ${dateLabel(sessionDate)}</p>
    <label class="field">Нова дата<input id="move-date" type="date" value="${suggested}"></label>
    <p class="hint" id="move-error" role="alert"></p>
    <button class="primary" data-action="confirm-move">Перенести</button>
  </div>`, button);
}

function plan() {
  const session = previewSession();
  const workoutDay = workoutTemplate(session);
  const outgoing = movedWorkout(sessionDate, day);
  const incoming = incomingWorkout(sessionDate, day);
  const dates = `<label class="field">Дата тренування<input id="session-date" type="date" value="${sessionDate}"></label>`;
  const destination = outgoing ? `<section class="card stack">
    <p>Перенесено на ${dateLabel(outgoing.to)}.</p>
    <button class="secondary" data-move-date="${outgoing.to}">Відкрити перенесене заняття</button></section>` : '';
  return `<h1>Програма</h1>
    <div class="plan-date">${dates}<button class="secondary" data-action="date-today">На сьогодні</button></div>
    <div class="plan-templates">
      <span class="muted" id="template-label">Шаблон тренування</span>
      <div class="daystrip" role="group" aria-labelledby="template-label">${WEEKDAYS.map((label, index) =>
        `<button class="daybtn${day === index ? ' active' : ''}" aria-label="${label} · ${DAYS[index].name}"
          aria-pressed="${day === index}" data-day="${index}">${label}</button>`).join('')}</div>
    </div>
    <button class="secondary travel-template" data-day="${TRAVEL_DAY}" aria-pressed="${day === TRAVEL_DAY}">У відрядженні · без спорядження</button>
    <h2>${workoutDay.name}${shortMode ? ' · 15 хв' : ''}</h2>
    ${workoutDay.light ? '<p class="hint">Легше навантаження · залишай 3–4 повторення в запасі.</p>' : ''}
    ${day === TRAVEL_DAY ? '<p class="hint">Усі вправи виконуються на підлозі.</p>' : ''}
    ${incoming ? `<p class="hint">Перенесено з ${dateLabel(incoming.from)}.</p>` : ''}
    ${destination}
    ${workoutDay.ex.length ? workout(session) : `<div class="card stack">
      <p>День відновлення</p><button class="secondary" data-choose-workout="${sessionDate}">Обрати тренування</button></div>`}`;
}

function workout(session) {
  const exercises = sessionExercises(session);
  const queue = workoutSets(session);
  const indexes = session.sets.flatMap((sets, index) => sets.length ? [index] : []);
  if (!indexes.includes(activeExercise)) activeExercise = indexes[0];
  const position = indexes.indexOf(activeExercise);
  const done = queue.filter(item => item.set.done).length;
  const canMove = !session.finished && !movedWorkout(sessionDate, day) &&
    [false, true].every(short => !state.logs[scheduledWorkoutKey(sessionDate, day, short)]?.finished);
  const cards = exercises.map((exercise, index) => {
    const sets = session.sets[index];
    if (!sets?.length) return '';
    const [name, , , minimum, maximum, rest] = exercise;
    const range = minimum === maximum ? minimum : `${minimum}–${maximum}`;
    return `<section class="exercise" id="exercise-${index}">
      <div class="row"><h3>${index + 1}. ${escapeHtml(name)}</h3><button class="secondary tiny" data-info="${index}">Техніка й відео</button></div>
      <p class="sub">${equipmentLabel(exercise)} · ${range} ${repsUnit(exercise)} · відпочинок ${rest} с</p>
      ${adviceCard(session, index)}${replacementButton(session, index)}
      ${sets.map((set, setIndex) => `<div class="setrow${day === TRAVEL_DAY ? ' floor-set' : ''}"><small>${setIndex + 1}</small>
        ${day === TRAVEL_DAY ? '' : `<label class="field"><small>Вага, кг</small><input aria-label="Вага" type="number" inputmode="decimal" min="0" max="100" step="any"
          value="${escapeHtml(set.kg)}" data-set="${index}:${setIndex}:kg"></label>`}
        <label class="field"><small>${repsUnit(exercise)}</small><input aria-label="Повторення або час" type="number" inputmode="numeric" min="0" max="999"
          value="${escapeHtml(set.reps)}" data-set="${index}:${setIndex}:reps"></label>
        <input aria-label="Виконано" type="checkbox" ${set.done ? 'checked' : ''} data-set="${index}:${setIndex}:done"></div>`).join('')}
      ${addSetButton(session, index)}
      ${effortControl(session, index)}
    </section>`;
  }).join('');
  return `<div class="card">
    <div class="row"><b>Виконано підходів</b><b>${done}/${queue.length}</b></div>
    <div class="bar" style="margin-top:10px"><div style="width:${queue.length ? done / queue.length * 100 : 0}%"></div></div>
  </div>
  <div id="timer-host">${restTimer(session, queue.find(item => !item.set.done))}</div>
  <div class="active-panel">
    <div class="eyebrow">Активна вправа ${position + 1}/${indexes.length}</div>
    <h2>${escapeHtml(exercises[activeExercise]?.[0] ?? 'Програма')}</h2>
    ${session.finished ? workoutDateEdit(selectedWorkoutKey(), session) : ''}
    <button class="primary" data-action="guided-from-plan">Відкрити режим тренування</button>
    <div class="row plan-exercise-controls">
      <button class="secondary bigbtn" data-move="-1" ${position <= 0 ? 'disabled' : ''}>← Назад</button>
      <button class="secondary bigbtn" data-move="1" ${position >= indexes.length - 1 ? 'disabled' : ''}>Далі →</button>
    </div>
    ${canMove ? '<button class="secondary quiet" data-action="move-workout">Перенести заняття</button>' : ''}
    ${addExerciseButton(session)}
  </div>
  <div class="card">${cards}
    <button class="primary" data-action="finish"${session.finished || done ? '' : ' disabled'}>${session.finished ? 'Зберегти зміни' : 'Завершити тренування'}</button>
    ${session.finished ? workoutSummary(session) : undoSetButton(session)}</div>`;
}

function oldPlanRecord(key, session) {
  const revision = session.schedule ?? PREVIOUS_REVISIONS[session.day];
  return key !== sessionKey(session.date, session.day, !!session.short, revision);
}

function workoutName(key, session) {
  return (oldPlanRecord(key, session) ? ORIGINAL_DAYS[session.day] : workoutTemplate(session)).name;
}

function workoutDateEdit(key, session) {
  return `<button class="secondary quiet" data-edit-workout-date="${escapeHtml(key)}">Виконано ${dateLabel(workoutDate(session))} · змінити дату</button>`;
}

function openWorkoutDateEdit(key, button) {
  const session = state.logs[key];
  openDialog('Змінити дату виконання', `<form class="stack" id="workout-date-editor">
    <input type="hidden" name="key" value="${escapeHtml(key)}">
    <label class="field">Дата виконання<input name="date" type="date" required value="${workoutDate(session)}"></label>
    <button class="primary" type="submit">Зберегти дату</button>
  </form>`, button);
}

function openSavedWorkout(key, guided = false) {
  const session = state.logs[key];
  openedWorkoutKey = null;
  if (oldPlanRecord(key, session)) {
    historyKey = key;
    page = 'history';
  } else {
    openedWorkoutKey = key;
    sessionDate = session.date;
    day = session.day;
    shortMode = !!session.short;
    activeExercise = 0;
    page = guided ? 'guided' : 'plan';
  }
  render();
  window.scrollTo(0, 0);
}

function workoutHistory() {
  return Object.entries(state.logs)
    .filter(([key, session]) => session.finished || (oldPlanRecord(key, session) && session.sets.some(sets => sets.some(set => set.done))))
    .sort(([, a], [, b]) => compareWorkouts(a, b))
    .slice(0, 30)
    .map(([key, session]) => {
      return `<div class="history row"><span>${escapeHtml(workoutDate(session))}<br>
        <small>${escapeHtml(workoutName(key, session))}${session.short ? ' · 15 хв' : ''}${session.finished ? '' : ' · Незавершене'}</small></span>
        <button class="secondary" data-open="${escapeHtml(key)}">Відкрити</button></div>`;
    }).join('') || '<p class="muted">Поки немає завершених тренувань.</p>';
}

function archivedWorkout() {
  const session = state.logs[historyKey];
  const planDay = ORIGINAL_DAYS[session.day];
  const exercises = planDay.ex.map(([name, , , , , , equipment], index) => {
    const sets = session.sets[index];
    if (!sets?.length) return '';
    const unit = equipment !== 'time' ? 'повт.' : name.includes('хвилини') ? 'хв' : 'с';
    const rows = sets.map((set, setIndex) => {
      const weight = equipment === 'pair' || equipment === 'single' ? ` · ${escapeHtml(set.kg)} кг` : '';
      return `<li>Підхід ${setIndex + 1} · ${escapeHtml(set.reps)} ${unit}${weight} · ${set.done ? 'виконано' : 'пропущено'}</li>`;
    }).join('');
    return `<section class="card"><h2>${escapeHtml(name)}</h2><ul>${rows}</ul></section>`;
  }).join('');
  return `<button class="secondary" data-page="progress">← Історія тренувань</button>
    <h1>${escapeHtml(planDay.name)}</h1><p class="muted">${escapeHtml(workoutDate(session))}${session.short ? ' · 15 хв' : ''} · Архів програми</p>
    ${session.finished ? workoutDateEdit(historyKey, session) : ''}${exercises}`;
}

function exerciseAnalytics() {
  const exercises = new Map(DAYS.flatMap(day => day.ex).map(exercise => [exercise[0], exercise]));
  for (const [key, session] of Object.entries(state.logs)) {
    if (!session.finished) continue;
    logExercises(key, session).forEach((exercise, index) => {
      if (session.sets[index]?.some(set => set.done)) exercises.set(exercise[0], exercise);
    });
  }
  const options = [...exercises.keys()].sort((a, b) => a.localeCompare(b, 'uk'));
  if (!exercises.has(selectedExercise)) selectedExercise = options.find(name => exerciseHistory(name).length) ?? options[0];
  const exercise = exercises.get(selectedExercise);
  const results = exerciseHistory(selectedExercise).slice(0, 12).map(({ session, sets }) => ({
    date: workoutDate(session),
    set: sets.filter(set => set.done).reduce((best, set) => {
      const weightDifference = weighted(exercise) ? Number(set.kg) - Number(best.kg) : 0;
      return weightDifference > 0 || (weightDifference === 0 && Number(set.reps) > Number(best.reps)) ? set : best;
    })
  }));
  const tracksWeight = weighted(exercise);
  const graphByWeight = tracksWeight && exerciseMetric === 'kg';
  const metric = graphByWeight ? 'Вага, кг на гантель' : repsUnit(exercise) === 'повт.' ? 'Повторення' : `Час, ${repsUnit(exercise)}`;
  const latest = results[0]?.set;
  const comparable = latest && results.slice(1).find(({ set }) => graphByWeight ?
    Number(set.reps) === Number(latest.reps) :
    !tracksWeight || Number(set.kg) === Number(latest.kg));
  const field = graphByWeight ? 'kg' : 'reps';
  const delta = comparable ? Number(latest[field]) - Number(comparable.set[field]) : 0;
  const unit = graphByWeight ? 'кг' : repsUnit(exercise);
  const comparison = graphByWeight ? `при ${latest?.reps} повт.` :
    tracksWeight ? `при ${weightFormatter.format(latest?.kg)} кг` : '';
  const change = delta === 0 ? 'Без змін' : `${delta > 0 ? '+' : '−'}${weightFormatter.format(Math.abs(delta))} ${unit}`;
  return `<section class="card exercise-analytics">
    <h3>Прогрес у вправі</h3>
    <label class="field"><span id="progress-exercise-label">Вправа</span><select id="progress-exercise" aria-labelledby="progress-exercise-label">${options.map(name =>
      `<option value="${escapeHtml(name)}"${name === selectedExercise ? ' selected' : ''}>${escapeHtml(name)}</option>`).join('')}</select></label>
    ${results.length ? `${tracksWeight ? `<label class="field"><span id="exercise-metric-label">Показник</span><select id="exercise-metric" aria-labelledby="exercise-metric-label">
      <option value="kg"${graphByWeight ? ' selected' : ''}>Вага на гантель</option>
      <option value="reps"${graphByWeight ? '' : ' selected'}>Повторення в найважчому підході</option>
      </select></label>` : ''}<h4>${metric}</h4>
      <div class="progress-result">
        <div><small>Останній результат</small><strong>${setResult(exercise, latest)}</strong></div>
        ${comparable ? `<div><small>Зміна ${comparison}</small><strong>${change}</strong></div>` : ''}
      </div>
      <canvas id="exercise-chart" width="600" height="220" aria-label="${metric} за заняттями" role="img"></canvas>
      <p class="hint">${weighted(exercise) ? 'Найважчий підхід за заняття. За однакової ваги показано більше повторень.' : 'Найкращий підхід за заняття.'}</p>
      <ol class="exercise-results">${results.map(({ date, set }) => `<li class="row"><span>${escapeHtml(date)}</span>
        <strong data-chart-value="${Number(graphByWeight ? set.kg : set.reps)}">${setResult(exercise, set)}</strong></li>`).join('')}</ol>` :
      '<p class="hint">Заверши тренування з цією вправою, щоб побачити результати.</p>'}
  </section>`;
}

function drawExerciseChart() {
  const canvas = el('exercise-chart');
  if (!canvas) return;
  const values = Array.from(document.querySelectorAll('.exercise-results [data-chart-value]'),
    item => Number(item.dataset.chartValue)).reverse();
  const ctx = canvas.getContext('2d');
  const low = Math.min(...values);
  const high = Math.max(...values);
  const range = high - low || 1;
  const points = values.map((value, index) => ({
    x: values.length === 1 ? canvas.width / 2 : 32 + index * (canvas.width - 64) / (values.length - 1),
    y: high === low ? canvas.height / 2 : canvas.height - 42 - (value - low) / range * (canvas.height - 84),
    value
  }));
  ctx.strokeStyle = '#b8f5bf';
  ctx.fillStyle = '#b8f5bf';
  ctx.lineWidth = 3;
  ctx.beginPath();
  points.forEach(({ x, y }, index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
  ctx.font = '20px sans-serif';
  ctx.textAlign = 'center';
  points.forEach(({ x, y, value }, index) => {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    if (points.length <= 8 || index === 0 || index === points.length - 1) {
      ctx.fillText(weightFormatter.format(value), x, y - 13);
    }
  });
}

function progress() {
  const weights = state.weights.slice().sort((a, b) => a.date.localeCompare(b.date));
  const latest = weights.at(-1)?.weight ?? 93;
  const difference = Number(latest) - Number(state.profile.start ?? 93);
  const completed = Object.values(state.logs).filter(session => session.finished).length;
  return `<h1 class="page-title">Прогрес</h1>
    ${exerciseAnalytics()}
    <details class="card measurements" id="body-measurements"${measurementsOpen ? ' open' : ''}>
      <summary><strong>Вага тіла й талія</strong><span class="muted">${weightFormatter.format(latest)} кг</span></summary>
      <p class="hint">Зміна від початку · ${weightFormatter.format(difference)} кг · Ціль · ${escapeHtml(state.profile.target ?? 84)} кг</p>
      <h3>Динаміка ваги</h3><canvas id="weight-chart" width="600" height="260" role="img" aria-label="Динаміка ваги тіла"></canvas>
      <h3>Динаміка талії</h3><canvas id="waist-chart" width="600" height="260" role="img" aria-label="Динаміка обхвату талії"></canvas>
      <h3>Додати вимірювання</h3>
      <div class="stack">
        <label class="field">Дата<input id="weight-date" type="date" value="${localDate()}"></label>
        <label class="field">Вага, кг<input id="weight-value" type="number" inputmode="decimal" step="0.1" min="30" max="300" value="${escapeHtml(latest)}"></label>
        <label class="field">Талія, см (необов'язково)<input id="waist-value" type="number" inputmode="decimal" step="0.1" min="40" max="200"></label>
        <button class="primary" data-action="addweight">Зберегти вимірювання</button>
      </div>
    </details>
    <section class="card"><div class="row"><h2>Історія тренувань</h2><small>Занять · ${completed}</small></div>${workoutHistory()}</section>`;
}

function equipmentSettings() {
  const pairs = platePairs();
  const weights = equipment => dumbbellLoads(equipment).map(load => weightFormatter.format(load.kg)).join(' · ');
  return `<section class="card stack">
    <h2>Мої гантелі</h2>
    <p class="hint">Гриф 1 кг. Пара — два диски одного розміру. Вкажи кількість пар на весь комплект.</p>
    <div class="row">${PLATE_WEIGHTS.map((kg, index) => `<label class="field">Пар дисків ${weightFormatter.format(kg)} кг
      <input id="plate-pairs-${index}" type="number" inputmode="numeric" min="0" max="${MAX_PLATE_PAIRS}" value="${pairs[index]}"></label>`).join('')}</div>
    <div class="plate-loads"><b>Дві гантелі, кг на кожну</b><p>${weights('pair')}</p>
      <b>Одна гантель, кг</b><p>${weights('single')}</p></div>
    <button class="primary" data-action="save-plates">Зберегти інвентар</button>
    <p class="hint" id="plates-status" role="status"></p>
  </section>`;
}

function settings(){return `<div class="eyebrow">Особисті дані</div><h1>Налаштування</h1>${equipmentSettings()}<div class="card stack"><label class="field">Дата початку програми<input id="start-date" type="date" value="${state.startDate}"></label><label class="field">Талія, см<input id="waist" inputmode="decimal" type="number" step="0.1" value="${escapeHtml(state.profile.waist)}"></label><label class="field">Максимум віджимань<input id="pushups" inputmode="numeric" type="number" value="${escapeHtml(state.profile.pushups)}"></label><button class="primary" data-action="saveprofile">Зберегти показники</button></div><div class="card stack"><h3>Резервна копія</h3><p class="hint">Дані зберігаються лише в браузері цього пристрою. Експортуй резервну копію, щоб не втратити історію при очищенні даних Safari або зміні iPhone.</p><button class="secondary" data-action="export">Експортувати JSON</button><label class="field">Імпортувати резервну копію<input id="import-file" type="file" accept="application/json,.json"></label>
      <p id="backup-status" class="hint" role="status">${escapeHtml(backupStatus)}</p></div><div class="card"><p class="hint">Вправи не повинні спричиняти гострого болю. Початкові ваги — припущення, а не персонально перевірені робочі навантаження. Припиняй вправу при болю, запамороченні чи незвичній задишці.</p></div>`}
function render() {
  const measurements = el('body-measurements');
  if (measurements) measurementsOpen = measurements.open;
  const views = { home, plan, progress, settings, guided: guidedWorkout, history: archivedWorkout };
  el('app').innerHTML = views[page]();
  document.body.classList.toggle('is-guided', page === 'guided');
  document.querySelectorAll('nav button').forEach(button => {
    const active = button.dataset.page === page;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (page === 'progress') {
    drawChart();
    drawWaistChart();
    drawExerciseChart();
  }
  clearInterval(timerInterval);
  if (el('timer-count')) {
    timerInterval = setInterval(showTimer, 250);
    showTimer();
  }
}
function drawChart(){let c=el('weight-chart');if(!c)return;const ctx=c.getContext('2d'),d=state.weights.slice().sort((a,b)=>a.date.localeCompare(b.date)),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);const vals=d.map(x=>Number(x.weight)),lo=Math.min(84,...vals)-2,hi=Math.max(93,...vals)+2,x=i=>35+(w-55)*(d.length===1?.5:i/(d.length-1)),y=v=>h-35-(v-lo)/(hi-lo)*(h-60);ctx.strokeStyle='#46594c';ctx.fillStyle='#bdcbbf';ctx.font='20px sans-serif';for(let i=0;i<4;i++){let v=lo+(hi-lo)*i/3;ctx.beginPath();ctx.moveTo(35,y(v));ctx.lineTo(w-12,y(v));ctx.stroke();ctx.fillText(v.toFixed(0),2,y(v)+6)}ctx.strokeStyle='#b8f5bf';ctx.lineWidth=4;ctx.beginPath();d.forEach((p,i)=>i?ctx.lineTo(x(i),y(p.weight)):ctx.moveTo(x(i),y(p.weight)));ctx.stroke();d.forEach((p,i)=>{ctx.beginPath();ctx.arc(x(i),y(p.weight),5,0,Math.PI*2);ctx.fillStyle='#b8f5bf';ctx.fill()})}
function drawWaistChart(){const c=el('waist-chart');if(!c)return;const ctx=c.getContext('2d'),d=(state.waists||[]).slice().sort((a,b)=>a.date.localeCompare(b.date));ctx.clearRect(0,0,c.width,c.height);if(!d.length){ctx.fillStyle='#bdcbbf';ctx.font='21px sans-serif';ctx.fillText('Додай перший вимір талії',30,120);return}const vals=d.map(v=>Number(v.waist)),lo=Math.min(...vals)-3,hi=Math.max(...vals)+3,w=c.width,h=c.height,x=i=>35+(w-55)*(d.length===1?.5:i/(d.length-1)),y=v=>h-35-(v-lo)/(hi-lo)*(h-60);ctx.strokeStyle='#46594c';ctx.fillStyle='#bdcbbf';ctx.font='20px sans-serif';for(let i=0;i<4;i++){let v=lo+(hi-lo)*i/3;ctx.beginPath();ctx.moveTo(35,y(v));ctx.lineTo(w-12,y(v));ctx.stroke();ctx.fillText(v.toFixed(0),2,y(v)+6)}ctx.strokeStyle='#b8f5bf';ctx.lineWidth=4;ctx.beginPath();d.forEach((p,i)=>i?ctx.lineTo(x(i),y(p.waist)):ctx.moveTo(x(i),y(p.waist)));ctx.stroke();d.forEach((p,i)=>{ctx.beginPath();ctx.arc(x(i),y(p.waist),5,0,Math.PI*2);ctx.fillStyle='#b8f5bf';ctx.fill()})}
function showTimer() {
  const count = el('timer-count');
  if (!count) return;
  const session = getSession();
  const left = Math.max(0, Math.ceil((session.rest.until - Date.now()) / 1000));
  if (left === 0) {
    clearInterval(timerInterval);
    if (navigator.vibrate) navigator.vibrate([150, 100, 150]);
    if (page === 'guided') {
      render();
    } else {
      el('timer-host').innerHTML = '';
    }
    return;
  }
  const label = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  if (count.textContent !== label) count.textContent = label;
}

function completeSet(session, exercise, index) {
  session.sets[exercise][index].done = true;
  session.lastCompleted = { exercise, index };
  const seconds = sessionExercises(session)[exercise][5];
  if (!session.finished && seconds > 0 && workoutSets(session).some(item => !item.set.done)) {
    session.rest = { until: Date.now() + seconds * 1000, exercise, index };
  } else {
    delete session.rest;
  }
  save();
}

document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;
if (b.dataset.step) {
  const input = b.closest('.number-control').querySelector('input');
  const direction = Number(b.dataset.step);
  const equipment = b.closest('.number-control').dataset.equipment;
  const current = input.valueAsNumber || 0;
  const next = equipment ? manualDumbbellStep(equipment, current, direction) : current + direction;
  if (next === undefined) return;
  input.value = Math.max(Number(input.min), Math.min(Number(input.max), next));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  return;
}
if (b.dataset.complete) {
  const [exercise, index] = b.dataset.complete.split(':').map(Number);
  const session = getSession();
  const set = session.sets[exercise][index];
  if (set.done) return;
  completeSet(session, exercise, index);
  render();
  return;
}
if (b.dataset.addSet !== undefined) {
  const index = Number(b.dataset.addSet);
  const session = getSession();
  const sets = session.sets[index];
  const last = sets?.at(-1);
  if (session.finished || !last) return;
  sets.push({ kg: last.kg, reps: last.reps, done: false });
  if (session.effort) delete session.effort[index];
  save();
  render();
  return;
}
if (b.dataset.addExercise !== undefined) {
  const id = Number(b.dataset.addExercise);
  const session = getSession();
  if (appendExercise(session, id)) {
    el('modal').querySelector('dialog')?.close();
    if (page === 'plan') activeExercise = session.sets.length - 1;
    render();
    if (page === 'plan') {
      el('exercise-' + activeExercise)?.scrollIntoView({ block: 'start' });
    } else {
      const status = document.createElement('p');
      status.className = 'hint workout-edit-status';
      status.setAttribute('role', 'status');
      status.textContent = 'Додано в кінець заняття · ' + CATALOG.get(id)[0];
      document.querySelector('.guided-controls').prepend(status);
    }
  }
  return;
}
if (b.dataset.info !== undefined) {
  openTechnique(Number(b.dataset.info), b);
  return;
}
if (b.dataset.replace !== undefined) {
  openReplacement(Number(b.dataset.replace), b);
  return;
}
if (b.dataset.replaceWith) {
  replaceExercise(...b.dataset.replaceWith.split(':').map(Number));
  return;
}
if (b.dataset.effort) {
  const [slot, value] = b.dataset.effort.split(':');
  const session = getSession();
  if (!session.finished && session.sets[slot]?.length && session.sets[slot].every(set => set.done) &&
      Object.hasOwn(EFFORT_LABELS, value)) {
    session.effort ??= {};
    session.effort[slot] = value;
    save();
    for (const option of b.closest('fieldset').querySelectorAll('[data-effort]')) {
      option.setAttribute('aria-pressed', String(option === b));
    }
  }
  return;
}
if (b.dataset.applyAdvice !== undefined) {
  const index = Number(b.dataset.applyAdvice);
  const session = getSession();
  const advice = !session.finished && trainingAdvice(session, index);
  if (advice) {
    session.sets[index].forEach(set => { set.kg = advice.kg; set.reps = advice.reps; });
    save();
    render();
  }
  return;
}
if (b.dataset.moveDate) {
  openedWorkoutKey = null;
  sessionDate = b.dataset.moveDate;
  render();
  return;
}
if (b.dataset.weekDate) {
  openCalendarDay(b.dataset.weekDate, b);
  return;
}
if (b.dataset.chooseWorkout) {
  const opener = document.querySelector('.choose-workout') ?? b;
  openWorkoutPicker(b.dataset.chooseWorkout, opener);
  return;
}
if (b.dataset.editWorkoutDate) {
  openWorkoutDateEdit(b.dataset.editWorkoutDate, b);
  return;
}
if (b.dataset.open || b.dataset.review) {
  el('modal').querySelector('dialog')?.close();
  openSavedWorkout(b.dataset.open || b.dataset.review, !!b.dataset.review);
  return;
}
if (b.dataset.day !== undefined) {
  openedWorkoutKey = null;
  day = Number(b.dataset.day);
  shortMode = false;
  activeExercise = 0;
  render();
  document.querySelector(`[data-day="${day}"]`)?.focus();
  return;
}
if (b.dataset.page) {
  page = b.dataset.page;
  if (page === 'plan') {
    openedWorkoutKey = null;
    sessionDate = localDate();
    day = (new Date().getDay() + 6) % 7;
    shortMode = false;
    activeExercise = 0;
  }
  render();
  window.scrollTo(0, 0);
  return;
}
if (b.dataset.move !== undefined) {
  const indexes = previewSession().sets.flatMap((sets, index) => sets.length ? [index] : []);
  activeExercise = indexes[indexes.indexOf(activeExercise) + Number(b.dataset.move)] ?? activeExercise;
  render();
  el('exercise-' + activeExercise)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  return;
}
switch(b.dataset.action){case'closemodal':el('modal').querySelector('dialog')?.close();break;case'train':openTodayWorkout(false,b);break;
case'choose-exercise':openExerciseCatalog(previewSession(),b);break;
case'short':openTodayWorkout(true,b);break;
case'date-today':openedWorkoutKey=null;sessionDate=localDate();render();break;
case'move-workout':openMove(b);break;
case'confirm-move': {
  const to = el('move-date').value;
  const error = moveWorkout(sessionDate, day, to);
  if (error) {
    el('move-error').textContent = error;
    break;
  }
  el('modal').querySelector('dialog')?.close();
  openedWorkoutKey = null;
  sessionDate = to;
  render();
  window.scrollTo(0, 0);
  break;
}
case'save-plates': {
  const pairs = PLATE_WEIGHTS.map((_, index) => el('plate-pairs-' + index).valueAsNumber);
  if (!validPlatePairs(pairs)) {
    el('plates-status').textContent = 'Вкажи цілу кількість пар від 0 до ' + MAX_PLATE_PAIRS + '.';
    break;
  }
  state.platePairs = pairs;
  save();
  render();
  el('plates-status').textContent = 'Інвентар збережено.';
  break;
}
case'leave-guided':page='home';render();window.scrollTo(0,0);break;
case'guided-from-plan':startGuidedSession();page='guided';render();window.scrollTo(0,0);break;
case'open-plan':page='plan';render();window.scrollTo(0,0);break;
case'finish': {
  const session = getSession();
  if (!session.finished && !session.sets.some(sets => sets.some(set => set.done))) break;
  openedWorkoutKey = selectedWorkoutKey();
  delete session.rest;
  if (!session.finished) {
    session.finished = true;
    session.completedAt = new Date().toISOString();
    session.performedOn = sessionDate;
  }
  save();
  render();
  break;
}
case'extend-rest': {
  const session = getSession();
  if (session.rest?.until > Date.now()) {
    session.rest.until += 30_000;
    save();
    showTimer();
  }
  break;
}
case'undo-set': {
  const session = getSession();
  const last = session.lastCompleted ?? session.rest;
  if (!session.finished && last && session.sets[last.exercise]?.[last.index]?.done) {
    session.sets[last.exercise][last.index].done = false;
    if (session.effort) delete session.effort[last.exercise];
    delete session.lastCompleted;
    delete session.rest;
    save();
    render();
  }
  break;
}
case'stoptimer':delete getSession().rest;save();render();break;case'addweight':{let v=Number(el('weight-value').value),date=el('weight-date').value;if(!date||!Number.isFinite(v)||v<30||v>300){alert('Перевір дату та вагу');break}state.weights=state.weights.filter(x=>x.date!==date);state.weights.push({date,weight:v});state.weights.sort((a,b)=>a.date.localeCompare(b.date));let waist=el('waist-value').value;if(waist!==''){let w=Number(waist);if(!Number.isFinite(w)||w<40||w>200){alert('Перевір об’єм талії');break}state.waists ||= [];state.waists=state.waists.filter(x=>x.date!==date);state.waists.push({date,waist:w})}save();render();break}case'saveprofile':state.startDate=el('start-date').value||state.startDate;state.profile.waist=el('waist').value;if(state.profile.waist){state.waists ||= [];if(!state.waists.length)state.waists.push({date:localDate(),waist:Number(state.profile.waist)})}state.profile.pushups=el('pushups').value;save();alert('Збережено');break;case'export':{let blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='my-training-backup-'+localDate()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);break}}});
document.addEventListener('submit', event => {
  const form = event.target;
  if (form.id !== 'workout-picker' && form.id !== 'workout-date-editor') return;
  event.preventDefault();
  const values = new FormData(form);
  const date = values.get('date');
  if (!validDate(date)) return;
  if (form.id === 'workout-date-editor') {
    const session = state.logs[values.get('key')];
    if (!session?.finished) return;
    session.performedOn = date;
    save();
    form.closest('dialog').close();
    render();
    document.querySelector('[data-edit-workout-date]')?.focus();
    return;
  }
  const planDay = Number(values.get('day'));
  if (!DAYS[planDay]?.ex.length) return;
  form.closest('dialog').close();
  launchWorkout(date, planDay, values.get('format') === 'short');
});

function updateNextWeight(session) {
  const output = el('rest-next-weight');
  const next = output && workoutSets(session).find(item => !item.set.done);
  if (!next) return;
  output.textContent = nextWeightLabel(session, next);
  const layout = el('rest-plate-layout');
  if (layout) layout.textContent = plateLayout(sessionExercises(session)[next.exercise][6], Number(next.set.kg));
}

document.addEventListener('input', event => {
  const input = event.target;
  if (!input.hasAttribute('data-rest-weight') || !input.value || !input.validity.valid) return;
  const [exercise, index] = input.dataset.set.split(':').map(Number);
  const session = getSession();
  session.sets[exercise][index].kg = input.valueAsNumber;
  save();
  updateNextWeight(session);
});

function validBackup(data) {
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  const date = validDate;
  const numeric = value => Number.isFinite(value) ||
    (typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value));
  if (!record(data) || !record(data.logs) || !record(data.profile) ||
      !Array.isArray(data.weights) || (data.startDate && !date(data.startDate))) return false;
  if (data.platePairs !== undefined && !validPlatePairs(data.platePairs)) return false;
  if (data.moves !== undefined && (!Array.isArray(data.moves) || !data.moves.every(move =>
    record(move) && validDate(move.from) && validDate(move.to) && move.from !== move.to &&
    Number.isInteger(move.day) && Boolean(DAYS[move.day]?.ex.length)))) return false;
  if (!data.weights.every(item => record(item) && date(item.date) && numeric(item.weight))) return false;
  if (data.waists && (!Array.isArray(data.waists) ||
      !data.waists.every(item => record(item) && date(item.date) && numeric(item.waist)))) return false;
  return Object.entries(data.logs).every(([key, log]) => {
    if (!record(log) || !date(log.date) || !Number.isInteger(log.day) || log.day < 0 || log.day >= DAYS.length ||
      !Array.isArray(log.sets) || (log.completedAt && typeof log.completedAt !== 'string') ||
      (log.performedOn !== undefined && !date(log.performedOn)) ||
      (log.startedAt !== undefined && typeof log.startedAt !== 'string')) return false;
    if (log.schedule !== undefined && (log.schedule !== DAILY_REVISION || oldPlanRecord(key, log))) return false;
    if (log.day === TRAVEL_DAY && log.schedule !== DAILY_REVISION) return false;
    const base = workoutTemplate(log).ex;
    if (log.extraExercises !== undefined && (!Array.isArray(log.extraExercises) ||
      !log.extraExercises.every(id => CATALOG.has(id) && fitsEquipment(log, id)) ||
      (log.extraExercises.length && (oldPlanRecord(key, log) ||
        log.sets.length !== base.length + log.extraExercises.length)))) return false;
    if (log.substitutions && (!record(log.substitutions) || !Object.entries(log.substitutions).every(([slot, id]) =>
      /^\d+$/.test(slot) && Boolean(base[slot]) && CATALOG.has(id) && fitsEquipment(log, id)))) return false;
    if (log.effort && (!record(log.effort) || !Object.entries(log.effort).every(([slot, value]) =>
      /^\d+$/.test(slot) && Boolean(log.sets[slot]?.length) && Object.hasOwn(EFFORT_LABELS, value)))) return false;
    const exercises = logExercises(key, log);
    if (log.sets.length > exercises.length || !log.sets.every(sets => Array.isArray(sets) &&
      sets.every(set => record(set) && numeric(set.kg) && numeric(set.reps) && typeof set.done === 'boolean'))) return false;
    return !log.rest || (Number.isFinite(log.rest.until) &&
      Number.isInteger(log.rest.exercise) && Number.isInteger(log.rest.index) &&
      Boolean(log.sets[log.rest.exercise]?.[log.rest.index]));
  });
}

async function importBackup(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!validBackup(data)) throw new Error('Invalid backup');
    if (!confirm('Замінити поточні дані резервною копією?')) return;
    data.startDate ||= localDate();
    localStorage.setItem(KEY, JSON.stringify(data));
    state = data;
    openedWorkoutKey = null;
    backupStatus = 'Резервну копію відновлено.';
  } catch {
    backupStatus = 'Не вдалося відновити резервну копію. Поточні записи збережено.';
  }
  render();
}

document.addEventListener('change', async event => {
  const input = event.target;
  if (input.id === 'progress-exercise') {
    selectedExercise = input.value;
    render();
    el('progress-exercise').focus();
    return;
  }
  if (input.id === 'exercise-metric') {
    exerciseMetric = input.value;
    render();
    el('exercise-metric').focus();
    return;
  }
  if (input.id === 'session-date') {
    if (validDate(input.value) && input.value !== sessionDate) {
      openedWorkoutKey = null;
      sessionDate = input.value;
    }
    activeExercise = 0;
    render();
    return;
  }
  if (input.id === 'import-file' && input.files[0]) {
    const file = input.files[0];
    input.value = '';
    await importBackup(file);
    return;
  }
  if (!input.dataset.set) return;
  const [exercise, index, key] = input.dataset.set.split(':');
  const session = getSession();
  if (input.hasAttribute('data-rest-weight') && !input.value) {
    input.value = session.sets[exercise][index].kg;
    return;
  }
  const value = key === 'done' ? input.checked : Number(input.value);
  if (key !== 'done' && (!Number.isFinite(value) || value < 0 || value > (key === 'kg' ? 100 : 999))) {
    alert('Некоректне значення');
    render();
    return;
  }
  if (key === 'done' && value) {
    completeSet(session, Number(exercise), Number(index));
  } else {
    session.sets[exercise][index][key] = value;
    if (key === 'done') {
      if (session.effort) delete session.effort[exercise];
      if (session.rest?.exercise === Number(exercise) && session.rest?.index === Number(index)) delete session.rest;
      if (session.lastCompleted?.exercise === Number(exercise) && session.lastCompleted?.index === Number(index)) delete session.lastCompleted;
    }
    save();
  }
  if (key === 'done') render();
  if (key === 'kg') updateNextWeight(session);
});
render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {});
}
