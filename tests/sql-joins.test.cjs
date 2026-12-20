const assert = require('node:assert/strict');
const test = require('node:test');
const { customers, orders, buildJoinRows } = require('../SQL/join-data.js');

test('INNER JOIN includes only customers with matching orders', () => {
  const rows = buildJoinRows('inner');

  assert.deepEqual(rows.map(row => [row.customer, row.orderId]), [
    ['Ada', 501],
    ['Cora', 502]
  ]);
  assert.equal(rows.some(row => row.orderId === 503), false);
});

test('LEFT JOIN retains unmatched customers with NULL order fields', () => {
  const rows = buildJoinRows('left');

  assert.deepEqual(rows.map(row => [row.customer, row.orderId, row.item, row.amount]), [
    ['Ada', 501, 'Notebook', 12],
    ['Ben', null, null, null],
    ['Cora', 502, 'Mouse', 25]
  ]);
  assert.equal(rows.some(row => row.orderId === 503), false);
});

test('join logic supports multiple matches for one left-side row', () => {
  const rows = buildJoinRows('inner', [customers[0]], [
    orders[0],
    { orderId: 504, customerId: customers[0].customerId, item: 'Pen', amount: 2 }
  ]);

  assert.deepEqual(rows.map(row => row.orderId), [501, 504]);
});

test('unsupported join types fail explicitly', () => {
  assert.throws(() => buildJoinRows('right'), {
    name: 'TypeError',
    message: 'Join type must be "inner" or "left".'
  });
});
