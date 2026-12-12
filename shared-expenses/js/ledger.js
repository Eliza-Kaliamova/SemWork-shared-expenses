export const maxPeople = 30;
export const maxExpenses = 200;
export const maxPayments = 200;
const allowedNameSymbols = " .'-";

export function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function isLetter(char) {
  return char.toLowerCase() !== char.toUpperCase();
}

function isDigit(char) {
  return char >= '0' && char <= '9';
}

function isNumberText(text) {
  if (text === '') return false;
  for (const char of text) {
    if (!isDigit(char)) return false;
  }
  return true;
}

export function normalizeText(value) {
  const words = value.trim().split(' ').filter((word) => word !== '');
  return words.join(' ');
}

export function isValidPersonName(name) {
  if (name.length < 2 || name.length > 40) return false;
  if (!isLetter(name[0])) return false;

  for (const char of name) {
    const isAllowedSymbol = allowedNameSymbols.indexOf(char) !== -1;
    if (!isLetter(char) && !isDigit(char) && !isAllowedSymbol) return false;
  }
  return true;
}

export function isValidExpenseTitle(title) {
  if (title === '' || title.length > 60) return false;

  for (const char of title) {
    if (isLetter(char)) return true;
  }
  return false;
}

export function parseAmount(value) {
  const amountText = value.split(' ').join('').split(',').join('.');
  const amountParts = amountText.split('.');
  if (amountParts.length > 2) return null;

  const rublesText = amountParts[0];
  let kopecksText = amountParts.length === 2 ? amountParts[1] : '00';
  if (!isNumberText(rublesText) || rublesText.length > 6) return null;
  if (!isNumberText(kopecksText) || kopecksText.length > 2) return null;
  if (kopecksText.length === 1) kopecksText = kopecksText + '0';

  const amountInKopecks = Number(rublesText) * 100 + Number(kopecksText);
  if (amountInKopecks === 0) return null;
  return amountInKopecks;
}

export function expenseUsesPerson(expense, personId) {
  return expense.payerId === personId || expense.beneficiaryIds.includes(personId);
}

export function personHasRecords(ledger, personId) {
  const hasExpenses = ledger.expenses.some((expense) => expenseUsesPerson(expense, personId));
  const hasPayments = ledger.payments.some((payment) => payment.fromId === personId || payment.toId === personId);
  return hasExpenses || hasPayments;
}

export function calculateBalances(people, expenses, payments) {
  const balances = new Map(people.map((person) => [person.id, 0]));

  for (const expense of expenses) {
    const { amount, payerId, beneficiaryIds } = expense;
    balances.set(payerId, balances.get(payerId) + amount);

    const baseShare = Math.floor(amount / beneficiaryIds.length);
    const remainder = amount % beneficiaryIds.length;
    beneficiaryIds.forEach((personId, index) => {
      const share = baseShare + (index < remainder ? 1 : 0);
      balances.set(personId, balances.get(personId) - share);
    });
  }

  for (const payment of payments) {
    balances.set(payment.fromId, balances.get(payment.fromId) + payment.amount);
    balances.set(payment.toId, balances.get(payment.toId) - payment.amount);
  }

  return balances;
}

export function suggestTransfers(balances) {
  const debtors = [];
  const creditors = [];

  for (const [personId, balance] of balances) {
    if (balance < 0) debtors.push({ personId, amount: -balance });
    if (balance > 0) creditors.push({ personId, amount: balance });
  }

  const transfers = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const transferAmount = Math.min(debtor.amount, creditor.amount);

    transfers.push({ fromId: debtor.personId, toId: creditor.personId, amount: transferAmount });
    debtor.amount -= transferAmount;
    creditor.amount -= transferAmount;

    if (debtor.amount === 0) debtorIndex += 1;
    if (creditor.amount === 0) creditorIndex += 1;
  }

  return transfers;
}

export function calculateTotal(expenses) {
  return expenses.reduce((sum, expense) => sum + expense.amount, 0);
}

export function getSummary(ledger) {
  const namesById = new Map(ledger.people.map((person) => [person.id, person.name]));
  const balances = calculateBalances(ledger.people, ledger.expenses, ledger.payments);
  const transfers = suggestTransfers(balances);
  const total = calculateTotal(ledger.expenses);
  return { namesById, balances, transfers, total };
}

export function createReport(ledger) {
  const { namesById, transfers, total } = getSummary(ledger);
  return {
    createdAt: new Date().toISOString(),
    peopleCount: ledger.people.length,
    expensesCount: ledger.expenses.length,
    paymentsCount: ledger.payments.length,
    totalRubles: total / 100,
    transfers: transfers.map((transfer) => ({
      from: namesById.get(transfer.fromId),
      to: namesById.get(transfer.toId),
      amountRubles: transfer.amount / 100,
    })),
  };
}
