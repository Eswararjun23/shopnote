'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { server } = require('../server');
const core = require('../public/core');

test('server shows the app main screen with no keys', async () => {
  await new Promise((r) => server.listen(0, r));
  const base = 'http://localhost:' + server.address().port;
  assert.match(await (await fetch(base + '/')).text(), /ShopNote/);
  assert.strictEqual((await fetch(base + '/core.js')).status, 200);
  assert.strictEqual((await fetch(base + '/../server.js')).status, 404);
  server.close();
});

test('credit, payment, balances and queries', () => {
  const db = { transactions: [] };
  const say = (t, l = 'en') => core.handle(db, t, l);
  assert.match(say('Ramesh bought groceries worth 500 rupees on credit').reply, /Balance due: ₹500/);
  assert.match(say('Ramesh paid 200 rupees').reply, /Remaining balance: ₹300/);
  say('Suresh took rice 350 on credit'); say('sold milk 120 cash'); say('I spent 80 on electricity');
  assert.match(say('Who has pending payments?').reply, /Suresh ₹350, Ramesh ₹300/);
  assert.match(say("What are today's total sales?").reply, /₹970/);
  assert.match(say('How much did I spend today?').reply, /₹80/);
  assert.match(say('How much does Ramesh owe?').reply, /Ramesh owes ₹300/);
  assert.match(say('ఎవరికి బాకీ ఉంది', 'te').reply, /బాకీలు/);
  assert.strictEqual(say('blah blah').ok, false);
  core.undo(db, db.transactions[1].id);
  assert.match(say('How much does Ramesh owe?').reply, /₹500/);
});

test('manual entry works without voice', () => {
  const db = { transactions: [] };
  assert.match(core.addEntry(db, 'credit_sale', 'Ramesh', 223, 'en').reply, /Balance due: ₹223/);
  assert.match(core.addEntry(db, 'payment', 'Ramesh', 23, 'te').reply, /₹200/);
  assert.match(core.addEntry(db, 'expense', null, 50, 'hi').reply, /₹50/);
});
