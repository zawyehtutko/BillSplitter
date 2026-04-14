(function () {
  const STORAGE_KEY = "friend-bill-splitter:v1";
  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  });
  const MAX_NAME_LENGTH = 40;
  const MAX_DESCRIPTION_LENGTH = 80;
  const MAX_AMOUNT = 9999999.99;

  const emptyState = {
    people: [],
    expenses: [],
  };

  const dom = {};
  let storageAvailable = true;
  let state = loadState();

  function init() {
    dom.friendForm = document.getElementById("friendForm");
    dom.friendName = document.getElementById("friendName");
    dom.friendError = document.getElementById("friendError");
    dom.peopleList = document.getElementById("peopleList");
    dom.expenseForm = document.getElementById("expenseForm");
    dom.expenseDescription = document.getElementById("expenseDescription");
    dom.expenseAmount = document.getElementById("expenseAmount");
    dom.expensePayer = document.getElementById("expensePayer");
    dom.expenseParticipants = document.getElementById("expenseParticipants");
    dom.expenseError = document.getElementById("expenseError");
    dom.selectAllParticipants = document.getElementById("selectAllParticipants");
    dom.totalSpent = document.getElementById("totalSpent");
    dom.peopleCount = document.getElementById("peopleCount");
    dom.expenseCount = document.getElementById("expenseCount");
    dom.balanceList = document.getElementById("balanceList");
    dom.settlementsList = document.getElementById("settlementsList");
    dom.expenseHistory = document.getElementById("expenseHistory");
    dom.clearGroup = document.getElementById("clearGroup");
    dom.storageNote = document.getElementById("storageNote");
    dom.appStatus = document.getElementById("appStatus");

    dom.friendForm.addEventListener("submit", handleAddFriend);
    dom.expenseForm.addEventListener("submit", handleAddExpense);
    dom.selectAllParticipants.addEventListener("click", selectAllParticipants);
    dom.peopleList.addEventListener("click", handlePeopleClick);
    dom.expenseHistory.addEventListener("click", handleExpenseHistoryClick);
    dom.clearGroup.addEventListener("click", clearGroup);

    render();
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return clone(emptyState);
      }

      const saved = JSON.parse(raw);
      return sanitizeState(saved);
    } catch (error) {
      storageAvailable = false;
      return clone(emptyState);
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      storageAvailable = true;
    } catch (error) {
      storageAvailable = false;
    }
  }

  function sanitizeState(saved) {
    const source = saved && typeof saved === "object" ? saved : emptyState;
    const people = [];
    const seen = new Set();

    for (const name of Array.isArray(source.people) ? source.people : []) {
      const normalized = limitText(normalizeName(name), MAX_NAME_LENGTH);
      const key = normalized.toLowerCase();

      if (normalized && !seen.has(key)) {
        seen.add(key);
        people.push(normalized);
      }
    }

    const validNames = new Set(people);
    const expenses = [];

    for (const expense of Array.isArray(source.expenses) ? source.expenses : []) {
      if (!expense || typeof expense !== "object") {
        continue;
      }

      const payer = normalizeName(expense.payer);
      const participants = Array.isArray(expense.participants)
        ? expense.participants
            .map((name) => limitText(normalizeName(name), MAX_NAME_LENGTH))
            .filter((name) => validNames.has(name))
        : [];
      const amount = roundMoney(Number(expense.amount));

      if (!validNames.has(payer) || amount <= 0 || amount > MAX_AMOUNT || participants.length === 0) {
        continue;
      }

      expenses.push({
        id: typeof expense.id === "string" ? expense.id : createId(),
        description: limitText(
          normalizeDescription(expense.description),
          MAX_DESCRIPTION_LENGTH,
        ),
        payer,
        amount,
        participants: [...new Set(participants)],
      });
    }

    return { people, expenses };
  }

  function handleAddFriend(event) {
    event.preventDefault();
    dom.friendError.textContent = "";

    const name = normalizeName(dom.friendName.value);
    if (!name) {
      dom.friendError.textContent = "Enter a name.";
      return;
    }

    if (name.length > MAX_NAME_LENGTH) {
      dom.friendError.textContent = `Names can be ${MAX_NAME_LENGTH} characters or fewer.`;
      return;
    }

    const exists = state.people.some(
      (person) => person.toLowerCase() === name.toLowerCase(),
    );
    if (exists) {
      dom.friendError.textContent = "That friend is already in the group.";
      return;
    }

    state.people.push(name);
    saveState();
    dom.friendName.value = "";
    setStatus(`${name} added.`);
    render();
  }

  function handleAddExpense(event) {
    event.preventDefault();
    dom.expenseError.textContent = "";

    if (state.people.length === 0) {
      dom.expenseError.textContent = "Add at least one friend first.";
      return;
    }

    const description = normalizeDescription(dom.expenseDescription.value);
    const payer = dom.expensePayer.value;
    const amount = Number(dom.expenseAmount.value);
    const roundedAmount = roundMoney(amount);
    const participants = getSelectedParticipants();

    if (!state.people.includes(payer)) {
      dom.expenseError.textContent = "Choose who paid.";
      return;
    }

    if (!Number.isFinite(amount) || roundedAmount <= 0) {
      dom.expenseError.textContent = "Enter an amount greater than 0.";
      return;
    }

    if (roundedAmount > MAX_AMOUNT) {
      dom.expenseError.textContent = `Enter an amount up to ${formatMoney(MAX_AMOUNT)}.`;
      return;
    }

    if (description.length > MAX_DESCRIPTION_LENGTH) {
      dom.expenseError.textContent = `Descriptions can be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`;
      return;
    }

    if (participants.length === 0) {
      dom.expenseError.textContent = "Choose at least one person to split with.";
      return;
    }

    state.expenses.push({
      id: createId(),
      description,
      payer,
      amount: roundedAmount,
      participants,
    });
    saveState();
    dom.expenseForm.reset();
    setStatus(`${description} added.`);
    render();
  }

  function handlePeopleClick(event) {
    const button = event.target.closest("[data-remove-person]");
    if (!button) {
      return;
    }

    const name = button.dataset.removePerson;
    removePerson(name);
  }

  function handleExpenseHistoryClick(event) {
    const button = event.target.closest("[data-remove-expense]");
    if (!button) {
      return;
    }

    const expense = state.expenses.find((item) => item.id === button.dataset.removeExpense);
    if (!expense) {
      return;
    }

    state.expenses = state.expenses.filter((item) => item.id !== expense.id);
    saveState();
    setStatus(`${expense.description} removed.`);
    render();
  }

  function removePerson(name) {
    const relatedExpenses = state.expenses.filter(
      (expense) => expense.payer === name || expense.participants.includes(name),
    );
    const message =
      relatedExpenses.length > 0
        ? `Remove ${name} and update ${relatedExpenses.length} related expense${relatedExpenses.length === 1 ? "" : "s"}?`
        : `Remove ${name}?`;

    if (!window.confirm(message)) {
      return;
    }

    state.people = state.people.filter((person) => person !== name);
    state.expenses = state.expenses
      .filter((expense) => expense.payer !== name)
      .map((expense) => ({
        ...expense,
        participants: expense.participants.filter((person) => person !== name),
      }))
      .filter((expense) => expense.participants.length > 0);

    saveState();
    setStatus(`${name} removed.`);
    render();
  }

  function clearGroup() {
    if (!window.confirm("Clear this group from this browser?")) {
      return;
    }

    state = clone(emptyState);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      storageAvailable = true;
    } catch (error) {
      storageAvailable = false;
    }

    dom.friendError.textContent = "";
    dom.expenseError.textContent = "";
    setStatus("Group cleared.");
    render();
  }

  function render() {
    const split = window.BillSplitter.calculateSplit(state.people, state.expenses);

    renderPeople();
    renderExpenseForm();
    renderMetrics(split);
    renderBalances(split.people);
    renderSettlements(split.settlements);
    renderHistory();
    renderStorageNote();
  }

  function renderPeople() {
    clear(dom.peopleList);

    if (state.people.length === 0) {
      dom.peopleList.appendChild(emptyMessage("Add friends to start splitting costs."));
      return;
    }

    for (const person of state.people) {
      const row = create("div", "person-row");
      const name = create("span", "person-name", person);
      const remove = create("button", "secondary-button", "Remove");

      remove.type = "button";
      remove.dataset.removePerson = person;
      remove.setAttribute("aria-label", `Remove ${person}`);

      row.append(name, remove);
      dom.peopleList.appendChild(row);
    }
  }

  function renderExpenseForm() {
    clear(dom.expensePayer);
    clear(dom.expenseParticipants);

    if (state.people.length === 0) {
      const option = document.createElement("option");
      option.textContent = "Add friends first";
      option.value = "";
      dom.expensePayer.appendChild(option);
      dom.expensePayer.disabled = true;
      dom.selectAllParticipants.disabled = true;
      dom.expenseParticipants.appendChild(emptyMessage("Friends will appear here."));
      dom.expenseForm.querySelector(".primary-wide").disabled = true;
      return;
    }

    dom.expensePayer.disabled = false;
    dom.selectAllParticipants.disabled = false;
    dom.expenseForm.querySelector(".primary-wide").disabled = false;

    for (const person of state.people) {
      const option = document.createElement("option");
      option.value = person;
      option.textContent = person;
      dom.expensePayer.appendChild(option);
    }

    for (const person of state.people) {
      const label = create("label", "participant-option");
      const checkbox = document.createElement("input");
      const name = document.createElement("span");

      checkbox.type = "checkbox";
      checkbox.value = person;
      checkbox.checked = true;
      name.textContent = person;

      label.append(checkbox, name);
      dom.expenseParticipants.appendChild(label);
    }
  }

  function renderMetrics(split) {
    dom.totalSpent.textContent = formatMoney(split.total);
    dom.peopleCount.textContent = String(state.people.length);
    dom.expenseCount.textContent = String(state.expenses.length);
  }

  function renderBalances(people) {
    clear(dom.balanceList);

    if (people.length === 0) {
      dom.balanceList.appendChild(emptyMessage("Balances appear after friends are added."));
      return;
    }

    for (const person of people) {
      const row = create("div", "balance-row");
      const name = create("strong", "person-name", person.name);
      const grid = create("div", "balance-grid");

      grid.append(
        balanceStat("Paid", person.paid),
        balanceStat("Share", person.share),
        balanceStat("Balance", person.balance, balanceClass(person.balance)),
      );

      row.append(name, grid);
      dom.balanceList.appendChild(row);
    }
  }

  function renderSettlements(settlements) {
    clear(dom.settlementsList);

    if (state.expenses.length === 0) {
      dom.settlementsList.appendChild(emptyMessage("Add expenses to see who pays whom."));
      return;
    }

    if (settlements.length === 0) {
      dom.settlementsList.appendChild(emptyMessage("Everyone is settled."));
      return;
    }

    for (const settlement of settlements) {
      const row = create("div", "settlement-row");
      const title = create("div", "settlement-title");
      const amount = create("span", "money", formatMoney(settlement.amount));

      title.append(
        document.createTextNode(`${settlement.from} pays ${settlement.to} `),
        amount,
      );
      row.appendChild(title);
      dom.settlementsList.appendChild(row);
    }
  }

  function renderHistory() {
    clear(dom.expenseHistory);

    if (state.expenses.length === 0) {
      dom.expenseHistory.appendChild(emptyMessage("No expenses yet."));
      return;
    }

    for (const expense of [...state.expenses].reverse()) {
      const row = create("div", "expense-row");
      const detail = create("div");
      const title = create("div", "expense-title", expense.description);
      const meta = create(
        "div",
        "expense-meta",
        `${expense.payer} paid ${formatMoney(expense.amount)} for ${expense.participants.join(", ")}`,
      );
      const remove = create("button", "secondary-button", "Remove");

      remove.type = "button";
      remove.dataset.removeExpense = expense.id;
      remove.setAttribute("aria-label", `Remove ${expense.description}`);

      detail.append(title, meta);
      row.append(detail, remove);
      dom.expenseHistory.appendChild(row);
    }
  }

  function renderStorageNote() {
    dom.storageNote.textContent = storageAvailable
      ? "Saved on this device."
      : "Storage is unavailable. Data will reset when this page closes.";
  }

  function balanceStat(label, value, className) {
    const item = create("div", "balance-stat");
    const labelEl = create("span", "", label);
    const valueEl = create("strong", `balance-value ${className || ""}`.trim(), formatMoney(value));

    item.append(labelEl, valueEl);
    return item;
  }

  function selectAllParticipants() {
    for (const checkbox of dom.expenseParticipants.querySelectorAll("input[type='checkbox']")) {
      checkbox.checked = true;
    }
  }

  function getSelectedParticipants() {
    return Array.from(
      dom.expenseParticipants.querySelectorAll("input[type='checkbox']:checked"),
      (input) => input.value,
    );
  }

  function balanceClass(value) {
    if (value > 0) {
      return "positive";
    }

    if (value < 0) {
      return "negative";
    }

    return "even";
  }

  function normalizeName(value) {
    return String(value || "")
      .trim()
      .replace(/\s+/g, " ");
  }

  function normalizeDescription(value) {
    const description = normalizeName(value);
    return description || "Shared expense";
  }

  function limitText(value, maxLength) {
    return value.length > maxLength ? value.slice(0, maxLength).trim() : value;
  }

  function roundMoney(value) {
    if (!Number.isFinite(value)) {
      return 0;
    }

    return Number(value.toFixed(2));
  }

  function formatMoney(value) {
    return formatter.format(Number(value) || 0);
  }

  function clear(element) {
    element.textContent = "";
  }

  function create(tagName, className, text) {
    const element = document.createElement(tagName);

    if (className) {
      element.className = className;
    }

    if (text !== undefined) {
      element.textContent = text;
    }

    return element;
  }

  function emptyMessage(text) {
    return create("p", "empty-state", text);
  }

  function setStatus(message) {
    dom.appStatus.textContent = message;
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
