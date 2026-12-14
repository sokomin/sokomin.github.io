'use strict';
const stages = potentialData.levels.flatMap((levels, i) =>
  levels.map((index, j) => {
    const [rate, order, chaos] = potentialData.costs[index];
    return {no:i+1, name:potentialData.names[i], lv:j+1, rate, order, chaos};
  })
);

function trial([stage, order, chaos], random = Math.random) {
  let attempts = 0;
  while (stage < stages.length) {
    const next = stages[stage];
    if (order < next.order || chaos < next.chaos) break;
    order -= next.order;
    chaos -= next.chaos;
    attempts++;
    if (random() < next.rate / 100) stage++;
  }
  return {stage, order, chaos, attempts};
}

// Each frontier contains the balances just after reaching one stage.
// Aggregate all failures before the next success as a geometric series.
function distribution([start, order, chaos]) {
  const result = new Float64Array(stages.length + 1);
  const base = 1000001;
  let frontier = new Map([[order * base + chaos, 1]]);
  let work = 0;
  for (let k = start; frontier.size; k++) {
    const next = stages[k];
    const advanced = new Map();
    for (let [key, mass] of frontier) {
      let a = Math.floor(key / base), b = key % base;
      while (next && a >= next.order && b >= next.chaos && mass > 0) {
        if (++work > 30000) return null;
        a -= next.order;
        b -= next.chaos;
        const balance = a * base + b;
        const success = mass * (next.rate / 100);
        advanced.set(balance, (advanced.get(balance) || 0) + success);
        mass -= success;
      }
      result[k] += mass;
    }
    frontier = advanced;
  }
  return result;
}

async function expectation(input, cancelled) {
  const probabilities = distribution(input);
  if (probabilities) return {mean:probabilities.reduce((sum,p,k) => sum + p*k, 0)};
  // Reproducible estimate independent of the single random trial.
  let seed = 123456789;
  function random() {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  }
  const count = 50000;
  let sum = 0, squares = 0, until = performance.now() + 10;
  for (let i = 0; i < count; i++) {
    const {stage} = trial(input, random);
    sum += stage;
    squares += stage * stage;
    if (performance.now() >= until) {
      await new Promise(resolve => setTimeout(resolve, 0));
      if (cancelled()) return;
      until = performance.now() + 10;
    }
  }
  const mean = sum / count;
  return {mean, count, error:Math.sqrt(Math.max(0, squares/count - mean*mean)/(count-1))};
}
