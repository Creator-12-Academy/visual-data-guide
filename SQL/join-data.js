(function (root, factory) {
  const joinData = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = joinData;
  } else {
    root.JoinDemoData = joinData;
  }
})(globalThis, function () {
  const customers = [
    { customerId: 1, name: 'Ada' },
    { customerId: 2, name: 'Ben' },
    { customerId: 3, name: 'Cora' }
  ];

  const orders = [
    { orderId: 501, customerId: 1, item: 'Notebook', amount: 12 },
    { orderId: 502, customerId: 3, item: 'Mouse', amount: 25 },
    { orderId: 503, customerId: 4, item: 'Keyboard', amount: 40 }
  ];

  function buildJoinRows(type, leftRows = customers, rightRows = orders) {
    if (type !== 'inner' && type !== 'left') {
      throw new TypeError('Join type must be "inner" or "left".');
    }

    return leftRows.reduce((result, leftRow) => {
      const matches = rightRows.filter(rightRow => rightRow.customerId === leftRow.customerId);

      if (matches.length) {
        matches.forEach(rightRow => result.push({
          customerId: leftRow.customerId,
          customer: leftRow.name,
          orderId: rightRow.orderId,
          item: rightRow.item,
          amount: rightRow.amount
        }));
      } else if (type === 'left') {
        result.push({
          customerId: leftRow.customerId,
          customer: leftRow.name,
          orderId: null,
          item: null,
          amount: null
        });
      }

      return result;
    }, []);
  }

  return { customers, orders, buildJoinRows };
});
