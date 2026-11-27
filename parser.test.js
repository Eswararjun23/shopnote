'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { parse } = require('../public/parser');

const cases = [
  ['Ramesh bought groceries worth 500 rupees on credit', [], { intent: 'credit_sale', customer: 'Ramesh', amount: 500 }],
  ['Ramesh paid 200 rupees', ['Ramesh'], { intent: 'payment', customer: 'Ramesh', amount: 200 }],
  ['received 300 from suresh', [], { intent: 'payment', customer: 'Suresh', amount: 300 }],
  ['Ramesh Kumar took rice 1,200 on credit', [], { intent: 'credit_sale', customer: 'Ramesh Kumar', amount: 1200 }],
  ['sold rice for 150 cash', [], { intent: 'cash_sale', customer: null, amount: 150 }],
  ['I spent 300 on electricity', [], { intent: 'expense', amount: 300 }],
  ['bought stock worth 2 thousand', [], { intent: 'expense', amount: 2000 }],
  ["What are today's total sales?", [], { intent: 'query_sales' }],
  ['Who has pending payments?', [], { intent: 'query_pending' }],
  ['How much did I spend today?', [], { intent: 'query_expenses' }],
  ['How much does Ramesh owe?', ['Ramesh'], { intent: 'query_balance', customer: 'Ramesh' }],
  // Hindi
  ['रमेश ने 500 रुपये का सामान उधार लिया', [], { intent: 'credit_sale', customer: 'रमेश', amount: 500 }],
  ['रमेश ने 200 रुपये दिए', ['रमेश'], { intent: 'payment', customer: 'रमेश', amount: 200 }],
  ['आज की कुल बिक्री कितनी है', [], { intent: 'query_sales' }],
  ['किसका बकाया है', [], { intent: 'query_pending' }],
  ['कौन बकाया है', [], { intent: 'query_pending' }],
  ['Suresh ne 100 rupaye diye', ['Suresh'], { intent: 'payment', customer: 'Suresh', amount: 100 }],
  // Telugu
  ['రమేష్ 500 రూపాయల సరుకులు అప్పుగా తీసుకున్నాడు', [], { intent: 'credit_sale', customer: 'రమేష్', amount: 500 }],
  ['రమేష్ 200 రూపాయలు చెల్లించాడు', ['రమేష్'], { intent: 'payment', customer: 'రమేష్', amount: 200 }],
  ['ఈరోజు మొత్తం అమ్మకాలు ఎంత', [], { intent: 'query_sales' }],
  ['ఎవరికి బాకీ ఉంది', [], { intent: 'query_pending' }],
  ['నేను ఈరోజు ఎంత ఖర్చు చేశాను', [], { intent: 'query_expenses' }],
  ['Ramesh bought groceries worth two hundred and twenty three rupees on credit', [], { intent: 'credit_sale', customer: 'Ramesh', amount: 223 }],
  ['Suresh paid one thousand five hundred', ['Suresh'], { intent: 'payment', customer: 'Suresh', amount: 1500 }],
  ['Ramesh took rice 223 on credit', [], { intent: 'credit_sale', customer: 'Ramesh', amount: 223 }],
  ['Rames paid 50 rupees', ['Ramesh'], { intent: 'payment', customer: 'Ramesh', amount: 50 }],
  ['रमेश ने दो सौ तेईस रुपये का सामान उधार लिया', [], { intent: 'credit_sale', customer: 'रमेश', amount: 223 }],
  ['రమేష్ రెండు వందల ఇరవై మూడు రూపాయలు అప్పుగా తీసుకున్నాడు', [], { intent: 'credit_sale', customer: 'రమేష్', amount: 223 }],
  ['రమేశ్ ఐదు వందలు చెల్లించాడు', ['రమేష్'], { intent: 'payment', customer: 'రమేష్', amount: 500 }],
  ['రమేష్ 300 క్రెడిట్', [], { intent: 'credit_sale', customer: 'రమేష్', amount: 300 }],
  ['I spent 2 thousand on rent', [], { intent: 'expense', amount: 2000 }],
  ['hello there', [], { intent: 'unknown' }],
];

for (const [text, customers, expected] of cases) {
  test(text, () => {
    const got = parse(text, customers);
    for (const [k, v] of Object.entries(expected)) assert.strictEqual(got[k], v, `${k}: got ${JSON.stringify(got)}`);
  });
}

test('amount and name helpers for voice fields', () => {
  const P = require('../public/parser');
  assert.strictEqual(P.amountOf('two hundred twenty three'), 223);
  assert.strictEqual(P.amountOf('రెండు వందల ఇరవై మూడు'), 223);
  assert.strictEqual(P.amountOf('₹ 1,500 rupees'), 1500);
  assert.strictEqual(P.closestCustomer('Rames', ['Ramesh', 'Suresh']), 'Ramesh');
  assert.strictEqual(P.closestCustomer('Rakesh', ['Ramesh']), null);
});
