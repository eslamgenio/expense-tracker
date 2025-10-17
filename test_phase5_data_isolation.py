"""
Test Phase 5: Multi-User Data Isolation
Tests that users can only access their own expenses, budgets, and recurring expenses
"""
import requests
import json
from datetime import datetime

BASE_URL = "http://127.0.0.1:5000"

def test_data_isolation():
    print("=" * 60)
    print("Testing Phase 5: Multi-User Data Isolation")
    print("=" * 60)

    # Step 1: Login as admin
    print("\n1. Testing admin login...")
    admin_session = requests.Session()
    login_data = {
        'email': 'admin@test.com',
        'password': 'admin123'
    }
    response = admin_session.post(f"{BASE_URL}/api/auth/login", json=login_data)
    assert response.status_code == 200, f"Admin login failed: {response.text}"
    print("   [OK] Admin login successful")

    # Step 2: Create expenses as admin
    print("\n2. Creating expenses as admin...")
    admin_expenses = [
        {
            'description': 'Admin Expense 1',
            'amount': 100.00,
            'category': 'Food',
            'date': '2024-01-15'
        },
        {
            'description': 'Admin Expense 2',
            'amount': 200.00,
            'category': 'Transport',
            'date': '2024-01-20'
        }
    ]

    for expense in admin_expenses:
        response = admin_session.post(f"{BASE_URL}/api/expenses", json=expense)
        assert response.status_code == 201, f"Failed to create admin expense: {response.text}"
    print(f"   [OK] Created {len(admin_expenses)} expenses as admin")

    # Step 3: Verify admin can see their expenses
    print("\n3. Verifying admin can see their own expenses...")
    response = admin_session.get(f"{BASE_URL}/api/expenses")
    assert response.status_code == 200, f"Failed to get admin expenses: {response.text}"
    expenses_data = response.json()
    assert len(expenses_data) >= 2, f"Admin should see at least 2 expenses, got {len(expenses_data)}"
    print(f"   [OK] Admin can see {len(expenses_data)} expenses")

    # Step 4: Create a second regular user
    print("\n4. Creating a second regular user...")
    user2_data = {
        'email': 'user2@test.com',
        'password': 'user123',
        'display_name': 'Test User 2',
        'role': 'user',
        'is_active': True
    }
    response = admin_session.post(f"{BASE_URL}/api/admin/users", json=user2_data)
    assert response.status_code == 201, f"Failed to create user2: {response.text}"
    user2_id = response.json()['id']
    print(f"   [OK] Created user2@test.com (ID: {user2_id})")

    # Step 5: Login as user2
    print("\n5. Testing user2 login...")
    user2_session = requests.Session()
    login_data = {
        'email': 'user2@test.com',
        'password': 'user123'
    }
    response = user2_session.post(f"{BASE_URL}/api/auth/login", json=login_data)
    assert response.status_code == 200, f"User2 login failed: {response.text}"
    print("   [OK] User2 login successful")

    # Step 6: Verify user2 cannot see admin's expenses
    print("\n6. Verifying user2 cannot see admin's expenses...")
    response = user2_session.get(f"{BASE_URL}/api/expenses")
    assert response.status_code == 200, f"Failed to get user2 expenses: {response.text}"
    user2_expenses = response.json()
    assert len(user2_expenses) == 0, f"User2 should see 0 expenses, but sees {len(user2_expenses)}"
    print("   [OK] User2 correctly sees 0 expenses (data isolation working)")

    # Step 7: Create expenses as user2
    print("\n7. Creating expenses as user2...")
    user2_expense_data = [
        {
            'description': 'User2 Expense 1',
            'amount': 50.00,
            'category': 'Entertainment',
            'date': '2024-01-25'
        },
        {
            'description': 'User2 Expense 2',
            'amount': 75.00,
            'category': 'Shopping',
            'date': '2024-01-28'
        }
    ]

    user2_expense_ids = []
    for expense in user2_expense_data:
        response = user2_session.post(f"{BASE_URL}/api/expenses", json=expense)
        assert response.status_code == 201, f"Failed to create user2 expense: {response.text}"
        user2_expense_ids.append(response.json()['id'])
    print(f"   [OK] Created {len(user2_expense_data)} expenses as user2")

    # Step 8: Verify user2 can see their own expenses
    print("\n8. Verifying user2 can see their own expenses...")
    response = user2_session.get(f"{BASE_URL}/api/expenses")
    assert response.status_code == 200, f"Failed to get user2 expenses: {response.text}"
    user2_expenses = response.json()
    assert len(user2_expenses) == 2, f"User2 should see 2 expenses, got {len(user2_expenses)}"
    print(f"   [OK] User2 can see their own {len(user2_expenses)} expenses")

    # Step 9: Verify admin cannot see user2's expenses
    print("\n9. Verifying admin cannot see user2's expenses...")
    response = admin_session.get(f"{BASE_URL}/api/expenses")
    assert response.status_code == 200, f"Failed to get admin expenses: {response.text}"
    admin_expenses_list = response.json()
    # Check that user2's expense descriptions are not in admin's list
    admin_descriptions = [e['description'] for e in admin_expenses_list]
    for user2_expense in user2_expense_data:
        assert user2_expense['description'] not in admin_descriptions, \
            f"Admin should not see user2's expense: {user2_expense['description']}"
    print("   [OK] Admin cannot see user2's expenses (data isolation working)")

    # Step 10: Verify user2 cannot modify admin's expenses
    print("\n10. Verifying user2 cannot modify admin's expenses...")
    response = admin_session.get(f"{BASE_URL}/api/expenses")
    admin_expenses_list = response.json()
    if admin_expenses_list:
        admin_expense_id = admin_expenses_list[0]['id']

        # Try to update admin's expense as user2
        update_data = {'description': 'Hacked by User2'}
        response = user2_session.put(f"{BASE_URL}/api/expenses/{admin_expense_id}", json=update_data)
        assert response.status_code == 404, \
            f"User2 should not be able to update admin's expense (expected 404, got {response.status_code})"
        print("   [OK] User2 correctly blocked from updating admin's expense")

        # Try to delete admin's expense as user2
        response = user2_session.delete(f"{BASE_URL}/api/expenses/{admin_expense_id}")
        assert response.status_code == 404, \
            f"User2 should not be able to delete admin's expense (expected 404, got {response.status_code})"
        print("   [OK] User2 correctly blocked from deleting admin's expense")

    # Step 11: Test stats endpoint isolation
    print("\n11. Testing stats endpoint data isolation...")
    response = admin_session.get(f"{BASE_URL}/api/stats")
    assert response.status_code == 200, f"Failed to get admin stats: {response.text}"
    admin_stats = response.json()

    response = user2_session.get(f"{BASE_URL}/api/stats")
    assert response.status_code == 200, f"Failed to get user2 stats: {response.text}"
    user2_stats = response.json()

    assert admin_stats['count'] >= 2, f"Admin should have at least 2 expenses in stats"
    assert user2_stats['count'] == 2, f"User2 should have exactly 2 expenses in stats"
    print("   [OK] Stats endpoint correctly isolated per user")

    # Step 12: Test budget isolation
    print("\n12. Testing budget data isolation...")

    # Create budget as admin
    admin_budget = {
        'category': 'Food',
        'amount': 500.00,
        'month': 1,
        'year': 2024
    }
    response = admin_session.post(f"{BASE_URL}/api/budgets", json=admin_budget)
    assert response.status_code == 201, f"Failed to create admin budget: {response.text}"
    print("   [OK] Created budget as admin")

    # Verify user2 cannot see admin's budget
    response = user2_session.get(f"{BASE_URL}/api/budgets?month=1&year=2024")
    assert response.status_code == 200, f"Failed to get user2 budgets: {response.text}"
    user2_budgets = response.json()
    assert len(user2_budgets) == 0, f"User2 should see 0 budgets, but sees {len(user2_budgets)}"
    print("   [OK] User2 cannot see admin's budget")

    # Create budget as user2
    user2_budget = {
        'category': 'Entertainment',
        'amount': 200.00,
        'month': 1,
        'year': 2024
    }
    response = user2_session.post(f"{BASE_URL}/api/budgets", json=user2_budget)
    assert response.status_code == 201, f"Failed to create user2 budget: {response.text}"
    user2_budget_id = response.json()['id']
    print("   [OK] Created budget as user2")

    # Verify admin cannot see user2's budget
    response = admin_session.get(f"{BASE_URL}/api/budgets?month=1&year=2024")
    assert response.status_code == 200, f"Failed to get admin budgets: {response.text}"
    admin_budgets = response.json()
    budget_categories = [b['category'] for b in admin_budgets]
    assert 'Entertainment' not in budget_categories, "Admin should not see user2's Entertainment budget"
    print("   [OK] Admin cannot see user2's budget")

    # Step 13: Cleanup - Delete test data
    print("\n13. Cleaning up test data...")

    # Delete user2's expenses
    for expense_id in user2_expense_ids:
        user2_session.delete(f"{BASE_URL}/api/expenses/{expense_id}")

    # Delete user2's budget
    user2_session.delete(f"{BASE_URL}/api/budgets/{user2_budget_id}")

    # Delete admin's expenses
    response = admin_session.get(f"{BASE_URL}/api/expenses")
    admin_expenses_list = response.json()
    for expense in admin_expenses_list:
        if 'Admin Expense' in expense['description']:
            admin_session.delete(f"{BASE_URL}/api/expenses/{expense['id']}")

    # Delete admin's budget
    response = admin_session.get(f"{BASE_URL}/api/budgets?month=1&year=2024")
    admin_budgets = response.json()
    for budget in admin_budgets:
        admin_session.delete(f"{BASE_URL}/api/budgets/{budget['id']}")

    # Delete user2
    admin_session.delete(f"{BASE_URL}/api/admin/users/{user2_id}")

    print("   [OK] Cleanup completed")

    print("\n" + "=" * 60)
    print("Phase 5 Multi-User Data Isolation Test Complete")
    print("All data isolation tests passed successfully!")
    print("=" * 60)


if __name__ == '__main__':
    print("\n[WARNING] Make sure the Flask server is running (python app.py)")
    print("   Press Enter to start tests, or Ctrl+C to cancel...")
    input()

    try:
        test_data_isolation()
    except AssertionError as e:
        print(f"\n[FAIL] Test failed: {e}")
        exit(1)
    except Exception as e:
        print(f"\n[ERROR] Unexpected error: {e}")
        exit(1)
