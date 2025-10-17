"""
Quick test script for Phase 3 admin panel functionality
"""
import requests
import sys
import io

# Set stdout encoding to UTF-8 to handle special characters
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

BASE_URL = "http://localhost:5000"

def test_admin_panel():
    """Test the admin panel functionality"""
    print("=" * 60)
    print("Testing Phase 3: Admin User Management Panel")
    print("=" * 60)

    # Create a session to maintain cookies
    session = requests.Session()

    # Test 1: Login as admin
    print("\n1. Testing admin login...")
    login_data = {
        "email": "admin@test.com",
        "password": "admin123",
        "remember": True
    }
    response = session.post(f"{BASE_URL}/api/auth/login", json=login_data)
    if response.status_code == 200:
        data = response.json()
        print(f"   [OK] Login successful as {data['user']['email']} (Role: {data['user']['role']})")
        if data['user']['role'] != 'admin':
            print("   [FAIL] User is not an admin! Stopping tests.")
            return
    else:
        print(f"   [FAIL] Login failed: {response.status_code}")
        return

    # Test 2: Get admin stats
    print("\n2. Testing GET /api/admin/stats...")
    response = session.get(f"{BASE_URL}/api/admin/stats")
    if response.status_code == 200:
        stats = response.json()
        print("   [OK] Successfully retrieved admin stats")
        print(f"   Total Users: {stats['total_users']}")
        print(f"   Active Users: {stats['active_users']}")
        print(f"   Admin Users: {stats['admin_users']}")
        print(f"   Locked Users: {stats['locked_users']}")
    else:
        print(f"   [FAIL] Failed to get stats: {response.status_code}")

    # Test 3: Get all users
    print("\n3. Testing GET /api/admin/users...")
    response = session.get(f"{BASE_URL}/api/admin/users")
    if response.status_code == 200:
        users = response.json()
        print(f"   [OK] Successfully retrieved {len(users)} users")
        for user in users:
            print(f"   - {user['email']} ({user['role']}) - {'Active' if user['is_active'] else 'Inactive'}")
    else:
        print(f"   [FAIL] Failed to get users: {response.status_code}")
        return

    # Test 4: Create a new user
    print("\n4. Testing POST /api/admin/users (Create User)...")
    new_user = {
        "email": "testuser@example.com",
        "password": "testpass123",
        "display_name": "Test User",
        "role": "user",
        "is_active": True
    }
    response = session.post(f"{BASE_URL}/api/admin/users", json=new_user)
    if response.status_code == 201:
        user = response.json()
        print(f"   [OK] User created successfully: {user['email']} (ID: {user['id']})")
        test_user_id = user['id']
    else:
        print(f"   [FAIL] Failed to create user: {response.status_code}")
        print(f"   Response: {response.json()}")
        test_user_id = None

    # Test 5: Get specific user
    if test_user_id:
        print(f"\n5. Testing GET /api/admin/users/{test_user_id}...")
        response = session.get(f"{BASE_URL}/api/admin/users/{test_user_id}")
        if response.status_code == 200:
            user = response.json()
            print(f"   [OK] Retrieved user: {user['email']}")
        else:
            print(f"   [FAIL] Failed to get user: {response.status_code}")

    # Test 6: Update user
    if test_user_id:
        print(f"\n6. Testing PUT /api/admin/users/{test_user_id} (Update User)...")
        update_data = {
            "display_name": "Updated Test User",
            "role": "user",
            "is_active": True
        }
        response = session.put(f"{BASE_URL}/api/admin/users/{test_user_id}", json=update_data)
        if response.status_code == 200:
            user = response.json()
            print(f"   [OK] User updated: {user['display_name']}")
        else:
            print(f"   [FAIL] Failed to update user: {response.status_code}")

    # Test 7: Reset user password
    if test_user_id:
        print(f"\n7. Testing PUT /api/admin/users/{test_user_id}/password...")
        password_data = {"password": "newpassword123"}
        response = session.put(f"{BASE_URL}/api/admin/users/{test_user_id}/password", json=password_data)
        if response.status_code == 200:
            print("   [OK] Password reset successfully")
        else:
            print(f"   [FAIL] Failed to reset password: {response.status_code}")

    # Test 8: Search users
    print("\n8. Testing user search...")
    response = session.get(f"{BASE_URL}/api/admin/users?search=test")
    if response.status_code == 200:
        users = response.json()
        print(f"   [OK] Search returned {len(users)} users")
    else:
        print(f"   [FAIL] Search failed: {response.status_code}")

    # Test 9: Filter by role
    print("\n9. Testing role filter...")
    response = session.get(f"{BASE_URL}/api/admin/users?role=admin")
    if response.status_code == 200:
        users = response.json()
        print(f"   [OK] Role filter returned {len(users)} admin users")
    else:
        print(f"   [FAIL] Role filter failed: {response.status_code}")

    # Test 10: Delete user
    if test_user_id:
        print(f"\n10. Testing DELETE /api/admin/users/{test_user_id}...")
        response = session.delete(f"{BASE_URL}/api/admin/users/{test_user_id}")
        if response.status_code == 200:
            print("   [OK] User deleted successfully")
        else:
            print(f"   [FAIL] Failed to delete user: {response.status_code}")

    # Test 11: Try to delete own account (should fail)
    print("\n11. Testing self-deletion prevention...")
    # Get current admin user ID
    response = session.get(f"{BASE_URL}/api/auth/me")
    if response.status_code == 200:
        current_user = response.json()['user']
        admin_id = current_user['id']

        response = session.delete(f"{BASE_URL}/api/admin/users/{admin_id}")
        if response.status_code == 400:
            print("   [OK] Correctly prevented self-deletion")
        else:
            print(f"   [FAIL] Self-deletion was not prevented: {response.status_code}")

    # Test 12: Test non-admin access (should fail)
    print("\n12. Testing non-admin access restriction...")
    # Create a regular user
    regular_user = {
        "email": "regular@example.com",
        "password": "regular123",
        "display_name": "Regular User",
        "role": "user",
        "is_active": True
    }
    response = session.post(f"{BASE_URL}/api/admin/users", json=regular_user)
    if response.status_code == 201:
        regular_user_id = response.json()['id']

        # Logout admin
        session.post(f"{BASE_URL}/api/auth/logout")

        # Login as regular user
        login_data = {
            "email": "regular@example.com",
            "password": "regular123"
        }
        session.post(f"{BASE_URL}/api/auth/login", json=login_data)

        # Try to access admin stats
        response = session.get(f"{BASE_URL}/api/admin/stats")
        if response.status_code == 403:
            print("   [OK] Correctly blocked non-admin access")
        else:
            print(f"   [FAIL] Non-admin was able to access: {response.status_code}")

        # Login back as admin and cleanup
        session.post(f"{BASE_URL}/api/auth/logout")
        session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@test.com",
            "password": "admin123"
        })
        session.delete(f"{BASE_URL}/api/admin/users/{regular_user_id}")

    print("\n" + "=" * 60)
    print("Phase 3 Admin Panel Test Complete")
    print("=" * 60)

if __name__ == "__main__":
    print("\n[WARNING] Make sure the Flask server is running (python app.py)")
    print("   Press Enter to start tests, or Ctrl+C to cancel...")
    input()

    try:
        test_admin_panel()
    except requests.exceptions.ConnectionError:
        print("\n[FAIL] Error: Could not connect to Flask server at http://localhost:5000")
        print("  Please start the server first: python app.py")
    except KeyboardInterrupt:
        print("\n\nTest cancelled.")
    except Exception as e:
        print(f"\n[FAIL] Error during testing: {e}")
