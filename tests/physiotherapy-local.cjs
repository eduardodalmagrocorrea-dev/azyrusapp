const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

function loadTS(path, imports = {}, globals = {}) {
  const source = fs.readFileSync(path, 'utf8');
  let output;
  try {
    const ts = require('typescript');
    output = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    // Also run on Node 24 in an isolated environment without dependencies.
    output = require('node:module').stripTypeScriptTypes(source, { mode: 'transform' })
      .replace(/^import \{([^}]+)\} from ['"]([^'"]+)['"];?$/gm, 'const {$1} = require("$2");')
      .replace(/^export (const|function|async function) (\w+)/gm, '$1 $2');
    output += '\nObject.assign(exports, typeof statusLabels !== "undefined" ? { statusLabels, loadPhysioRecords, savePhysioRecords, capturePhysioLocation } : { physiotherapyReminder, parseReminderSchedule, PHYSIOTHERAPY_REMINDER_ID, PHYSIOTHERAPY_TIMEZONE });';
  }
  const context = { exports: {}, require: id => {
    if (!(id in imports)) throw new Error('Unexpected import: ' + id);
    return imports[id];
  }, ...globals };
  vm.runInNewContext(output, context);
  return context.exports;
}

(async () => {
  const reminders = loadTS('api/lib/reminder-schedule.ts');
  const physio = reminders.physiotherapyReminder();
  assert.equal(physio.habitId, reminders.PHYSIOTHERAPY_REMINDER_ID);
  assert.equal(physio.time, '18:30');
  assert.equal(reminders.PHYSIOTHERAPY_TIMEZONE, 'America/Sao_Paulo');
  assert.equal(JSON.stringify(physio.days), '[0,1,2,3,4,5,6]');
  const existing = { habitId: 'habit-1', habitName: 'Ler', time: '07:00', days: [1, 2, 4] };
  const alternate = { ...existing, time: '08:00', days: [3], scheduleDay: 3 };
  const parsed = reminders.parseReminderSchedule([existing, alternate, physio]);
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].time, '07:00');
  assert.equal(parsed[1].id, 'habit-1::weekday:3');
  assert.equal(parsed[2].id, physio.habitId);
  assert.throws(() => reminders.parseReminderSchedule([physio, physio]), /duplicado/);
  let stored;
  const module = loadTS('src/physiotherapy.ts', {
    './db': {
      dbGet: async key => { assert.equal(key, 'physiotherapy-records-v1'); return stored; },
      dbCommitBatch: async ([change]) => {
        assert.equal(change.key, 'physiotherapy-records-v1');
        if (JSON.stringify(stored) !== JSON.stringify(change.before)) throw new Error('Os dados mudaram');
        stored = change.after;
      },
    },
    './exercisePhoto': { compressExercisePhoto: async () => 'data:image/jpeg;base64,dGVzdA==' },
  }, { navigator: { geolocation: { getCurrentPosition(success) {
    success({ coords: { latitude: -27, longitude: -52, accuracy: 11 }, timestamp: 0 });
  } } } });
  const date = '2026-12-21';
  const first = { [date]: { status: 'attended', photo: 'data:image/jpeg;base64,dGVzdA==', note: 'Teste', recordedAt: '2026-12-21T20:00:00Z' } };
  assert.equal(await module.loadPhysioRecords(), undefined);
  await module.savePhysioRecords(undefined, first);
  assert.equal((await module.loadPhysioRecords())[date].photo, first[date].photo);
  const location = await module.capturePhysioLocation();
  assert.equal(location.accuracy, 11);
  assert.equal(location.latitude, -27);
  await assert.rejects(module.savePhysioRecords(undefined, {}), /mudaram/);
  assert.equal((await module.loadPhysioRecords())[date].status, 'attended');
  await module.savePhysioRecords(first, {});
  assert.equal(Object.keys(await module.loadPhysioRecords()).length, 0);
  console.log('Fisioterapia: lembretes, GPS simulado, foto, exclusão e proteção contra sobrescrita OK');
})().catch(error => { console.error(error); process.exitCode = 1; });
