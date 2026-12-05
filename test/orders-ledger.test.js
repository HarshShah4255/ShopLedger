var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

var history = { orders: [
  { id: 1, date: '15/03/2022' },
  { id: 2, date: '30/01/2022' },
  { id: 3, date: '28/12/2021' }
] };

function orderIds(filters) {
  return orders.list(history, filters).map(function (order) { return order.id; });
}

function meeraLedger() {
  return {
    customers: [{ id: 1, name: 'Meera', openingBalance: 0, totalBilled: 2432.01,
      totalSettled: 1200, balance: 1232.01 }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('CURRENT BEHAVIOUR: order history sorts newest first', function () {
  assert.deepEqual(orderIds(), [1, 2, 3]);
});

test('CURRENT BEHAVIOUR: date picker range finds the January order', function () {
  assert.deepEqual(orderIds({ from: '2022-01-01', to: '2022-02-28' }), [2]);
});

test('CURRENT BEHAVIOUR: normalizeDateKey returns YYYY-MM-DD', function () {
  assert.equal(dates.normalizeDateKey(' 2022-03-15 '), '2022-03-15');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement leaves a 732.01 balance', function () {
  var db = meeraLedger();
  var result = ledger.recordSettlement(db, 1, 500);
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('CURRENT BEHAVIOUR: string settlement adds to the numeric total', function () {
  var db = meeraLedger();
  var result = ledger.recordSettlement(db, 1, '500');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlements leave the ledger unchanged', function () {
  [0, -500].forEach(function (amount) {
    var db = meeraLedger();
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.deepEqual(db, meeraLedger());
  });
});

test('CURRENT BEHAVIOUR: non-numeric settlement leaves the ledger unchanged', function () {
  var db = meeraLedger();
  var result = ledger.recordSettlement(db, 1, 'invalid');
  assert.equal(result.ok, false);
  assert.deepEqual(db, meeraLedger());
});

test('history sorts chronologically and includes both date boundaries', function () {
  assert.deepEqual({
    sorted: orderIds(),
    filtered: orderIds({ from: '2022-01-30', to: '2022-03-15' })
  }, { sorted: [1, 2, 3], filtered: [1, 2] });
  assert.equal(dates.getFiscalYear('01/04/2022'), 'FY22-23');
  assert.equal(dates.getFiscalYear('2022-03-31'), 'FY21-22');
});

test('settlement accepts numeric strings and rejects invalid amounts without mutation', function () {
  var db = meeraLedger();
  var result = ledger.recordSettlement(db, 1, '500');
  assert.equal(result.ok, true);
  assert.deepEqual([result.customer.totalSettled, result.customer.balance], [1700, 732.01]);

  var afterSettlement = structuredClone(db);
  ['Infinity', Infinity, NaN, true, [500], ' ', 'invalid'].forEach(function (amount) {
    assert.equal(ledger.recordSettlement(db, 1, amount).ok, false);
    assert.deepEqual(db, afterSettlement);
  });
});
