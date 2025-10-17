"""
Database Migration Script for Phase 4
Adds user_id foreign key columns to Expense, Budget, and RecurringExpense tables
"""
import os
import shutil
from datetime import datetime
from app import app, db
from models import Expense, Budget, RecurringExpense, User, LoginAttempt

def backup_database():
    """Create a backup of the current database"""
    db_path = 'expenses.db'
    if not os.path.exists(db_path):
        print("[INFO] No existing database found. Skipping backup.")
        return None

    backup_path = f'expenses_backup_{datetime.now().strftime("%Y%m%d_%H%M%S")}.db'
    shutil.copy2(db_path, backup_path)
    print(f"[OK] Database backed up to: {backup_path}")
    return backup_path


def export_existing_data():
    """Export all existing data before migration"""
    data = {
        'expenses': [],
        'budgets': [],
        'recurring_expenses': [],
        'users': [],
        'login_attempts': []
    }

    try:
        # Export expenses
        expenses = Expense.query.all()
        for expense in expenses:
            data['expenses'].append({
                'id': expense.id,
                'description': expense.description,
                'amount': expense.amount,
                'category': expense.category,
                'date': expense.date,
                'created_at': expense.created_at
            })
        print(f"[OK] Exported {len(data['expenses'])} expenses")

        # Export budgets
        budgets = Budget.query.all()
        for budget in budgets:
            data['budgets'].append({
                'id': budget.id,
                'category': budget.category,
                'amount': budget.amount,
                'month': budget.month,
                'year': budget.year,
                'created_at': budget.created_at,
                'updated_at': budget.updated_at
            })
        print(f"[OK] Exported {len(data['budgets'])} budgets")

        # Export recurring expenses
        recurring = RecurringExpense.query.all()
        for rec in recurring:
            data['recurring_expenses'].append({
                'id': rec.id,
                'description': rec.description,
                'amount': rec.amount,
                'category': rec.category,
                'frequency': rec.frequency,
                'start_date': rec.start_date,
                'next_due_date': rec.next_due_date,
                'end_date': rec.end_date,
                'is_active': rec.is_active,
                'created_at': rec.created_at,
                'updated_at': rec.updated_at
            })
        print(f"[OK] Exported {len(data['recurring_expenses'])} recurring expenses")

        # Export users
        users = User.query.all()
        for user in users:
            data['users'].append({
                'id': user.id,
                'email': user.email,
                'password_hash': user.password_hash,
                'display_name': user.display_name,
                'role': user.role,
                'is_active': user.is_active,
                'failed_login_attempts': user.failed_login_attempts,
                'locked_until': user.locked_until,
                'last_login': user.last_login,
                'created_at': user.created_at,
                'updated_at': user.updated_at
            })
        print(f"[OK] Exported {len(data['users'])} users")

        # Export login attempts
        attempts = LoginAttempt.query.all()
        for attempt in attempts:
            data['login_attempts'].append({
                'id': attempt.id,
                'email': attempt.email,
                'ip_address': attempt.ip_address,
                'success': attempt.success,
                'attempted_at': attempt.attempted_at
            })
        print(f"[OK] Exported {len(data['login_attempts'])} login attempts")

    except Exception as e:
        print(f"[WARNING] Error exporting data (might be first migration): {e}")

    return data


def recreate_tables():
    """Drop and recreate all database tables with new schema"""
    print("[INFO] Dropping all tables...")
    db.drop_all()
    print("[OK] All tables dropped")

    print("[INFO] Creating new tables with updated schema...")
    db.create_all()
    print("[OK] New tables created")


def import_data(data):
    """Import previously exported data into new schema"""
    try:
        # Import users first (they are referenced by foreign keys)
        print(f"\n[INFO] Importing {len(data['users'])} users...")
        for user_data in data['users']:
            user = User(
                id=user_data['id'],
                email=user_data['email'],
                password_hash=user_data['password_hash'],
                display_name=user_data['display_name'],
                role=user_data['role'],
                is_active=user_data['is_active'],
                failed_login_attempts=user_data['failed_login_attempts'],
                locked_until=user_data['locked_until'],
                last_login=user_data['last_login'],
                created_at=user_data['created_at'],
                updated_at=user_data['updated_at']
            )
            db.session.add(user)
        db.session.commit()
        print(f"[OK] Imported {len(data['users'])} users")

        # Import expenses (user_id will be NULL for now - Phase 5 will associate them)
        print(f"\n[INFO] Importing {len(data['expenses'])} expenses...")
        for expense_data in data['expenses']:
            expense = Expense(
                id=expense_data['id'],
                user_id=None,  # Will be set in Phase 5
                description=expense_data['description'],
                amount=expense_data['amount'],
                category=expense_data['category'],
                date=expense_data['date'],
                created_at=expense_data['created_at']
            )
            db.session.add(expense)
        db.session.commit()
        print(f"[OK] Imported {len(data['expenses'])} expenses")

        # Import budgets (user_id will be NULL for now)
        print(f"\n[INFO] Importing {len(data['budgets'])} budgets...")
        for budget_data in data['budgets']:
            budget = Budget(
                id=budget_data['id'],
                user_id=None,  # Will be set in Phase 5
                category=budget_data['category'],
                amount=budget_data['amount'],
                month=budget_data['month'],
                year=budget_data['year'],
                created_at=budget_data['created_at'],
                updated_at=budget_data['updated_at']
            )
            db.session.add(budget)
        db.session.commit()
        print(f"[OK] Imported {len(data['budgets'])} budgets")

        # Import recurring expenses (user_id will be NULL for now)
        print(f"\n[INFO] Importing {len(data['recurring_expenses'])} recurring expenses...")
        for rec_data in data['recurring_expenses']:
            recurring = RecurringExpense(
                id=rec_data['id'],
                user_id=None,  # Will be set in Phase 5
                description=rec_data['description'],
                amount=rec_data['amount'],
                category=rec_data['category'],
                frequency=rec_data['frequency'],
                start_date=rec_data['start_date'],
                next_due_date=rec_data['next_due_date'],
                end_date=rec_data['end_date'],
                is_active=rec_data['is_active'],
                created_at=rec_data['created_at'],
                updated_at=rec_data['updated_at']
            )
            db.session.add(recurring)
        db.session.commit()
        print(f"[OK] Imported {len(data['recurring_expenses'])} recurring expenses")

        # Import login attempts
        print(f"\n[INFO] Importing {len(data['login_attempts'])} login attempts...")
        for attempt_data in data['login_attempts']:
            attempt = LoginAttempt(
                id=attempt_data['id'],
                email=attempt_data['email'],
                ip_address=attempt_data['ip_address'],
                success=attempt_data['success'],
                attempted_at=attempt_data['attempted_at']
            )
            db.session.add(attempt)
        db.session.commit()
        print(f"[OK] Imported {len(data['login_attempts'])} login attempts")

    except Exception as e:
        db.session.rollback()
        print(f"[FAIL] Error importing data: {e}")
        raise


def run_migration():
    """Main migration function"""
    print("=" * 60)
    print("Database Migration - Phase 4")
    print("Adding user_id columns to Expense, Budget, and RecurringExpense")
    print("=" * 60)

    with app.app_context():
        # Step 1: Backup database
        print("\n[STEP 1] Creating database backup...")
        backup_path = backup_database()

        # Step 2: Export existing data
        print("\n[STEP 2] Exporting existing data...")
        data = export_existing_data()

        # Step 3: Recreate tables with new schema
        print("\n[STEP 3] Recreating tables with new schema...")
        recreate_tables()

        # Step 4: Import data
        print("\n[STEP 4] Importing data into new schema...")
        import_data(data)

    print("\n" + "=" * 60)
    print("Migration Complete!")
    print("=" * 60)
    print(f"\nBackup saved to: {backup_path}")
    print("\nNEXT STEPS (Phase 5):")
    print("- Associate existing data with users")
    print("- Make user_id NOT NULL")
    print("- Filter all queries by current_user.id")
    print()


if __name__ == '__main__':
    print("\n[WARNING] This migration will modify your database.")
    print("[WARNING] A backup will be created, but please ensure you have important data saved.")
    print("\nPress Enter to continue, or Ctrl+C to cancel...")
    input()

    try:
        run_migration()
    except KeyboardInterrupt:
        print("\n\nMigration cancelled.")
    except Exception as e:
        print(f"\n[FAIL] Migration failed: {e}")
        print("\nTo restore from backup:")
        print("1. Delete expenses.db")
        print("2. Rename backup file to expenses.db")
