import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(resolve(root, 'index.html'), 'utf8');

function extractFunction(name) {
  const start = html.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `Missing function: ${name}`);
  const end = html.indexOf('\n}', start);
  if (end !== -1) return html.slice(start, end + 2);
  const nextFunction = html.indexOf('\nfunction ', start + 1);
  assert.notEqual(nextFunction, -1, `Could not find end of one-line function: ${name}`);
  return html.slice(start, nextFunction).trim();
}

function buildFunction(name, parameters = [], values = []) {
  return new Function(...parameters, `${extractFunction(name)}; return ${name};`)(...values);
}

test('the complete browser module remains syntactically valid', () => {
  const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(script, 'module script not found');
  const withoutImports = script.replace(/^import .*?;\s*$/gm, '');
  assert.doesNotThrow(() => new Function(withoutImports));
});

test('market targets respect storage capacity and scarcity changes the index', () => {
  const market = buildFunction('resourceMarketState', ['residents'], [[]]);
  const empty = { pop: 200, structureCount: 4, food: 0, wood: 0, stone: 0 };
  const full = { pop: 10, structureCount: 4, food: 100, wood: 120, stone: 120 };

  assert.equal(market(empty, 'food').target, 100);
  assert.equal(market(empty, 'wood').target, 120);
  assert.equal(market(empty, 'stone').target, 120);
  assert.equal(market(empty, 'wood').price, 2.5);
  assert.equal(market(full, 'wood').price, 0.5);
});

test('wood reserve protects self-deficient settlements while allowing forest regions to export', () => {
  const weak = { pop: 10, structureCount: 4, wood: 18, woodPotential: 0.35, stonePotential: 1.1 };
  const strong = { pop: 10, structureCount: 4, wood: 30, woodPotential: 1, stonePotential: 0.3 };
  const residents = [
    { community: weak, job: '채집가' },
    ...Array.from({ length: 9 }, () => ({ community: weak, job: '농부' })),
    { community: strong, job: '채집가' },
    { community: strong, job: '채집가' },
    ...Array.from({ length: 8 }, () => ({ community: strong, job: '농부' }))
  ];
  const market = buildFunction('resourceMarketState', ['residents'], [residents]);
  assert.equal(market(weak, 'wood').surplus, 0);
  assert.ok(market(strong, 'wood').surplus > 0);
});

test('trade requires both settlements and respects the shared trade level', () => {
  const tradeLevel = buildFunction('tradeLevel');
  assert.equal(tradeLevel({ a: { trade: 1 }, b: { trade: 0 } }), 0);
  assert.equal(tradeLevel({ a: { trade: 2 }, b: { trade: 1 } }), 1);
  assert.equal(tradeLevel({ a: { trade: 3 }, b: { trade: 2 } }), 2);
});

test('cargo leaves the source, reserves destination capacity, then arrives', () => {
  const tradeLevel = buildFunction('tradeLevel');
  const market = buildFunction('resourceMarketState', ['residents'], [[]]);
  const load = buildFunction('loadTradeShipment', ['tradeLevel', 'resourceMarketState'], [tradeLevel, market]);
  const deliver = buildFunction('deliverTradeShipment');
  const source = {
    trade: 1, pop: 10, structureCount: 4, food: 100, wood: 60, stone: 80,
    tradeExported: 0, tradeIncoming: { food: 0, wood: 0, stone: 0 }
  };
  const destination = {
    trade: 1, pop: 10, structureCount: 4, food: 40, wood: 0, stone: 0,
    tradeImported: 0, tradeIncoming: { food: 0, wood: 0, stone: 0 }
  };
  const trader = {
    direction: 1, cargo: null,
    mesh: { userData: { pack: { visible: false, material: { color: { setHex() {} } } } } }
  };

  assert.equal(load({ a: source, b: destination }, trader), true);
  assert.equal(trader.cargo.resource, 'wood');
  assert.equal(source.wood, 57.5);
  assert.equal(destination.wood, 0);
  assert.equal(destination.tradeIncoming.wood, 2.5);

  assert.equal(deliver(trader), 2.5);
  assert.equal(destination.wood, 2.5);
  assert.equal(destination.tradeIncoming.wood, 0);
  assert.equal(source.tradeByResource.wood.out, 2.5);
  assert.equal(destination.tradeByResource.wood.in, 2.5);
});

test('a full destination warehouse does not accept a new shipment', () => {
  const tradeLevel = buildFunction('tradeLevel');
  const market = buildFunction('resourceMarketState', ['residents'], [[]]);
  const load = buildFunction('loadTradeShipment', ['tradeLevel', 'resourceMarketState'], [tradeLevel, market]);
  const full = {
    trade: 1, pop: 200, structureCount: 4, food: 100, wood: 120, stone: 120,
    tradeIncoming: { food: 0, wood: 0, stone: 0 }
  };
  const source = {
    trade: 1, pop: 200, structureCount: 4, food: 100, wood: 120, stone: 120,
    tradeIncoming: { food: 0, wood: 0, stone: 0 }
  };
  const trader = {
    direction: 1, cargo: null,
    mesh: { userData: { pack: { visible: false, material: { color: { setHex() {} } } } } }
  };

  assert.equal(load({ a: source, b: full }, trader), false);
  assert.equal(trader.cargo, null);
  assert.equal(source.wood, 120);
});

test('incoming reservations protect food, wood, and stone storage from local production', () => {
  const c = {
    food: 99, fieldFood: 20, health: 75, agri: 0,
    wood: 119, stone: 119, woodPotential: 1, stonePotential: 1,
    tradeIncoming: { food: 1, wood: 1, stone: 1 },
    produced: 0, transported: 0, consumed: 0,
    woodProduced: 0, stoneProduced: 0, woodConsumed: 0
  };
  const residents = [
    { community: c, job: '운반꾼' },
    { community: c, job: '채집가' }
  ];
  const run = buildFunction(
    'updateEconomy',
    ['communities', 'residents', 'season', 'SEASON_LENGTH'],
    [[c], residents, 0, 8]
  );

  run(0.25);
  assert.equal(c.transported, 0);
  assert.equal(c.woodProduced, 0);
  assert.equal(c.stoneProduced, 0);
  assert.ok(c.food <= 100 && c.wood <= 120 && c.stone <= 120);
  assert.equal(c.fieldFood, 20);
});

test('workforce balancing fills farmer, carrier, and gatherer targets without no-op assignments', () => {
  const community = { id: 0 };
  const jobs = ['농부', '목수', '채집가', '운반꾼', '농부', '공예가', '농부'];
  const residents = Array.from({ length: 12 }, (_, i) => ({
    community, job: jobs[i % jobs.length]
  }));
  const setResidentJob = (resident, job) => { resident.job = job; };
  const rebalance = buildFunction(
    'rebalanceWorkforce',
    ['residents', 'setResidentJob'],
    [residents, setResidentJob]
  );

  const result = rebalance(community);
  const count = job => residents.filter(r => r.job === job).length;
  assert.ok(count('농부') >= 7);
  assert.ok(count('운반꾼') >= 2);
  assert.ok(count('채집가') >= 2);
  assert.equal(result.gatherers, count('채집가'));
});

test('population growth stops at housing capacity and resumes when capacity exists', () => {
  const completeYear = extractFunction('completeYear');
  function run(homeCount) {
    const c = {
      name: '테스트 정착지', pop: 12, food: 70, health: 75,
      tech: 10, culture: 10, prosperity: 30, civic: 0, trade: 0,
      facilities: { home: homeCount, farm: 1, granary: 0, market: 0, civic: 0 },
      history: [], exchange: 0
    };
    const residents = Array.from({ length: 12 }, () => ({ community: c }));
    const addResident = community => residents.push({ community });
    const runYear = new Function(
      'communities', 'residents', 'year', 'addResident',
      'rebalanceWorkforce', 'updateFacilities', 'applyCulturalExchange', 'notify',
      `${completeYear}; return completeYear;`
    )([c], residents, 3, addResident, () => {}, () => [], () => {}, () => {});
    runYear();
    return residents.length;
  }

  assert.equal(run(3), 12);
  assert.equal(run(4), 13);
});

test('manual one-year advance moves economy, seasons, and trade together', () => {
  let economyCalls = 0;
  let tradeSeconds = 0;
  let seasonCalls = 0;
  const advanceYear = buildFunction(
    'advanceYear',
    ['updateEconomy', 'updateTradeRoutes', 'advanceSeason', 'SEASON_LENGTH', 'seasonClock', 'simulationAccumulator'],
    [() => economyCalls++, seconds => { tradeSeconds += seconds; }, () => seasonCalls++, 8, 0, 0]
  );

  advanceYear();
  assert.equal(economyCalls, 4);
  assert.equal(seasonCalls, 4);
  assert.equal(tradeSeconds, 32);
});

test('regional specialty follows each settlement\'s resource potential', () => {
  const specialty = buildFunction('resourceSpecialty');
  assert.equal(specialty({ woodPotential: 1, stonePotential: 0.3 }), '목재 중심');
  assert.equal(specialty({ woodPotential: 0.55, stonePotential: 0.45 }), '균형형 생산');
  assert.equal(specialty({ woodPotential: 0.35, stonePotential: 1.1 }), '석재 중심');
});

test('workforce balancing protects minimum gatherers when other flexible jobs run out', () => {
  const community = { id: 0 };
  const jobs = [
    ...Array(8).fill('농부'),
    ...Array(2).fill('운반꾼'),
    ...Array(2).fill('채집가'),
    ...Array(3).fill('기타')
  ];
  const residents = jobs.map(job => ({ community, job }));
  const setResidentJob = (resident, job) => { resident.job = job; };
  const rebalance = buildFunction(
    'rebalanceWorkforce',
    ['residents', 'setResidentJob'],
    [residents, setResidentJob]
  );

  const result = rebalance(community);
  const count = job => residents.filter(r => r.job === job).length;
  assert.equal(result.gatherers, 2);
  assert.equal(count('채집가'), 2);
  assert.equal(count('농부'), 8);
});

test('wood-oriented regions receive a modest local gathering advantage', () => {
  const c = {
    food: 50, fieldFood: 0, health: 75, agri: 0,
    wood: 0, stone: 0, woodPotential: 1, stonePotential: 0.3,
    tradeIncoming: { food: 0, wood: 0, stone: 0 },
    produced: 0, transported: 0, consumed: 0,
    woodProduced: 0, stoneProduced: 0, woodConsumed: 0
  };
  const residents = [{ community: c, job: '채집가' }];
  const run = buildFunction(
    'updateEconomy',
    ['communities', 'residents', 'season', 'SEASON_LENGTH'],
    [[c], residents, 0, 8]
  );
  run(8);
  assert.equal(c.woodProduced, 1.125);
  assert.equal(c.woodConsumed, 0.0625);
});
