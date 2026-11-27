(function () {
'use strict';
// Ledger logic: records transactions, keeps balances, answers questions. Runs in the browser (and in Node for tests).
const parser = typeof module !== 'undefined' ? require('./parser') : window.ShopParser;
const r = (n) => '₹' + Number(n).toLocaleString('en-IN');
const REPLIES = {
  en: {
    credit_sale: (n, a, b) => `Noted: ${n} took goods worth ${r(a)} on credit. Balance due: ${r(b)}.`,
    payment: (n, a, b) => `Noted: ${n} paid ${r(a)}. Remaining balance: ${r(b)}.`,
    cash_sale: (n, a) => `Cash sale of ${r(a)} recorded${n ? ` for ${n}` : ''}.`,
    expense: (a, note) => `Expense of ${r(a)} recorded${note ? ` (${note})` : ''}.`,
    query_sales: (a, c) => `Today's total sales: ${r(a)} (${c} sales).`,
    query_expenses: (a) => `Today's total expenses: ${r(a)}.`,
    query_pending: (list, t) => `Pending: ${list}. Total: ${r(t)}.`,
    none_pending: () => 'Nobody has a pending balance.',
    query_balance: (n, b) => `${n} owes ${r(b)}.`,
    unknown: () => 'Sorry, I did not understand. Try: "Ramesh bought groceries worth 500 rupees on credit".',
  },
  hi: {
    credit_sale: (n, a, b) => `${n} ने ${r(a)} का सामान उधार लिया। कुल बकाया: ${r(b)}।`,
    payment: (n, a, b) => `${n} ने ${r(a)} चुकाए। बाकी बकाया: ${r(b)}।`,
    cash_sale: (n, a) => `${r(a)} की नकद बिक्री दर्ज की${n ? ` (${n})` : ''}।`,
    expense: (a, note) => `${r(a)} का खर्च दर्ज किया${note ? ` (${note})` : ''}।`,
    query_sales: (a, c) => `आज की कुल बिक्री: ${r(a)} (${c} बिक्री)।`,
    query_expenses: (a) => `आज का कुल खर्च: ${r(a)}।`,
    query_pending: (list, t) => `बकाया: ${list}। कुल: ${r(t)}।`,
    none_pending: () => 'किसी का बकाया नहीं है।',
    query_balance: (n, b) => `${n} का बकाया ${r(b)} है।`,
    unknown: () => 'मैं समझ नहीं पाया। दोबारा बोलें, जैसे "रमेश ने 500 रुपये का सामान उधार लिया"।',
  },
  te: {
    credit_sale: (n, a, b) => `${n} ${r(a)} విలువైన సరుకులు అప్పుగా తీసుకున్నారు. మొత్తం బాకీ: ${r(b)}.`,
    payment: (n, a, b) => `${n} ${r(a)} చెల్లించారు. మిగిలిన బాకీ: ${r(b)}.`,
    cash_sale: (n, a) => `${r(a)} నగదు అమ్మకం నమోదు చేశాను${n ? ` (${n})` : ''}.`,
    expense: (a, note) => `${r(a)} ఖర్చు నమోదు చేశాను${note ? ` (${note})` : ''}.`,
    query_sales: (a, c) => `ఈరోజు మొత్తం అమ్మకాలు: ${r(a)} (${c} అమ్మకాలు).`,
    query_expenses: (a) => `ఈరోజు మొత్తం ఖర్చు: ${r(a)}.`,
    query_pending: (list, t) => `బాకీలు: ${list}. మొత్తం: ${r(t)}.`,
    none_pending: () => 'ఎవరికీ బాకీ లేదు.',
    query_balance: (n, b) => `${n} బాకీ ${r(b)}.`,
    unknown: () => 'నాకు అర్థం కాలేదు. మళ్లీ చెప్పండి, ఉదాహరణకు "రమేష్ 500 రూపాయల సరుకులు అప్పుగా తీసుకున్నాడు".',
  },
};


const dayKey = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const sum = (list) => list.reduce((s, t) => s + t.amount, 0);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function summarize(db) {
  const bal = {};
  for (const t of db.transactions) {
    if (t.type === 'credit_sale') bal[t.customer] = (bal[t.customer] || 0) + t.amount;
    if (t.type === 'payment') bal[t.customer] = (bal[t.customer] || 0) - t.amount;
  }
  const balances = Object.entries(bal).map(([name, balance]) => ({ name, balance }));
  const pending = balances.filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance);
  const today = db.transactions.filter((t) => t.day === dayKey());
  const sales = today.filter((t) => t.type === 'credit_sale' || t.type === 'cash_sale');
  return {
    customers: balances.map((c) => c.name), balances, pending,
    totalPending: pending.reduce((s, c) => s + c.balance, 0),
    today: {
      sales: sum(sales), salesCount: sales.length,
      creditGiven: sum(today.filter((t) => t.type === 'credit_sale')),
      collected: sum(today.filter((t) => t.type === 'payment' || t.type === 'cash_sale')),
      expenses: sum(today.filter((t) => t.type === 'expense')),
    },
    transactions: db.transactions.slice(-30).reverse(),
  };
}

/** handle(db, text, lang) -> { ok, intent, reply }. Adds to db.transactions when the sentence is an entry. */
function handle(db, text, langIn) {
  const code = String(langIn || 'en').slice(0, 2);
  const R = REPLIES[code] || REPLIES.en;
  const p = parser.parse(text, summarize(db).customers);
  const balanceOf = (n) => (summarize(db).balances.find((c) => c.name === n) || { balance: 0 }).balance;
  const add = (type, customer) => db.transactions.push({ id: newId(), ts: new Date().toISOString(), day: dayKey(), type, customer, amount: p.amount, note: p.note || '', text });
  // replyEn is a fallback for devices that have no Telugu/Hindi voice
  const done = (key, ...a) => ({ ok: true, intent: p.intent, reply: R[key](...a), replyEn: REPLIES.en[key](...a) });

  switch (p.intent) {
    case 'credit_sale':
    case 'payment':
      add(p.intent, p.customer);
      return done(p.intent, p.customer, p.amount, balanceOf(p.customer));
    case 'cash_sale':
      add('cash_sale', p.customer || null);
      return done('cash_sale', p.customer, p.amount);
    case 'expense':
      add('expense', null);
      return done('expense', p.amount, p.note);
    case 'query_sales': { const t = summarize(db).today; return done('query_sales', t.sales, t.salesCount); }
    case 'query_expenses': return done('query_expenses', summarize(db).today.expenses);
    case 'query_pending': {
      const s = summarize(db);
      const list = s.pending.map((c) => `${c.name} ₹${c.balance.toLocaleString('en-IN')}`).join(', ');
      return s.pending.length ? done('query_pending', list, s.totalPending) : done('none_pending');
    }
    case 'query_balance': return done('query_balance', p.customer, balanceOf(p.customer));
    default: return { ok: false, intent: 'unknown', reply: R.unknown(), replyEn: REPLIES.en.unknown() };
  }
}

/** The recogniser gives several guesses; choose the one that makes the most sense for this shop. */
function pick(db, alts) {
  const cust = summarize(db).customers;
  let best = alts[0], bestScore = -1;
  alts.forEach((t, i) => {
    const p = parser.parse(t, cust);
    const s = (p.intent !== 'unknown' ? 10 : 0) + (p.customer && cust.includes(p.customer) ? 3 : 0) + (p.amount ? 2 : 0) - i * 0.1;
    if (s > bestScore) { bestScore = s; best = t; }
  });
  return best;
}

/** Manual entry (no voice): type = credit_sale | payment | cash_sale | expense */
function addEntry(db, type, customer, amount, langIn) {
  const R = REPLIES[String(langIn || 'en').slice(0, 2)] || REPLIES.en;
  db.transactions.push({ id: newId(), ts: new Date().toISOString(), day: dayKey(), type, customer: type === 'expense' ? null : customer || null, amount, note: '', text: '(manual)' });
  const bal = (summarize(db).balances.find((b) => b.name === customer) || { balance: 0 }).balance;
  const args = type === 'credit_sale' || type === 'payment' ? [customer, amount, bal] : type === 'cash_sale' ? [customer, amount] : [amount, ''];
  return { ok: true, intent: type, reply: R[type](...args), replyEn: REPLIES.en[type](...args) };
}

const undo = (db, id) => { db.transactions = db.transactions.filter((t) => t.id !== id); };
function seedDemo(db) {
  const mk = (type, customer, amount, note) => ({ id: newId(), ts: new Date().toISOString(), day: dayKey(), type, customer, amount, note, text: '(demo)' });
  db.transactions.push(mk('credit_sale', 'Ramesh', 500, 'groceries'), mk('payment', 'Ramesh', 200, ''), mk('credit_sale', 'Suresh', 350, 'rice'), mk('cash_sale', null, 120, 'milk'), mk('expense', null, 80, 'electricity'));
}

const api = { handle, pick, addEntry, summarize, undo, seedDemo, REPLIES };
if (typeof module !== 'undefined') module.exports = api; else window.ShopCore = api;
})();
