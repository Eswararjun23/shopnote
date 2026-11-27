(function () {
'use strict';
// Rule-based multilingual (English / Hindi / Telugu) parser. Works offline, needs no API key.

const KW = {
  query: ['how', 'what', 'who', 'whom', 'which', 'total', 'show', 'list', 'tell', 'kitna', 'kitne', 'kaun', 'kya',
    'कितन', 'किस', 'कौन', 'क्या', 'बताओ', 'दिखाओ', 'ఎంత', 'ఎవరు', 'ఎవరి', 'ఏమిటి', 'చెప్పు', 'చూపించు', 'మొత్తం'],
  sales: ['sales', 'sale', 'sold', 'sell', 'bikri', 'bikree', 'बिक्री', 'बिकी', 'అమ్మకాలు', 'అమ్మకం', 'అమ్మిన'],
  expense: ['spend', 'spent', 'expense', 'expenses', 'kharcha', 'kharch', 'खर्च', 'खर्चा', 'ఖర్చు', 'rent', 'electricity', 'salary'],
  pending: ['pending', 'owe', 'owes', 'owed', 'due', 'dues', 'outstanding', 'balance', 'baki', 'baaki', 'bakaya',
    'बाकी', 'बकाया', 'उधार', 'బాకీ', 'బకాయి', 'అప్పు'],
  payment: ['paid', 'pay', 'pays', 'payment', 'received', 'receive', 'returned', 'repaid', 'deposited', 'diye', 'diya',
    'दिए', 'दिये', 'दिया', 'जमा', 'चुकाए', 'चुकाया', 'చెల్లించ', 'ఇచ్చ', 'కట్టా', 'కట్టారు', 'చెల్లింపు'],
  credit: ['credit', 'udhar', 'udhaar', 'उधार', 'उधारी', 'అప్పు', 'బాకీ', 'baki', 'बाकी'],
  buy: ['bought', 'buy', 'buys', 'took', 'take', 'purchased', 'purchase', 'liya', 'liye', 'लिया', 'लिए', 'खरीदा',
    'खरीदे', 'తీసుకు', 'కొన్న', 'కొనుక్క'],
  cash: ['cash', 'nagad', 'नकद', 'నగదు', 'క్యాష్'],
};
// Extra spoken forms: English words written in Telugu/Hindi script, local words for "credit"
KW.credit.push('క్రెడిట్', 'ఉద్దెర', 'क्रेडिट');
KW.payment.push('పెయిడ్', 'पेड');
KW.cash.push('कैश');
KW.pending.push('పెండింగ్', 'पेंडिंग');
KW.sales.push('సేల్స్', 'సేల్', 'सेल');
KW.expense.push('एक्सपेंस', 'ఎక్స్పెన్స్');
KW.query.push('టోటల్', 'टोटल');
const VERBS = [...KW.buy, ...KW.payment, ...KW.credit];
const ALLKW = Object.values(KW).flat();
const CURRENCY = new Set(['rs', 'rupees', 'rupee', 'rupaye', 'rupaiye', 'rupay', 'inr', 'रुपये', 'रुपए', 'रुपया', 'రూపాయలు', 'రూపాయల', 'రూపాయి', 'రూ']);
const MULT = { thousand: 1000, k: 1000, hazar: 1000, hazaar: 1000, हज़ार: 1000, हजार: 1000, వేలు: 1000, hundred: 100, sau: 100, सौ: 100, lakh: 100000, lakhs: 100000, लाख: 100000, లక్షలు: 100000 };
const STOP = new Set([...CURRENCY, 'worth', 'of', 'for', 'on', 'in', 'to', 'from', 'the', 'a', 'an', 'and', 'with', 'by', 'at',
  'his', 'her', 'their', 'i', 'my', 'me', 'we', 'he', 'she', 'today', 'aaj', 'आज', 'ఈరోజు', 'నేడు', 'mr', 'mrs', 'ji', 'bhai', 'sir',
  'garu', 'గారు', 'ne', 'ने', 'ko', 'को', 'se', 'से', 'ka', 'ki', 'ke', 'का', 'की', 'के', 'కి', 'కు', 'నుండి', 'నుంచి', 'is', 'was',
  'has', 'have', 'had', 'did', 'does', 'do', 'are', 'that', 'this', 'it', 'amount', 'money', 'paise', 'पैसे', 'hai', 'है', 'tha', 'था',
  'ఉంది', 'నేను', 'ఈ', 'లో', 'కోసం', 'అతను']);
const FROM_MARKERS = ['from', 'to', 'se', 'से', 'నుండి', 'నుంచి'];

const isIndic = (s) => /[^\u0000-\u024F]/.test(s);
const matches = (t, k) => (isIndic(k) ? t.startsWith(k) : t === k);
const has = (tokens, list) => list.some((k) => tokens.some((t) => matches(t, k)));

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/₹/g, ' rs ')
    .replace(/(\d),(\d{3})/g, '$1$2')
    .replace(/\p{Nd}/gu, (ch) => {
      const cp = ch.codePointAt(0);
      if (cp >= 0x966 && cp <= 0x96f) return String(cp - 0x966); // Devanagari digits
      if (cp >= 0xc66 && cp <= 0xc6f) return String(cp - 0xc66); // Telugu digits
      return ch;
    });
}

// ---- spoken numbers: "two hundred twenty three", "दो सौ तेईस", "రెండు వందల ఇరవై మూడు" -> 223 ----
const NUMW = new Map(), HUND = new Set(['hundred', 'सौ', 'వంద', 'వందల', 'వందలు', 'నూరు']);
const BIG = new Map([['thousand', 1000], ['हज़ार', 1000], ['हजार', 1000], ['వేయి', 1000], ['వెయ్యి', 1000], ['వేల', 1000], ['వేలు', 1000], ['lakh', 1e5], ['lakhs', 1e5], ['लाख', 1e5], ['లక్ష', 1e5], ['లక్షల', 1e5], ['లక్షలు', 1e5]]);
const addNums = (words, start = 0) => words.split(' ').forEach((w, i) => NUMW.set(w, start + i));
addNums('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen');
[['twenty', 20], ['thirty', 30], ['forty', 40], ['fifty', 50], ['sixty', 60], ['seventy', 70], ['eighty', 80], ['ninety', 90]].forEach(([w, v]) => NUMW.set(w, v));
addNums('शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे');
[['पांच', 5], ['छः', 6], ['छ', 6], ['अठाईस', 28], ['पन्द्रह', 15], ['डेढ़', 1.5], ['ढाई', 2.5], ['అయిదు', 5], ['ఏభై', 50], ['పధ్నాలుగు', 14], ['సున్నా', 0]].forEach(([w, v]) => NUMW.set(w, v));
addNums('ఒకటి రెండు మూడు నాలుగు ఐదు ఆరు ఏడు ఎనిమిది తొమ్మిది పది పదకొండు పన్నెండు పదమూడు పద్నాలుగు పదిహేను పదహారు పదిహేడు పద్దెనిమిది పంతొమ్మిది ఇరవై', 1);
[['ముప్పై', 30], ['నలభై', 40], ['యాభై', 50], ['అరవై', 60], ['డెబ్బై', 70], ['ఎనభై', 80], ['తొంభై', 90]].forEach(([w, v]) => NUMW.set(w, v));
const isNumWord = (t) => NUMW.has(t) || HUND.has(t) || BIG.has(t);

function mergeNumbers(tokens) {
  const out = [];
  for (let i = 0; i < tokens.length;) {
    if (!isNumWord(tokens[i])) { out.push(tokens[i++]); continue; }
    let j = i, total = 0, cur = 0, small = false;
    for (; j < tokens.length; j++) {
      const t = tokens[j];
      if (t === 'and' && j > i && isNumWord(tokens[j + 1] || '')) continue;
      if (!isNumWord(t)) break;
      if (NUMW.has(t)) { cur += NUMW.get(t); small = true; }
      else if (HUND.has(t)) cur = (cur || 1) * 100;
      else { total += (cur || 1) * BIG.get(t); cur = 0; }
    }
    if (small) out.push(String(Math.round(total + cur))); else out.push(...tokens.slice(i, j));
    i = j;
  }
  return out;
}
const tokenize = (text) => mergeNumbers(normalize(text).match(/[\p{L}\p{M}\p{N}]+/gu) || []);

function findAmount(tokens) {
  const found = [];
  tokens.forEach((t, i) => {
    if (!/^\d+$/.test(t)) return;
    let n = Number(t);
    if (MULT[tokens[i + 1]]) n *= MULT[tokens[i + 1]];
    const nearCurrency = CURRENCY.has(tokens[i + 1]) || CURRENCY.has(tokens[i - 1]) || CURRENCY.has(tokens[i + 2]);
    found.push({ n, nearCurrency });
  });
  if (!found.length) return null;
  const withCur = found.find((f) => f.nearCurrency);
  return withCur ? withCur.n : Math.max(...found.map((f) => f.n));
}

function matchCustomer(tokens, customers) {
  const joined = ' ' + tokens.join(' ') + ' ';
  let best = null;
  let bestLen = 0;
  for (const c of customers) {
    const ct = tokenize(c).join(' ');
    if (!ct) continue;
    const hit = isIndic(ct) ? joined.includes(ct) : joined.includes(' ' + ct + ' ');
    if (hit && ct.length > bestLen) { best = c; bestLen = ct.length; }
  }
  if (best) return best;
  const firsts = customers.filter((c) => { const f = tokenize(c)[0]; return f && tokens.includes(f); });
  return firsts.length === 1 ? firsts[0] : null;
}

const isNameToken = (t) => t.length > 1 && !/^\d+$/.test(t) && !STOP.has(t) && !has([t], ALLKW) && !MULT[t];
const titleCase = (s) => (isIndic(s) ? s : s.replace(/\b\p{L}/gu, (c) => c.toUpperCase()));


// ---- forgiving name matching: "Rames", "Ramesh", రమేష్ / రమేశ్ count as the same person ----
const skel = (s) => (isIndic(s) ? s.replace(/[శషస]/g, 'స').replace(/[शषस]/g, 'स').replace(/[\u200c\u200d]/g, '') : s.replace(/h/g, '').replace(/(.)\1+/g, '$1'));
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function closestCustomer(name, customers) {
  const s = skel(name); let best = null, bestR = 0;
  for (const c of customers) {
    const cs = skel(tokenize(c).join(' '));
    if (!cs || isIndic(cs) !== isIndic(s)) continue;
    const r = 1 - lev(s, cs) / Math.max(s.length, cs.length);
    if (r >= 0.75 && r > bestR) { best = c; bestR = r; }
  }
  return best;
}

function extractName(tokens) {
  const verbIdx = tokens.findIndex((t) => has([t], VERBS));
  if (verbIdx < 0) return null;
  const before = tokens.slice(0, verbIdx);
  const first = before.findIndex(isNameToken);
  if (first >= 0) {
    const name = [before[first]];
    const next = before[first + 1];
    if (next && !isIndic(next) && !isIndic(name[0]) && isNameToken(next)) name.push(next); // "Ramesh Kumar"
    return name.join(' ');
  }
  for (let i = verbIdx; i < tokens.length - 1; i++) {
    if (FROM_MARKERS.includes(tokens[i]) && isNameToken(tokens[i + 1])) return tokens[i + 1];
  }
  return null;
}

/** parse(text, customers[]) -> { intent, customer?, amount?, note? } */
function parse(text, customers = []) {
  const tokens = tokenize(text);
  if (!tokens.length) return { intent: 'unknown' };
  const known = matchCustomer(tokens, customers);
  const isQuery = String(text).includes('?') || has(tokens, KW.query);

  if (isQuery) {
    if (known) return { intent: 'query_balance', customer: known };
    if (has(tokens, KW.expense)) return { intent: 'query_expenses' };
    if (has(tokens, KW.pending)) return { intent: 'query_pending' };
    if (has(tokens, KW.sales)) return { intent: 'query_sales' };
    return { intent: 'unknown' };
  }

  const amount = findAmount(tokens);
  if (!amount) return { intent: 'unknown', reason: 'amount' };

  const guess = known ? null : extractName(tokens);
  const name = known || (guess ? closestCustomer(guess, customers) || titleCase(guess) : null);
  const nameTokens = name ? tokenize(name) : [];
  const note = tokens.filter((t) => isNameToken(t) && !nameTokens.includes(t)).slice(0, 3).join(' ');
  const out = (intent, extra = {}) => ({ intent, amount, note, ...extra });

  const buy = has(tokens, KW.buy), pay = has(tokens, KW.payment), credit = has(tokens, KW.credit);
  const cash = has(tokens, KW.cash), sold = has(tokens, ['sold', 'sale', 'sell', 'bikri', 'बिक्री', 'అమ్మ']);

  if (has(tokens, KW.expense)) return out('expense');
  if (name) {
    if (pay && !buy && !credit) return out('payment', { customer: name });
    if (credit || (!cash && !sold)) return out('credit_sale', { customer: name });
    return out('cash_sale', { customer: name });
  }
  if (buy && !sold && !cash) return out('expense'); // shopkeeper bought stock
  if (sold || cash || has(tokens, KW.sales)) return out('cash_sale', { customer: null });
  return { intent: 'unknown' };
}

const api = { parse, tokenize, closestCustomer, amountOf: (text) => findAmount(tokenize(text)), titleCase };
if (typeof module !== 'undefined') module.exports = api; else window.ShopParser = api;
})();
