/*====== Statement Budget Planner 
Logs purchases and assigns credit card statemnent, compares total to a budget ======= */

//-------- DATA --------
// Array of objects holding every purchase with data.
let expenses = [
    { id: 1, description: "Groceries", amount: 82.4, date: "2026-11-14", category: "Food" },
    { id: 2, description: "Phone bill", amount: 55, date: "2026-11-28", category: "Bills" },
   { id: 3, description: "Concert tickets", amount: 120, date: "2026-12-03", category: "Fun" }
];

let nextId = 4;
let activeFilter = "All";

const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

// ------- DOM ELEMENTS --------
const descInput = document.getElementById("desc");
const amountInput = document.getElementById("amount");
const dateInput = document.getElementById("date");
const categoryInput = document.getElementById("category");
const budgetInput = document.getElementById("budget");
const addBtn = document.getElementById("add-btn");
const messageEl = document.getElementById("message");
const summaryEl = document.getElementById("summary");
const listEl = document.getElementById("expense-list");
const listTotalEl = document.getElementById("list-total");
const tabsEl = document.getElementById("tabs");

//------ FUNCTIONS RETURNING A VALUE ------ /**

function getStatementClose(dateStr) {
    const[year, month, day] = dateStr.split("-").map(Number);
    if (day === 1) {
        return dateStr;
    }
    function formatCloseLabel(closeStr) {
        const [year, month] = closeStr.split("-").map(Number);
        return MONTHS[month - 1].slice(0, 3) + " 1, " + year;
    }

    // month is 1-12
    const closeYear = month === 12 ? year + 1 : year;
    const closeMonth = month === 12 ? 1 : month + 1;
    return `${closeYear}-${String(closeMonth).padStart(2, "0")}-01`;
}

function formatCloseLabel(dateStr) {
    const [year, month] = dateStr.split("-").map(Number);
    return MONTHS[month - 1].slice(0, 3) + " 1, " + year;
}

/**
 Adds up amounts in a list of purchases
 */
function calculateTotal(list) {
    return list.reduce((sum, item) => sum + item.amount, 0);
}

function formatMoney(value) {
    return "$" + value.toFixed(2);
}

/**Groups the purchase by statement it lands on. */

function groupByStatement() {
    return expenses.reduce((groups, item) => {
        const close = getStatementClose(item.date);
        if (!groups[close]) {
            groups[close] = [];
    }
    groups[close].push(item);
    return groups;
    }, {});
}

// ------ Functions with no value returned

function showMessage(text) {
    messageEl.textContent = text;
}

/**Draws the statement cards, comparing totals to the budget */
function renderSummary() {
    const budget = Number(budgetInput.value) || 0;
    const groups = groupByStatement();
    const closeDates = Object.keys(groups).sort();

    summaryEl.innerHTML = "";

    if (closeDates.length === 0) {
        summaryEl.innerHTML = '<p class="empty">No purchases yet. Add one above. </p>';
        return;
    }

    for (const close of closeDates) {
        const total = calculateTotal(groups[close]);
        const left = budget - total;
        const isOver = left < 0;
        const closeMonth = MONTHS[Number(close.split("-")[1]) - 1];

        const card = document.createElement("div");
        card.className = "statement" + (isOver ? " over" : "");
        card.innerHTML = 
        '<div class="statement-top><span>Closes ' + formatCloseLabel(close) + '</span><span>' + formatMoney(total) + '</span></div>' +
        '<p class="statement-detail">Due in late ' + closeMonth + ' · '  +
        (isOver
          ? `${formatMoney(Math.abs(left))} over budget`
        : `${formatMoney(left)} left in budget`) +
      `</p>`;
    summaryEl.appendChild(card);
  }
}

/**Draws purchase list for selected category
 */
function renderExpenses() {
    const visible = expenses
    .filter(item => activeFilter === "All" || item.category === activeFilter)
    .sort((a, b) => b.date.localeCompare(a.date)); 

    listEl.innerHTML = "";

    if (visible.length === 0) {
        const empty = document.createElement("li");
        empty.textContent = "Nothing in this category yet.";
        listEl.appendChild(empty);
    }

    visible.forEach(item => {
        const li = document.createElement("li");
        li.innerHTML =
        `<div><div class="expense-name"></div>` +
      `<div class="expense-meta">${item.category} · ${item.date} · statement closes ${formatCloseLabel(getStatementClose(item.date))}</div></div>` +
      `<span class="expense-amount">${formatMoney(item.amount)}</span>` +
      `<button class="delete-btn" type="button" data-id="${item.id}" aria-label="Delete ${item.category} purchase">Delete</button>`;
    // textContent keeps typed text from being read as HTML
    li.querySelector(".expense-name").textContent = item.description;
    listEl.appendChild(li); 
  });

  listTotalEl.textContent = "Shown total: " + formatMoney(calculateTotal(visible));
}

/** Draws everything that depends on the expenses array */
function refreshPage() {
    localStorage.setItem("expenses", JSON.stringify(expenses));
    localStorage.setItem("nextId", nextId.toString());
    renderSummary();
    renderExpenses();
}

/** Validates Form, then adds new purchase to the array.*/
function addExpense() {
    const description = descInput.value.trim();
    const amount = Number(amountInput.value);
    const date = dateInput.value;
    const category = categoryInput.value;

    if (description === "") {
        showMessage("Enter a description.");
        return;
    }
    if (isNaN(amount) || amount <= 0) {
        showMessage("Enter a valid amount.");
        return;
    }
    if (date === "") {
        showMessage("Pick a purchase date.");
        return;
    }

    expenses.push({
        id: nextId++,
        description: description,
        amount: amount,
        date: date,
        category: category
    });

    //Resets Text fields and keeps data for repeat entering
    descInput.value = "";
    amountInput.value = "";
    showMessage("");
    refreshPage();
}   

/** Removes purchase by id */
function deleteExpense(id) {
    expenses = expenses.filter(item => item.id !== id);
    refreshPage();
}

//**Highlights CLICKED tab and filters list. */
function setFilter(filter) {
    activeFilter = filter;
    document.querySelectorAll(".tab").forEach(tab => {
        tab.classList.toggle("active", tab.dataset.filter === filter);
    });
    renderExpenses();
}

//----- Events -----//
addBtn.addEventListener("click", addExpense);

[descInput, amountInput]. forEach(input => {
    input.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            addExpense();
        }
    });
});

budgetInput.addEventListener("input", renderSummary);

tabsEl.addEventListener("click", event => {
    if (event.target.matches(".tab")) {
        setFilter(event.target.dataset.filter);
    }
});

listEl.addEventListener("click", event => {
    if (event.target.matches(".delete-btn")) {
        deleteExpense(Number(event.target.dataset.id));
    }
});

//------- START --------
// Default date picker to today 
const today = new Date();
dateInput.value =
`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;