import {
  createId, createReport, isValidExpenseTitle, isValidPersonName, maxPayments, normalizeText, parseAmount,
  personHasRecords,
} from './js/ledger.js';
import { loadLedger, saveLedger } from './js/storage.js';
import { sendReport } from './js/api.js';
import { renderControls, renderLedger, showReportStatus, showStatus } from './js/render.js';
import { elements } from './js/elements.js';
import { handleAmountInput, handleExpenseTitleInput, handlePersonNameInput } from './js/field-validation.js';

const {
  personForm, personNameInput, addPersonButton, peopleList,
  expenseForm, expenseFields, expenseNameInput, expenseAmountInput, expensePayerSelect,
  beneficiariesBox, expenseList, transferList, paymentList, sendReportButton, resetButton, storageWarning,
} = elements;

let ledger = { people: [], expenses: [], payments: [] };
const requestState = { isSendingReport: false };

function updateLedger(nextLedger, message, resetChoices = false) {
  ledger = nextLedger;
  try {
    saveLedger(ledger);
    storageWarning.textContent = '';
  } catch (error) {
    storageWarning.textContent = 'Браузер не сохранил изменения. После обновления страницы они могут пропасть.';
  }
  renderLedger(ledger, requestState, resetChoices);
  showStatus(message);
}

function handleAddPerson(event) {
  event.preventDefault();
  if (addPersonButton.disabled) return;

  const personName = normalizeText(personNameInput.value);
  if (!isValidPersonName(personName)) {
    showStatus('Имя должно начинаться с буквы и содержать от 2 до 40 символов: буквы, цифры, пробел, дефис, точку или апостроф.', true);
    personNameInput.focus();
    return;
  }

  const nameExists = ledger.people.some((person) => person.name.toLowerCase() === personName.toLowerCase());
  if (nameExists) {
    showStatus('Такое имя уже есть. Добавьте фамилию или уточнение.', true);
    personNameInput.focus();
    return;
  }

  const newPerson = { id: createId(), name: personName };
  personForm.reset();
  handlePersonNameInput();
  updateLedger({ ...ledger, people: [...ledger.people, newPerson] }, 'Участник добавлен: ' + personName);

  if (personNameInput.disabled) expenseNameInput.focus();
  else personNameInput.focus();
}

function handleAddExpense(event) {
  event.preventDefault();
  if (expenseFields.disabled) return;

  const title = normalizeText(expenseNameInput.value);
  const amount = parseAmount(expenseAmountInput.value);
  const checkedBoxes = beneficiariesBox.querySelectorAll('input:checked');
  const beneficiaryIds = Array.from(checkedBoxes).map((checkbox) => checkbox.value);

  if (!isValidExpenseTitle(title)) {
    showStatus('Название должно содержать хотя бы одну букву и быть не длиннее 60 символов.', true);
    expenseNameInput.focus();
    return;
  }
  if (amount === null) {
    showStatus('Введите положительную сумму до 999 999,99 ₽. Например, 1 200,50.', true);
    expenseAmountInput.focus();
    return;
  }
  if (beneficiaryIds.length === 0) {
    showStatus('Выберите хотя бы одного человека, на которого делится покупка.', true);
    beneficiariesBox.querySelector('input').focus();
    return;
  }

  const newExpense = { id: createId(), title, amount, payerId: expensePayerSelect.value, beneficiaryIds };
  expenseForm.reset();
  handleExpenseTitleInput();
  handleAmountInput();
  updateLedger({ ...ledger, expenses: [...ledger.expenses, newExpense] }, 'Покупка добавлена: ' + title, true);
  if (!expenseFields.disabled) expenseNameInput.focus();
}

function handleRemovePerson(event) {
  const removeButton = event.target.closest('button[data-remove-id]');
  if (removeButton === null) return;

  const personId = removeButton.dataset.removeId;
  if (personHasRecords(ledger, personId)) return;

  const remainingPeople = ledger.people.filter((person) => person.id !== personId);
  updateLedger({ ...ledger, people: remainingPeople }, 'Участник удалён.');
  personNameInput.focus();
}

function handleRemoveExpense(event) {
  const removeButton = event.target.closest('button[data-remove-id]');
  if (removeButton === null) return;

  const expenseId = removeButton.dataset.removeId;
  const expenseToRemove = ledger.expenses.find((expense) => expense.id === expenseId);
  if (!window.confirm('Удалить покупку «' + expenseToRemove.title + '»?')) return;

  const remainingExpenses = ledger.expenses.filter((expense) => expense.id !== expenseId);
  updateLedger({ ...ledger, expenses: remainingExpenses }, 'Покупка удалена. Переводы пересчитаны.');
  if (!expenseFields.disabled) expenseNameInput.focus();
}

function handleSettleTransfer(event) {
  const settleButton = event.target.closest('button[data-from-id]');
  if (settleButton === null) return;
  if (ledger.payments.length >= maxPayments) {
    showStatus('Достигнут лимит в ' + maxPayments + ' погашений.', true);
    return;
  }

  const { fromId, toId } = settleButton.dataset;
  const amount = Number(settleButton.dataset.amount);
  const transferRow = settleButton.closest('.row');
  const transferLabel = transferRow.querySelector('.row__main').textContent
    + ', ' + transferRow.querySelector('.row__money').textContent;
  if (!window.confirm('Отметить, что перевод «' + transferLabel + '» выполнен?')) return;

  const newPayment = { id: createId(), fromId, toId, amount };
  updateLedger({ ...ledger, payments: [...ledger.payments, newPayment] }, 'Долг погашен: ' + transferLabel);
}

function handleCancelPayment(event) {
  const cancelButton = event.target.closest('button[data-remove-id]');
  if (cancelButton === null) return;

  const paymentId = cancelButton.dataset.removeId;
  const remainingPayments = ledger.payments.filter((payment) => payment.id !== paymentId);
  updateLedger({ ...ledger, payments: remainingPayments }, 'Погашение отменено. Переводы пересчитаны.');
}

function handleSendReport() {
  if (requestState.isSendingReport || ledger.expenses.length === 0) return;
  requestState.isSendingReport = true;
  renderControls(ledger, requestState);
  showReportStatus('Отправляем отчёт…');

  sendReport(createReport(ledger))
    .then((serverResponse) => {
      showReportStatus('Отчёт отправлен. Номер на сервере: ' + serverResponse.id + '.');
    })
    .catch((error) => {
      console.error(error);
      showReportStatus('Не удалось отправить отчёт. Проверьте интернет и попробуйте ещё раз.', true);
    })
    .finally(() => {
      requestState.isSendingReport = false;
      renderControls(ledger, requestState);
    });
}

function handleClearLedger() {
  if (!window.confirm('Удалить всех участников и все покупки?')) return;
  personForm.reset();
  expenseForm.reset();
  handlePersonNameInput();
  handleExpenseTitleInput();
  handleAmountInput();
  updateLedger({ people: [], expenses: [], payments: [] }, 'Все данные очищены.', true);
  personNameInput.focus();
}

try {
  ledger = loadLedger();
} catch (error) {
  storageWarning.textContent = 'Не удалось восстановить сохранённые данные. Можно начать новый учёт.';
}

personForm.addEventListener('submit', handleAddPerson);
personNameInput.addEventListener('input', handlePersonNameInput);
expenseForm.addEventListener('submit', handleAddExpense);
expenseNameInput.addEventListener('input', handleExpenseTitleInput);
expenseAmountInput.addEventListener('input', handleAmountInput);
peopleList.addEventListener('click', handleRemovePerson);
expenseList.addEventListener('click', handleRemoveExpense);
transferList.addEventListener('click', handleSettleTransfer);
paymentList.addEventListener('click', handleCancelPayment);
sendReportButton.addEventListener('click', handleSendReport);
resetButton.addEventListener('click', handleClearLedger);

renderLedger(ledger, requestState);
