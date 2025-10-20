"""
Migration script to add language column to users table
"""
from app import app, db
from sqlalchemy import text

def migrate():
    with app.app_context():
        try:
            # Try to add the column
            db.session.execute(text("ALTER TABLE users ADD COLUMN language VARCHAR(5) DEFAULT 'en'"))
            db.session.commit()
            print("[SUCCESS] Added language column to users table")
        except Exception as e:
            if "duplicate column name" in str(e).lower() or "already exists" in str(e).lower():
                print("[INFO] Language column already exists, skipping migration")
            else:
                print(f"[ERROR] Migration failed: {e}")
                db.session.rollback()
                raise

if __name__ == '__main__':
    migrate()
