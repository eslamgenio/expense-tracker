// Global variables
let editingExpenseId = null;
let currentBudgetMonth = new Date().getMonth() + 1;
let currentBudgetYear = new Date().getFullYear();
let allExpenses = []; // Store all expenses for client-side filtering
let activeFilters = {
    search: '',
    dateFilter: null,
    startDate: null,
    endDate: null
};

// Chart instances
let spendingTrendsChart = null;
let categoryPieChart = null;
let budgetComparisonChart = null;

// Current user data
let currentUser = null;

// Authentication Functions

async function checkAuthentication() {
    try {
        const response = await fetch('/api/auth/me');
        return response.ok;
    } catch (error) {
        console.error('Error checking authentication:', error);
        return false;
    }
}

async function loadCurrentUser() {
    try {
        const response = await fetch('/api/auth/me');
        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
            // Display user email in header
            const userEmailElement = document.getElementById('currentUserEmail');
            if (userEmailElement) {
                userEmailElement.textContent = currentUser.email;
            }
        }
    } catch (error) {
        console.error('Error loading current user:', error);
    }
}

async function logout() {
    try {
        const response = await fetch('/api/auth/logout', {
            method: 'POST'
        });

        if (response.ok) {
            // Redirect to login page
            window.location.href = '/login';
        } else {
            alert('Logout failed. Please try again.');
        }
    } catch (error) {
        console.error('Error logging out:', error);
        alert('Logout failed. Please try again.');
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', async function() {
    // Check authentication first
    const isAuthenticated = await checkAuthentication();

    if (!isAuthenticated) {
        // Redirect to login if not authenticated
        window.location.href = '/login';
        return;
    }

    // Load current user info
    await loadCurrentUser();

    setTodayDate();
    initializeBudgetSelectors();
    setupEventListeners();

    // Load dashboard content by default
    loadDashboardContent();

    // Load expenses tab content
    loadExpenses();

    // Load settings tab content
    loadBudgetStatus();
    loadRecurringExpenses();
});

// Set today's date as default
function setTodayDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('date').value = today;
}

// Initialize budget month/year selectors
function initializeBudgetSelectors() {
    const yearSelect = document.getElementById('budgetYear');
    const currentYear = new Date().getFullYear();

    // Populate year selector (current year +/- 2 years)
    for (let year = currentYear - 2; year <= currentYear + 2; year++) {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        if (year === currentYear) option.selected = true;
        yearSelect.appendChild(option);
    }

    // Set current month
    document.getElementById('budgetMonth').value = currentBudgetMonth;
}

// Tab Switching
function switchTab(tabName) {
    // Remove active class from all tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    // Add active class to selected tab
    const selectedBtn = document.querySelector(`[data-tab="${tabName}"]`);
    const selectedContent = document.getElementById(`${tabName}-tab`);

    if (selectedBtn && selectedContent) {
        selectedBtn.classList.add('active');
        selectedContent.classList.add('active');

        // Load content based on tab
        if (tabName === 'dashboard') {
            loadDashboardContent();
        }
    }
}

// Load recent expenses for dashboard (limit 5)
async function loadRecentExpenses() {
    try {
        const response = await fetch('/api/expenses');

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const expenses = await response.json();

        // Get only the first 5 expenses
        const recentExpenses = expenses.slice(0, 5);

        displayRecentExpenses(recentExpenses);
    } catch (error) {
        console.error('Error loading recent expenses:', error);
        document.getElementById('recentExpensesList').innerHTML =
            '<div class="empty-state"><p>Failed to load recent expenses</p></div>';
    }
}

// Display recent expenses in dashboard
function displayRecentExpenses(expenses) {
    const container = document.getElementById('recentExpensesList');

    if (expenses.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No expenses yet. Start tracking!</p></div>';
        return;
    }

    container.innerHTML = expenses.map(expense => `
        <div class="expense-item">
            <div class="expense-description">${expense.description}</div>
            <div class="expense-category">${expense.category}</div>
            <div class="expense-amount">$${expense.amount.toFixed(2)}</div>
            <div class="expense-date">${formatDate(expense.date)}</div>
            <div class="expense-actions">
                <button class="btn btn-edit" onclick="editExpenseFromDashboard(${expense.id})">Edit</button>
                <button class="btn btn-danger" onclick="deleteExpense(${expense.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

// Edit expense from dashboard (switches to expenses tab)
function editExpenseFromDashboard(id) {
    switchTab('expenses');
    setTimeout(() => editExpense(id), 100);
}

// Load dashboard content
function loadDashboardContent() {
    loadStats();
    loadRecentExpenses();
    loadDashboardBudgetStatus();
    loadCharts();
    loadUpcomingRecurring();
}

// Load budget status for dashboard
async function loadDashboardBudgetStatus() {
    try {
        const response = await fetch(`/api/budget-status?month=${currentBudgetMonth}&year=${currentBudgetYear}`);
        const data = await response.json();

        displayDashboardBudgetStatus(data.budgets);
    } catch (error) {
        console.error('Error loading dashboard budget status:', error);
        document.getElementById('dashboardBudgetStatus').innerHTML =
            '<div class="empty-state"><p>Failed to load budget status</p></div>';
    }
}

// Display budget status on dashboard (top 3 only)
function displayDashboardBudgetStatus(budgets) {
    const container = document.getElementById('dashboardBudgetStatus');

    if (budgets.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No budgets set. <a href="#" onclick="switchTab(\'settings\'); return false;">Set up budgets</a></p></div>';
        return;
    }

    // Show only top 3 budgets
    const topBudgets = budgets.slice(0, 3);

    container.innerHTML = topBudgets.map(budget => {
        const statusClass = `budget-status-${budget.status}`;
        const progressWidth = Math.min(budget.percentage, 100);

        return `
            <div class="budget-item ${statusClass}">
                <div class="budget-item-header">
                    <h4>${budget.category}</h4>
                </div>
                <div class="budget-info">
                    <div class="budget-numbers">
                        <span class="budget-spent">Spent: $${budget.spent.toFixed(2)}</span>
                        <span class="budget-total">Budget: $${budget.budget.toFixed(2)}</span>
                        <span class="budget-remaining ${budget.remaining < 0 ? 'over-budget' : ''}">
                            ${budget.remaining >= 0 ? 'Remaining' : 'Over'}: $${Math.abs(budget.remaining).toFixed(2)}
                        </span>
                    </div>
                    <div class="budget-progress-bar">
                        <div class="budget-progress-fill" style="width: ${progressWidth}%"></div>
                    </div>
                    <div class="budget-percentage">${budget.percentage}% used</div>
                </div>
            </div>
        `;
    }).join('');

    if (budgets.length > 3) {
        container.innerHTML += '<p style="text-align: center; margin-top: 10px;"><a href="#" onclick="switchTab(\'settings\'); return false;">View all budgets</a></p>';
    }
}

// Setup event listeners
function setupEventListeners() {
    // Logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }

    // Tab navigation
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.getAttribute('data-tab');
            switchTab(tabName);
        });
    });

    // Form submission
    document.getElementById('expenseForm').addEventListener('submit', handleFormSubmit);

    // Filter buttons
    document.getElementById('filterBtn').addEventListener('click', filterExpenses);

    // Cancel edit button
    document.getElementById('cancelEdit').addEventListener('click', cancelEdit);

    // Export/Import buttons
    document.getElementById('exportBtn').addEventListener('click', exportToCSV);
    document.getElementById('selectFileBtn').addEventListener('click', () => {
        document.getElementById('csvFile').click();
    });
    document.getElementById('csvFile').addEventListener('change', handleFileSelect);
    document.getElementById('importForm').addEventListener('submit', importFromCSV);

    // Budget form and selectors
    document.getElementById('budgetForm').addEventListener('submit', handleBudgetSubmit);
    document.getElementById('budgetMonth').addEventListener('change', () => {
        currentBudgetMonth = parseInt(document.getElementById('budgetMonth').value);
        loadBudgetStatus();
        loadDashboardBudgetStatus();
    });
    document.getElementById('budgetYear').addEventListener('change', () => {
        currentBudgetYear = parseInt(document.getElementById('budgetYear').value);
        loadBudgetStatus();
        loadDashboardBudgetStatus();
    });

    // Search and filter event listeners
    document.getElementById('searchBtn').addEventListener('click', performSearch);
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });

    // Quick filter buttons
    document.querySelectorAll('.btn-quick-filter').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const filter = btn.getAttribute('data-filter');
            applyQuickFilter(filter, btn);
        });
    });

    // Clear all filters
    document.getElementById('clearAllFiltersBtn').addEventListener('click', clearAllFilters);

    // Recurring expenses event listeners
    document.getElementById('recurringForm').addEventListener('submit', handleRecurringSubmit);
    document.getElementById('processRecurringBtn').addEventListener('click', processRecurringExpenses);
}

// Handle form submission (add or update)
async function handleFormSubmit(e) {
    e.preventDefault();

    const formData = {
        description: document.getElementById('description').value,
        amount: parseFloat(document.getElementById('amount').value),
        category: document.getElementById('category').value,
        date: document.getElementById('date').value
    };

    try {
        let response;
        if (editingExpenseId) {
            // Update existing expense
            response = await fetch(`/api/expenses/${editingExpenseId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });
        } else {
            // Add new expense
            response = await fetch('/api/expenses', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });
        }

        if (response.ok) {
            resetForm();
            loadExpenses();
            loadStats();
            loadBudgetStatus();
            loadRecentExpenses();
            loadDashboardBudgetStatus();
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to save expense');
    }
}

// Load and display expenses
async function loadExpenses(startDate = null, endDate = null) {
    try {
        let url = '/api/expenses';
        const params = new URLSearchParams();

        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);

        if (params.toString()) {
            url += '?' + params.toString();
        }

        const response = await fetch(url);
        const expenses = await response.json();

        // Store all expenses for filtering
        allExpenses = expenses;

        // Apply any active filters
        applyAllFilters();
    } catch (error) {
        console.error('Error loading expenses:', error);
        document.getElementById('expensesList').innerHTML =
            '<div class="empty-state"><p>Failed to load expenses</p></div>';
    }
}

// Display expenses in the list
function displayExpenses(expenses) {
    const container = document.getElementById('expensesList');

    if (expenses.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No expenses found. Add your first expense!</p></div>';
        return;
    }

    container.innerHTML = expenses.map(expense => `
        <div class="expense-item">
            <div class="expense-description">${expense.description}</div>
            <div class="expense-amount">$${expense.amount.toFixed(2)}</div>
            <div class="expense-category">${expense.category}</div>
            <div class="expense-date">${formatDate(expense.date)}</div>
            <div class="expense-actions">
                <button class="btn btn-edit" onclick="editExpense(${expense.id})">Edit</button>
                <button class="btn btn-danger" onclick="deleteExpense(${expense.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

// Load and display statistics
async function loadStats() {
    try {
        const response = await fetch('/api/stats');
        const stats = await response.json();

        // Update total expenses
        document.getElementById('totalExpenses').textContent =
            '$' + stats.total.toFixed(2);

        // Update expense count
        document.getElementById('expenseCount').textContent = stats.count;

        // Update average expense
        const average = stats.count > 0 ? stats.total / stats.count : 0;
        document.getElementById('avgExpense').textContent =
            '$' + average.toFixed(2);

        // Display category breakdown
        displayCategoryBreakdown(stats.by_category);
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Display category breakdown
function displayCategoryBreakdown(categories) {
    const container = document.getElementById('categoryBreakdown');

    if (Object.keys(categories).length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No expenses by category yet</p></div>';
        return;
    }

    container.innerHTML = Object.entries(categories)
        .sort((a, b) => b[1] - a[1])
        .map(([category, amount]) => `
            <div class="category-item">
                <span class="category-name">${category}</span>
                <span class="category-amount">$${amount.toFixed(2)}</span>
            </div>
        `).join('');
}

// Edit expense
async function editExpense(id) {
    try {
        const response = await fetch('/api/expenses');
        const expenses = await response.json();
        const expense = expenses.find(e => e.id === id);

        if (expense) {
            document.getElementById('description').value = expense.description;
            document.getElementById('amount').value = expense.amount;
            document.getElementById('category').value = expense.category;
            document.getElementById('date').value = expense.date;

            editingExpenseId = id;
            document.getElementById('cancelEdit').style.display = 'inline-block';
            document.querySelector('.btn-primary').textContent = 'Update Expense';

            // Scroll to form
            document.getElementById('expenseForm').scrollIntoView({ behavior: 'smooth' });
        }
    } catch (error) {
        console.error('Error loading expense for edit:', error);
        alert('Failed to load expense for editing');
    }
}

// Cancel edit mode
function cancelEdit() {
    resetForm();
}

// Delete expense
async function deleteExpense(id) {
    if (!confirm('Are you sure you want to delete this expense?')) {
        return;
    }

    try {
        const response = await fetch(`/api/expenses/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            loadExpenses();
            loadStats();
            loadBudgetStatus();
            loadRecentExpenses();
            loadDashboardBudgetStatus();
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error deleting expense:', error);
        alert('Failed to delete expense');
    }
}

// Filter expenses by date range
function filterExpenses() {
    const startDateStr = document.getElementById('startDate').value;
    const endDateStr = document.getElementById('endDate').value;

    if (startDateStr && endDateStr && startDateStr > endDateStr) {
        alert('Start date must be before end date');
        return;
    }

    // Clear quick filter active state
    document.querySelectorAll('.btn-quick-filter').forEach(btn => {
        btn.classList.remove('active');
    });

    // Set custom date filter
    activeFilters.dateFilter = null;
    activeFilters.startDate = startDateStr ? new Date(startDateStr) : null;
    activeFilters.endDate = endDateStr ? new Date(endDateStr) : null;

    applyAllFilters();
    updateActiveFiltersDisplay();
}

// Clear filters
function clearFilters() {
    document.getElementById('startDate').value = '';
    document.getElementById('endDate').value = '';
    loadExpenses();
}

// Search and Filter Functions

// Perform text search
function performSearch() {
    const searchTerm = document.getElementById('searchInput').value.trim().toLowerCase();
    activeFilters.search = searchTerm;
    applyAllFilters();
    updateActiveFiltersDisplay();
}

// Apply quick date filter
function applyQuickFilter(filterType, buttonElement) {
    // Remove active class from all buttons
    document.querySelectorAll('.btn-quick-filter').forEach(btn => {
        btn.classList.remove('active');
    });

    // Add active class to clicked button
    if (buttonElement) {
        buttonElement.classList.add('active');
    }

    const today = new Date();
    let startDate = null;
    let endDate = null;

    switch (filterType) {
        case 'today':
            startDate = new Date(today);
            endDate = new Date(today);
            break;
        case 'week':
            startDate = new Date(today);
            startDate.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)
            endDate = new Date(today);
            break;
        case 'month':
            startDate = new Date(today.getFullYear(), today.getMonth(), 1);
            endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
            break;
        case 'last30':
            startDate = new Date(today);
            startDate.setDate(today.getDate() - 30);
            endDate = new Date(today);
            break;
        case 'year':
            startDate = new Date(today.getFullYear(), 0, 1);
            endDate = new Date(today.getFullYear(), 11, 31);
            break;
        case 'all':
            startDate = null;
            endDate = null;
            break;
    }

    activeFilters.dateFilter = filterType;
    activeFilters.startDate = startDate;
    activeFilters.endDate = endDate;

    // Clear custom date inputs
    document.getElementById('startDate').value = '';
    document.getElementById('endDate').value = '';

    applyAllFilters();
    updateActiveFiltersDisplay();
}

// Apply all active filters
function applyAllFilters() {
    let filteredExpenses = [...allExpenses];

    // Apply text search filter
    if (activeFilters.search) {
        filteredExpenses = filteredExpenses.filter(expense => {
            const searchLower = activeFilters.search.toLowerCase();
            return (
                expense.description.toLowerCase().includes(searchLower) ||
                expense.category.toLowerCase().includes(searchLower) ||
                expense.amount.toString().includes(searchLower)
            );
        });
    }

    // Apply date filter
    if (activeFilters.startDate || activeFilters.endDate) {
        filteredExpenses = filteredExpenses.filter(expense => {
            const expenseDate = new Date(expense.date);
            let matches = true;

            if (activeFilters.startDate) {
                const start = new Date(activeFilters.startDate);
                start.setHours(0, 0, 0, 0);
                const expDate = new Date(expenseDate);
                expDate.setHours(0, 0, 0, 0);
                matches = matches && expDate >= start;
            }

            if (activeFilters.endDate) {
                const end = new Date(activeFilters.endDate);
                end.setHours(23, 59, 59, 999);
                const expDate = new Date(expenseDate);
                expDate.setHours(0, 0, 0, 0);
                matches = matches && expDate <= end;
            }

            return matches;
        });
    }

    displayExpenses(filteredExpenses);
}

// Update active filters display
function updateActiveFiltersDisplay() {
    const container = document.getElementById('activeFilters');
    const tags = [];

    // Search filter tag
    if (activeFilters.search) {
        tags.push(`
            <div class="filter-tag">
                <span>Search: "${activeFilters.search}"</span>
                <span class="filter-tag-close" onclick="removeFilter('search')">&times;</span>
            </div>
        `);
    }

    // Date filter tag
    if (activeFilters.dateFilter) {
        const filterNames = {
            'today': 'Today',
            'week': 'This Week',
            'month': 'This Month',
            'last30': 'Last 30 Days',
            'year': 'This Year',
            'all': 'All Time'
        };
        tags.push(`
            <div class="filter-tag">
                <span>Date: ${filterNames[activeFilters.dateFilter]}</span>
                <span class="filter-tag-close" onclick="removeFilter('date')">&times;</span>
            </div>
        `);
    } else if (activeFilters.startDate || activeFilters.endDate) {
        let dateRange = 'Custom: ';
        if (activeFilters.startDate) {
            dateRange += formatDate(activeFilters.startDate.toISOString().split('T')[0]);
        }
        if (activeFilters.startDate && activeFilters.endDate) {
            dateRange += ' - ';
        }
        if (activeFilters.endDate) {
            dateRange += formatDate(activeFilters.endDate.toISOString().split('T')[0]);
        }
        tags.push(`
            <div class="filter-tag">
                <span>${dateRange}</span>
                <span class="filter-tag-close" onclick="removeFilter('date')">&times;</span>
            </div>
        `);
    }

    container.innerHTML = tags.join('');
}

// Remove individual filter
function removeFilter(filterType) {
    if (filterType === 'search') {
        activeFilters.search = '';
        document.getElementById('searchInput').value = '';
    } else if (filterType === 'date') {
        activeFilters.dateFilter = null;
        activeFilters.startDate = null;
        activeFilters.endDate = null;
        document.querySelectorAll('.btn-quick-filter').forEach(btn => {
            btn.classList.remove('active');
        });
    }

    applyAllFilters();
    updateActiveFiltersDisplay();
}

// Clear all filters
function clearAllFilters() {
    activeFilters.search = '';
    activeFilters.dateFilter = null;
    activeFilters.startDate = null;
    activeFilters.endDate = null;

    document.getElementById('searchInput').value = '';
    document.getElementById('startDate').value = '';
    document.getElementById('endDate').value = '';

    document.querySelectorAll('.btn-quick-filter').forEach(btn => {
        btn.classList.remove('active');
    });

    applyAllFilters();
    updateActiveFiltersDisplay();
}

// Make removeFilter global so it can be called from HTML onclick
window.removeFilter = removeFilter;

// Reset form to initial state
function resetForm() {
    document.getElementById('expenseForm').reset();
    setTodayDate();
    editingExpenseId = null;
    document.getElementById('cancelEdit').style.display = 'none';
    document.querySelector('.btn-primary').textContent = 'Add Expense';
}

// Format date for display
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Export expenses to CSV
async function exportToCSV() {
    try {
        const response = await fetch('/api/export/csv');

        if (!response.ok) {
            throw new Error('Export failed');
        }

        // Get the blob from response
        const blob = await response.blob();

        // Create download link
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;

        // Get filename from Content-Disposition header or use default
        const contentDisposition = response.headers.get('Content-Disposition');
        let filename = 'expenses_export.csv';
        if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
            if (filenameMatch) {
                filename = filenameMatch[1];
            }
        }

        a.download = filename;
        document.body.appendChild(a);
        a.click();

        // Cleanup
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        alert('Expenses exported successfully!');
    } catch (error) {
        console.error('Error exporting expenses:', error);
        alert('Failed to export expenses. Please try again.');
    }
}

// Handle file selection
function handleFileSelect(event) {
    const file = event.target.files[0];
    const fileName = document.getElementById('fileName');
    const importBtn = document.getElementById('importBtn');

    if (file) {
        fileName.textContent = file.name;
        importBtn.style.display = 'inline-block';
    } else {
        fileName.textContent = '';
        importBtn.style.display = 'none';
    }
}

// Import expenses from CSV
async function importFromCSV(e) {
    e.preventDefault();

    const fileInput = document.getElementById('csvFile');
    const file = fileInput.files[0];

    if (!file) {
        alert('Please select a CSV file to import');
        return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch('/api/import/csv', {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (response.ok) {
            let message = result.message;
            if (result.errors && result.errors.length > 0) {
                message += '\n\nErrors:\n' + result.errors.join('\n');
            }
            alert(message);

            // Reset form
            fileInput.value = '';
            document.getElementById('fileName').textContent = '';
            document.getElementById('importBtn').style.display = 'none';

            // Reload data
            loadExpenses();
            loadStats();
            loadBudgetStatus();
        } else {
            alert('Import failed: ' + result.error);
        }
    } catch (error) {
        console.error('Error importing expenses:', error);
        alert('Failed to import expenses. Please check your CSV file format.');
    }
}

// Budget Management Functions

// Handle budget form submission
async function handleBudgetSubmit(e) {
    e.preventDefault();

    const formData = {
        category: document.getElementById('budgetCategory').value,
        amount: parseFloat(document.getElementById('budgetAmount').value),
        month: currentBudgetMonth,
        year: currentBudgetYear
    };

    try {
        const response = await fetch('/api/budgets', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        if (response.ok) {
            document.getElementById('budgetForm').reset();
            loadBudgetStatus();
            loadDashboardBudgetStatus();
            alert('Budget set successfully!');
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error setting budget:', error);
        alert('Failed to set budget');
    }
}

// Load and display budget status
async function loadBudgetStatus() {
    try {
        const response = await fetch(`/api/budget-status?month=${currentBudgetMonth}&year=${currentBudgetYear}`);
        const data = await response.json();

        displayBudgetStatus(data.budgets);
    } catch (error) {
        console.error('Error loading budget status:', error);
        document.getElementById('budgetStatus').innerHTML =
            '<div class="empty-state"><p>Failed to load budget status</p></div>';
    }
}

// Display budget status with progress bars
function displayBudgetStatus(budgets) {
    const container = document.getElementById('budgetStatus');

    if (budgets.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No budgets set for this month. Add a budget above!</p></div>';
        return;
    }

    container.innerHTML = budgets.map(budget => {
        const statusClass = `budget-status-${budget.status}`;
        const progressWidth = Math.min(budget.percentage, 100);

        return `
            <div class="budget-item ${statusClass}">
                <div class="budget-item-header">
                    <h4>${budget.category}</h4>
                    <button class="btn btn-danger btn-small" onclick="deleteBudget(${budget.id})">Delete</button>
                </div>
                <div class="budget-info">
                    <div class="budget-numbers">
                        <span class="budget-spent">Spent: $${budget.spent.toFixed(2)}</span>
                        <span class="budget-total">Budget: $${budget.budget.toFixed(2)}</span>
                        <span class="budget-remaining ${budget.remaining < 0 ? 'over-budget' : ''}">
                            ${budget.remaining >= 0 ? 'Remaining' : 'Over'}: $${Math.abs(budget.remaining).toFixed(2)}
                        </span>
                    </div>
                    <div class="budget-progress-bar">
                        <div class="budget-progress-fill" style="width: ${progressWidth}%"></div>
                    </div>
                    <div class="budget-percentage">${budget.percentage}% used</div>
                </div>
            </div>
        `;
    }).join('');
}

// Delete budget
async function deleteBudget(id) {
    if (!confirm('Are you sure you want to delete this budget?')) {
        return;
    }

    try {
        const response = await fetch(`/api/budgets/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            loadBudgetStatus();
            loadDashboardBudgetStatus();
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error deleting budget:', error);
        alert('Failed to delete budget');
    }
}

// Chart Functions

// Load all charts
async function loadCharts() {
    try {
        // Fetch all necessary data
        const [expensesResponse, statsResponse, budgetStatusResponse] = await Promise.all([
            fetch('/api/expenses'),
            fetch('/api/stats'),
            fetch(`/api/budget-status?month=${currentBudgetMonth}&year=${currentBudgetYear}`)
        ]);

        const expenses = await expensesResponse.json();
        const stats = await statsResponse.json();
        const budgetData = await budgetStatusResponse.json();

        // Create/update all charts
        createSpendingTrendsChart(expenses);
        createCategoryPieChart(stats.by_category);
        createBudgetComparisonChart(budgetData.budgets);
    } catch (error) {
        console.error('Error loading charts:', error);
    }
}

// Create spending trends line chart
function createSpendingTrendsChart(expenses) {
    const ctx = document.getElementById('spendingTrendsChart');
    if (!ctx) return;

    // Group expenses by date
    const expensesByDate = {};
    expenses.forEach(expense => {
        const date = expense.date;
        expensesByDate[date] = (expensesByDate[date] || 0) + expense.amount;
    });

    // Sort dates and get last 30 days
    const sortedDates = Object.keys(expensesByDate).sort();
    const last30Dates = sortedDates.slice(-30);

    const labels = last30Dates.map(date => {
        const d = new Date(date);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    });

    const data = last30Dates.map(date => expensesByDate[date]);

    // Destroy existing chart if it exists
    if (spendingTrendsChart) {
        spendingTrendsChart.destroy();
    }

    // Create new chart
    spendingTrendsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Daily Spending',
                data: data,
                borderColor: '#4CAF50',
                backgroundColor: 'rgba(76, 175, 80, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return '$' + context.parsed.y.toFixed(2);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value;
                        }
                    }
                }
            }
        }
    });
}

// Create category pie chart
function createCategoryPieChart(categories) {
    const ctx = document.getElementById('categoryPieChart');
    if (!ctx) return;

    const labels = Object.keys(categories);
    const data = Object.values(categories);

    // Generate colors for each category
    const colors = [
        '#4CAF50', '#2196F3', '#FF9800', '#F44336',
        '#9C27B0', '#00BCD4', '#FFEB3B', '#795548'
    ];

    // Destroy existing chart if it exists
    if (categoryPieChart) {
        categoryPieChart.destroy();
    }

    // Create new chart
    categoryPieChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors.slice(0, labels.length),
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: {
                            size: 12
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((value / total) * 100).toFixed(1);
                            return label + ': $' + value.toFixed(2) + ' (' + percentage + '%)';
                        }
                    }
                }
            }
        }
    });
}

// Create budget comparison bar chart
function createBudgetComparisonChart(budgets) {
    const ctx = document.getElementById('budgetComparisonChart');
    if (!ctx) return;

    if (budgets.length === 0) {
        // Show empty state
        if (budgetComparisonChart) {
            budgetComparisonChart.destroy();
            budgetComparisonChart = null;
        }
        ctx.parentElement.innerHTML = '<p class="empty-state">No budgets set. <a href="#" onclick="switchTab(\'settings\'); return false;">Set up budgets</a></p><canvas id="budgetComparisonChart"></canvas>';
        return;
    }

    const labels = budgets.map(b => b.category);
    const budgetData = budgets.map(b => b.budget);
    const spentData = budgets.map(b => b.spent);

    // Destroy existing chart if it exists
    if (budgetComparisonChart) {
        budgetComparisonChart.destroy();
    }

    // Create new chart
    budgetComparisonChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Budget',
                    data: budgetData,
                    backgroundColor: 'rgba(76, 175, 80, 0.6)',
                    borderColor: '#4CAF50',
                    borderWidth: 2
                },
                {
                    label: 'Spent',
                    data: spentData,
                    backgroundColor: 'rgba(244, 67, 54, 0.6)',
                    borderColor: '#F44336',
                    borderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': $' + context.parsed.y.toFixed(2);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value;
                        }
                    }
                }
            }
        }
    });
}

// Recurring Expenses Functions

// Load and display recurring expenses
async function loadRecurringExpenses() {
    try {
        const response = await fetch('/api/recurring-expenses');
        const recurring = await response.json();

        displayRecurringExpenses(recurring);
    } catch (error) {
        console.error('Error loading recurring expenses:', error);
        document.getElementById('recurringExpensesList').innerHTML =
            '<div class="empty-state"><p>Failed to load recurring expenses</p></div>';
    }
}

// Display recurring expenses list
function displayRecurringExpenses(recurring) {
    const container = document.getElementById('recurringExpensesList');

    if (recurring.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No recurring expenses set up yet. Add one above!</p></div>';
        return;
    }

    container.innerHTML = recurring.map(r => {
        const statusClass = r.is_active ? 'active' : 'inactive';
        const statusText = r.is_active ? 'Active' : 'Inactive';
        const itemClass = r.is_active ? '' : 'inactive';

        return `
            <div class="recurring-item ${itemClass}">
                <div class="recurring-item-header">
                    <h4>${r.description}</h4>
                    <div class="recurring-item-actions">
                        ${r.is_active ? `<button class="btn btn-primary btn-small" onclick="generateNow(${r.id})">Generate Now</button>` : ''}
                        <button class="btn btn-${r.is_active ? 'secondary' : 'primary'} btn-small" onclick="toggleRecurring(${r.id}, ${!r.is_active})">${r.is_active ? 'Pause' : 'Resume'}</button>
                        <button class="btn btn-danger btn-small" onclick="deleteRecurring(${r.id})">Delete</button>
                    </div>
                </div>
                <div class="recurring-info">
                    <div class="recurring-info-item">
                        <strong>Amount</strong>
                        $${r.amount.toFixed(2)}
                    </div>
                    <div class="recurring-info-item">
                        <strong>Category</strong>
                        ${r.category}
                    </div>
                    <div class="recurring-info-item">
                        <strong>Frequency</strong>
                        ${r.frequency.charAt(0).toUpperCase() + r.frequency.slice(1)}
                    </div>
                    <div class="recurring-info-item">
                        <strong>Next Due</strong>
                        ${formatDate(r.next_due_date)}
                    </div>
                    ${r.end_date ? `
                    <div class="recurring-info-item">
                        <strong>End Date</strong>
                        ${formatDate(r.end_date)}
                    </div>
                    ` : ''}
                </div>
                <span class="recurring-status ${statusClass}">${statusText}</span>
            </div>
        `;
    }).join('');
}

// Handle recurring expense form submission
async function handleRecurringSubmit(e) {
    e.preventDefault();

    const formData = {
        description: document.getElementById('recurringDescription').value,
        amount: parseFloat(document.getElementById('recurringAmount').value),
        category: document.getElementById('recurringCategory').value,
        frequency: document.getElementById('recurringFrequency').value,
        start_date: document.getElementById('recurringStartDate').value,
        end_date: document.getElementById('recurringEndDate').value || null
    };

    try {
        const response = await fetch('/api/recurring-expenses', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        if (response.ok) {
            document.getElementById('recurringForm').reset();
            loadRecurringExpenses();
            loadUpcomingRecurring();
            alert('Recurring expense added successfully!');
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error adding recurring expense:', error);
        alert('Failed to add recurring expense');
    }
}

// Generate expense from recurring template now
async function generateNow(recurringId) {
    if (!confirm('Generate expense from this recurring template now?')) {
        return;
    }

    try {
        const response = await fetch(`/api/recurring-expenses/${recurringId}/generate`, {
            method: 'POST'
        });

        if (response.ok) {
            loadRecurringExpenses();
            loadExpenses();
            loadStats();
            loadBudgetStatus();
            loadRecentExpenses();
            loadDashboardBudgetStatus();
            loadCharts();
            loadUpcomingRecurring();
            alert('Expense generated successfully!');
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error generating expense:', error);
        alert('Failed to generate expense');
    }
}

// Toggle recurring expense active status
async function toggleRecurring(recurringId, newStatus) {
    try {
        const response = await fetch(`/api/recurring-expenses/${recurringId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ is_active: newStatus })
        });

        if (response.ok) {
            loadRecurringExpenses();
            loadUpcomingRecurring();
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error updating recurring expense:', error);
        alert('Failed to update recurring expense');
    }
}

// Delete recurring expense
async function deleteRecurring(recurringId) {
    if (!confirm('Are you sure you want to delete this recurring expense?')) {
        return;
    }

    try {
        const response = await fetch(`/api/recurring-expenses/${recurringId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            loadRecurringExpenses();
            loadUpcomingRecurring();
        } else {
            const error = await response.json();
            alert('Error: ' + error.error);
        }
    } catch (error) {
        console.error('Error deleting recurring expense:', error);
        alert('Failed to delete recurring expense');
    }
}

// Process all due recurring expenses
async function processRecurringExpenses() {
    if (!confirm('Process all due recurring expenses and generate actual expenses?')) {
        return;
    }

    try {
        const response = await fetch('/api/recurring-expenses/process', {
            method: 'POST'
        });

        const result = await response.json();

        if (response.ok) {
            alert(result.message);
            loadRecurringExpenses();
            loadExpenses();
            loadStats();
            loadBudgetStatus();
            loadRecentExpenses();
            loadDashboardBudgetStatus();
            loadCharts();
            loadUpcomingRecurring();
        } else {
            alert('Error: ' + result.error);
        }
    } catch (error) {
        console.error('Error processing recurring expenses:', error);
        alert('Failed to process recurring expenses');
    }
}

// Load upcoming recurring expenses for dashboard
async function loadUpcomingRecurring() {
    try {
        const response = await fetch('/api/recurring-expenses/upcoming');
        const upcoming = await response.json();

        displayUpcomingRecurring(upcoming);
    } catch (error) {
        console.error('Error loading upcoming recurring expenses:', error);
        document.getElementById('upcomingRecurringList').innerHTML =
            '<div class="empty-state"><p>Failed to load upcoming expenses</p></div>';
    }
}

// Display upcoming recurring expenses
function displayUpcomingRecurring(upcoming) {
    const container = document.getElementById('upcomingRecurringList');

    if (upcoming.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No upcoming recurring expenses. <a href="#" onclick="switchTab(\'settings\'); return false;">Set up recurring expenses</a></p></div>';
        return;
    }

    // Show only next 5 upcoming
    const next5 = upcoming.slice(0, 5);

    container.innerHTML = next5.map(r => {
        const daysUntil = Math.ceil((new Date(r.next_due_date) - new Date()) / (1000 * 60 * 60 * 24));
        const daysText = daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `In ${daysUntil} days`;

        return `
            <div class="upcoming-recurring-item">
                <div class="upcoming-recurring-info">
                    <div class="upcoming-recurring-description">${r.description}</div>
                    <div class="upcoming-recurring-details">
                        ${r.category} • ${r.frequency.charAt(0).toUpperCase() + r.frequency.slice(1)} • ${daysText}
                    </div>
                </div>
                <div class="upcoming-recurring-amount">$${r.amount.toFixed(2)}</div>
            </div>
        `;
    }).join('');

    if (upcoming.length > 5) {
        container.innerHTML += '<p style="text-align: center; margin-top: 10px;"><a href="#" onclick="switchTab(\'settings\'); return false;">View all recurring expenses</a></p>';
    }
}

// Make functions global so they can be called from HTML onclick
window.generateNow = generateNow;
window.toggleRecurring = toggleRecurring;
window.deleteRecurring = deleteRecurring;

// Make switchTab global so it can be called from HTML onclick
window.switchTab = switchTab;

// Admin Panel Functions

// Check if user is admin and show admin tab
function checkAdminAccess() {
    if (currentUser && currentUser.role === 'admin') {
        const adminTab = document.getElementById('adminTab');
        if (adminTab) {
            adminTab.style.display = 'flex';
        }
    }
}

// Load admin statistics
async function loadAdminStats() {
    try {
        const response = await fetch('/api/admin/stats');
        if (!response.ok) throw new Error('Failed to load admin stats');

        const stats = await response.json();
        displayAdminStats(stats);
    } catch (error) {
        console.error('Error loading admin stats:', error);
        document.getElementById('adminStats').innerHTML =
            '<div class="empty-state"><p>Failed to load statistics</p></div>';
    }
}

// Display admin statistics
function displayAdminStats(stats) {
    const container = document.getElementById('adminStats');

    container.innerHTML = `
        <div class="stat-card">
            <h3>Total Users</h3>
            <div class="stat-value">${stats.total_users}</div>
        </div>
        <div class="stat-card">
            <h3>Active Users</h3>
            <div class="stat-value">${stats.active_users}</div>
        </div>
        <div class="stat-card">
            <h3>Admin Users</h3>
            <div class="stat-value">${stats.admin_users}</div>
        </div>
        <div class="stat-card">
            <h3>Locked Accounts</h3>
            <div class="stat-value">${stats.locked_users}</div>
        </div>
    `;
}

// Load users list
async function loadUsers() {
    const search = document.getElementById('adminSearchInput').value;
    const role = document.getElementById('roleFilter').value;
    const status = document.getElementById('statusFilter').value;

    try {
        const params = new URLSearchParams();
        if (search) params.append('search', search);
        if (role && role !== 'all') params.append('role', role);
        if (status && status !== 'all') params.append('status', status);

        const url = `/api/admin/users${params.toString() ? '?' + params.toString() : ''}`;
        const response = await fetch(url);

        if (!response.ok) throw new Error('Failed to load users');

        const users = await response.json();
        displayUsers(users);
    } catch (error) {
        console.error('Error loading users:', error);
        document.getElementById('usersTable').innerHTML =
            '<div class="empty-state"><p>Failed to load users</p></div>';
    }
}

// Display users table
function displayUsers(users) {
    const container = document.getElementById('usersTable');

    if (users.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No users found</p></div>';
        return;
    }

    const table = `
        <table>
            <thead>
                <tr>
                    <th>Email</th>
                    <th>Display Name</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${users.map(user => `
                    <tr>
                        <td>${user.email}</td>
                        <td>${user.display_name || '-'}</td>
                        <td><span class="user-role ${user.role}">${user.role}</span></td>
                        <td><span class="user-status ${user.is_active ? 'active' : 'inactive'}">${user.is_active ? 'Active' : 'Inactive'}</span></td>
                        <td>${formatDate(user.created_at)}</td>
                        <td class="user-actions">
                            <button class="btn btn-edit btn-icon" onclick="editUser(${user.id})">Edit</button>
                            <button class="btn btn-secondary btn-icon" onclick="resetPassword(${user.id})">Reset Pwd</button>
                            ${user.id !== currentUser.id ? `<button class="btn btn-danger btn-icon" onclick="deleteUser(${user.id})">Delete</button>` : ''}
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;

    container.innerHTML = table;
}

// Show create user modal
function showCreateUserModal() {
    document.getElementById('modalTitle').textContent = 'Create New User';
    document.getElementById('editUserId').value = '';
    document.getElementById('userEmail').value = '';
    document.getElementById('userPassword').value = '';
    document.getElementById('userPassword').required = true;
    document.getElementById('userDisplayName').value = '';
    document.getElementById('userRole').value = 'user';
    document.getElementById('userActive').checked = true;

    const modal = document.getElementById('userModal');
    modal.style.display = 'flex';
    modal.classList.add('show');
}

// Edit user
async function editUser(userId) {
    try {
        const response = await fetch(`/api/admin/users/${userId}`);
        if (!response.ok) throw new Error('Failed to load user');

        const user = await response.json();

        document.getElementById('modalTitle').textContent = 'Edit User';
        document.getElementById('editUserId').value = user.id;
        document.getElementById('userEmail').value = user.email;
        document.getElementById('userPassword').value = '';
        document.getElementById('userPassword').required = false;
        document.getElementById('userDisplayName').value = user.display_name || '';
        document.getElementById('userRole').value = user.role;
        document.getElementById('userActive').checked = user.is_active;

        const modal = document.getElementById('userModal');
        modal.style.display = 'flex';
        modal.classList.add('show');
    } catch (error) {
        console.error('Error loading user:', error);
        alert('Failed to load user details');
    }
}

// Close modal
function closeUserModal() {
    const modal = document.getElementById('userModal');
    modal.style.display = 'none';
    modal.classList.remove('show');
}

// Handle user form submission
async function handleUserFormSubmit(e) {
    e.preventDefault();

    const userId = document.getElementById('editUserId').value;
    const isEdit = userId !== '';

    const formData = {
        email: document.getElementById('userEmail').value,
        display_name: document.getElementById('userDisplayName').value,
        role: document.getElementById('userRole').value,
        is_active: document.getElementById('userActive').checked
    };

    const password = document.getElementById('userPassword').value;
    if (password) {
        formData.password = password;
    }

    try {
        const url = isEdit ? `/api/admin/users/${userId}` : '/api/admin/users';
        const method = isEdit ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to save user');
        }

        closeUserModal();
        loadUsers();
        loadAdminStats();
        alert(isEdit ? 'User updated successfully!' : 'User created successfully!');
    } catch (error) {
        console.error('Error saving user:', error);
        alert('Error: ' + error.message);
    }
}

// Delete user
async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await fetch(`/api/admin/users/${userId}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to delete user');
        }

        loadUsers();
        loadAdminStats();
        alert('User deleted successfully');
    } catch (error) {
        console.error('Error deleting user:', error);
        alert('Error: ' + error.message);
    }
}

// Reset user password
async function resetPassword(userId) {
    const newPassword = prompt('Enter new password for this user:');

    if (!newPassword) {
        return;
    }

    if (newPassword.length < 6) {
        alert('Password must be at least 6 characters long');
        return;
    }

    try {
        const response = await fetch(`/api/admin/users/${userId}/password`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ password: newPassword })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to reset password');
        }

        alert('Password reset successfully');
    } catch (error) {
        console.error('Error resetting password:', error);
        alert('Error: ' + error.message);
    }
}

// Setup admin event listeners
function setupAdminEventListeners() {
    // Create user button
    const createUserBtn = document.getElementById('createUserBtn');
    if (createUserBtn) {
        createUserBtn.addEventListener('click', showCreateUserModal);
    }

    // Search button
    const adminSearchBtn = document.getElementById('adminSearchBtn');
    if (adminSearchBtn) {
        adminSearchBtn.addEventListener('click', loadUsers);
    }

    // Search input enter key
    const adminSearchInput = document.getElementById('adminSearchInput');
    if (adminSearchInput) {
        adminSearchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') loadUsers();
        });
    }

    // Filter dropdowns
    const roleFilter = document.getElementById('roleFilter');
    const statusFilter = document.getElementById('statusFilter');
    if (roleFilter) roleFilter.addEventListener('change', loadUsers);
    if (statusFilter) statusFilter.addEventListener('change', loadUsers);

    // Modal close button
    const closeModal = document.getElementById('closeModal');
    if (closeModal) {
        closeModal.addEventListener('click', closeUserModal);
    }

    // Cancel button
    const cancelUserForm = document.getElementById('cancelUserForm');
    if (cancelUserForm) {
        cancelUserForm.addEventListener('click', closeUserModal);
    }

    // User form submission
    const userForm = document.getElementById('userForm');
    if (userForm) {
        userForm.addEventListener('submit', handleUserFormSubmit);
    }

    // Close modal when clicking outside
    const modal = document.getElementById('userModal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeUserModal();
            }
        });
    }

    // Tab switching to admin panel
    const adminTabBtn = document.getElementById('adminTab');
    if (adminTabBtn) {
        adminTabBtn.addEventListener('click', () => {
            loadAdminStats();
            loadUsers();
        });
    }
}

// Call checkAdminAccess after user is loaded
const originalLoadCurrentUser = loadCurrentUser;
loadCurrentUser = async function() {
    await originalLoadCurrentUser();
    checkAdminAccess();
    setupAdminEventListeners();
};

// Make admin functions global
window.editUser = editUser;
window.deleteUser = deleteUser;
window.resetPassword = resetPassword;

// ===========================================================================
// PHASE 1 UI IMPROVEMENTS - Collapsible Sections, FAB, and Breadcrumbs
// ===========================================================================

// Collapsible Section Functionality
function initializeCollapsibleSections() {
    const collapsibleHeaders = document.querySelectorAll('.collapsible-header');
    
    collapsibleHeaders.forEach(header => {
        header.addEventListener('click', function() {
            const section = this.closest('.collapsible-section');
            const toggle = this.querySelector('.toggle-icon');
            
            // Toggle expanded class
            section.classList.toggle('expanded');
            
            // Update toggle icon
            if (section.classList.contains('expanded')) {
                toggle.textContent = '−';
            } else {
                toggle.textContent = '+';
            }
        });
    });
}

// FAB (Floating Action Button) Functionality
function initializeFAB() {
    const fabButton = document.getElementById('fabButton');
    const fabMenu = document.getElementById('fabMenu');
    
    if (!fabButton || !fabMenu) return;
    
    // Toggle FAB menu
    fabButton.addEventListener('click', function(e) {
        e.stopPropagation();
        fabMenu.classList.toggle('open');
        fabButton.classList.toggle('active');
        
        // Rotate the icon
        const icon = fabButton.querySelector('.fab-icon');
        if (fabMenu.classList.contains('open')) {
            icon.style.transform = 'rotate(45deg)';
        } else {
            icon.style.transform = 'rotate(0deg)';
        }
    });
    
    // Close FAB menu when clicking outside
    document.addEventListener('click', function(e) {
        if (!fabButton.contains(e.target) && !fabMenu.contains(e.target)) {
            fabMenu.classList.remove('open');
            fabButton.classList.remove('active');
            const icon = fabButton.querySelector('.fab-icon');
            icon.style.transform = 'rotate(0deg)';
        }
    });
    
    // Handle FAB menu item clicks
    const fabMenuItems = document.querySelectorAll('.fab-menu-item');
    fabMenuItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.stopPropagation();
            const action = this.getAttribute('data-action');
            handleFABAction(action);
            
            // Close menu
            fabMenu.classList.remove('open');
            fabButton.classList.remove('active');
            const icon = fabButton.querySelector('.fab-icon');
            icon.style.transform = 'rotate(0deg)';
        });
    });
}

// Handle FAB actions
function handleFABAction(action) {
    switch(action) {
        case 'add-expense':
            switchTab('expenses');
            // Scroll to form
            setTimeout(() => {
                const form = document.getElementById('expenseForm');
                if (form) {
                    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    document.getElementById('description').focus();
                }
            }, 100);
            break;
        
        case 'view-budget':
            switchTab('budgets');
            break;
        
        case 'process-recurring':
            if (confirm('Process all due recurring expenses and generate actual expenses?')) {
                processRecurringExpenses();
            }
            break;
        
        case 'export-data':
            exportToCSV();
            break;
    }
}

// Breadcrumb Update Functionality
function updateBreadcrumb(tabName) {
    const breadcrumbItem = document.getElementById('currentTabBreadcrumb');
    const breadcrumbContext = document.getElementById('breadcrumbContext');
    
    if (!breadcrumbItem || !breadcrumbContext) return;
    
    const breadcrumbData = {
        'dashboard': {
            title: 'Dashboard',
            context: 'Overview of your expenses and budgets'
        },
        'expenses': {
            title: 'Transactions',
            context: 'Manage and track your expense transactions'
        },
        'budgets': {
            title: 'Budgets',
            context: 'Set and monitor your monthly spending budgets'
        },
        'analytics': {
            title: 'Analytics',
            context: 'Detailed insights and reports on your spending'
        },
        'settings': {
            title: 'Settings',
            context: 'Configure recurring expenses and data management'
        },
        'admin': {
            title: 'Admin Panel',
            context: 'Manage users and system settings'
        }
    };
    
    const data = breadcrumbData[tabName] || breadcrumbData['dashboard'];
    breadcrumbItem.textContent = data.title;
    breadcrumbContext.textContent = data.context;
}

// Enhanced Tab Switching with Breadcrumb Update
const originalSwitchTab = window.switchTab;
window.switchTab = function(tabName) {
    // Call original switchTab
    if (originalSwitchTab) {
        originalSwitchTab(tabName);
    } else {
        // Fallback if original doesn't exist
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        
        const selectedBtn = document.querySelector(`[data-tab="${tabName}"]`);
        const selectedContent = document.getElementById(`${tabName}-tab`);
        
        if (selectedBtn && selectedContent) {
            selectedBtn.classList.add('active');
            selectedContent.classList.add('active');
            
            if (tabName === 'dashboard') {
                loadDashboardContent();
            }
        }
    }
    
    // Update breadcrumb
    updateBreadcrumb(tabName);
};

// Initialize Phase 1 UI improvements when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Wait a bit for the main app initialization
    setTimeout(() => {
        initializeCollapsibleSections();
        initializeFAB();
    }, 500);
});
