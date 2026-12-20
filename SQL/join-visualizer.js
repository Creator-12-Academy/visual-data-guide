(function () {
  const { customers, orders, buildJoinRows } = JoinDemoData;
  const customersBody = document.getElementById('customers-body');
  const ordersBody = document.getElementById('orders-body');
  const innerResults = document.getElementById('inner-results');
  const leftResults = document.getElementById('left-results');
  const innerCount = document.getElementById('inner-count');
  const leftCount = document.getElementById('left-count');
  const status = document.getElementById('join-status');
  const previousButton = document.getElementById('previous-step');
  const nextButton = document.getElementById('next-step');
  const runButton = document.getElementById('run-all');
  const resetButton = document.getElementById('reset-join');

  let completedCustomers = 0;
  let isPlaying = false;

  function addCells(row, values) {
    values.forEach(value => {
      const cell = document.createElement('td');
      cell.textContent = value === null ? 'NULL' : String(value);
      if (value === null) cell.className = 'cell-num';
      row.appendChild(cell);
    });
  }

  function renderSourceTables() {
    customersBody.replaceChildren();
    customers.forEach((customer, index) => {
      const row = document.createElement('tr');
      if (index === focusedCustomerIndex()) row.className = 'is-focused';
      addCells(row, [customer.customerId, customer.name]);
      customersBody.appendChild(row);
    });

    const focusedCustomer = customers[focusedCustomerIndex()];
    ordersBody.replaceChildren();
    orders.forEach(order => {
      const row = document.createElement('tr');
      if (focusedCustomer && order.customerId === focusedCustomer.customerId) row.className = 'is-match';
      addCells(row, [order.orderId, order.customerId, order.item, order.amount]);
      ordersBody.appendChild(row);
    });
  }

  function focusedCustomerIndex() {
    return Math.max(0, Math.min(completedCustomers - 1, customers.length - 1));
  }

  function renderResultTable(body, rows) {
    body.replaceChildren();
    rows.forEach(result => {
      const row = document.createElement('tr');
      addCells(row, [result.customer, result.orderId, result.item, result.amount]);
      body.appendChild(row);
    });
  }

  function render() {
    const innerRows = buildJoinRows('inner', customers.slice(0, completedCustomers), orders);
    const leftRows = buildJoinRows('left', customers.slice(0, completedCustomers), orders);
    renderSourceTables();
    renderResultTable(innerResults, innerRows);
    renderResultTable(leftResults, leftRows);
    innerCount.textContent = `${innerRows.length} ${innerRows.length === 1 ? 'row' : 'rows'}`;
    leftCount.textContent = `${leftRows.length} ${leftRows.length === 1 ? 'row' : 'rows'}`;

    previousButton.disabled = isPlaying || completedCustomers === 0;
    nextButton.disabled = isPlaying || completedCustomers === customers.length;
    runButton.disabled = isPlaying || completedCustomers === customers.length;
    resetButton.disabled = isPlaying || completedCustomers === 0;
  }

  function processNextCustomer() {
    if (completedCustomers >= customers.length) return;

    const customer = customers[completedCustomers];
    const matchCount = orders.filter(order => order.customerId === customer.customerId).length;
    completedCustomers += 1;
    render();

    if (completedCustomers === customers.length) {
      status.textContent = `Complete: INNER JOIN returned ${innerResults.rows.length} rows; LEFT JOIN returned ${leftResults.rows.length}. Order 503 belongs to customer 4, so neither join includes it.`;
    } else if (matchCount) {
      status.textContent = `Step ${completedCustomers} of ${customers.length}: ${customer.name} matched ${matchCount} order${matchCount === 1 ? '' : 's'}. Both joins add the matching row${matchCount === 1 ? '' : 's'}.`;
    } else {
      status.textContent = `Step ${completedCustomers} of ${customers.length}: ${customer.name} has no matching orders. INNER JOIN adds no row; LEFT JOIN keeps ${customer.name} with NULL order values.`;
    }
  }

  nextButton.addEventListener('click', processNextCustomer);
  previousButton.addEventListener('click', () => {
    if (completedCustomers === 0 || isPlaying) return;
    completedCustomers -= 1;
    render();
    status.textContent = `Returned to step ${completedCustomers} of ${customers.length}. Select Next customer to continue.`;
  });
  resetButton.addEventListener('click', () => {
    if (isPlaying) return;
    completedCustomers = 0;
    render();
    status.textContent = `Ready. Select Next customer to process ${customers[0].name} and check for matching orders.`;
  });
  runButton.addEventListener('click', async () => {
    if (isPlaying) return;
    isPlaying = true;
    render();
    while (completedCustomers < customers.length) {
      processNextCustomer();
      if (completedCustomers < customers.length) {
        await new Promise(resolve => window.setTimeout(resolve, 700));
      }
    }
    isPlaying = false;
    render();
  });

  App.initLayout('SQL Database', '../');
  render();
  status.textContent = `Ready. Select Next customer to process ${customers[0].name} and check for matching orders.`;
})();
