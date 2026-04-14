const assert = require("node:assert/strict");
const { calculateSplit } = require("../splitter");

function byName(rows, name) {
  const row = rows.find((item) => item.name === name);
  assert.ok(row, `Expected row for ${name}`);
  return row;
}

function assertMoney(actual, expected) {
  assert.equal(actual.toFixed(2), expected.toFixed(2));
}

function testEqualSharingCreatesSimpleSettlements() {
  const result = calculateSplit(["Alice", "Bob", "Carol"], [
    {
      description: "Dinner",
      payer: "Alice",
      amount: 60,
      participants: ["Alice", "Bob", "Carol"],
    },
  ]);

  assertMoney(result.total, 60);
  assertMoney(byName(result.people, "Alice").paid, 60);
  assertMoney(byName(result.people, "Alice").share, 20);
  assertMoney(byName(result.people, "Alice").balance, 40);
  assertMoney(byName(result.people, "Bob").balance, -20);
  assertMoney(byName(result.people, "Carol").balance, -20);
  assert.deepEqual(result.settlements, [
    { from: "Bob", to: "Alice", amount: 20 },
    { from: "Carol", to: "Alice", amount: 20 },
  ]);
}

function testMultipleExpensesNetToMinimumSettlementRows() {
  const result = calculateSplit(["Alex", "Bea", "Cam"], [
    {
      description: "Taxi",
      payer: "Alex",
      amount: 30,
      participants: ["Alex", "Bea", "Cam"],
    },
    {
      description: "Snacks",
      payer: "Bea",
      amount: 12,
      participants: ["Alex", "Bea"],
    },
  ]);

  assertMoney(result.total, 42);
  assertMoney(byName(result.people, "Alex").balance, 14);
  assertMoney(byName(result.people, "Bea").balance, -4);
  assertMoney(byName(result.people, "Cam").balance, -10);
  assert.deepEqual(result.settlements, [
    { from: "Bea", to: "Alex", amount: 4 },
    { from: "Cam", to: "Alex", amount: 10 },
  ]);
}

function testUnevenCentsStayBalanced() {
  const result = calculateSplit(["Ari", "Blake", "Casey"], [
    {
      description: "Coffee",
      payer: "Ari",
      amount: 10,
      participants: ["Ari", "Blake", "Casey"],
    },
  ]);

  assertMoney(byName(result.people, "Ari").share, 3.34);
  assertMoney(byName(result.people, "Blake").share, 3.33);
  assertMoney(byName(result.people, "Casey").share, 3.33);
  assertMoney(byName(result.people, "Ari").balance, 6.66);
  assertMoney(byName(result.people, "Blake").balance, -3.33);
  assertMoney(byName(result.people, "Casey").balance, -3.33);
  assert.deepEqual(result.settlements, [
    { from: "Blake", to: "Ari", amount: 3.33 },
    { from: "Casey", to: "Ari", amount: 3.33 },
  ]);
}

testEqualSharingCreatesSimpleSettlements();
testMultipleExpensesNetToMinimumSettlementRows();
testUnevenCentsStayBalanced();

console.log("splitter tests passed");
