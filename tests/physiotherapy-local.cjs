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
    const named = [...source.matchAll(/^export (?:const|function|async function) (\w+)/gm)].map(m => m[1]);
    output = require('node:module').stripTypeScriptTypes(source, { mode: 'transform' })
      .replace(/^import \{([^}]+)\} from ['"]([^'"]+)['"];?$/gm, 'const {$1} = require("$2");')
      .replace(/^export (const|function|async function) (\w+)/gm, '$1 $2')
      .replace(/^export default async function handler/m, 'async function handler');
    output += '\nObject.assign(exports, {' + named.join(',') + '});';
    if (/export default async function handler/.test(source)) output += '\nexports.default = handler;';

  }
  const context = { exports: {}, Buffer, TextEncoder, Intl, Date, require: id => {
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
  const nodeCrypto = require('node:crypto');
  const proofApi = loadTS('api/lib/physio-proof.ts', { 'node:crypto': nodeCrypto });
  const secret = 'test-only-secret-'.repeat(4);
  const now = new Date('2026-12-21T21:30:12.345Z');
  const day = '2026-12-21';
  const hash = 'a'.repeat(64);
  const receipt = proofApi.issuePhotoProof(hash, day, 'attended', secret, now);
  assert.equal(receipt.capturedAt, now.toISOString());
  assert.equal(proofApi.proofDate(new Date('2026-12-22T01:00:00Z')), day);
  assert.equal(proofApi.verifyPhotoProof(receipt, hash, day, 'attended', secret), true);
  assert.equal(proofApi.verifyPhotoProof({ ...receipt, capturedAt: '2026-12-21T18:00:00.000Z' }, hash, day, 'attended', secret), false);
  assert.equal(proofApi.verifyPhotoProof(receipt, 'b'.repeat(64), day, 'attended', secret), false);
  assert.equal(proofApi.verifyPhotoProof(receipt, hash, day, 'missed', secret), false);
  assert.equal(proofApi.verifyPhotoProof(receipt, hash, '2026-12-20', 'attended', secret), false);
  assert.throws(() => proofApi.issuePhotoProof(hash, '2026-12-20', 'missed', secret, now), /dia atual/);
  const handler = loadTS('api/physio-proof.ts', {
    './lib/security.js': { sameOrigin: req => req.sameOrigin, session: req => req.session },
    './lib/physio-proof.js': proofApi,
  }, { process: { env: { AUTH_SECRET: secret } } }).default;
  async function callApi(body, access = true) {
    let code, json;
    const res = { setHeader() {}, status(n) { code = n; return this; }, json(x) { json = x; return x; } };
    await handler({ method: 'POST', sameOrigin: access, session: access, body }, res);
    return { code, json };
  }
  const serverDay = proofApi.proofDate(new Date());
  const issued = await callApi({ action: 'issue', date: serverDay, status: 'missed', photoHash: hash, capturedAt: '2000-01-01T00:00:00.000Z' });
  assert.equal(issued.code, 200);
  assert.ok(Math.abs(Date.now() - Date.parse(issued.json.proof.capturedAt)) < 5000);
  assert.equal((await callApi({ action: 'issue', date: '2000-01-01', photoHash: hash, status: 'missed' })).code, 400);
  assert.equal((await callApi({ action: 'issue', date: serverDay, photoHash: hash, status: 'missed' }, false)).code, 401);
  assert.equal((await callApi({ action: 'verify', date: serverDay, photoHash: hash, status: 'missed', proof: issued.json.proof })).json.valid, true);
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
  }, { crypto: nodeCrypto.webcrypto, fetch: async (_url, options) => {
      const result = await callApi(JSON.parse(options.body));
      return { ok: result.code === 200, json: async () => result.json };
    }, navigator: { geolocation: { getCurrentPosition(success) {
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
  const jpeg = 'data:image/jpeg;base64,dGVzdA==';
  const cert = await module.certifyPhysioPhoto(jpeg, serverDay, 'attended');
  assert.equal(await module.verifyPhysioPhoto(jpeg, serverDay, 'attended', cert), true);
  assert.equal(await module.verifyPhysioPhoto(jpeg + 'A', serverDay, 'attended', cert), false);
  const closed = { [serverDay]: { status: 'attended', photo: jpeg, proof: cert, note: '', recordedAt: cert.capturedAt } };
  await module.savePhysioRecords({}, closed);
  await assert.rejects(module.savePhysioRecords(closed, {}), /fechado/);
  await assert.rejects(module.savePhysioRecords(closed, { [serverDay]: { ...closed[serverDay], recordedAt: '2000-01-01' } }), /fechado/);
  assert.equal((await module.loadPhysioRecords())[serverDay].proof.signature, cert.signature);
  console.log('Fisioterapia: lembretes, armazenamento, certificação, bloqueio e detecção de adulteração OK');
})().catch(error => { console.error(error); process.exitCode = 1; });
