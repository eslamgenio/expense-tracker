"""
PDF Report Generation Module
Generates comprehensive expense reports with charts and tables
"""

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, PageBreak
from reportlab.platypus import Image as RLImage
from reportlab.graphics.shapes import Drawing
from reportlab.graphics.charts.piecharts import Pie
from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from datetime import datetime
import io


def generate_expense_report(user, expenses, budgets, date_range, include_charts=True):
    """
    Generate a comprehensive PDF expense report

    Args:
        user: User object
        expenses: List of Expense objects
        budgets: List of Budget objects
        date_range: Dict with 'start' and 'end' keys
        include_charts: Boolean to include visualizations

    Returns:
        BytesIO object containing the PDF
    """
    # Create PDF buffer
    buffer = io.BytesIO()

    # Create document
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=72,
        leftMargin=72,
        topMargin=72,
        bottomMargin=18,
    )

    # Container for the 'Flowable' objects
    elements = []

    # Define styles
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#4CAF50'),
        spaceAfter=30,
        alignment=TA_CENTER
    )

    heading_style = styles['Heading2']
    heading_style.textColor = colors.HexColor('#2196F3')

    # Title
    title = Paragraph("Expense Tracker Report", title_style)
    elements.append(title)

    # Report Info
    report_info = [
        ["Report Generated:", datetime.now().strftime("%Y-%m-%d %H:%M")],
        ["User:", user.display_name or user.email],
        ["Date Range:", f"{date_range['start']} to {date_range['end']}"],
        ["Total Expenses:", f"${sum(e.amount for e in expenses):,.2f}"],
        ["Number of Transactions:", str(len(expenses))]
    ]

    info_table = Table(report_info, colWidths=[2*inch, 4*inch])
    info_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#F5F5F5')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (0, -1), 'RIGHT'),
        ('ALIGN', (1, 0), (1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey)
    ]))

    elements.append(info_table)
    elements.append(Spacer(1, 20))

    # Category Breakdown
    elements.append(Paragraph("Spending by Category", heading_style))
    elements.append(Spacer(1, 12))

    # Calculate category totals
    category_totals = {}
    for expense in expenses:
        category_totals[expense.category] = category_totals.get(expense.category, 0) + expense.amount

    if category_totals:
        # Create category table
        category_data = [["Category", "Amount", "% of Total"]]
        total_amount = sum(category_totals.values())

        for category, amount in sorted(category_totals.items(), key=lambda x: x[1], reverse=True):
            percentage = (amount / total_amount * 100) if total_amount > 0 else 0
            category_data.append([
                category,
                f"${amount:,.2f}",
                f"{percentage:.1f}%"
            ])

        category_table = Table(category_data, colWidths=[2*inch, 2*inch, 1.5*inch])
        category_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4CAF50')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (1, 0), (-1, -1), 'RIGHT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 12),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F5F5F5')])
        ]))

        elements.append(category_table)
        elements.append(Spacer(1, 20))

        # Add pie chart if requested
        if include_charts and len(category_totals) > 0:
            elements.append(Paragraph("Category Distribution", heading_style))
            elements.append(Spacer(1, 12))

            # Create pie chart
            drawing = Drawing(400, 200)
            pie = Pie()
            pie.x = 150
            pie.y = 50
            pie.width = 100
            pie.height = 100
            pie.data = list(category_totals.values())
            pie.labels = list(category_totals.keys())
            pie.slices.strokeWidth = 0.5
            drawing.add(pie)

            elements.append(drawing)
            elements.append(Spacer(1, 20))

    # Top 10 Expenses
    elements.append(PageBreak())
    elements.append(Paragraph("Top 10 Expenses", heading_style))
    elements.append(Spacer(1, 12))

    top_expenses = sorted(expenses, key=lambda x: x.amount, reverse=True)[:10]

    if top_expenses:
        expense_data = [["Date", "Description", "Category", "Amount"]]

        for expense in top_expenses:
            expense_data.append([
                expense.date.strftime("%Y-%m-%d"),
                expense.description[:30],  # Truncate long descriptions
                expense.category,
                f"${expense.amount:,.2f}"
            ])

        expense_table = Table(expense_data, colWidths=[1.2*inch, 2.5*inch, 1.3*inch, 1*inch])
        expense_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2196F3')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (3, 0), (3, -1), 'RIGHT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F5F5F5')])
        ]))

        elements.append(expense_table)
        elements.append(Spacer(1, 20))

    # Budget Performance (if budgets exist)
    if budgets:
        elements.append(Paragraph("Budget Performance", heading_style))
        elements.append(Spacer(1, 12))

        # Calculate spending per budget category
        budget_data = [["Category", "Budget", "Spent", "Remaining", "Status"]]

        for budget in budgets:
            # Get expenses for this category in the budget period
            spent = sum(
                e.amount for e in expenses
                if e.category == budget.category
            )

            remaining = budget.amount - spent
            percentage = (spent / budget.amount * 100) if budget.amount > 0 else 0

            if percentage >= 100:
                status = "Over Budget"
            elif percentage >= 90:
                status = "Critical"
            elif percentage >= 70:
                status = "Warning"
            else:
                status = "On Track"

            budget_data.append([
                budget.category,
                f"${budget.amount:,.2f}",
                f"${spent:,.2f}",
                f"${remaining:,.2f}",
                status
            ])

        budget_table = Table(budget_data, colWidths=[1.5*inch, 1*inch, 1*inch, 1*inch, 1.5*inch])
        budget_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#FF9800')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (1, 0), (-1, -1), 'RIGHT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('GRID', (0, 0), (-1, -1), 1, colors.black),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F5F5F5')])
        ]))

        elements.append(budget_table)

    # Build PDF
    doc.build(elements)

    # Get PDF data
    pdf_data = buffer.getvalue()
    buffer.close()

    return pdf_data


def format_currency(amount):
    """Format amount as currency"""
    return f"${amount:,.2f}"


def calculate_statistics(expenses):
    """Calculate summary statistics from expenses"""
    if not expenses:
        return {
            'total': 0,
            'count': 0,
            'average': 0,
            'max': 0,
            'min': 0
        }

    amounts = [e.amount for e in expenses]

    return {
        'total': sum(amounts),
        'count': len(amounts),
        'average': sum(amounts) / len(amounts),
        'max': max(amounts),
        'min': min(amounts)
    }
