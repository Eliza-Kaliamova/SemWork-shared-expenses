import { personHasRecords } from './ledger.js';

export function formatMoney(amountInKopecks) {
  const hasKopecks = amountInKopecks % 100 !== 0;
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: hasKopecks ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amountInKopecks / 100);
}

function formatBalance(amountInKopecks) {
  const formattedMoney = formatMoney(Math.abs(amountInKopecks));
  if (amountInKopecks > 0) return '+' + formattedMoney;
  if (amountInKopecks < 0) return '−' + formattedMoney;
  return formattedMoney;
}

function createElementWithText(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createRemoveButton(itemLabel, itemId) {
  const button = createElementWithText('button', 'button button--quiet', 'Удалить');
  button.type = 'button';
  button.dataset.removeId = itemId;
  button.setAttribute('aria-label', 'Удалить: ' + itemLabel);
  return button;
}

export function renderPeople(peopleList, ledger) {
  const rows = ledger.people.map((person) => {
    const row = createElementWithText('li', 'row');
    const rowText = createElementWithText('div', 'row__main', person.name);
    if (personHasRecords(ledger, person.id)) {
      rowText.append(createElementWithText('small', 'row__meta', 'Есть связанные покупки или погашения'));
      row.append(rowText);
    } else {
      row.append(rowText, createRemoveButton(person.name, person.id));
    }
    return row;
  });
  peopleList.replaceChildren(...rows);
}

export function renderPeopleFields(payerSelect, beneficiariesBox, people, resetChoices) {
  const previousPayerId = payerSelect.value;
  const previousChoices = new Map();
  beneficiariesBox.querySelectorAll('input').forEach((checkbox) => {
    previousChoices.set(checkbox.value, checkbox.checked);
  });

  const payerOptions = [];
  const beneficiaryLabels = [];

  for (const person of people) {
    const option = createElementWithText('option', '', person.name);
    option.value = person.id;
    payerOptions.push(option);

    const label = createElementWithText('label', 'beneficiaries__item');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.name = 'beneficiary';
    checkbox.value = person.id;
    checkbox.defaultChecked = true;
    checkbox.checked = resetChoices || !previousChoices.has(person.id) || previousChoices.get(person.id);
    label.append(checkbox, createElementWithText('span', '', person.name));
    beneficiaryLabels.push(label);
  }

  payerSelect.replaceChildren(...payerOptions);
  const payerStillExists = people.some((person) => person.id === previousPayerId);
  if (!resetChoices && payerStillExists) payerSelect.value = previousPayerId;
  beneficiariesBox.replaceChildren(...beneficiaryLabels);
}

export function renderExpenses(expenseList, expenses, namesById) {
  const rows = [...expenses].reverse().map((expense) => {
    const row = createElementWithText('li', 'row');
    const rowText = createElementWithText('div', 'row__main');
    const beneficiaryNames = expense.beneficiaryIds.map((personId) => namesById.get(personId)).join(', ');

    rowText.append(
      createElementWithText('strong', '', expense.title),
      createElementWithText('span', 'row__meta', 'Оплатил(а): ' + namesById.get(expense.payerId)),
      createElementWithText('span', 'row__meta', 'Доли: ' + beneficiaryNames),
    );
    row.append(
      rowText,
      createElementWithText('strong', 'row__money', formatMoney(expense.amount)),
      createRemoveButton(expense.title, expense.id),
    );
    return row;
  });
  expenseList.replaceChildren(...rows);
}

function createMoneyRow(label, formattedAmount, modifier) {
  const row = createElementWithText('li', 'row');
  const moneyClass = modifier ? 'row__money row__money--' + modifier : 'row__money';
  row.append(
    createElementWithText('span', 'row__main', label),
    createElementWithText('strong', moneyClass, formattedAmount),
  );
  return row;
}

function createSettleButton(transfer) {
  const button = createElementWithText('button', 'button button--quiet', 'Погашено');
  button.type = 'button';
  button.dataset.fromId = transfer.fromId;
  button.dataset.toId = transfer.toId;
  button.dataset.amount = transfer.amount;
  return button;
}

export function renderTransfers(transferList, transfers, namesById) {
  const rows = transfers.map((transfer) => {
    const label = namesById.get(transfer.fromId) + ' → ' + namesById.get(transfer.toId);
    const row = createMoneyRow(label, formatMoney(transfer.amount));
    row.append(createSettleButton(transfer));
    return row;
  });
  transferList.replaceChildren(...rows);
}

export function renderPayments(paymentList, payments, namesById) {
  const rows = [...payments].reverse().map((payment) => {
    const label = namesById.get(payment.fromId) + ' → ' + namesById.get(payment.toId);
    const row = createMoneyRow(label, formatMoney(payment.amount));
    const cancelButton = createElementWithText('button', 'button button--quiet', 'Отменить');
    cancelButton.type = 'button';
    cancelButton.dataset.removeId = payment.id;
    cancelButton.setAttribute('aria-label', 'Отменить погашение: ' + label);
    row.append(cancelButton);
    return row;
  });
  paymentList.replaceChildren(...rows);
}

export function renderBalances(balanceList, balances, namesById) {
  const rows = [];
  for (const [personId, balance] of balances) {
    let modifier = '';
    if (balance > 0) modifier = 'plus';
    if (balance < 0) modifier = 'minus';
    rows.push(createMoneyRow(namesById.get(personId), formatBalance(balance), modifier));
  }
  balanceList.replaceChildren(...rows);
}
