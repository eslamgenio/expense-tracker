"""
Test Phase 6: User Profile Features
Tests profile viewing, editing, password change, and data export
"""
import requests
import time

BASE_URL = "http://127.0.0.1:5000"

def test_profile_features():
    print("=" * 60)
    print("Testing Phase 6: User Profile Features")
    print("=" * 60)

    # Wait for server to start
    print("\n[INFO] Waiting for server to start...")
    time.sleep(2)

    # Step 1: Login as admin
    print("\n1. Testing admin login...")
    session = requests.Session()
    login_data = {
        'email': 'admin@test.com',
        'password': 'admin123'
    }
    response = session.post(f"{BASE_URL}/api/auth/login", json=login_data)
    assert response.status_code == 200, f"Login failed: {response.text}"
    login_response = response.json()
    user_data = login_response['user']
    print(f"   [OK] Logged in as {user_data['email']}")

    # Step 2: Test profile page access
    print("\n2. Testing profile page access...")
    response = session.get(f"{BASE_URL}/profile")
    assert response.status_code == 200, f"Failed to access profile page: {response.status_code}"
    print("   [OK] Profile page accessible")

    # Step 3: Test update profile
    print("\n3. Testing profile update...")
    original_display_name = user_data.get('display_name', '')
    new_display_name = "Updated Admin Name"

    response = session.put(f"{BASE_URL}/api/user/profile", json={
        'display_name': new_display_name
    })
    assert response.status_code == 200, f"Failed to update profile: {response.text}"
    updated_user = response.json()
    assert updated_user['display_name'] == new_display_name, \
        f"Display name not updated correctly: {updated_user['display_name']}"
    print(f"   [OK] Profile updated: {new_display_name}")

    # Step 4: Verify profile update persists
    print("\n4. Verifying profile update persists...")
    response = session.get(f"{BASE_URL}/api/auth/me")
    assert response.status_code == 200, f"Failed to get current user: {response.text}"
    me_response = response.json()
    current_user = me_response['user']
    assert current_user['display_name'] == new_display_name, \
        "Display name change did not persist"
    print("   [OK] Profile changes persisted")

    # Step 5: Test password change (wrong current password)
    print("\n5. Testing password change with wrong current password...")
    response = session.put(f"{BASE_URL}/api/user/password", json={
        'current_password': 'wrongpassword',
        'new_password': 'newpass123'
    })
    assert response.status_code == 400, \
        "Should reject wrong current password"
    error_data = response.json()
    assert 'incorrect' in error_data['error'].lower(), \
        f"Expected error about incorrect password, got: {error_data['error']}"
    print("   [OK] Correctly rejected wrong current password")

    # Step 6: Test password change (correct current password)
    print("\n6. Testing password change with correct password...")
    new_password = "newadminpass123"
    response = session.put(f"{BASE_URL}/api/user/password", json={
        'current_password': 'admin123',
        'new_password': new_password
    })
    assert response.status_code == 200, f"Failed to change password: {response.text}"
    print("   [OK] Password changed successfully")

    # Step 7: Test login with new password
    print("\n7. Testing login with new password...")
    # Logout first
    session.post(f"{BASE_URL}/api/auth/logout")

    # Login with new password
    new_session = requests.Session()
    response = new_session.post(f"{BASE_URL}/api/auth/login", json={
        'email': 'admin@test.com',
        'password': new_password
    })
    assert response.status_code == 200, f"Failed to login with new password: {response.text}"
    print("   [OK] Successfully logged in with new password")

    # Step 8: Test data export
    print("\n8. Testing data export...")
    response = new_session.get(f"{BASE_URL}/api/user/export")
    assert response.status_code == 200, f"Failed to export data: {response.status_code}"
    assert response.headers['Content-Type'] == 'application/zip', \
        f"Expected ZIP file, got: {response.headers['Content-Type']}"
    assert len(response.content) > 0, "Export file is empty"
    print(f"   [OK] Data exported successfully ({len(response.content)} bytes)")

    # Step 9: Restore original password for future tests
    print("\n9. Restoring original password...")
    response = new_session.put(f"{BASE_URL}/api/user/password", json={
        'current_password': new_password,
        'new_password': 'admin123'
    })
    assert response.status_code == 200, f"Failed to restore password: {response.text}"
    print("   [OK] Original password restored")

    # Step 10: Restore original display name
    print("\n10. Restoring original display name...")
    response = new_session.put(f"{BASE_URL}/api/user/profile", json={
        'display_name': original_display_name or 'Test Admin'
    })
    assert response.status_code == 200, f"Failed to restore display name: {response.text}"
    print("   [OK] Original display name restored")

    print("\n" + "=" * 60)
    print("Phase 6 Profile Features Test Complete")
    print("All profile tests passed successfully!")
    print("=" * 60)


if __name__ == '__main__':
    print("\n[WARNING] Make sure the Flask server is running (python app.py)")
    print("   Press Enter to start tests, or Ctrl+C to cancel...")
    input()

    try:
        test_profile_features()
    except AssertionError as e:
        print(f"\n[FAIL] Test failed: {e}")
        exit(1)
    except requests.exceptions.ConnectionError:
        print(f"\n[ERROR] Cannot connect to server. Make sure it's running on {BASE_URL}")
        exit(1)
    except Exception as e:
        print(f"\n[ERROR] Unexpected error: {e}")
        exit(1)
