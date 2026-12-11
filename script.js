// Load saved transactions safely
function loadTransactions() {
    try {
        const saved = JSON.parse(
            localStorage.getItem("transactions") || "[]"
        );

        return Array.isArray(saved) ? saved : [];
    } catch (error) {
        console.error("Storage error:", error);
        return [];
    }
}

let transactions = loadTransactions();
let budget = Number(localStorage.getItem("budget")) || 0;

// Format Indian currency
function formatMoney(amount) {
    return "₹" + Number(amount).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}

// Set today's date in local time
function setTodayDate() {
    const today = new Date();
    const localDate = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    document.getElementById("date").value = localDate;
}

// Save transactions
function saveTransactions() {
    localStorage.setItem(
        "transactions",
        JSON.stringify(transactions)
    );
}

// Save budget
function saveBudget() {
    const value = Number(
        document.getElementById("budgetInput").value
    );

    if (!Number.isFinite(value) || value <= 0) {
        alert("Please enter a valid budget.");
        return;
    }

    budget = value;
    localStorage.setItem("budget", budget);
    updateDashboard();
}

// Add transaction
document.getElementById("transactionForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const type = document.getElementById("type").value;
    const description = document.getElementById("description").value.trim();
    const amount = Number(document.getElementById("amount").value);
    const category = document.getElementById("category").value;
    const date = document.getElementById("date").value;

    if (!description || !Number.isFinite(amount) ||
        amount <= 0 || !date) {
        alert("Please enter all valid details.");
        return;
    }

    transactions.push({
        id: Date.now() + Math.random(),
        type,
        description,
        amount,
        category,
        date
    });

    saveTransactions();

    this.reset();
    setTodayDate();

    updateDashboard();

    alert("Transaction added successfully!");
});

// Update dashboard
function updateDashboard() {

    const totalIncome = transactions
        .filter(t => t.type === "income")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    const totalExpense = transactions
        .filter(t => t.type === "expense")
        .reduce((sum, t) => sum + Number(t.amount), 0);

    document.getElementById("balance").textContent =
        formatMoney(totalIncome - totalExpense);

    document.getElementById("income").textContent =
        formatMoney(totalIncome);

    document.getElementById("expense").textContent =
        formatMoney(totalExpense);

    const percentage = budget > 0
        ? (totalExpense / budget) * 100
        : 0;

    document.getElementById("budgetProgress").style.width =
        Math.min(percentage, 100) + "%";

    document.getElementById("budgetText").textContent =
        budget > 0
        ? `${formatMoney(totalExpense)} spent out of ${formatMoney(budget)} (${percentage.toFixed(1)}%)`
        : "Set your monthly budget";

    renderTransactions();
    renderCategories();
}

// Escape text safely
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// Display transactions
function renderTransactions() {

    const list = document.getElementById("transactionList");
    const filter = document.getElementById("filter").value;

    const filtered = transactions
        .filter(t => filter === "all" || t.type === filter)
        .sort((a, b) => b.date.localeCompare(a.date));

    if (filtered.length === 0) {
        list.innerHTML =
            '<p class="empty">No transactions found.</p>';
        return;
    }

    list.innerHTML = filtered.map(t => {

        const sign = t.type === "income" ? "+" : "-";
        const className = t.type === "income" ? "plus" : "minus";

        return `
            <div class="transaction">
                <div class="transaction-info">
                    <h4>${escapeHTML(t.description)}</h4>
                    <p>${escapeHTML(t.category)} • ${escapeHTML(t.date)}</p>
                </div>

                <div class="transaction-right">
                    <strong class="${className}">
                        ${sign}${formatMoney(t.amount)}
                    </strong>

                    <button class="delete-btn"
                        onclick="deleteTransaction(${JSON.stringify(t.id)})">
                        Delete
                    </button>
                </div>
            </div>
        `;
    }).join("");
}

// Delete transaction
function deleteTransaction(id) {

    if (!confirm("Delete this transaction?")) return;

    transactions = transactions.filter(t => t.id !== id);

    saveTransactions();
    updateDashboard();
}

// Expense category summary
function renderCategories() {

    const categoryBox =
        document.getElementById("categorySummary");

    const expenses = transactions.filter(
        t => t.type === "expense"
    );

    const totals = {};

    expenses.forEach(t => {
        totals[t.category] =
            (totals[t.category] || 0) + Number(t.amount);
    });

    const total = expenses.reduce(
        (sum, t) => sum + Number(t.amount), 0
    );

    if (total === 0) {
        categoryBox.innerHTML =
            '<p class="empty">No expense data available.</p>';
        return;
    }

    categoryBox.innerHTML = Object.entries(totals)
        .sort((a, b) => b[1] - a[1])
        .map(([category, amount]) => {

            const percentage = (amount / total) * 100;

            return `
                <div class="category-item">
                    <div class="category-top">
                        <strong>${escapeHTML(category)}</strong>
                        <span>${formatMoney(amount)}</span>
                    </div>

                    <div class="category-track">
                        <div class="category-fill"
                            style="width:${percentage}%">
                        </div>
                    </div>
                </div>
            `;
        }).join("");
}

// Initialize website
document.getElementById("budgetInput").value = budget || "";

setTodayDate();
updateDashboard();