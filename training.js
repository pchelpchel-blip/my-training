'use strict';

const DUMBBELL_HANDLE = 1;
const PLATE_WEIGHTS = [1.25, 2.5];
const DEFAULT_PLATE_PAIRS = [2, 2];
const MAX_PLATE_PAIRS = 12;
const EFFORT_LABELS = { easy: 'Легко', moderate: 'В міру', hard: 'Важко' };

function validPlatePairs(pairs) {
  return Array.isArray(pairs) && pairs.length === PLATE_WEIGHTS.length &&
    pairs.every(count => Number.isInteger(count) && count >= 0 && count <= MAX_PLATE_PAIRS);
}

function platePairs() {
  return validPlatePairs(state.platePairs) ? state.platePairs : DEFAULT_PLATE_PAIRS;
}

function dumbbellLoads(equipment) {
  const dumbbells = equipment === 'pair' ? 2 : 1;
  const [small, large] = platePairs().map(count => Math.floor(count / dumbbells));
  const loads = new Map();
  for (let largeCount = large; largeCount >= 0; largeCount--) {
    for (let smallCount = 0; smallCount <= small; smallCount++) {
      const kg = DUMBBELL_HANDLE + 2 * (smallCount * PLATE_WEIGHTS[0] + largeCount * PLATE_WEIGHTS[1]);
      if (!loads.has(kg)) loads.set(kg, { kg, plates: [smallCount, largeCount] });
    }
  }
  return [...loads.values()].sort((a, b) => a.kg - b.kg);
}

function practicalLoad(equipment, target) {
  if (equipment !== 'pair' && equipment !== 'single') return 0;
  return dumbbellLoads(equipment).findLast(load => load.kg <= target)?.kg ?? DUMBBELL_HANDLE;
}

function adjacentLoad(equipment, weight, direction) {
  const loads = dumbbellLoads(equipment);
  return direction > 0 ? loads.find(load => load.kg > weight)?.kg :
    loads.findLast(load => load.kg < weight)?.kg;
}

function manualDumbbellStep(equipment, weight, direction) {
  const maximum = dumbbellLoads(equipment).at(-1).kg;
  const step = 2 * PLATE_WEIGHTS[0];
  if (direction > 0 && weight >= maximum) return weight + step;
  if (direction < 0 && weight > maximum) return Math.max(maximum, weight - step);
  return adjacentLoad(equipment, weight, direction);
}

function plateLayout(equipment, kg) {
  const load = dumbbellLoads(equipment).find(candidate => candidate.kg === kg);
  if (!load) return kg > 0 ? 'Цієї ваги немає у вказаному інвентарі. Кількість дисків можна уточнити в «Мої гантелі».' : '';
  const parts = load.plates.flatMap((count, index) =>
    count ? [`${count} × ${weightFormatter.format(PLATE_WEIGHTS[index])} кг`] : []);
  return parts.length ? `На кожен бік · ${parts.join(' + ')}` : 'Гриф 1 кг';
}

function dayInWeek(date, dayIndex) {
  const value = new Date(date + 'T12:00');
  const offset = (value.getDay() + 6) % 7;
  value.setDate(value.getDate() + dayIndex - offset);
  return localDate(value);
}

function calendarMoves() {
  return state.moves ?? [];
}

function movedWorkout(date, dayIndex) {
  return calendarMoves().find(move => move.from === date && move.day === dayIndex);
}

function incomingWorkout(date, dayIndex) {
  return calendarMoves().find(move => move.to === date && (dayIndex === undefined || move.day === dayIndex));
}

function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    localDate(new Date(value + 'T12:00')) === value;
}

function moveWorkout(from, dayIndex, to) {
  if (!validDate(to) || to === from) return 'Вибери іншу дату.';
  const previous = incomingWorkout(from, dayIndex);
  const originalDate = previous?.from ?? from;
  const moves = calendarMoves().filter(move => move !== previous);
  if (moves.some(move => move.day === dayIndex && (move.to === to || move.from === to))) {
    return 'На цю дату вже є перенесене заняття. Вибери іншу дату.';
  }
  const logs = { ...state.logs };
  for (const short of [false, true]) {
    const sourceKey = sessionKey(from, dayIndex, short);
    const originalKey = sessionKey(from, dayIndex, short, '');
    const targetKey = sessionKey(to, dayIndex, short);
    const original = logs[originalKey];
    if (logs[sourceKey]?.finished || original?.finished) return 'Це тренування вже завершено.';
    const targetOriginal = logs[sessionKey(to, dayIndex, short, '')];
    if (logs[targetKey] || (targetOriginal && to !== originalDate)) {
      return 'На цю дату вже є запис цієї програми. Вибери іншу дату.';
    }
    const session = logs[sourceKey] ?? (original ? createSession(from, dayIndex, short) : null);
    if (session) logs[targetKey] = { ...session, date: to };
    delete logs[sourceKey];
  }
  if (to !== originalDate) moves.push({ day: dayIndex, from: originalDate, to });
  const updated = { ...state, logs, moves };
  try {
    localStorage.setItem(KEY, JSON.stringify(updated));
    state = updated;
    return '';
  } catch {
    return 'Не вдалося зберегти перенесення. Спробуй ще раз.';
  }
}

function trainingAdvice(session, index) {
  const exercise = sessionExercises(session)[index];
  const [name, , , minimum, maximum, , equipment] = exercise;
  const sets = session.sets[index];
  if (!sets?.length || (!session.finished && sets.some(set => set.done))) return null;
  const previous = session.finished ? { session, sets, index } : previousExercise(session, exercise);
  if (!previous) return null;

  const completed = previous.sets.filter(set => set.done);
  if (!completed.length) return null;
  const hardest = completed.reduce((best, set) => Number(set.kg) > Number(best.kg) ? set : best);
  const kg = practicalLoad(equipment, Number(hardest.kg));
  const atWeight = completed.filter(set => Number(set.kg) === Number(hardest.kg));
  const reps = Math.min(...atWeight.map(set => Number(set.reps)));
  if (reps <= 0) return null;
  const effort = previous.session.effort?.[previous.index];
  if (!effort) return null;

  if (effort === 'hard') {
    return { title: 'Збережи навантаження', kg, reps: Math.min(reps, minimum),
      reason: `Минулого разу «${name}» було важко. Повтори нижню межу навантаження.` };
  }
  if (reps < maximum) {
    const step = repsUnit(exercise) === 'с' ? 5 : 1;
    return { title: repsUnit(exercise) === 'повт.' ? 'Додай повторення' : 'Додай трохи часу',
      kg, reps: Math.min(reps + step, maximum), reason: 'Записаний результат нижчий за верхню межу програми.' };
  }
  const achievedAll = previous.sets.every(set => set.done && Number(set.reps) >= maximum && Number(set.kg) === Number(hardest.kg));
  const next = weighted(exercise) && adjacentLoad(equipment, Number(hardest.kg), 1);
  if (effort === 'easy' && achievedAll && next) {
    return { title: 'Спробуй наступну доступну вагу', kg: next, reps: minimum,
      reason: 'Усі заплановані підходи виконано на верхній межі, і ти оцінив вправу як легку.' };
  }
  return { title: 'Повтори результат', kg, reps: maximum,
    reason: next ? 'Закріпи результат на поточному навантаженні.' : 'Закріпи результат із доступним навантаженням.' };
}
