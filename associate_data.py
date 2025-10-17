"""
Data Association Script for Phase 5
Associates all existing data (expenses, budgets, recurring expenses) with the admin user
"""
from app import app, db
from models import Expense, Budget, RecurringExpense, User

def associate_data_with_admin():
    """Associate all existing data with the admin user"""
    print("=" * 60)
    print("Data Association - Phase 5")
    print("Associating all data with admin user")
    print("=" * 60)

    with app.app_context():
        # Get the admin user
        admin = User.query.filter_by(role='admin').first()

        if not admin:
            print("\n[FAIL] No admin user found! Please create an admin user first.")
            return False

        print(f"\n[INFO] Admin user found: {admin.email} (ID: {admin.id})")

        # Associate expenses
        expenses = Expense.query.filter_by(user_id=None).all()
        print(f"\n[INFO] Found {len(expenses)} expenses without user_id")
        if expenses:
            for expense in expenses:
                expense.user_id = admin.id
            db.session.commit()
            print(f"[OK] Associated {len(expenses)} expenses with admin user")

        # Associate budgets
        budgets = Budget.query.filter_by(user_id=None).all()
        print(f"\n[INFO] Found {len(budgets)} budgets without user_id")
        if budgets:
            for budget in budgets:
                budget.user_id = admin.id
            db.session.commit()
            print(f"[OK] Associated {len(budgets)} budgets with admin user")

        # Associate recurring expenses
        recurring = RecurringExpense.query.filter_by(user_id=None).all()
        print(f"\n[INFO] Found {len(recurring)} recurring expenses without user_id")
        if recurring:
            for rec in recurring:
                rec.user_id = admin.id
            db.session.commit()
            print(f"[OK] Associated {len(recurring)} recurring expenses with admin user")

        # Verify association
        print("\n[INFO] Verifying data association...")
        orphaned_expenses = Expense.query.filter_by(user_id=None).count()
        orphaned_budgets = Budget.query.filter_by(user_id=None).count()
        orphaned_recurring = RecurringExpense.query.filter_by(user_id=None).count()

        if orphaned_expenses == 0 and orphaned_budgets == 0 and orphaned_recurring == 0:
            print("[OK] All data successfully associated with users")
            print(f"\nAdmin user {admin.email} now has:")
            print(f"  - {Expense.query.filter_by(user_id=admin.id).count()} expenses")
            print(f"  - {Budget.query.filter_by(user_id=admin.id).count()} budgets")
            print(f"  - {RecurringExpense.query.filter_by(user_id=admin.id).count()} recurring expenses")
            return True
        else:
            print(f"[FAIL] Some data still orphaned:")
            print(f"  - {orphaned_expenses} expenses")
            print(f"  - {orphaned_budgets} budgets")
            print(f"  - {orphaned_recurring} recurring expenses")
            return False

    print("\n" + "=" * 60)
    print("Data Association Complete!")
    print("=" * 60)


if __name__ == '__main__':
    print("\n[INFO] This script will associate all existing data with the admin user.")
    print("Press Enter to continue, or Ctrl+C to cancel...")
    input()

    try:
        success = associate_data_with_admin()
        if success:
            print("\n[OK] Data association successful!")
            print("\nNEXT STEPS:")
            print("1. Update API endpoints to filter by current_user.id")
            print("2. Make user_id NOT NULL in models.py")
            print("3. Test multi-user data isolation")
        else:
            print("\n[FAIL] Data association failed. Please review errors above.")
    except KeyboardInterrupt:
        print("\n\nOperation cancelled.")
    except Exception as e:
        print(f"\n[FAIL] Error during data association: {e}")
