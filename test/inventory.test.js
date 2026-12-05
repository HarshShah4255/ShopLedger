var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 1, sku: 'RICE-1', name: 'Rice', hsn: '1006', price: 100,
    stock: stock, reserved: reserved };
}

function line(item, qty) {
  return { id: item.id, sku: item.sku, name: item.name, hsn: item.hsn,
    price: item.price, qty: qty };
}

function stockState(item) {
  return [item.stock, item.reserved];
}

function pendingOrder(item, qty) {
  return { id: 1001, status: 'pending', paymentMode: 'cash', items: [line(item, qty)] };
}

test('CURRENT BEHAVIOUR: accepts quantity one when one unit is sellable', function () {
  var item = product(1, 0);
  assert.deepEqual(inventory.check([item], [line(item, 1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: rejects quantity two when one unit is sellable', function () {
  var item = product(1, 0);
  assert.equal(inventory.check([item], [line(item, 2)]).ok, false);
});

test('CURRENT BEHAVIOUR: accepts quantity zero when one unit is sellable', function () {
  var item = product(1, 0);
  assert.deepEqual(inventory.check([item], [line(item, 0)]), { ok: true });
});

test('CURRENT BEHAVIOUR: sells the last sellable unit without using reserved units', function () {
  var item = product(4, 3);
  assert.equal(inventory.getSellableStock(item), 1);
  assert.equal(inventory.check([item], [line(item, 1)]).ok, true);
  assert.equal(inventory.check([item], [line(item, 2)]).ok, false);
});

test('CURRENT BEHAVIOUR: cancelling a pending order restores physical stock', function () {
  var item = product(4, 3);
  var order = pendingOrder(item, 1);
  var db = { products: [item], orders: [order] };
  var before = stockState(item);
  inventory.reserve(db.products, order.items);
  var afterReserve = stockState(item);
  var result = orders.cancel(db, order.id);

  assert.equal(result.ok, true);
  assert.equal(result.order.status, 'cancelled');
  assert.deepEqual([before, afterReserve, stockState(item)], [[4, 3], [3, 3], [4, 3]]);
});

test('checkout accepts exactly the sellable stock across repeated product lines', function () {
  var item = product(5, 3);
  var exact = inventory.check([item], [line(item, 2)]);
  var split = inventory.check([item], [line(item, 1), line(item, 1)]);
  var tooMany = inventory.check([item], [line(item, 1), line(item, 2)]);

  assert.deepEqual([exact.ok, split.ok, tooMany.ok], [true, true, false]);
  assert.deepEqual(stockState(item), [5, 3]);
});

test('cancellation restores physical stock exactly once and preserves reserved units', function () {
  var item = product(5, 3);
  var order = pendingOrder(item, 2);
  var db = { products: [item], orders: [order] };

  inventory.reserve(db.products, order.items);
  assert.deepEqual(stockState(item), [3, 3]);
  assert.equal(orders.cancel(db, order.id).ok, true);
  var afterCancel = stockState(item);
  assert.equal(orders.cancel(db, order.id).ok, false);
  assert.deepEqual([afterCancel, stockState(item)], [[5, 3], [5, 3]]);
});
