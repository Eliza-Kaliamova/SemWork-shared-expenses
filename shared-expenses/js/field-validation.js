import { isValidExpenseTitle, isValidPersonName, normalizeText, parseAmount } from './ledger.js';
import { elements } from './elements.js';

function markField(input, isInvalid) {
  input.classList.toggle('field--invalid', isInvalid);
  input.setAttribute('aria-invalid', String(isInvalid));
}

export function handlePersonNameInput() {
  const personName = normalizeText(elements.personNameInput.value);
  markField(elements.personNameInput, personName !== '' && !isValidPersonName(personName));
}

export function handleExpenseTitleInput() {
  const title = normalizeText(elements.expenseNameInput.value);
  markField(elements.expenseNameInput, title !== '' && !isValidExpenseTitle(title));
}

export function handleAmountInput() {
  const amountText = elements.expenseAmountInput.value.trim();
  markField(elements.expenseAmountInput, amountText !== '' && parseAmount(amountText) === null);
}
