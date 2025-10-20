# Expense Tracker

A full-featured, multi-user expense tracking application built with Python Flask and vanilla JavaScript. Features authentication, role-based access control, budgets, recurring expenses, and comprehensive data export.

## Features

### Core Features
- **Expense Management**: Add, edit, delete, and categorize expenses
- **Budget Tracking**: Set monthly budgets per category with visual indicators
- **Recurring Expenses**: Automate regular expenses (subscriptions, bills, etc.)
- **Statistics Dashboard**: Visual charts and spending analytics
- **Data Export/Import**: CSV export/import for expenses
- **Date Filtering**: Quick filters and custom date ranges
- **Search & Filter**: Find expenses by description, category, or amount

### User Management & Security
- **User Authentication**: Secure login with bcrypt password hashing
- **Multi-User Support**: Complete data isolation between users
- **Role-Based Access**: Admin and regular user roles
- **Account Security**: Auto-lockout after 5 failed login attempts (15 minutes)
- **Session Management**: Secure session-based authentication
- **User Profiles**: Edit profile, change password, export personal data

### Admin Features
- **User Management**: Create, edit, and delete user accounts
- **Password Reset**: Admin-initiated password resets
- **System Statistics**: Monitor total users, active accounts, etc.
- **User Search & Filtering**: Find users by email, role, or status

## Screenshots

- Dashboard with statistics and spending charts
- Expense management with filtering
- Budget tracking with visual indicators
- Admin user management panel
- User profile page

## Installation

### Prerequisites
- Python 3.8 or higher
- pip (Python package manager)

### Setup Steps

1. **Clone the repository** (or download the files)
```bash
git clone <repository-url>
cd expense-tracker
```

2. **Create a virtual environment** (recommended)
```bash
python -m venv venv

# On Windows:
venv\Scripts\activate

# On macOS/Linux:
source venv/bin/activate
```

3. **Install dependencies**
```bash
pip install -r requirements.txt
```

4. **Set environment variables** (optional but recommended)
```bash
# On Windows (PowerShell):
$env:SECRET_KEY = "your-secret-key-here"

# On macOS/Linux:
export SECRET_KEY="your-secret-key-here"
```

5. **Initialize the database** (automatic on first run)
```bash
python app.py
```

6. **Create the first admin user**

In a new terminal (while the server is running):
```bash
python -m flask create-admin
```

Follow the prompts to enter:
- Email address
- Password (min 6 characters)
- Display name

7. **Access the application**
```
http://localhost:5000
```

Login with the admin credentials you just created.

## Commands Reference

Complete guide to all commands for managing the Expense Tracker application.

### Application Management

#### Start the Application
```bash
# Development server (with auto-reload)
python app.py

# Production server with Gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

#### Stop the Application
```bash
# Press Ctrl+C in the terminal where the app is running
```

### Flask CLI Commands

All Flask CLI commands should be run from the project directory.

#### 1. Create Admin User
```bash
python -m flask create-admin
```
**Purpose:** Create the first admin user for the application.

**Interactive prompts:**
- Email address
- Password (min 6 characters, hidden input with confirmation)
- Display name

**Example:**
```bash
$ python -m flask create-admin
Email: admin@example.com
Password: ******
Repeat for confirmation: ******
Display name: System Administrator
✓ Admin user created successfully: admin@example.com
```

**Use when:**
- First time setup
- Creating additional admin users
- Need a new administrator account

#### 2. Reset User Password
```bash
python -m flask reset-password
```
**Purpose:** Reset any user's password (admin or regular user).

**Interactive prompts:**
- Email address
- New password (hidden input with confirmation)

**Example:**
```bash
$ python -m flask reset-password
Email: user@example.com
Password: ******
Repeat for confirmation: ******
✓ Password reset successfully for: user@example.com
```

**Use when:**
- User forgot their password
- Account recovery needed
- Security issue requires password change

**Additional benefits:**
- Automatically unlocks the account
- Resets failed login attempt counter

#### 3. List All Users
```bash
python -m flask list-users
```
**Purpose:** Display all users in the system with their details.

**Output format:**
```
Users:
--------------------------------------------------------------------------------
ID    Email                          Name                 Role       Active
--------------------------------------------------------------------------------
1     admin@test.com                Test Admin           admin      ✓
2     user@example.com              John Doe             user       ✓
3     inactive@example.com          Jane Smith           user       ✗

Total users: 3
```

**Use when:**
- Need to see all registered users
- Debugging user issues
- Checking user status
- Verifying user roles

#### 4. Activate User Account
```bash
python -m flask activate-user
```
**Purpose:** Unlock and activate a user account.

**Interactive prompts:**
- Email address

**Example:**
```bash
$ python -m flask activate-user
Email: locked@example.com
✓ User activated successfully: locked@example.com
```

**Use when:**
- Account locked after failed login attempts
- Need to reactivate a disabled account
- Emergency access required

**What it does:**
- Sets account to active
- Clears failed login attempt counter
- Removes account lockout

### Database Management

#### Run Database Migration
```bash
python migrate_db.py
```
**Purpose:** Migrate database schema (when upgrading from v1.0 to v2.0).

**What it does:**
- Creates backup of existing database
- Exports all current data
- Recreates tables with new schema
- Imports all data back

**Use when:**
- Upgrading to a new version
- Schema changes needed

#### Associate Data with Admin
```bash
python associate_data.py
```
**Purpose:** Associate orphaned data with admin user.

**Use when:**
- After database migration
- Data has NULL user_id values
- Need to assign data ownership

### Testing Commands

#### Run All Tests
```bash
# Authentication tests
python test_auth.py

# Admin panel tests (12 tests)
echo "" | python test_phase3_admin_panel.py

# Data isolation tests (13 tests)
echo "" | python test_phase5_data_isolation.py

# Profile features tests (10 tests)
echo "" | python test_phase6_profile.py
```

#### Run Specific Test Suite
```bash
# Just admin panel
echo "" | python test_phase3_admin_panel.py

# Just data isolation
echo "" | python test_phase5_data_isolation.py
```

### Development Commands

#### Install Dependencies
```bash
pip install -r requirements.txt
```

#### Create Virtual Environment
```bash
# Create virtual environment
python -m venv venv

# Activate on Windows
venv\Scripts\activate

# Activate on macOS/Linux
source venv/bin/activate
```

#### Database Operations
```bash
# Delete database (WARNING: data loss!)
# Windows
del expenses.db

# macOS/Linux
rm expenses.db

# Backup database
# Windows
copy expenses.db expenses_backup.db

# macOS/Linux
cp expenses.db expenses_backup.db
```

### Quick Reference Table

| Command | Purpose | When to Use |
|---------|---------|-------------|
| `python app.py` | Start application | Run the app |
| `python -m flask create-admin` | Create admin user | Initial setup |
| `python -m flask reset-password` | Reset password | Account recovery |
| `python -m flask list-users` | List all users | View user list |
| `python -m flask activate-user` | Unlock account | Locked account |
| `python migrate_db.py` | Migrate database | Version upgrade |
| `python associate_data.py` | Fix data ownership | After migration |
| `python test_*.py` | Run tests | Verify functionality |

### Common Workflows

#### First Time Setup
```bash
# 1. Start the application
python app.py

# 2. In a new terminal, create admin user
python -m flask create-admin

# 3. Access at http://localhost:5000
```

#### Password Recovery
```bash
# Reset user password
python -m flask reset-password

# Or if account is locked
python -m flask activate-user
```

#### User Management
```bash
# View all users
python -m flask list-users

# Create new admin
python -m flask create-admin

# Reset specific user's password
python -m flask reset-password
```

#### Debugging
```bash
# Check all users and their status
python -m flask list-users

# Unlock a locked account
python -m flask activate-user

# Reset password for testing
python -m flask reset-password
```

## API Endpoints

All API endpoints return JSON and use standard HTTP status codes.

### Authentication Endpoints

#### POST /api/auth/login
Login with email and password.
```json
Request:
{
  "email": "user@example.com",
  "password": "password123",
  "remember": false
}

Response (200):
{
  "message": "Login successful",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "display_name": "John Doe",
    "role": "user"
  }
}
```

#### POST /api/auth/logout
Logout current user (requires authentication).

#### GET /api/auth/me
Get current user information (requires authentication).

### Expense Endpoints (Authenticated)

All expense endpoints require authentication and automatically filter by the current user.

#### GET /api/expenses
Get all expenses (supports date filtering).
```
Query params:
- start_date (optional): YYYY-MM-DD
- end_date (optional): YYYY-MM-DD
```

#### POST /api/expenses
Create a new expense.
```json
{
  "description": "Groceries",
  "amount": 45.50,
  "category": "Food",
  "date": "2024-01-15"
}
```

#### PUT /api/expenses/<id>
Update an expense.

#### DELETE /api/expenses/<id>
Delete an expense.

#### GET /api/stats
Get expense statistics for current user.

#### GET /api/export/csv
Export all expenses as CSV file.

#### POST /api/import/csv
Import expenses from CSV file.

### Budget Endpoints (Authenticated)

#### GET /api/budgets
Get all budgets (optional filters: month, year).

#### POST /api/budgets
Create or update a budget.
```json
{
  "category": "Food",
  "amount": 500.00,
  "month": 1,
  "year": 2024
}
```

#### PUT /api/budgets/<id>
Update a budget amount.

#### DELETE /api/budgets/<id>
Delete a budget.

#### GET /api/budget-status
Get budget status with spending for current month.

### Recurring Expense Endpoints (Authenticated)

#### GET /api/recurring-expenses
Get all recurring expenses.

#### POST /api/recurring-expenses
Create a new recurring expense.
```json
{
  "description": "Netflix Subscription",
  "amount": 15.99,
  "category": "Entertainment",
  "frequency": "monthly",
  "start_date": "2024-01-01",
  "end_date": null
}
```

Frequency options: daily, weekly, monthly, yearly

#### PUT /api/recurring-expenses/<id>
Update a recurring expense.

#### DELETE /api/recurring-expenses/<id>
Delete a recurring expense.

#### POST /api/recurring-expenses/<id>/generate
Manually generate an expense from a recurring template.

#### POST /api/recurring-expenses/process
Process all due recurring expenses (creates actual expenses).

#### GET /api/recurring-expenses/upcoming
Get upcoming recurring expenses for the next 30 days.

### User Profile Endpoints (Authenticated)

#### PUT /api/user/profile
Update current user's profile.
```json
{
  "display_name": "New Display Name"
}
```

#### PUT /api/user/password
Change current user's password.
```json
{
  "current_password": "oldpass",
  "new_password": "newpass123"
}
```

#### GET /api/user/export
Export all user data (expenses, budgets, recurring expenses) as a ZIP file with CSV files.

### Admin Endpoints (Admin Only)

#### GET /api/admin/stats
Get system statistics.

#### GET /api/admin/users
Get all users (supports search and filtering).

#### POST /api/admin/users
Create a new user.
```json
{
  "email": "newuser@example.com",
  "password": "password123",
  "display_name": "New User",
  "role": "user",
  "is_active": true
}
```

#### GET /api/admin/users/<id>
Get user details.

#### PUT /api/admin/users/<id>
Update user details.

#### PUT /api/admin/users/<id>/password
Reset user password.

#### DELETE /api/admin/users/<id>
Delete a user (cannot delete yourself).

## Project Structure

```
expense-tracker/
├── app.py                      # Main Flask application with API routes
├── auth.py                     # Authentication blueprint
├── admin_bp.py                 # Admin blueprint
├── cli.py                      # CLI commands
├── decorators.py               # Custom decorators (@admin_required)
├── models.py                   # Database models
├── requirements.txt            # Python dependencies
├── templates/
│   ├── index.html             # Main dashboard
│   ├── login.html             # Login page
│   └── profile.html           # User profile page
├── static/
│   ├── css/
│   │   └── style.css          # Main stylesheet
│   └── js/
│       ├── app.js             # Main app JavaScript
│       ├── auth.js            # Authentication utilities
│       └── profile.js         # Profile page functionality
├── codev/                      # Development documentation (SPIDER protocol)
│   ├── specs/                 # Specifications
│   ├── plans/                 # Implementation plans
│   ├── reviews/               # Phase reviews
│   └── protocols/             # SPIDER protocol documentation
├── test_*.py                   # Test files
├── migrate_db.py               # Database migration script
├── associate_data.py           # Data association script
└── expenses.db                 # SQLite database (created on first run)
```

## Security Best Practices

### For Production Deployment

1. **Change the Secret Key**
   - Set a strong, random SECRET_KEY environment variable
   - Never commit secrets to version control
   ```bash
   export SECRET_KEY=$(python -c 'import secrets; print(secrets.token_hex(32))')
   ```

2. **Use HTTPS**
   - Always serve the application over HTTPS in production
   - Use a reverse proxy like Nginx with SSL/TLS certificates

3. **Database Security**
   - In production, use PostgreSQL or MySQL instead of SQLite
   - Set proper database permissions
   - Regular backups

4. **Environment Variables**
   ```bash
   SECRET_KEY=<strong-random-key>
   FLASK_ENV=production
   DATABASE_URL=<production-database-url>
   ```

5. **Rate Limiting**
   - Consider adding Flask-Limiter for API rate limiting
   - Protect against brute force attacks

6. **Regular Updates**
   - Keep dependencies up to date
   - Monitor for security vulnerabilities

### Password Policy

- Minimum length: 6 characters (configurable)
- Passwords hashed with bcrypt (cost factor 12)
- Account lockout after 5 failed attempts
- 15-minute lockout duration

### Data Isolation

- Complete separation between users
- Users can only view/edit their own data
- Admins cannot see other users' data (except via admin panel metadata)

## Deployment

### Using Gunicorn (Production)

1. Install Gunicorn:
```bash
pip install gunicorn
```

2. Run with Gunicorn:
```bash
gunicorn -w 4 -b 0.0.0.0:8000 app:app
```

### Using Docker

```dockerfile
FROM python:3.9-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 5000
CMD ["gunicorn", "-w", "4", "-b", "0.0.0.0:5000", "app:app"]
```

### Environment Variables for Production

```env
SECRET_KEY=your-production-secret-key
FLASK_ENV=production
DATABASE_URL=sqlite:///expenses.db  # or PostgreSQL URL
```

## Troubleshooting

### Cannot login / Forgot password

As admin, reset the password using CLI:
```bash
python -m flask reset-password --email user@example.com --password newpassword
```

### Account locked

Wait 15 minutes for automatic unlock, or use CLI:
```bash
python -m flask activate-user --email user@example.com
```

### Database errors

If you encounter database errors after updates:
1. Backup your database: `cp expenses.db expenses_backup.db`
2. Check migration scripts in the repository
3. Or recreate the database (WARNING: data loss)

### Port already in use

Change the port in app.py:
```python
if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5001)  # Change port here
```

## Development

### Running Tests

```bash
# Test authentication
python test_auth.py

# Test admin panel
echo "" | python test_phase3_admin_panel.py

# Test data isolation
echo "" | python test_phase5_data_isolation.py

# Test profile features
echo "" | python test_phase6_profile.py
```

### Database Migrations

The application uses SQLAlchemy for database management. When models change:

1. Backup your database
2. Update models.py
3. Run migration scripts (migrate_db.py) if provided
4. Test thoroughly before deploying

## Technologies Used

### Backend
- **Python 3.8+**: Core language
- **Flask**: Web framework
- **Flask-Login**: Session management
- **Flask-SQLAlchemy**: ORM for database operations
- **bcrypt**: Password hashing
- **SQLite**: Default database (PostgreSQL/MySQL for production)

### Frontend
- **HTML5 & CSS3**: Modern web standards
- **JavaScript (Vanilla)**: No frameworks, pure JS
- **Chart.js**: Data visualization
- **Responsive Design**: Mobile-first approach

### Development
- **SPIDER Protocol**: Structured development methodology
- **Codev Framework**: Development workflow and documentation

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Write/update tests
5. Submit a pull request

## License

[Your License Here]

## Support

For issues, questions, or contributions, please [open an issue](link-to-issues) on the project repository.

## Changelog

### Version 2.0.0 (Latest)
- Added user authentication and authorization
- Multi-user support with data isolation
- Admin user management panel
- User profile page with password change
- Enhanced data export (ZIP with all data)
- Budget tracking with visual indicators
- Recurring expenses management
- Account security (lockout after failed attempts)
- CLI commands for user management

### Version 1.0.0
- Initial release
- Basic expense tracking
- Statistics dashboard
- CSV export/import

## Acknowledgments

Built with care for efficient expense tracking and management.
