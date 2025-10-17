import pytest
from datetime import datetime, timedelta
from app import app as flask_app
from models import db, User, LoginAttempt


@pytest.fixture
def app():
    """Create application for testing"""
    flask_app.config['TESTING'] = True
    flask_app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    flask_app.config['SECRET_KEY'] = 'test-secret-key'
    flask_app.config['WTF_CSRF_ENABLED'] = False

    # Register test routes for admin decorator testing (only once)
    if 'test_admin_route' not in flask_app.view_functions:
        from decorators import admin_required
        from flask import jsonify
        from flask_login import login_required

        @flask_app.route('/test-admin-access')
        @login_required
        @admin_required
        def test_admin_route():
            return jsonify({'message': 'Admin access granted'})

    with flask_app.app_context():
        db.create_all()
        yield flask_app
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """Create test client"""
    return app.test_client()


@pytest.fixture
def admin_user(app):
    """Create admin user for testing"""
    with app.app_context():
        user = User(
            email='admin@test.com',
            display_name='Admin User',
            role='admin',
            is_active=True
        )
        user.set_password('admin123')
        db.session.add(user)
        db.session.commit()
        return user


@pytest.fixture
def regular_user(app):
    """Create regular user for testing"""
    with app.app_context():
        user = User(
            email='user@test.com',
            display_name='Regular User',
            role='user',
            is_active=True
        )
        user.set_password('user123')
        db.session.add(user)
        db.session.commit()
        return user


# ==== Unit Tests for User Model ====

def test_user_password_hashing(app):
    """Test password hashing and verification"""
    with app.app_context():
        user = User(email='test@test.com')
        user.set_password('password123')

        assert user.password_hash is not None
        assert user.password_hash != 'password123'
        assert user.check_password('password123') is True
        assert user.check_password('wrongpassword') is False


def test_user_is_admin(app):
    """Test is_admin method"""
    with app.app_context():
        admin = User(email='admin@test.com', role='admin')
        regular = User(email='user@test.com', role='user')

        assert admin.is_admin() is True
        assert regular.is_admin() is False


def test_user_is_locked_not_locked(app):
    """Test is_locked when account is not locked"""
    with app.app_context():
        user = User(email='test@test.com')
        assert user.is_locked() is False


def test_user_is_locked_when_locked(app):
    """Test is_locked when account is locked"""
    with app.app_context():
        user = User(email='test@test.com')
        user.locked_until = datetime.utcnow() + timedelta(minutes=15)
        assert user.is_locked() is True


def test_user_is_locked_expired(app):
    """Test is_locked when lockout has expired"""
    with app.app_context():
        user = User(email='test@test.com')
        user.locked_until = datetime.utcnow() - timedelta(minutes=1)
        assert user.is_locked() is False


def test_user_to_dict_excludes_password(app):
    """Test to_dict excludes password_hash"""
    with app.app_context():
        user = User(
            email='test@test.com',
            display_name='Test User',
            role='user'
        )
        user.set_password('password123')

        user_dict = user.to_dict()
        assert 'password_hash' not in user_dict
        assert user_dict['email'] == 'test@test.com'
        assert user_dict['display_name'] == 'Test User'
        assert user_dict['role'] == 'user'


# ==== Integration Tests for Authentication Endpoints ====

def test_login_success(client, admin_user):
    """Test successful login"""
    response = client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'admin123'
    })

    assert response.status_code == 200
    data = response.get_json()
    assert data['message'] == 'Login successful'
    assert data['user']['email'] == 'admin@test.com'
    assert data['user']['role'] == 'admin'


def test_login_invalid_credentials(client, admin_user):
    """Test login with invalid password"""
    response = client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'wrongpassword'
    })

    assert response.status_code == 401
    data = response.get_json()
    assert 'error' in data
    assert data['error'] == 'Invalid credentials'


def test_login_nonexistent_user(client):
    """Test login with non-existent user"""
    response = client.post('/api/auth/login', json={
        'email': 'nonexistent@test.com',
        'password': 'password123'
    })

    assert response.status_code == 401
    data = response.get_json()
    assert data['error'] == 'Invalid credentials'


def test_login_inactive_user(client, app):
    """Test login with inactive user"""
    with app.app_context():
        user = User(
            email='inactive@test.com',
            display_name='Inactive User',
            role='user',
            is_active=False
        )
        user.set_password('password123')
        db.session.add(user)
        db.session.commit()

    response = client.post('/api/auth/login', json={
        'email': 'inactive@test.com',
        'password': 'password123'
    })

    assert response.status_code == 403
    data = response.get_json()
    assert 'inactive' in data['error'].lower()


def test_login_missing_credentials(client):
    """Test login without email or password"""
    response = client.post('/api/auth/login', json={})
    assert response.status_code == 400

    response = client.post('/api/auth/login', json={'email': 'test@test.com'})
    assert response.status_code == 400

    response = client.post('/api/auth/login', json={'password': 'password'})
    assert response.status_code == 400


def test_account_lockout(client, app, admin_user):
    """Test account lockout after 5 failed attempts"""
    # Make 5 failed login attempts
    for i in range(5):
        response = client.post('/api/auth/login', json={
            'email': 'admin@test.com',
            'password': 'wrongpassword'
        })
        if i < 4:
            assert response.status_code == 401
        else:
            # 5th attempt should lock the account
            assert response.status_code == 403
            data = response.get_json()
            assert 'locked' in data['error'].lower()

    # Try with correct password - should still be locked
    response = client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'admin123'
    })
    assert response.status_code == 403


def test_failed_attempts_reset_on_success(client, app, admin_user):
    """Test failed attempts counter resets on successful login"""
    # Make 3 failed attempts
    for _ in range(3):
        client.post('/api/auth/login', json={
            'email': 'admin@test.com',
            'password': 'wrongpassword'
        })

    # Successful login
    response = client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'admin123'
    })
    assert response.status_code == 200

    # Verify failed attempts were reset
    with app.app_context():
        user = User.query.filter_by(email='admin@test.com').first()
        assert user.failed_login_attempts == 0


def test_login_attempt_logging(client, app, admin_user):
    """Test that login attempts are logged"""
    # Successful login
    client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'admin123'
    })

    with app.app_context():
        attempt = LoginAttempt.query.filter_by(
            email='admin@test.com',
            success=True
        ).first()
        assert attempt is not None
        assert attempt.success is True

    # Failed login
    client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'wrong'
    })

    with app.app_context():
        attempt = LoginAttempt.query.filter_by(
            email='admin@test.com',
            success=False
        ).first()
        assert attempt is not None
        assert attempt.success is False


def test_logout(client, admin_user):
    """Test logout endpoint"""
    # First login
    client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'admin123'
    })

    # Then logout
    response = client.post('/api/auth/logout')
    assert response.status_code == 200
    data = response.get_json()
    assert data['message'] == 'Logout successful'


def test_get_current_user(client, admin_user):
    """Test /api/auth/me endpoint"""
    # Login first
    client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'admin123'
    })

    # Get current user
    response = client.get('/api/auth/me')
    assert response.status_code == 200
    data = response.get_json()
    assert data['user']['email'] == 'admin@test.com'
    assert data['user']['role'] == 'admin'


def test_get_current_user_not_logged_in(client):
    """Test /api/auth/me when not logged in"""
    response = client.get('/api/auth/me')
    assert response.status_code == 401


def test_remember_me_functionality(client, admin_user):
    """Test Remember Me checkbox extends session"""
    response = client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'admin123',
        'remember': True
    })

    assert response.status_code == 200
    # Note: Full session persistence testing would require checking cookie expiry
    # which is beyond the scope of this unit test


def test_last_login_updated(client, app, admin_user):
    """Test that last_login timestamp is updated on successful login"""
    with app.app_context():
        user_before = User.query.filter_by(email='admin@test.com').first()
        assert user_before.last_login is None

    client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'admin123'
    })

    with app.app_context():
        user_after = User.query.filter_by(email='admin@test.com').first()
        assert user_after.last_login is not None
        assert isinstance(user_after.last_login, datetime)


# ==== Admin Decorator Tests ====

def test_admin_required_decorator_with_admin(client, app, admin_user):
    """Test @admin_required allows admin users"""
    # Login as admin
    client.post('/api/auth/login', json={
        'email': 'admin@test.com',
        'password': 'admin123'
    })

    response = client.get('/test-admin-access')
    assert response.status_code == 200
    data = response.get_json()
    assert data['message'] == 'Admin access granted'


def test_admin_required_decorator_with_regular_user(client, app, regular_user):
    """Test @admin_required blocks regular users"""
    # Login as regular user
    client.post('/api/auth/login', json={
        'email': 'user@test.com',
        'password': 'user123'
    })

    response = client.get('/test-admin-access')
    assert response.status_code == 403
    data = response.get_json()
    assert 'Admin privileges required' in data['error']
