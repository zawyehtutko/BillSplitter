(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.BillSplitter = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function personName(person) {
    if (typeof person === "string") {
      return person.trim();
    }

    if (person && typeof person.name === "string") {
      return person.name.trim();
    }

    return "";
  }

  function uniqueNames(people) {
    const seen = new Set();
    const names = [];

    for (const person of people || []) {
      const name = personName(person);
      const key = name.toLowerCase();

      if (name && !seen.has(key)) {
        seen.add(key);
        names.push(name);
      }
    }

    return names;
  }

  function toCents(value) {
    const amount = Number(value);
    if (!Number.isFinite(amount)) {
      return 0;
    }

    return Math.round(amount * 100);
  }

  function fromCents(cents) {
    return Number((cents / 100).toFixed(2));
  }

  function calculateSplit(people, expenses) {
    const names = uniqueNames(people);
    const validNameKeys = new Set(names.map((name) => name.toLowerCase()));
    const ledger = new Map(
      names.map((name) => [
        name,
        {
          name,
          paidCents: 0,
          shareCents: 0,
        },
      ]),
    );
    let totalCents = 0;

    for (const expense of expenses || []) {
      const payer = personName(expense && expense.payer);
      const payerKey = payer.toLowerCase();
      const amountCents = toCents(expense && expense.amount);

      if (!validNameKeys.has(payerKey) || amountCents <= 0) {
        continue;
      }

      const participantKeys = new Set(
        (expense.participants || [])
          .map((participant) => personName(participant).toLowerCase())
          .filter(Boolean),
      );
      const participants = names.filter((name) =>
        participantKeys.has(name.toLowerCase()),
      );

      if (participants.length === 0) {
        continue;
      }

      totalCents += amountCents;
      ledger.get(payer).paidCents += amountCents;

      const baseShare = Math.floor(amountCents / participants.length);
      let remainder = amountCents % participants.length;

      for (const participant of participants) {
        ledger.get(participant).shareCents += baseShare + (remainder > 0 ? 1 : 0);
        remainder -= remainder > 0 ? 1 : 0;
      }
    }

    const rows = names.map((name) => {
      const row = ledger.get(name);
      const balanceCents = row.paidCents - row.shareCents;

      return {
        name,
        paid: fromCents(row.paidCents),
        share: fromCents(row.shareCents),
        balance: fromCents(balanceCents),
        balanceCents,
      };
    });

    const debtors = rows
      .filter((row) => row.balanceCents < 0)
      .map((row) => ({ name: row.name, amountCents: Math.abs(row.balanceCents) }));
    const creditors = rows
      .filter((row) => row.balanceCents > 0)
      .map((row) => ({ name: row.name, amountCents: row.balanceCents }));
    const settlements = [];

    let debtorIndex = 0;
    let creditorIndex = 0;

    while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
      const debtor = debtors[debtorIndex];
      const creditor = creditors[creditorIndex];
      const amountCents = Math.min(debtor.amountCents, creditor.amountCents);

      if (amountCents > 0) {
        settlements.push({
          from: debtor.name,
          to: creditor.name,
          amount: fromCents(amountCents),
        });
      }

      debtor.amountCents -= amountCents;
      creditor.amountCents -= amountCents;

      if (debtor.amountCents === 0) {
        debtorIndex += 1;
      }

      if (creditor.amountCents === 0) {
        creditorIndex += 1;
      }
    }

    return {
      total: fromCents(totalCents),
      people: rows.map(({ balanceCents, ...row }) => row),
      settlements,
    };
  }

  return {
    calculateSplit,
  };
});
