/**
 * Analytics Module
 * Handles advanced analytics features including comparisons, trends, and reports
 */

// Global variables for charts
let trendsChart = null;

// Initialize analytics when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    initializeAnalytics();
});

function initializeAnalytics() {
    // Set default dates
    setDefaultDates();

    // Populate year selectors
    populateYearSelectors();

    // Event listeners
    document.getElementById('comparePeriodsBtn')?.addEventListener('click', comparePeriods);
    document.getElementById('loadTrendsBtn')?.addEventListener('click', loadSpendingTrends);
    document.getElementById('loadTopExpensesBtn')?.addEventListener('click', loadTopExpenses);
    document.getElementById('loadHeatmapBtn')?.addEventListener('click', loadHeatmap);
    document.getElementById('loadPerformanceBtn')?.addEventListener('click', loadBudgetPerformance);
    document.getElementById('generatePdfBtn')?.addEventListener('click', generatePdfReport);
}

// Set default dates for various inputs
function setDefaultDates() {
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);
    const sixtyDaysAgo = new Date(today);
    sixtyDaysAgo.setDate(today.getDate() - 60);

    // Period comparison defaults (last month vs this month)
    const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
    const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    document.getElementById('period1Start').value = formatDate(lastMonthStart);
    document.getElementById('period1End').value = formatDate(lastMonthEnd);
    document.getElementById('period2Start').value = formatDate(thisMonthStart);
    document.getElementById('period2End').value = formatDate(today);

    // PDF report defaults
    document.getElementById('pdfStartDate').value = formatDate(thirtyDaysAgo);
    document.getElementById('pdfEndDate').value = formatDate(today);
}

// Populate year selectors
function populateYearSelectors() {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = currentYear; i >= currentYear - 5; i--) {
        years.push(i);
    }

    const heatmapYearSelect = document.getElementById('heatmapYear');
    if (heatmapYearSelect) {
        years.forEach(year => {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            if (year === currentYear) option.selected = true;
            heatmapYearSelect.appendChild(option);
        });
    }
}

// Period Comparison
async function comparePeriods() {
    const period1Start = document.getElementById('period1Start').value;
    const period1End = document.getElementById('period1End').value;
    const period2Start = document.getElementById('period2Start').value;
    const period2End = document.getElementById('period2End').value;

    if (!period1Start || !period1End || !period2Start || !period2End) {
        alert('Please fill in all date fields');
        return;
    }

    try {
        const response = await fetch(
            `/api/analytics/comparison?period1_start=${period1Start}&period1_end=${period1End}&period2_start=${period2Start}&period2_end=${period2End}`
        );

        if (!response.ok) throw new Error('Failed to load comparison data');

        const data = await response.json();
        displayComparisonResults(data);
    } catch (error) {
        console.error('Error loading comparison:', error);
        document.getElementById('comparisonResults').innerHTML =
            '<p class="error">Failed to load comparison data</p>';
    }
}

function displayComparisonResults(data) {
    const container = document.getElementById('comparisonResults');

    const changeClass = data.change.amount >= 0 ? 'increase' : 'decrease';
    const changeIcon = data.change.amount >= 0 ? '📈' : '📉';

    let html = `
        <div class="comparison-summary">
            <div class="comparison-period">
                <h3>Period 1</h3>
                <p class="period-dates">${data.period1.start} to ${data.period1.end}</p>
                <p class="period-total">$${data.period1.total.toFixed(2)}</p>
                <p class="period-count">${data.period1.count} transactions</p>
            </div>

            <div class="comparison-change ${changeClass}">
                <div class="change-icon">${changeIcon}</div>
                <div class="change-amount">$${Math.abs(data.change.amount).toFixed(2)}</div>
                <div class="change-percentage">${data.change.percentage.toFixed(1)}%</div>
                <div class="change-label">${data.change.amount >= 0 ? 'Increase' : 'Decrease'}</div>
            </div>

            <div class="comparison-period">
                <h3>Period 2</h3>
                <p class="period-dates">${data.period2.start} to ${data.period2.end}</p>
                <p class="period-total">$${data.period2.total.toFixed(2)}</p>
                <p class="period-count">${data.period2.count} transactions</p>
            </div>
        </div>

        <div class="category-comparison">
            <h3>Category Breakdown</h3>
            <table class="comparison-table">
                <thead>
                    <tr>
                        <th>Category</th>
                        <th>Period 1</th>
                        <th>Period 2</th>
                        <th>Change</th>
                    </tr>
                </thead>
                <tbody>
    `;

    // Get all unique categories
    const allCategories = new Set([
        ...Object.keys(data.period1.by_category),
        ...Object.keys(data.period2.by_category)
    ]);

    allCategories.forEach(category => {
        const p1Amount = data.period1.by_category[category] || 0;
        const p2Amount = data.period2.by_category[category] || 0;
        const change = p2Amount - p1Amount;
        const changePercent = p1Amount > 0 ? ((change / p1Amount) * 100) : 0;

        html += `
            <tr>
                <td>${category}</td>
                <td>$${p1Amount.toFixed(2)}</td>
                <td>$${p2Amount.toFixed(2)}</td>
                <td class="${change >= 0 ? 'increase' : 'decrease'}">
                    ${change >= 0 ? '+' : ''}$${change.toFixed(2)}
                    (${changePercent.toFixed(1)}%)
                </td>
            </tr>
        `;
    });

    html += `
                </tbody>
            </table>
        </div>
    `;

    container.innerHTML = html;
}

// Spending Trends with Predictions
async function loadSpendingTrends() {
    const months = document.getElementById('trendsMonths').value;

    try {
        const response = await fetch(`/api/analytics/trends?months=${months}`);

        if (!response.ok) throw new Error('Failed to load trends data');

        const data = await response.json();
        displayTrendsChart(data);
    } catch (error) {
        console.error('Error loading trends:', error);
        document.getElementById('trendsSummary').innerHTML =
            '<p class="error">Failed to load trends data</p>';
    }
}

function displayTrendsChart(data) {
    const ctx = document.getElementById('trendsChart');
    if (!ctx) return;

    // Destroy existing chart
    if (trendsChart) {
        trendsChart.destroy();
    }

    // Prepare data
    const labels = data.historical.map(h => h.date);
    const historicalData = data.historical.map(h => h.total);

    // Add prediction labels and data
    if (data.predictions.length > 0) {
        data.predictions.forEach(p => {
            labels.push(p.date);
        });
    }

    const predictionData = new Array(data.historical.length).fill(null);
    if (data.predictions.length > 0) {
        // Connect last historical point to first prediction
        predictionData[predictionData.length - 1] = historicalData[historicalData.length - 1];
        data.predictions.forEach(p => {
            predictionData.push(p.predicted);
        });
    }

    // Create chart
    trendsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Actual Spending',
                    data: historicalData.concat(new Array(data.predictions.length).fill(null)),
                    borderColor: '#4CAF50',
                    backgroundColor: 'rgba(76, 175, 80, 0.1)',
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Predicted Spending',
                    data: predictionData,
                    borderColor: '#FF9800',
                    backgroundColor: 'rgba(255, 152, 0, 0.1)',
                    borderDash: [5, 5],
                    fill: true,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Monthly Spending Trends & Predictions'
                },
                legend: {
                    display: true
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toFixed(0);
                        }
                    }
                }
            }
        }
    });

    // Display summary
    const trendIcon = data.trend === 'increasing' ? '📈' : (data.trend === 'decreasing' ? '📉' : '➡️');
    const avgHistorical = historicalData.reduce((a, b) => a + b, 0) / historicalData.length;
    const avgPredicted = data.predictions.length > 0
        ? data.predictions.reduce((a, b) => a + b.predicted, 0) / data.predictions.length
        : 0;

    document.getElementById('trendsSummary').innerHTML = `
        <div class="trends-summary">
            <div class="trend-stat">
                <span class="trend-icon">${trendIcon}</span>
                <span class="trend-label">Trend: <strong>${data.trend.charAt(0).toUpperCase() + data.trend.slice(1)}</strong></span>
            </div>
            <div class="trend-stat">
                <span class="trend-label">Historical Average: <strong>$${avgHistorical.toFixed(2)}</strong></span>
            </div>
            ${avgPredicted > 0 ? `
                <div class="trend-stat">
                    <span class="trend-label">Predicted Average: <strong>$${avgPredicted.toFixed(2)}</strong></span>
                </div>
            ` : ''}
        </div>
    `;
}

// Top Expenses Analysis
async function loadTopExpenses() {
    const days = document.getElementById('topExpensesDays').value;
    const limit = document.getElementById('topExpensesLimit').value;

    try {
        const response = await fetch(`/api/analytics/top-expenses?days=${days}&limit=${limit}`);

        if (!response.ok) throw new Error('Failed to load top expenses');

        const data = await response.json();
        displayTopExpenses(data);
    } catch (error) {
        console.error('Error loading top expenses:', error);
        document.getElementById('topExpensesResults').innerHTML =
            '<p class="error">Failed to load top expenses data</p>';
    }
}

function displayTopExpenses(data) {
    const container = document.getElementById('topExpensesResults');

    let html = `
        <div class="top-expenses-header">
            <p>Date Range: ${data.date_range.start} to ${data.date_range.end} (${data.date_range.days} days)</p>
        </div>

        <h3>Top Expenses</h3>
        <div class="top-expenses-list">
    `;

    data.top_expenses.forEach((expense, index) => {
        html += `
            <div class="top-expense-item">
                <div class="expense-rank">#${index + 1}</div>
                <div class="expense-details">
                    <div class="expense-description">${expense.description}</div>
                    <div class="expense-meta">
                        <span class="expense-category">${expense.category}</span>
                        <span class="expense-date">${expense.date}</span>
                    </div>
                </div>
                <div class="expense-amount">$${expense.amount.toFixed(2)}</div>
            </div>
        `;
    });

    html += `
        </div>

        <h3>Category Statistics</h3>
        <div class="category-stats-grid">
    `;

    data.category_stats.forEach(stat => {
        html += `
            <div class="category-stat-card">
                <div class="stat-category">${stat.category}</div>
                <div class="stat-total">$${stat.total.toFixed(2)}</div>
                <div class="stat-count">${stat.count} transactions</div>
            </div>
        `;
    });

    html += `
        </div>
    `;

    container.innerHTML = html;
}

// Spending Heatmap
async function loadHeatmap() {
    const year = document.getElementById('heatmapYear').value;
    const month = document.getElementById('heatmapMonth').value;

    try {
        let url = `/api/analytics/heatmap?year=${year}`;
        if (month) url += `&month=${month}`;

        const response = await fetch(url);

        if (!response.ok) throw new Error('Failed to load heatmap data');

        const data = await response.json();
        displayHeatmap(data);
    } catch (error) {
        console.error('Error loading heatmap:', error);
        document.getElementById('heatmapContainer').innerHTML =
            '<p class="error">Failed to load heatmap data</p>';
    }
}

function displayHeatmap(data) {
    const container = document.getElementById('heatmapContainer');

    if (data.data.length === 0) {
        container.innerHTML = '<p class="empty-state">No spending data for selected period</p>';
        return;
    }

    // Create a map of dates to amounts
    const spendingMap = {};
    data.data.forEach(item => {
        spendingMap[item.date] = item.amount;
    });

    // Calculate color intensity
    const maxAmount = data.max_amount;

    let html = `
        <div class="heatmap-legend">
            <span>Less</span>
            <div class="legend-scale">
                <div class="legend-color" style="background-color: #e8f5e9;"></div>
                <div class="legend-color" style="background-color: #a5d6a7;"></div>
                <div class="legend-color" style="background-color: #66bb6a;"></div>
                <div class="legend-color" style="background-color: #43a047;"></div>
                <div class="legend-color" style="background-color: #2e7d32;"></div>
            </div>
            <span>More</span>
            <span class="legend-max">Max: $${maxAmount.toFixed(2)}</span>
        </div>
        <div class="heatmap-grid">
    `;

    // Group by week
    const datesList = Object.keys(spendingMap).sort();
    datesList.forEach(dateStr => {
        const amount = spendingMap[dateStr];
        const intensity = maxAmount > 0 ? amount / maxAmount : 0;
        const color = getHeatmapColor(intensity);
        const date = new Date(dateStr);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const dayNum = date.getDate();

        html += `
            <div class="heatmap-day" style="background-color: ${color};"
                 title="${dateStr}: $${amount.toFixed(2)}">
                <div class="day-label">${dayName}</div>
                <div class="day-number">${dayNum}</div>
            </div>
        `;
    });

    html += `
        </div>
        <div class="heatmap-summary">
            <p>Total Days with Spending: ${data.total_days}</p>
            <p>Total Amount: $${data.data.reduce((sum, item) => sum + item.amount, 0).toFixed(2)}</p>
        </div>
    `;

    container.innerHTML = html;
}

function getHeatmapColor(intensity) {
    if (intensity === 0) return '#f5f5f5';
    if (intensity < 0.2) return '#e8f5e9';
    if (intensity < 0.4) return '#a5d6a7';
    if (intensity < 0.6) return '#66bb6a';
    if (intensity < 0.8) return '#43a047';
    return '#2e7d32';
}

// Budget Performance History
async function loadBudgetPerformance() {
    const months = document.getElementById('performanceMonths').value;

    try {
        const response = await fetch(`/api/analytics/budget-performance?months=${months}`);

        if (!response.ok) throw new Error('Failed to load performance data');

        const data = await response.json();
        displayBudgetPerformance(data);
    } catch (error) {
        console.error('Error loading performance:', error);
        document.getElementById('performanceResults').innerHTML =
            '<p class="error">Failed to load budget performance data</p>';
    }
}

function displayBudgetPerformance(data) {
    const container = document.getElementById('performanceResults');

    if (data.performance.length === 0) {
        container.innerHTML = '<p class="empty-state">No budget data available</p>';
        return;
    }

    let html = '<div class="performance-timeline">';

    data.performance.forEach(period => {
        const monthName = new Date(period.year, period.month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        const percentage = period.overall_percentage;
        let statusClass = 'good';
        let statusText = 'On Track';

        if (percentage >= 100) {
            statusClass = 'exceeded';
            statusText = 'Over Budget';
        } else if (percentage >= 90) {
            statusClass = 'critical';
            statusText = 'Critical';
        } else if (percentage >= 70) {
            statusClass = 'warning';
            statusText = 'Warning';
        }

        html += `
            <div class="performance-period ${statusClass}">
                <div class="period-header">
                    <h3>${monthName}</h3>
                    <span class="status-badge ${statusClass}">${statusText}</span>
                </div>
                <div class="period-totals">
                    <div class="total-item">
                        <span class="total-label">Budget:</span>
                        <span class="total-value">$${period.total_budget.toFixed(2)}</span>
                    </div>
                    <div class="total-item">
                        <span class="total-label">Spent:</span>
                        <span class="total-value">$${period.total_spent.toFixed(2)}</span>
                    </div>
                    <div class="total-item">
                        <span class="total-label">Percentage:</span>
                        <span class="total-value">${percentage.toFixed(1)}%</span>
                    </div>
                </div>
                <div class="budget-progress-bar">
                    <div class="budget-progress-fill" style="width: ${Math.min(percentage, 100)}%"></div>
                </div>
                <div class="period-categories">
        `;

        period.budgets.forEach(budget => {
            html += `
                <div class="budget-category-item">
                    <span class="category-name">${budget.category}</span>
                    <span class="category-amounts">
                        $${budget.spent.toFixed(2)} / $${budget.budget.toFixed(2)}
                        (${budget.percentage}%)
                    </span>
                </div>
            `;
        });

        html += `
                </div>
            </div>
        `;
    });

    html += '</div>';

    container.innerHTML = html;
}

// Generate PDF Report
async function generatePdfReport() {
    const startDate = document.getElementById('pdfStartDate').value;
    const endDate = document.getElementById('pdfEndDate').value;
    const includeCharts = document.getElementById('pdfIncludeCharts').checked;

    if (!startDate || !endDate) {
        alert('Please select both start and end dates');
        return;
    }

    try {
        const url = `/api/reports/generate-pdf?start_date=${startDate}&end_date=${endDate}&include_charts=${includeCharts}`;

        // Open in new window to trigger download
        window.open(url, '_blank');

        // Show success message
        showNotification('PDF report is being generated...', 'info');
    } catch (error) {
        console.error('Error generating PDF:', error);
        showNotification('Failed to generate PDF report', 'error');
    }
}

// Utility functions
function formatDate(date) {
    // Handle both Date objects and date strings
    if (typeof date === 'string') {
        return date.split('T')[0];
    }
    return date.toISOString().split('T')[0];
}

function showNotification(message, type = 'info') {
    // This function should integrate with your existing notification system
    console.log(`${type.toUpperCase()}: ${message}`);
}
