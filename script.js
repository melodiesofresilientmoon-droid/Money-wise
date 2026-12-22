
/* =========================================
   MONEYWISE | APPLICATION FOUNDATION
========================================= */

// 1. Application data

console.log("MONEYWISE SCRIPT IS RUNNING!");
const STORAGE_KEY = "moneywise_data";

const defaultData = {
    transactions: [],
    goals: [],
    budgets: [],
    achievements: [],

    noSpendDays: [],
    noSpendBest: 0,

    settings: {
        currency: "INR",
        theme: "moonlight",
        monthlyBudget: 0
    }
};

function formatMoney(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);
}

function loadData() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (!savedData) {
            return structuredClone(defaultData);
        }

        const parsed = JSON.parse(savedData);

        return {
            ...defaultData,
            ...parsed,
            settings: {
                ...defaultData.settings,
                ...(parsed.settings || {})
            }
        };
    } catch (error) {
        console.error("Could not load MoneyWise data:", error);
        return structuredClone(defaultData);
    }
}

const personalData = loadData();
let appData = personalData;
let isDemoMode = false;

function saveData() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(appData)
        );
        return true;
    } catch (error) {
        console.error("Could not save MoneyWise data:", error);
        alert("Your data could not be saved. Please check browser storage.");
        return false;
    }
}

function unlockAchievement(achievementId) {

    // Make sure achievements is an array
    if (!Array.isArray(appData.achievements)) {
        appData.achievements = [];
    }

    // Find the badge
    const badge = noSpendBadges.find(
        item => item.id === achievementId
    );

    if (!badge) {
        console.error("Achievement not found:", achievementId);
        return;
    }

    // Prevent duplicate unlocking
    if (appData.achievements.includes(achievementId)) {
        return;
    }

    // Unlock and save
    appData.achievements.push(achievementId);

    if (!saveData()) {
        appData.achievements.pop();
        return;
    }

    // Refresh the gallery
    renderAchievements();

    console.log("🏆 Achievement unlocked:", badge.name);

}



// 2. Screen navigation

const welcomeScreen = document.getElementById("welcome-screen");
const appScreen = document.getElementById("app");

const enterButton = document.getElementById("enter-garden");
const demoButton = document.getElementById("explore-demo");


function enterApp() {
    welcomeScreen.classList.add("hidden");
    appScreen.classList.remove("hidden");

    showPage("garden");
    renderDashboard();
    renderTransactions();
    renderLivingGarden();
    renderWishJar();
}


enterButton.addEventListener("click", () => {
    appData = personalData;
    isDemoMode = false;
    enterApp();
});


// 3. Navigation between destinations

const pageNames = {
    garden: "The Garden",
    transactions: "Transactions",
    quest: "The Quest",
    seasons: "The Seasons",
    streak: "No-Spend Streak 🔥",
    achievements: "Your Achievements",
    observatory: "The Observatory",
    companion: "Your Companion"
};


function showPage(pageName) {
    console.log("Trying to open:", pageName);

    const pages = document.querySelectorAll(".page-section");
    const links = document.querySelectorAll(".nav-link");

    // Hide all pages
    pages.forEach(page => {
        page.classList.remove("active");
    });

    // Remove active state from menu
    links.forEach(link => {
        link.classList.remove("active");
    });

    // Find the requested page
    const selectedPage = document.getElementById(
        `${pageName}-page`
    );

    if (!selectedPage) {
        console.error("Page not found:", pageName);
        return;
    }

    // Show the selected page
    selectedPage.classList.add("active");

    // Highlight selected menu item
    const selectedLink = document.querySelector(
        `.nav-link[data-page="${pageName}"]`
    );

    if (selectedLink) {
        selectedLink.classList.add("active");
    }

    // Update heading
    document.getElementById("page-heading").textContent =
        pageNames[pageName];

    // Update page content
    if (pageName === "garden") {
        renderDashboard();
    }

    if (pageName === "observatory") {
        renderSampleSpendingChart();
    }

    if (pageName === "seasons") {
        renderMonthlyBudget();
    }

    if (pageName === "streak") {
        renderNoSpendStreak();
    }

    if (pageName === "achievements") {
        renderAchievements();
    }
}


// 5. Calculate financial totals

function calculateTotals() {
    let income = 0;
    let expenses = 0;

    appData.transactions.forEach(transaction => {
        const amount = Number(transaction.amount);

        if (!Number.isFinite(amount) || amount <= 0) {
            return;
        }

        if (transaction.type === "income") {
            income += amount;
        } else if (transaction.type === "expense") {
            expenses += amount;
        }
    });

    return {
        income,
        expenses,
        balance: income - expenses
    };
}


// 6. Render dashboard

function renderDashboard() {
    const totals = calculateTotals();

    document.getElementById("total-income").textContent =
        formatMoney(totals.income);

    document.getElementById("total-expenses").textContent =
        formatMoney(totals.expenses);

    document.getElementById("current-balance").textContent =
        formatMoney(totals.balance);

    renderInsights();
}


// 7. Generate initial data-driven insights



// =================================
// NO-SPEND STREAK LOGIC
// =================================

function renderNoSpendStreak() {

    const currentElement = document.getElementById("current-streak");
    const bestElement = document.getElementById("best-streak");
    const messageElement = document.getElementById("streak-message");
    const button = document.getElementById("mark-no-spend");
    const feedback = document.getElementById("streak-feedback");

    if (!currentElement || !bestElement || !button) return;

    const today = new Date().toLocaleDateString("en-CA");

    const noSpendDays = appData.noSpendDays || [];

    // Check whether today has an expense
    const spentToday = appData.transactions.some(transaction =>
        transaction.type === "expense" &&
        transaction.date === today
    );

    // Calculate current streak
    let streak = 0;
    const checkDate = new Date(today + "T00:00:00");

    while (noSpendDays.includes(
        checkDate.toLocaleDateString("en-CA")
    )) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
    }

    // Update personal best
    appData.noSpendBest = Math.max(
        Number(appData.noSpendBest) || 0,
        streak
    );

    currentElement.textContent = streak;
    bestElement.textContent = appData.noSpendBest;

    if (spentToday) {
        messageElement.textContent =
            "Today included a recorded expense. Your next streak day starts tomorrow.";
        button.disabled = true;
        feedback.textContent = "";
    }
    else if (noSpendDays.includes(today)) {
        messageElement.textContent =
            "Today's no-spend day is already recorded. Well done! ✦";
        button.disabled = true;
        feedback.textContent = "Come back tomorrow!";
    }
    else {
        messageElement.textContent =
            streak > 0
                ? "You're building a lovely streak. Keep going!"
                : "Your first no-spend day is waiting!";
        button.disabled = false;
    }

    saveData();
}

// =================================
// ACHIEVEMENT GALLERY
// =================================

const noSpendBadges = [

    // 🔥 STREAK MASTER
    {
        id: "streak_3",
        name: "First Steps",
        icon: "🌱",
        description: "Complete 3 consecutive no-spend days.",
        category: "Streak Master"
    },
    {
        id: "streak_7",
        name: "Growing Strong",
        icon: "🌿",
        description: "Complete 7 consecutive no-spend days.",
        category: "Streak Master"
    },
    {
        id: "streak_14",
        name: "The Disciplined",
        icon: "🌳",
        description: "Complete 14 consecutive no-spend days.",
        category: "Streak Master"
    },
    {
        id: "streak_30",
        name: "Master of Seasons",
        icon: "👑",
        description: "Complete 30 consecutive no-spend days.",
        category: "Streak Master"
    },
    {
        id: "streak_60",
        name: "Unshaken",
        icon: "💎",
        description: "Complete 60 consecutive no-spend days.",
        category: "Streak Master"
    },
    {
        id: "streak_100",
        name: "The Legend",
        icon: "🏯",
        description: "Complete 100 consecutive no-spend days.",
        category: "Streak Master"
    },

    // 💰 SAVING LEGENDS
    {
        id: "saved_100",
        name: "First Hundred",
        icon: "🪙",
        description: "Reach ₹100 in savings.",
        category: "Saving Legends"
    },
    {
        id: "saved_500",
        name: "Little Fortune",
        icon: "💰",
        description: "Reach ₹500 in savings.",
        category: "Saving Legends"
    },
    {
        id: "saved_1000",
        name: "Money Keeper",
        icon: "🏦",
        description: "Reach ₹1,000 in savings.",
        category: "Saving Legends"
    },
    {
        id: "saved_5000",
        name: "Treasure Keeper",
        icon: "💎",
        description: "Reach ₹5,000 in savings.",
        category: "Saving Legends"
    },
    {
        id: "saved_10000",
        name: "Fortune Builder",
        icon: "👑",
        description: "Reach ₹10,000 in savings.",
        category: "Saving Legends"
    },

    // 🌙 BUDGET WISDOM
    {
        id: "first_budget",
        name: "The Planner",
        icon: "📖",
        description: "Create your first monthly budget.",
        category: "Budget Wisdom"
    },
    {
        id: "budget_1",
        name: "Balance Keeper",
        icon: "🎯",
        description: "Finish one month within budget.",
        category: "Budget Wisdom"
    },
    {
        id: "budget_3",
        name: "Steady Hands",
        icon: "🌿",
        description: "Stay within budget for 3 months.",
        category: "Budget Wisdom"
    },
    {
        id: "mindful_7",
        name: "Mindful Mind",
        icon: "🧘",
        description: "Complete 7 mindful no-spend days.",
        category: "Budget Wisdom"
    },
    {
        id: "budget_6",
        name: "Seasoned Saver",
        icon: "🏆",
        description: "Stay within budget for 6 months.",
        category: "Budget Wisdom"
    },

    // ✦ MONEYWISE EXPLORER
    {
        id: "first_transaction",
        name: "A New Beginning",
        icon: "🌱",
        description: "Record your first transaction.",
        category: "MoneyWise Explorer"
    },
    {
        id: "transactions_10",
        name: "Getting Organised",
        icon: "📚",
        description: "Record 10 transactions.",
        category: "MoneyWise Explorer"
    },
    {
        id: "transactions_50",
        name: "The Record Keeper",
        icon: "🧾",
        description: "Record 50 transactions.",
        category: "MoneyWise Explorer"
    },
    {
        id: "first_month",
        name: "A Month of Awareness",
        icon: "🔍",
        description: "Complete your first month of tracking.",
        category: "MoneyWise Explorer"
    },
    {
        id: "transactions_100",
        name: "MoneyWise Veteran",
        icon: "🌌",
        description: "Record 100 transactions.",
        category: "MoneyWise Explorer"
    },

    // 🎀 SPECIAL MILESTONES
    {
        id: "first_goal_created",
        name: "Dream Starter",
        icon: "🌠",
        description: "Create your first savings goal.",
        category: "Special Milestones"
    },
    {
        id: "first_goal_completed",
        name: "Dream Achieved",
        icon: "🎂",
        description: "Complete your first savings goal.",
        category: "Special Milestones"
    },
    {
        id: "goals_3",
        name: "Dream Collector",
        icon: "🪄",
        description: "Complete 3 savings goals.",
        category: "Special Milestones"
    },
    {
        id: "savings_record",
        name: "Record Breaker",
        icon: "🏅",
        description: "Beat your previous savings record.",
        category: "Special Milestones"
    }
];


function renderAchievements() {

    const grid = document.getElementById("achievement-grid");
    const unlockedCount = document.getElementById("unlocked-count");
    const totalCount = document.getElementById("total-achievements");

    if (!grid) return;

    const unlocked = appData.achievements || [];

    grid.innerHTML = "";

    // Group achievements by category
    const categories = [
        "Streak Master",
        "Saving Legends",
        "Budget Wisdom",
        "MoneyWise Explorer",
        "Special Milestones"
    ];

    categories.forEach(category => {

        const categoryBadges = noSpendBadges.filter(
            badge => badge.category === category
        );

        const section = document.createElement("div");
        section.className = "achievement-category";

        const heading = document.createElement("h2");
        heading.className = "achievement-category-title";
        heading.textContent = category;

        const badgeGrid = document.createElement("div");
        badgeGrid.className = "achievement-grid-inner";

        categoryBadges.forEach(badge => {

            const isUnlocked = unlocked.includes(badge.id);

            const card = document.createElement("div");
            card.className = `achievement-card ${isUnlocked ? "unlocked" : "locked"}`;

            card.innerHTML = `
                <div class="achievement-icon">${badge.icon}</div>
                <h3>${badge.name}</h3>
                <p>${badge.description}</p>
                <span class="achievement-status">
                    ${isUnlocked ? "✦ UNLOCKED" : "🔒 LOCKED"}
                </span>
            `;

            badgeGrid.appendChild(card);
        });

        section.appendChild(heading);
        section.appendChild(badgeGrid);

        grid.appendChild(section);
    });

    if (unlockedCount) {
        unlockedCount.textContent = noSpendBadges.filter(
            badge => unlocked.includes(badge.id)
        ).length;
    }

    if (totalCount) {
        totalCount.textContent = noSpendBadges.length;
    }
}


function renderInsights() {

    const container = document.getElementById(
        "smart-alert-list"
    );

    if (!container) return;

    const transactions = appData.transactions;
    const alerts = [];

    // ALERT 1: SAVINGS GOAL

    const goal = getActiveWish();

    if (goal) {

        const target = Number(goal.targetAmount) || 0;
        const saved = Number(goal.savedAmount) || 0;
        const remaining = Math.max(0, target - saved);

        const [year, month, day] = goal.targetDate
            .split("-")
            .map(Number);

        const deadline = new Date(year, month - 1, day);
        const today = new Date();

        today.setHours(0, 0, 0, 0);

        const daysRemaining = Math.max(
            1,
            Math.ceil((deadline - today) / (1000 * 60 * 60 * 24))
        );

        if (remaining === 0) {

            alerts.push({
                icon: "✧",
                title: "Goal achieved!",
                message: `You've reached your savings goal: ${goal.name}.`
            });

        } else if (deadline >= today) {

            const dailyAmount = Math.ceil(
                remaining / daysRemaining
            );

            alerts.push({
                icon: "✿",
                title: "Your savings reminder",
                message: `Save ${formatMoney(dailyAmount)} a day to reach your goal in ${daysRemaining} days.`
            });

        } else {

            alerts.push({
                icon: "☾",
                title: "Your goal needs attention",
                message: `${formatMoney(remaining)} is still needed for ${goal.name}. Its target date has passed.`
            });

        }
    }

    // ALERT 2: SPENDING BY CATEGORY

    const categoryTotals = {};

    transactions
        .filter(t => t.type === "expense")
        .forEach(t => {

            const category = t.category;

            categoryTotals[category] =
                (categoryTotals[category] || 0) +
                Number(t.amount);

        });

    const totalSpent = Object.values(categoryTotals)
        .reduce((sum, amount) => sum + amount, 0);

    if (totalSpent > 0) {

        const topCategory = Object.entries(categoryTotals)
            .sort((a, b) => b[1] - a[1])[0];

        const categoryName = topCategory[0];
        const categoryAmount = topCategory[1];

        const percentage = Math.round(
            (categoryAmount / totalSpent) * 100
        );

        alerts.push({
            icon: "◎",
            title: "Your spending pattern",
            message: `${categoryName} accounts for ${percentage}% of your spending.`
        });

    }

    // DISPLAY ALERTS

    if (alerts.length === 0) {

        container.innerHTML = `
            <article class="insight-card smart-alert">
                <span class="alert-icon">✦</span>
                <div>
                    <h3>Your insights are waiting</h3>
                    <p>Record transactions and create a savings goal to unlock smart alerts.</p>
                </div>
            </article>
        `;

        return;
    }

    container.innerHTML = alerts.map(alert => `
    <article class="floating-alert">

        <span class="alert-icon">${alert.icon}</span>

        <div>
            <h3>${alert.title}</h3>
            <p>${alert.message}</p>
        </div>

    </article>
`).join("");

}


// 8. Kabir's sample journey

function exploreKabirJourney() {
    isDemoMode = true;

    appData = {
        transactions: [
            {
                id: "kabir-1",
                date: "2026-12-15",
                type: "income",
                category: "Pocket money",
                amount: 500,
                note: "Weekly pocket money",
                demo: true
            },
            {
                id: "kabir-2",
                date: "2026-12-16",
                type: "expense",
                category: "Food & snacks",
                amount: 80,
                note: "Snacks with friends",
                demo: true
            },
            {
                id: "kabir-3",
                date: "2026-12-18",
                type: "income",
                category: "Gift",
                amount: 300,
                note: "Birthday gift",
                demo: true
            }
        ],

        goals: [
            {
                id: "kabir-goal",
                name: "New headphones",
                targetAmount: 2000,
                targetDate: "2027-01-31",
                savedAmount: 720,
                demo: true
            }
        ],

        budgets: [],
        achievements: [],
        settings: {
            currency: "INR",
            theme: "moonlight"
        }
    };

    enterApp();

    alert("Welcome to Kabir's fictional sample journey!");
}

demoButton.addEventListener("click", exploreKabirJourney);


// 9. Start the application

renderDashboard();

console.log("MoneyWise is ready! 🌙");

/* =====================================
   MONEYWISE: TRANSACTION SYSTEM
===================================== */

let editingTransactionId = null;

const transactionForm = document.getElementById("transaction-form");
const transactionDate = document.getElementById("transaction-date");
const transactionType = document.getElementById("transaction-type");
const transactionCategory = document.getElementById("transaction-category");
const transactionAmount = document.getElementById("transaction-amount");
const transactionNote = document.getElementById("transaction-note");

const transactionList = document.getElementById("transaction-list");
const transactionSearch = document.getElementById("transaction-search");
const filterCategory = document.getElementById("filter-category");
const filterFrom = document.getElementById("filter-from");
const filterTo = document.getElementById("filter-to");

const transactionSubmit = document.getElementById("transaction-submit");
const transactionFormTitle = document.getElementById("transaction-form-title");
const cancelEditButton = document.getElementById("cancel-edit");
const historySummary = document.getElementById("history-summary");


function getLocalDateString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


function escapeTransactionText(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const replacements = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return replacements[character];
    });
}


function formatTransactionDate(dateString) {
    const date = new Date(`${dateString}T00:00:00`);

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}


function createTransactionId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }

    return `transaction-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}



function resetTransactionForm() {
    transactionForm.reset();

    transactionDate.value = getLocalDateString();
    transactionType.value = "income";

    editingTransactionId = null;

    transactionFormTitle.textContent = "Add an entry";
    transactionSubmit.innerHTML = "<span>✦</span> Save entry";

    cancelEditButton.classList.add("hidden");
}



function renderTransactions() {
    if (!transactionList) return;

    const searchText = transactionSearch.value.trim().toLowerCase();
    const selectedCategory = filterCategory.value;
    const fromDate = filterFrom.value;
    const toDate = filterTo.value;

    const allTransactions = [...appData.transactions];

    const filteredTransactions = allTransactions
        .filter(transaction => {
            const matchesSearch =
                !searchText ||
                transaction.category.toLowerCase().includes(searchText) ||
                (transaction.note || "").toLowerCase().includes(searchText);

            const matchesCategory =
                !selectedCategory ||
                transaction.category === selectedCategory;

            const matchesFrom =
                !fromDate || transaction.date >= fromDate;

            const matchesTo =
                !toDate || transaction.date <= toDate;

            return (
                matchesSearch &&
                matchesCategory &&
                matchesFrom &&
                matchesTo
            );
         })
         .sort((a, b) => {
             const dateOrder = b.date.localeCompare(a.date);

             if (dateOrder !== 0) return dateOrder;

             return (b.createdAt || 0) - (a.createdAt || 0);
         });
    const income = filteredTransactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const expenses = filteredTransactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    historySummary.textContent =
        `${filteredTransactions.length} entries · ` +
        `Received ₹${income.toLocaleString("en-IN")} · ` +
        `Spent ₹${expenses.toLocaleString("en-IN")}`;

    if (filteredTransactions.length === 0) {
        transactionList.innerHTML = `
            <div class="empty-history">
                <span>✧</span>
                <strong>Your money story starts here.</strong>
                <p>No matching entries found. Try another filter or add an entry.</p>
            </div>
        `;

        return;
    }

    transactionList.innerHTML = filteredTransactions.map(transaction => {
        const isIncome = transaction.type === "income";
        const symbol = isIncome ? "↗" : "↘";
        const sign = isIncome ? "+" : "−";

        return `
            <article class="transaction-item">
                <div class="transaction-symbol ${transaction.type}">
                    ${symbol}
                </div>

                <div class="transaction-details">
                    <strong>${escapeTransactionText(transaction.category)}</strong>
                    <small>
                        ${formatTransactionDate(transaction.date)}
                        ${transaction.note
                ? ` · ${escapeTransactionText(transaction.note)}`
                : ""}
                    </small>
                </div>

                <div class="transaction-right">
                    <div class="transaction-amount ${transaction.type}">
                        ${sign}₹${Number(transaction.amount).toLocaleString("en-IN")}
                    </div>

                    <div class="transaction-actions">
                        <button type="button" data-edit="${escapeTransactionText(transaction.id)}">
                            Edit
                        </button>
                        <button type="button" data-delete="${escapeTransactionText(transaction.id)}">
                            Delete
                        </button>
                    </div>
                </div>
            </article>
        `;
    }).join("");
}



function refreshMoneyWise() {
    renderTransactions();
    renderDashboard();
    renderLivingGarden();
    renderWishJar();
    renderSampleSpendingChart();

    if (typeof renderMonthlyBudget === "function") {
        renderMonthlyBudget();
    }

    if (typeof renderNoSpendStreak === "function") {
        renderNoSpendStreak();
    }

    if (typeof renderAchievements === "function") {
        renderAchievements();
    }
}



transactionForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const date = transactionDate.value;
    const type = transactionType.value;
    const category = transactionCategory.value;
    const amount = Number(transactionAmount.value);
    const note = transactionNote.value.trim();

    if (!date || !category || !type || !transactionAmount.value.trim()) {
        alert("Please complete all required fields.");
        return;
    }

    const [year, month, day] = date.split("-").map(Number);
    const parsedDate = new Date(year, month - 1, day);

    if (
        parsedDate.getFullYear() !== year ||
        parsedDate.getMonth() !== month - 1 ||
        parsedDate.getDate() !== day
    ) {
        alert("Please enter a valid date.");
        return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter an amount greater than ₹0.");
        return;
    }

    const isNewTransaction = !editingTransactionId;

    const transactionData = {
    date,
    type,
    category,
    amount,
    note,
    createdAt: Date.now()
};

    if (editingTransactionId) {
        const index = appData.transactions.findIndex(
            item => item.id === editingTransactionId
        );

        if (index !== -1) {
            appData.transactions[index] = {
                ...appData.transactions[index],
                ...transactionData
            };
        }
    } else {
        appData.transactions.push({
            id: createTransactionId(),
            ...transactionData
        });
    }

    if (!saveData()) return;


    // Unlock transaction achievements
    if (isNewTransaction) {
    const transactionCount = appData.transactions.length;

    if (transactionCount >= 1) {
        unlockAchievement("first_transaction");
    }

    if (transactionCount >= 10) {
        unlockAchievement("transactions_10");
    }

    if (transactionCount >= 50) {
        unlockAchievement("transactions_50");
    }

    if (transactionCount >= 100) {
        unlockAchievement("transactions_100");
    }
}
        

    resetTransactionForm();
    refreshMoneyWise();
});


    transactionList.addEventListener("click", function (event) {
        const editButton = event.target.closest("[data-edit]");
        const deleteButton = event.target.closest("[data-delete]");

        if (editButton) {
            const transaction = appData.transactions.find(
                item => item.id === editButton.dataset.edit
            );

            if (!transaction) return;

            editingTransactionId = transaction.id;

            transactionDate.value = transaction.date;
            transactionType.value = transaction.type;
            transactionCategory.value = transaction.category;
            transactionAmount.value = transaction.amount;
            transactionNote.value = transaction.note || "";

            transactionFormTitle.textContent = "Edit your entry";
            transactionSubmit.innerHTML = "<span>✦</span> Update entry";
            cancelEditButton.classList.remove("hidden");

            scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

        if (deleteButton) {
            const id = deleteButton.dataset.delete;

            const confirmed = window.confirm(
                "Are you sure you want to delete this transaction?"
            );

            if (!confirmed) return;

            const previousTransactions = [...appData.transactions];

            appData.transactions = appData.transactions.filter(
                item => item.id !== id
            );

            if (!saveData()) {
                appData.transactions = previousTransactions;
                return;
            }

            if (editingTransactionId === id) {
                resetTransactionForm();
            }

            refreshMoneyWise();
        }
    });


    cancelEditButton.addEventListener("click", resetTransactionForm);

    transactionSearch.addEventListener("input", renderTransactions);
    filterCategory.addEventListener("change", renderTransactions);
    filterFrom.addEventListener("change", renderTransactions);
    filterTo.addEventListener("change", renderTransactions);


    // Initial date and history display
    transactionDate.value = getLocalDateString();
    renderTransactions();

    /* =====================================
       LIVING GARDEN INTERACTIONS
    ===================================== */

    function renderLivingGarden() {
        const garden = document.getElementById("celestial-garden");
        const caption = document.getElementById("garden-caption");

        if (!garden) return;

        // Find the user's first savings goal
        const goal = appData.goals?.[0];

        let progress = 0;

        if (goal && Number(goal.targetAmount) > 0) {
            progress = Math.min(
                100,
                Math.max(
                    0,
                    (Number(goal.savedAmount || 0) /
                        Number(goal.targetAmount)) * 100
                )
            );
        }

        let stage = 0;

        if (progress >= 100) stage = 100;
        else if (progress >= 75) stage = 75;
        else if (progress >= 50) stage = 50;
        else if (progress >= 25) stage = 25;

        garden.dataset.growth = String(stage);

        const messages = {
            0: "Every great garden begins with a little seed. 🌱",
            25: "Your little seed is growing. Keep going! 🍃",
            50: "Look! Your garden is beginning to bloom. 🌸",
            75: "Your savings are flourishing beautifully. ✨",
            100: "A full bloom! You've reached your savings goal! 🌺"
        };

        caption.textContent = messages[stage];
    }


    // Garden interaction
    const gardenButton = document.getElementById("garden-message-button");

    if (gardenButton) {
        gardenButton.addEventListener("click", function () {
            const captions = [
                "Small steps can grow into wonderful things. 🌱",
                "Your money has a story. You're writing it. ✨",
                "A little saving today can become a big possibility tomorrow. 🌙",
                "Your garden grows one thoughtful choice at a time. 🌸"
            ];

            const caption = document.getElementById("garden-caption");

            const randomMessage =
                captions[Math.floor(Math.random() * captions.length)];

            caption.textContent = randomMessage;
        });
    }


    // Update the garden whenever financial data changes
    renderLivingGarden();

    /* =========================================
       WISH JAR: GOALS AND SAVINGS ENGINE
    ========================================= */

    function wishMoney(amount) {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number(amount) || 0);
    }

    function getActiveWish() {
        return appData.goals?.[0] || null;
    }

    function getWishBalance() {
        const transactions = appData.transactions || [];

        const income = transactions
            .filter(item => item.type === "income")
            .reduce((sum, item) => sum + Number(item.amount || 0), 0);

        const expenses = transactions
            .filter(item => item.type === "expense")
            .reduce((sum, item) => sum + Number(item.amount || 0), 0);

        return income - expenses;
    }

    function renderWishJar() {
        const goal = getActiveWish();

        const name = document.getElementById("wish-display-name");
        const message = document.getElementById("wish-display-message");
        const liquid = document.getElementById("jar-liquid");
        const percentageText = document.getElementById("wish-percentage");
        const progressFill = document.getElementById("wish-progress-fill");
        const savedText = document.getElementById("wish-saved");
        const targetText = document.getElementById("wish-target");
        const remainingText = document.getElementById("wish-remaining");
        const deadline = document.getElementById("wish-deadline");
        const createButton = document.getElementById("create-wish-button");
        const addButton = document.getElementById("add-wish-money-button");

        if (!name || !liquid) return;

        if (!goal) {
            name.textContent = "Your first wish awaits";
            message.textContent = "Give your little dream a place to grow.";

            liquid.style.height = "0%";
            percentageText.textContent = "0%";
            progressFill.style.width = "0%";

            savedText.textContent = wishMoney(0);
            targetText.textContent = wishMoney(0);
            remainingText.textContent = wishMoney(0);

            deadline.textContent = "Your next adventure starts here.";

            createButton.hidden = false;
            addButton.hidden = true;
            return;
        }

        const target = Number(goal.targetAmount) || 0;
        const saved = Number(goal.savedAmount) || 0;
        const remaining = Math.max(0, target - saved);

        const progress = target > 0
            ? Math.min(100, Math.max(0, (saved / target) * 100))
            : 0;

        name.textContent = goal.name || goal.title || "Your special wish";

         if (progress >= 100) {
             message.textContent = "Your wish has bloomed! What a beautiful achievement. ✨";
             createButton.hidden = false;
             createButton.textContent = "✦ Create a new wish";

         } else if (progress >= 75) {
             createButton.hidden = true;
             message.textContent = "Your dream is almost within reach!";

         } else if (progress >= 50) {
             createButton.hidden = true;
             message.textContent = "Look how far your little wish has grown!";

         } else if (progress >= 25) {
             createButton.hidden = true;
             message.textContent = "Your first little milestone is blooming!";

         } else {
             createButton.hidden = true;
             message.textContent = "Every contribution brings you a little closer.";
         }
        liquid.style.height = progress + "%";
        percentageText.textContent = Math.floor(progress) + "%";
        progressFill.style.width = progress + "%";

        savedText.textContent = wishMoney(saved);
        targetText.textContent = wishMoney(target);
        remainingText.textContent = wishMoney(remaining);

        if (goal.targetDate) {
            const date = new Date(goal.targetDate + "T00:00:00");
            deadline.textContent = "Your wish date: " +
                date.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                });
        } else {
            deadline.textContent = "";
        }

        createButton.hidden = true;
        addButton.hidden = progress >= 100;

        const jar = document.getElementById("wish-jar-stage");

        if (jar) {
            jar.dataset.progress = String(Math.floor(progress));
        }
    }

    /* Open and close forms */

    const createWishButton =
        document.getElementById("create-wish-button");

    const addWishMoneyButton =
        document.getElementById("add-wish-money-button");

    const wishFormPanel =
        document.getElementById("wish-form-panel");

    const contributionPanel =
        document.getElementById("wish-contribution-panel");

    const cancelWishButton =
        document.getElementById("cancel-wish-button");

    const cancelContributionButton =
        document.getElementById("cancel-contribution-button");

    const wishForm =
        document.getElementById("wish-form");

    const contributionForm =
        document.getElementById("wish-contribution-form");

    const wishFeedback =
        document.getElementById("wish-feedback");

    function closeWishForms() {
        wishFormPanel.hidden = true;
        contributionPanel.hidden = true;
    }

    if (createWishButton) {
        createWishButton.addEventListener("click", () => {
            closeWishForms();
            wishFormPanel.hidden = false;
            wishFormPanel.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        });
    }

    if (addWishMoneyButton) {
        addWishMoneyButton.addEventListener("click", () => {
            closeWishForms();
            contributionPanel.hidden = false;
            contributionPanel.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        });
    }

    if (cancelWishButton) {
        cancelWishButton.addEventListener("click", closeWishForms);
    }

    if (cancelContributionButton) {
        cancelContributionButton.addEventListener("click", closeWishForms);
    }

    /* Create a wish */

    if (wishForm) {
        wishForm.addEventListener("submit", function (event) {
            event.preventDefault();

            if (getActiveWish()) {
                wishFeedback.textContent =
                    "You already have a wish in your jar.";
                return;
            }

            const name = document
                .getElementById("wish-name-input").value.trim();

            const target = Number(document
                .getElementById("wish-target-input").value);

            const date = document
                .getElementById("wish-date-input").value;

            if (!name || !Number.isFinite(target) || target <= 0 || !date) {
                wishFeedback.textContent =
                    "Please complete all the fields correctly.";
                return;
            }

            const [year, month, day] = date.split("-").map(Number);
            const chosenDate = new Date(year, month - 1, day);
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            if (
                chosenDate.getFullYear() !== year ||
                chosenDate.getMonth() !== month - 1 ||
                chosenDate.getDate() !== day ||
                chosenDate < today
            ) {
                wishFeedback.textContent =
                    "Please choose today or a future date.";
                return;
            }

            appData.goals.push({
                id: "wish-" + Date.now(),
                name: name,
                targetAmount: target,
                targetDate: date,
                savedAmount: 0
            });

            saveData();

            if (appData.goals.length >= 1) {
                unlockAchievement("first_goal_created");
            }

            if (appData.goals.length >= 3) {
                unlockAchievement("goals_3");
            }

            saveData();
            closeWishForms();
            wishForm.reset();

            wishFeedback.textContent =
                "Your wish has been planted. Let it grow! ✨";

            refreshMoneyWise();
        });
    }

    /* Add savings to the jar */

    if (contributionForm) {
        contributionForm.addEventListener("submit", function (event) {
            event.preventDefault();

            const goal = getActiveWish();

            if (!goal) return;

            const input = document.getElementById("wish-contribution-input");
            const amount = Number(input.value);

            if (!Number.isFinite(amount) || amount <= 0) {
                wishFeedback.textContent =
                    "Please enter a valid positive amount.";
                return;
            }

            const saved = Number(goal.savedAmount) || 0;
            const target = Number(goal.targetAmount) || 0;
            const remaining = Math.max(0, target - saved);

            if (amount > remaining) {
                wishFeedback.textContent =
                    "That is more than your remaining goal amount.";
                return;
            }

            const availableBalance = getWishBalance() - saved;

            if (amount > availableBalance) {
                wishFeedback.textContent =
                    "You don't have enough unallocated balance for that contribution yet.";
                return;
            }

            goal.savedAmount = saved + amount;

            saveData();

            closeWishForms();
            contributionForm.reset();

            wishFeedback.textContent =
                "A little more magic has entered your jar! ✨";

            const jar = document.getElementById("wish-jar-stage");

            if (jar) {
                jar.classList.remove("jar-celebration");
                void jar.offsetWidth;
                jar.classList.add("jar-celebration");
            }

            refreshMoneyWise();
        });
    }

    /* Set the earliest date for a new wish */

    const wishDateInput = document.getElementById("wish-date-input");

    if (wishDateInput) {
        const now = new Date();

        const localToday =
            now.getFullYear() + "-" +
            String(now.getMonth() + 1).padStart(2, "0") + "-" +
            String(now.getDate()).padStart(2, "0");

        wishDateInput.min = localToday;
    }

    /* First render */

    renderWishJar();



    function renderSampleSpendingChart() {
        const chart = document.querySelector(
            ".spending-card .donut-chart"
        );

        const legend = document.querySelector(
            ".spending-card .donut-legend"
        );

        const totalElement = document.querySelector(
            ".spending-card .donut-hole strong"
        );

        if (!chart || !legend || !totalElement) return;

        const colors = [
            "#A89BDB",
            "#78B6A4",
            "#D9AE83",
            "#849BC9",
            "#C78FA8",
            "#8CB7C9",
            "#B6C58A",
            "#D49A8C"
        ];

        const expenses = appData.transactions.filter(
            transaction => transaction.type === "expense"
        );

        const categoryTotals = {};

        expenses.forEach(transaction => {
            const category = transaction.category;

            categoryTotals[category] =
                (categoryTotals[category] || 0) +
                Number(transaction.amount);
        });

        const categories = Object.entries(categoryTotals)
            .map(([name, amount], index) => ({
                name,
                amount,
                color: colors[index % colors.length]
            }))
            .sort((a, b) => b.amount - a.amount);

        const total = categories.reduce(
            (sum, item) => sum + item.amount, 0
        );

        totalElement.textContent =
            "₹" + total.toLocaleString("en-IN");

        if (total === 0) {

            chart.style.background =
                "conic-gradient(#263746 0% 100%)";

            legend.innerHTML = `
            <p class="insight-subtitle">
                No expenses recorded yet.
                Your spending story will appear here.
            </p>
        `;

            return;
        }

        let currentPercentage = 0;

        const gradientParts = categories.map(item => {

            const percentage = (item.amount / total) * 100;

            const start = currentPercentage;
            currentPercentage += percentage;

            return `${item.color} ${start}% ${currentPercentage}%`;
        });

        chart.style.background =
            `conic-gradient(${gradientParts.join(", ")})`;

        legend.innerHTML = categories.map(item => {

            const percentage = (item.amount / total) * 100;

            return `
            <div class="legend-item">
                <span class="legend-dot"
                    style="background: ${item.color}">
                </span>

                <span class="legend-name">
                    ${item.name}
                    <small>${percentage.toFixed(1)}%</small>
                </span>

                <strong>
                    ₹${item.amount.toLocaleString("en-IN")}
                </strong>
            </div>
        `;

        }).join("");
    }
    function renderMonthlyChart() {
        const container = document.getElementById("monthly-chart");

        if (!container) return;

        const monthlyData = {};

        appData.transactions.forEach(transaction => {

            const date = new Date(transaction.date);

            if (isNaN(date)) return;

            const monthKey =
                `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

            if (!monthlyData[monthKey]) {
                monthlyData[monthKey] = {
                    income: 0,
                    expense: 0
                };
            }

            if (transaction.type === "income") {
                monthlyData[monthKey].income += Number(transaction.amount);
            } else if (transaction.type === "expense") {
                monthlyData[monthKey].expense += Number(transaction.amount);
            }

        });

        const months = Object.keys(monthlyData).sort();

        if (months.length === 0) {
            container.innerHTML = `
            <p class="insight-subtitle">
                Your monthly comparison will appear
                after you record transactions.
            </p>
        `;
            return;
        }

        container.innerHTML = `
        <div class="monthly-chart-legend">
            <span>🟢 Money in</span>
            <span>🌸 Money out</span>
        </div>

        <div class="monthly-bars">
            ${months.map(month => {

            const data = monthlyData[month];

            const maximum = Math.max(
                ...months.flatMap(m => [
                    monthlyData[m].income,
                    monthlyData[m].expense
                ]),
                1
            );

            const incomeHeight =
                (data.income / maximum) * 100;

            const expenseHeight =
                (data.expense / maximum) * 100;

            const label = new Date(
                month + "-01"
            ).toLocaleDateString("en-IN", {
                month: "short",
                year: "2-digit"
            });

            return `
                    <div class="month-column">

                        <div class="month-bars">
                            <div class="bar income-bar"
                                style="height: ${incomeHeight}%"
                                title="Income: ₹${data.income}">
                            </div>

                            <div class="bar expense-bar"
                                style="height: ${expenseHeight}%"
                                title="Expenses: ₹${data.expense}">
                            </div>
                        </div>

                        <span class="month-label">${label}</span>

                    </div>
                `;

        }).join("")}
        </div>
    `;
    }



    // SIDEBAR NAVIGATION
    document.querySelectorAll(".nav-link").forEach(link => {
        link.addEventListener("click", () => {
            showPage(link.dataset.page);
        });
    });

    const smartBell = document.getElementById("smart-bell");
    const alertOverlay = document.getElementById("alert-overlay");
    const closeAlerts = document.getElementById("close-alerts");

    if (smartBell && alertOverlay && closeAlerts) {

        smartBell.addEventListener("click", () => {
            alertOverlay.classList.add("open");
        });

        closeAlerts.addEventListener("click", () => {
            alertOverlay.classList.remove("open");
        });

        alertOverlay.addEventListener("click", (event) => {
            if (event.target === alertOverlay) {
                alertOverlay.classList.remove("open");
            }
        });

    }

    const saveMonthlyBudgetButton = document.getElementById("save-monthly-budget");

    if (saveMonthlyBudgetButton) {
        saveMonthlyBudgetButton.addEventListener("click", () => {

            const input = document.getElementById("monthly-budget-input");
            const amount = Number(input.value);

            if (!input.value.trim() || !Number.isFinite(amount) || amount <= 0) {
                alert("Please enter a valid monthly budget greater than ₹0.");
                return;
            }
            appData.settings.monthlyBudget = amount;

            saveData();
            renderMonthlyBudget();

            alert("Your monthly budget has been saved! ✦");
        });
    }
    // =================================
    // NO-SPEND STREAK BUTTON
    // =================================

    
// =================================
// NO-SPEND STREAK BUTTON
// =================================

const noSpendButton = document.getElementById("mark-no-spend");

if (noSpendButton) {
    noSpendButton.addEventListener("click", () => {

        const today = new Date().toLocaleDateString("en-CA");

        const spentToday = appData.transactions.some(transaction =>
            transaction.type === "expense" &&
            transaction.date === today
        );

        if (spentToday) {
            document.getElementById("streak-feedback").textContent =
                "You recorded an expense today, so this day can't count.";
            return;
        }

        if (appData.noSpendDays.includes(today)) return;

        appData.noSpendDays.push(today);

        saveData();
        renderNoSpendStreak();

        document.getElementById("streak-feedback").textContent =
            "Today's no-spend day has been recorded! ✦";
    });
}