import { getSummary, maxExpenses, maxPeople } from './ledger.js';
import { elements } from './elements.js';
import {
  formatMoney, renderBalances, renderExpenses, renderPayments, renderPeople, renderPeopleFields, renderTransfers,
} from './view.js';

export function showStatus(message, isError = false) {
  elements.statusMessage.textContent = message;
  elements.statusMessage.classList.toggle('status--error', isError);
}

export function showReportStatus(message, isError = false) {
  elements.reportStatus.textContent = message;
  elements.reportStatus.classList.toggle('status--error', isError);
}

export function renderControls(ledger, requestState) {
  const peopleCount = ledger.people.length;
  const expenseLimitReached = ledger.expenses.length >= maxExpenses;

  elements.personNameInput.disabled = peopleCount >= maxPeople;
  elements.addPersonButton.disabled = elements.personNameInput.disabled;
  elements.expenseFields.disabled = peopleCount < 2 || expenseLimitReached;

  elements.sendReportButton.hidden = ledger.expenses.length === 0;
  elements.sendReportButton.disabled = requestState.isSendingReport;
  elements.sendReportButton.textContent = requestState.isSendingReport
    ? 'Отправляем…'
    : 'Отправить отчёт на сервер';

  elements.resetButton.hidden = peopleCount === 0;

  elements.expenseHint.hidden = !elements.expenseFields.disabled;
  elements.expenseHint.textContent = expenseLimitReached
    ? 'Достигнут лимит в ' + maxExpenses + ' покупок.'
    : 'Добавьте минимум двух участников.';
}

export function renderLedger(ledger, requestState, resetChoices = false) {
  const { namesById, balances, transfers, total } = getSummary(ledger);
  const hasExpenses = ledger.expenses.length > 0;
  showReportStatus('');

  renderPeople(elements.peopleList, ledger);
  renderPeopleFields(elements.expensePayerSelect, elements.beneficiariesBox, ledger.people, resetChoices);
  renderExpenses(elements.expenseList, ledger.expenses, namesById);
  renderTransfers(elements.transferList, transfers, namesById);
  renderBalances(elements.balanceList, balances, namesById);
  renderPayments(elements.paymentList, ledger.payments, namesById);
  renderControls(ledger, requestState);

  elements.peopleCount.textContent = ledger.people.length;
  elements.peopleEmptyHint.hidden = ledger.people.length > 0;
  elements.expenseCount.textContent = ledger.expenses.length;
  elements.expensesEmptyHint.hidden = hasExpenses;
  elements.totalValue.textContent = formatMoney(total);
  elements.balanceDetails.hidden = !hasExpenses;
  elements.paymentsPanel.hidden = ledger.payments.length === 0;
  elements.paymentCount.textContent = ledger.payments.length;

  elements.transferEmptyHint.hidden = transfers.length > 0;
  elements.transferEmptyHint.textContent = hasExpenses
    ? 'Все в расчёте. Переводы не нужны.'
    : 'Переводы появятся после добавления покупок.';
}
