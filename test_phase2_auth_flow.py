"""
Quick test script for Phase 2 authentication flow
"""
import requests

BASE_URL = "http://localhost:5000"

def test_authentication_flow():
    """Test the complete authentication flow"""
    print("=" * 60)
    print("Testing Phase 2: Login UI & Authentication Flow")
    print("=" * 60)

    # Create a session to maintain cookies
    session = requests.Session()

    # Test 1: Access protected endpoint without auth (should fail)
    print("\n1. Testing unauthenticated access to protected endpoint...")
    response = session.get(f"{BASE_URL}/api/expenses")
    if response.status_code == 401:
        print("   ✓ Correctly blocked unauthenticated request")
    else:
        print(f"   ✗ Expected 401, got {response.status_code}")

    # Test 2: Login with correct credentials
    print("\n2. Testing login with valid credentials...")
    login_data = {
        "email": "admin@test.com",
        "password": "admin123",
        "remember": True
    }
    response = session.post(f"{BASE_URL}/api/auth/login", json=login_data)
    if response.status_code == 200:
        data = response.json()
        print(f"   ✓ Login successful")
        print(f"   User: {data['user']['email']} (Role: {data['user']['role']})")
    else:
        print(f"   ✗ Login failed: {response.status_code}")
        print(f"   Response: {response.json()}")
        return

    # Test 3: Access /api/auth/me to verify session
    print("\n3. Testing /api/auth/me endpoint...")
    response = session.get(f"{BASE_URL}/api/auth/me")
    if response.status_code == 200:
        data = response.json()
        print(f"   ✓ Successfully retrieved current user")
        print(f"   Email: {data['user']['email']}")
    else:
        print(f"   ✗ Failed to get current user: {response.status_code}")

    # Test 4: Access protected endpoint with auth (should succeed)
    print("\n4. Testing authenticated access to protected endpoint...")
    response = session.get(f"{BASE_URL}/api/expenses")
    if response.status_code == 200:
        expenses = response.json()
        print(f"   ✓ Successfully accessed protected endpoint")
        print(f"   Expenses count: {len(expenses)}")
    else:
        print(f"   ✗ Failed to access protected endpoint: {response.status_code}")

    # Test 5: Test invalid login
    print("\n5. Testing login with invalid credentials...")
    invalid_login = {
        "email": "admin@test.com",
        "password": "wrongpassword"
    }
    response = session.post(f"{BASE_URL}/api/auth/login", json=invalid_login)
    if response.status_code == 401:
        data = response.json()
        print(f"   ✓ Correctly rejected invalid credentials")
        if 'attempts_left' in data:
            print(f"   Attempts left: {data['attempts_left']}")
    else:
        print(f"   ✗ Expected 401, got {response.status_code}")

    # Test 6: Logout
    print("\n6. Testing logout...")
    response = session.post(f"{BASE_URL}/api/auth/logout")
    if response.status_code == 200:
        print("   ✓ Logout successful")
    else:
        print(f"   ✗ Logout failed: {response.status_code}")

    # Test 7: Verify session is cleared
    print("\n7. Verifying session is cleared after logout...")
    response = session.get(f"{BASE_URL}/api/expenses")
    if response.status_code == 401:
        print("   ✓ Correctly blocked access after logout")
    else:
        print(f"   ✗ Expected 401 after logout, got {response.status_code}")

    print("\n" + "=" * 60)
    print("Phase 2 Authentication Flow Test Complete")
    print("=" * 60)

if __name__ == "__main__":
    print("\n⚠️  Make sure the Flask server is running (python app.py)")
    print("   Press Enter to start tests, or Ctrl+C to cancel...")
    input()

    try:
        test_authentication_flow()
    except requests.exceptions.ConnectionError:
        print("\n✗ Error: Could not connect to Flask server at http://localhost:5000")
        print("  Please start the server first: python app.py")
    except KeyboardInterrupt:
        print("\n\nTest cancelled.")
    except Exception as e:
        print(f"\n✗ Error during testing: {e}")
