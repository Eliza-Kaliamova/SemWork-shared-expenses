const storageKey = 'shared-expenses-ledger-v1';

function createEmptyLedger() {
  return { people: [], expenses: [], payments: [] };
}

export function loadLedger() {
  const savedData = localStorage.getItem(storageKey);
  if (savedData === null) return createEmptyLedger();

  const ledger = JSON.parse(savedData);
  if (!Array.isArray(ledger.people) || !Array.isArray(ledger.expenses)) {
    throw new Error('Неверный формат сохранённых данных');
  }
  if (!Array.isArray(ledger.payments)) ledger.payments = [];
  return ledger;
}

export function saveLedger(ledger) {
  localStorage.setItem(storageKey, JSON.stringify(ledger));
}
