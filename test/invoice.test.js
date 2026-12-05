var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

// Model checkout snapshots. They carry HSN but omit the optional gstRate.
var scenarios = [
  {
    name: '#1001 uses the 5% and 12% HSN slabs',
    order: { id: 1001, coupon: '', items: [
      { name: 'Dal', hsn: '0713', price: 90, qty: 1 },
      { name: 'Spices', hsn: '0904', price: 260, qty: 2 }
    ] },
    checkout: [610, 0, 66.9, 676.9],
    printed: [610, 0, 66.9, 676.9],
    rows: [[5, 4.5], [12, 62.4]]
  },
  {
    name: '#1002 applies SAVE10 before tax',
    order: { id: 1002, coupon: 'SAVE10', items: [
      { name: 'Rice', hsn: '1006', price: 640, qty: 1 },
      { name: 'Sunflower oil', hsn: '1512', price: 190, qty: 2 }
    ] },
    checkout: [1020, 102, 45.9, 963.9],
    printed: [1020, 102, 45.9, 963.9],
    rows: [[5, 28.8], [5, 17.1]]
  },
  {
    name: '#1004 applies the SAVE10 cap before tax',
    order: { id: 1004, coupon: 'SAVE10', items: [
      { name: 'Groundnut oil', hsn: '1508', price: 560, qty: 2 },
      { name: 'Pulses', hsn: '0713', price: 560, qty: 2 }
    ] },
    checkout: [2240, 150, 104.5, 2194.5],
    printed: [2240, 150, 104.5, 2194.5],
    rows: [[5, 52.25], [5, 52.25]]
  },
  {
    name: '#1008 matches checkout for 18% lines without a coupon',
    order: { id: 1008, coupon: '', items: [
      { name: 'Tea', hsn: '0902', price: 250, qty: 1 },
      { name: 'Coffee', hsn: '0901', price: 125, qty: 2 }
    ] },
    checkout: [500, 0, 90, 590],
    printed: [500, 0, 90, 590],
    rows: [[18, 45], [18, 45]]
  }
];

function amounts(figures) {
  return [figures.subtotal, figures.discount, figures.tax, figures.total];
}

scenarios.forEach(function (scenario) {
  test('CURRENT BEHAVIOUR: ' + scenario.name, function () {
    var order = scenario.order;
    var printed = invoice.computeInvoiceFigures(order);
    var checkout = pricing.computeTotals(order.items, order.coupon);

    assert.deepEqual(amounts(checkout), scenario.checkout);
    assert.deepEqual(amounts(printed), scenario.printed);
    assert.deepEqual(printed.rows.map(function (row) {
      return [row.gstPercent, row.lineTax];
    }), scenario.rows);
  });
});

test('invoice matches checkout for mixed GST slabs and a capped coupon', function () {
  var order = { id: 1009, coupon: 'SAVE10', items: [
    { name: 'Rice', hsn: '1006', price: 640, qty: 1 },
    { name: 'Spices', hsn: '0904', price: 800, qty: 2 }
  ] };
  var checkout = pricing.computeTotals(order.items, order.coupon);
  order.total = checkout.total;
  var printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(amounts(checkout), [2240, 150, 209, 2299]);
  assert.deepEqual(amounts(printed), amounts(checkout));
  assert.deepEqual([printed.cgst, printed.sgst], [checkout.cgst, checkout.sgst]);
  assert.deepEqual(printed.rows.map(function (row) {
    return [row.gstPercent, row.lineTax];
  }), [[5, 29.86], [12, 179.14]]);

  var html = invoice.render(order);
  assert.match(html, /GST\)<\/td><td[^>]*>₹209\.00/);
  assert.match(html, /Invoice Total<\/td><td[^>]*>₹2299\.00/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});
