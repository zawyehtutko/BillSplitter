# Friend Bill Splitter Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a responsive local-only bill splitter that saves friends and expenses in the browser.

**Architecture:** Use a static HTML/CSS/JavaScript app. Keep calculation logic in a pure CommonJS-compatible module for tests and expose it to the browser through the global `BillSplitter` object.

**Tech Stack:** HTML, CSS, vanilla JavaScript, Node test runner script, browser `localStorage`.

---

### Task 1: Calculation Tests

**Files:**
- Create: `tests/splitter.test.js`
- Create: `splitter.js`

**Step 1: Write the failing test**

Add tests for equal participant sharing, uneven cents rounding, and simplified debtor-to-creditor settlements.

**Step 2: Run test to verify it fails**

Run: `node tests/splitter.test.js`

Expected: FAIL because `splitter.js` does not exist yet.

**Step 3: Write minimal implementation**

Implement `calculateSplit(people, expenses)` with validation-friendly output:

- `total`
- `people` rows with `paid`, `share`, and `balance`
- `settlements` rows with `from`, `to`, and `amount`

**Step 4: Run test to verify it passes**

Run: `node tests/splitter.test.js`

Expected: PASS.

### Task 2: Static UI

**Files:**
- Create: `index.html`
- Create: `styles.css`
- Create: `app.js`

**Step 1: Build markup**

Create forms for friends and expenses, summary sections for balances and settlements, and a reset button.

**Step 2: Build styling**

Create a responsive layout with comfortable mobile touch targets, readable money values, stable cards/rows, and a non-monochrome palette.

**Step 3: Wire behavior**

Use `localStorage` for persistence. Render people, expense history, balances, and settlements after every change.

### Task 3: Verification And Review

**Files:**
- Check: `splitter.js`
- Check: `app.js`
- Check: `index.html`
- Check: `styles.css`

**Step 1: Run automated checks**

Run:

- `node tests/splitter.test.js`
- `node --check splitter.js`
- `node --check app.js`

**Step 2: Review**

Use code review and security review passes for calculation correctness, input handling, local data privacy, accessibility, and mobile layout risks.

**Step 3: Document outcome**

Update docs only if the delivered behavior differs from this plan.
