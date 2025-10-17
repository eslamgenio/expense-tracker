"""Quick script to create admin user"""
from app import app, db
from models import User

with app.app_context():
    # Check if admin already exists
    admin = User.query.filter_by(email='admin@test.com').first()
    if admin:
        print("[INFO] Admin user already exists")
    else:
        # Create admin user
        admin = User(
            email='admin@test.com',
            display_name='Test Admin',
            role='admin',
            is_active=True
        )
        admin.set_password('admin123')
        db.session.add(admin)
        db.session.commit()
        print("[OK] Admin user created: admin@test.com")
