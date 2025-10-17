# Plan: User Authentication and User Management Implementation

## Metadata
- **ID**: 0001-user-authentication
- **Status**: approved
- **Specification**: [codev/specs/0001-user-authentication.md](../specs/0001-user-authentication.md)
- **Created**: 2025-10-17
- **Approved**: 2025-10-17

## Executive Summary
This plan implements a complete user authentication and management system for the Expense Tracker application using Flask-Login with role-based access control. The approach features admin-controlled user creation (no self-registration), eliminating the need for email verification and external email services. The implementation follows a phased approach to safely migrate existing data while adding authentication and multi-user support.

**Selected Approach**: Flask-Login with Role-Based Access Control
- Admin creates all user accounts
- Email/password authentication with bcrypt hashing
- Role-based access (admin/user) with @admin_required decorator
- Data isolation per user with user_id foreign keys
- CLI commands for initial admin creation and password recovery

## Success Metrics
- [x] All specification criteria met
- [ ] Admins can create/edit/delete users
- [ ] Users can log in and see only their own data
- [ ] Role-based access control enforced
- [ ] Account lockout after 5 failed attempts
- [ ] Test coverage >90%
- [ ] Zero critical security issues
- [ ] Performance: Login <500ms p95
- [ ] Documentation complete with setup guide

## Phase Breakdown

### Phase 1: User Model & Authentication Backend
**Status**: in-progress
**Dependencies**: None

#### Objectives
- Create User model with role-based access
- Implement authentication endpoints (login, logout)
- Set up Flask-Login session management
- Create CLI command for initial admin user

#### Deliverables
- [ ] User model in models.py with role field
- [ ] LoginAttempt model for security auditing
- [ ] Flask-Login configuration and user loader
- [ ] Authentication blueprint with login/logout endpoints
- [ ] @login_required and @admin_required decorators
- [ ] CLI command: `flask create-admin`
- [ ] Database migration for users table
- [ ] Unit tests for authentication logic
- [ ] Integration tests for login/logout flow

#### Implementation Details
**Files to Create**:
- `auth.py` - Authentication blueprint
- `decorators.py` - Custom decorators (@admin_required)
- `cli.py` - CLI commands for admin management

**Files to Modify**:
- `models.py` - Add User and LoginAttempt models
- `app.py` - Register auth blueprint, configure Flask-Login
- `requirements.txt` - Add Flask-Login, Flask-Migrate, bcrypt

**Database Models**:
```python
class User(db.Model, UserMixin):
    id, email (unique), password_hash, display_name
    role (admin/user), is_active (boolean)
    failed_login_attempts, locked_until
    last_login, created_at, updated_at

class LoginAttempt(db.Model):
    id, email, ip_address, success (boolean), attempted_at
```

**API Endpoints**:
- POST /api/auth/login - Login with email/password
- POST /api/auth/logout - Logout current user
- GET /api/auth/me - Get current user info

**CLI Commands**:
- `flask create-admin --email admin@example.com --password <pass>`
- `flask reset-password --email user@example.com --password <new_pass>`

#### Acceptance Criteria
- [ ] User model created with all required fields
- [ ] Admin user can be created via CLI
- [ ] User can log in with valid credentials
- [ ] Invalid credentials return appropriate error
- [ ] Account locks after 5 failed attempts
- [ ] Lockout clears after 15 minutes
- [ ] Session persists across requests
- [ ] Logout terminates session
- [ ] All unit tests pass
- [ ] All integration tests pass

#### Test Plan
- **Unit Tests**:
  - Password hashing and verification
  - Failed login attempt tracking
  - Account lockout logic
  - Session management

- **Integration Tests**:
  - Login flow end-to-end
  - Logout flow
  - Session persistence
  - Account lockout after failed attempts

- **Manual Testing**:
  - Create admin via CLI
  - Login as admin
  - Logout and verify session cleared
  - Test account lockout

#### Rollback Strategy
- Drop users and login_attempts tables
- Remove auth blueprint registration
- Revert requirements.txt changes
- Remove CLI commands

#### Risks
- **Risk**: bcrypt hashing performance impact on login
  - **Mitigation**: Use cost factor 12 (industry standard), test performance

- **Risk**: Session storage issues with SQLite
  - **Mitigation**: Use Flask-Login's default session storage, test thoroughly

#### Evaluation Discussion Points
- Is the login flow smooth and intuitive?
- Are error messages clear and helpful?
- Does account lockout work correctly?
- Is CLI admin creation straightforward?

---

### Phase 2: Login UI & Authentication Flow
**Status**: pending
**Dependencies**: Phase 1

#### Objectives
- Create login page UI
- Implement client-side authentication state management
- Add session check and redirect logic
- Create user menu in navigation

#### Deliverables
- [ ] Login page HTML/CSS/JS
- [ ] Authentication state management in frontend
- [ ] Session check on page load
- [ ] Redirect to login if not authenticated
- [ ] User menu in navigation (profile, logout)
- [ ] Frontend tests for auth flows

#### Implementation Details
**Files to Create**:
- `templates/login.html` - Login page
- `static/js/auth.js` - Authentication utilities

**Files to Modify**:
- `templates/index.html` - Add auth check, user menu
- `static/js/app.js` - Add session checking logic
- `static/css/style.css` - Style login page and user menu

**Login Page Features**:
- Email and password inputs
- "Remember Me" checkbox
- Error message display
- Loading state during login
- Responsive design

**Authentication Flow**:
1. Page loads → check if authenticated (GET /api/auth/me)
2. If not authenticated → redirect to /login
3. User enters credentials → POST /api/auth/login
4. On success → redirect to dashboard
5. On error → show error message

#### Acceptance Criteria
- [ ] Login page renders correctly
- [ ] User can log in with valid credentials
- [ ] Invalid credentials show error message
- [ ] Remember Me extends session duration
- [ ] Unauthenticated users redirected to login
- [ ] User menu shows logged-in user info
- [ ] Logout button works correctly
- [ ] All frontend tests pass

#### Test Plan
- **Unit Tests**:
  - Auth state management functions
  - Session check logic
  - Redirect logic

- **Integration Tests**:
  - Complete login flow
  - Session persistence with Remember Me
  - Logout flow

- **Manual Testing**:
  - Login as admin
  - Check session persists on refresh
  - Logout and verify redirect
  - Test Remember Me functionality

#### Rollback Strategy
- Remove login.html template
- Remove auth.js file
- Revert changes to index.html and app.js
- Users can still use backend directly

#### Risks
- **Risk**: Browser compatibility issues with session cookies
  - **Mitigation**: Test on major browsers, use standard cookie settings

- **Risk**: XSS vulnerabilities in login form
  - **Mitigation**: Sanitize inputs, use CSRF protection

#### Evaluation Discussion Points
- Is the login UI intuitive and professional?
- Are error messages clear and actionable?
- Does session management work correctly?
- Is the redirect flow smooth?

---

### Phase 3: Admin User Management UI
**Status**: pending
**Dependencies**: Phase 2

#### Objectives
- Create admin user management page
- Implement CRUD operations for users
- Add role-based UI visibility
- Implement password reset for admins

#### Deliverables
- [ ] Admin user list page
- [ ] Create/edit user modal/form
- [ ] Delete user functionality with confirmation
- [ ] Password reset for admins
- [ ] Search and filter users
- [ ] Admin-only navigation link
- [ ] API endpoints for user management
- [ ] Frontend and backend tests

#### Implementation Details
**Files to Create**:
- `templates/admin_users.html` - User management page
- `static/js/admin.js` - Admin functionality
- `admin.py` - Admin blueprint with user management endpoints

**Files to Modify**:
- `app.py` - Register admin blueprint
- `templates/index.html` - Add admin panel link (admins only)

**Admin API Endpoints**:
- GET /api/admin/users - List all users
- GET /api/admin/users/<id> - Get user details
- POST /api/admin/users - Create new user
- PUT /api/admin/users/<id> - Update user
- PUT /api/admin/users/<id>/password - Reset password
- DELETE /api/admin/users/<id> - Delete user
- GET /api/admin/stats - System statistics

**User Management Features**:
- Table view of all users (email, name, role, status, created)
- Search by email or name
- Filter by role (admin/user) and status (active/inactive)
- Create new user (email, password, display name, role)
- Edit user (display name, role, status)
- Reset password (admin sets new password)
- Delete user (with cascade delete of all data)

#### Acceptance Criteria
- [ ] Admin can view list of all users
- [ ] Admin can search and filter users
- [ ] Admin can create new user with all fields
- [ ] Admin can edit user details
- [ ] Admin can reset user password
- [ ] Admin can delete user (with confirmation)
- [ ] Admin cannot delete themselves
- [ ] Regular users cannot access admin endpoints (403)
- [ ] Admin panel link only visible to admins
- [ ] All tests pass

#### Test Plan
- **Unit Tests**:
  - User CRUD operations
  - Admin authorization checks
  - Self-deletion prevention

- **Integration Tests**:
  - Create user flow
  - Edit user flow
  - Delete user flow
  - Password reset flow

- **Manual Testing**:
  - Login as admin, access admin panel
  - Create new user
  - Edit user details
  - Reset user password
  - Delete user
  - Login as regular user, verify no admin access

#### Rollback Strategy
- Remove admin templates and JS
- Remove admin blueprint
- Admin functions revert to CLI-only

#### Risks
- **Risk**: Admin accidentally deletes themselves
  - **Mitigation**: Prevent self-deletion in UI and API

- **Risk**: Privilege escalation vulnerability
  - **Mitigation**: Validate admin role on every request, use @admin_required consistently

#### Evaluation Discussion Points
- Is the admin UI intuitive and efficient?
- Are all user management operations smooth?
- Is role-based access properly enforced?
- Are confirmation dialogs appropriate?

---

### Phase 4: Database Migration - Add user_id Columns
**Status**: pending
**Dependencies**: Phase 3

#### Objectives
- Add user_id foreign key to existing tables
- Make columns nullable initially for safe migration
- Create database migration scripts
- Add indexes for performance

#### Deliverables
- [ ] Migration script to add user_id to expenses table
- [ ] Migration script to add user_id to budgets table
- [ ] Migration script to add user_id to recurring_expenses table
- [ ] Indexes on user_id columns
- [ ] Database backup before migration
- [ ] Rollback migration script

#### Implementation Details
**Database Changes**:
```sql
-- Add user_id columns (nullable initially)
ALTER TABLE expenses ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE budgets ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE recurring_expenses ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;

-- Add indexes for performance
CREATE INDEX idx_expenses_user_id ON expenses(user_id);
CREATE INDEX idx_budgets_user_id ON budgets(user_id);
CREATE INDEX idx_recurring_expenses_user_id ON recurring_expenses(user_id);
```

**Migration Process**:
1. Backup current database
2. Run migration to add nullable user_id columns
3. Run migration to add indexes
4. Verify schema changes
5. Test queries with user_id filtering

#### Acceptance Criteria
- [ ] user_id columns added to all tables
- [ ] Columns are nullable (for now)
- [ ] Foreign key constraints created
- [ ] Indexes created and verified
- [ ] Database backup created
- [ ] Rollback script tested
- [ ] All existing data preserved
- [ ] Application still works with nullable user_id

#### Test Plan
- **Unit Tests**:
  - Verify schema changes
  - Test foreign key constraints

- **Integration Tests**:
  - CRUD operations still work
  - Cascade delete works correctly

- **Manual Testing**:
  - Run migration
  - Verify all tables updated
  - Test existing functionality
  - Test rollback

#### Rollback Strategy
- Run rollback migration to drop user_id columns
- Restore from database backup if needed
- Verified rollback script before migration

#### Risks
- **Risk**: Data loss during migration
  - **Mitigation**: Full database backup, test migration on copy first

- **Risk**: Migration fails mid-process
  - **Mitigation**: Use transactions, have rollback script ready

#### Evaluation Discussion Points
- Did migration complete successfully?
- Is all existing data intact?
- Are indexes improving query performance?
- Is rollback script working correctly?

---

### Phase 5: Data Association & Authentication Enforcement
**Status**: pending
**Dependencies**: Phase 4

#### Objectives
- Associate existing data with admin user
- Make user_id NOT NULL
- Enforce authentication on all endpoints
- Filter all queries by user_id

#### Deliverables
- [ ] Migration to associate data with admin
- [ ] Migration to make user_id NOT NULL
- [ ] Update all API endpoints with @login_required
- [ ] Add user_id filtering to all queries
- [ ] Update frontend to handle auth errors
- [ ] Integration tests for data isolation

#### Implementation Details
**Data Association**:
1. Identify or create default admin user
2. Update all expenses WHERE user_id IS NULL SET user_id = <admin_id>
3. Update all budgets WHERE user_id IS NULL SET user_id = <admin_id>
4. Update all recurring_expenses WHERE user_id IS NULL SET user_id = <admin_id>
5. Make user_id columns NOT NULL

**Files to Modify**:
- `app.py` - Add @login_required to all endpoints
- Update all expense/budget/recurring queries to filter by current_user.id

**Query Updates**:
```python
# Before
expenses = Expense.query.all()

# After
expenses = Expense.query.filter_by(user_id=current_user.id).all()
```

**Authentication Enforcement**:
- All /api/expenses/* endpoints require login
- All /api/budgets/* endpoints require login
- All /api/recurring-expenses/* endpoints require login
- All /api/admin/* endpoints require admin role

#### Acceptance Criteria
- [ ] All existing data associated with admin user
- [ ] user_id columns are NOT NULL
- [ ] All API endpoints require authentication
- [ ] Users only see their own data
- [ ] Admins see only their own expenses (not other users')
- [ ] Foreign key constraints enforced
- [ ] All tests pass with authentication
- [ ] Frontend handles 401/403 errors correctly

#### Test Plan
- **Unit Tests**:
  - Data association logic
  - Query filtering by user_id
  - Authorization checks

- **Integration Tests**:
  - User A cannot see User B's data
  - Admin cannot see regular user's expenses
  - All endpoints require authentication

- **Manual Testing**:
  - Login as admin, verify data is there
  - Create new user, verify no data shown
  - Add expense as new user, verify isolation
  - Login as different user, verify data isolation

#### Rollback Strategy
- Revert user_id to nullable
- Remove @login_required decorators
- Remove user_id filtering
- Application works without authentication

#### Risks
- **Risk**: Admin user doesn't exist during data association
  - **Mitigation**: Create default admin if none exists

- **Risk**: Performance impact from user_id filtering
  - **Mitigation**: Indexes already created, test performance

#### Evaluation Discussion Points
- Is data properly isolated between users?
- Are all endpoints properly protected?
- Is performance acceptable?
- Are error messages clear?

---

### Phase 6: User Profile Features
**Status**: pending
**Dependencies**: Phase 5

#### Objectives
- Add user profile page
- Allow users to update their profile
- Allow users to change their password
- Add data export functionality

#### Deliverables
- [ ] User profile page UI
- [ ] Edit profile endpoint
- [ ] Change password endpoint
- [ ] Data export endpoint (CSV)
- [ ] Profile update frontend
- [ ] Password change form
- [ ] Export data button
- [ ] Tests for profile features

#### Implementation Details
**Files to Create**:
- `templates/profile.html` - User profile page
- `static/js/profile.js` - Profile functionality

**Files to Modify**:
- `auth.py` or create `user.py` - Profile endpoints
- `templates/index.html` - Add profile link to user menu

**Profile API Endpoints**:
- GET /api/user/profile - Get current user profile
- PUT /api/user/profile - Update display_name
- PUT /api/user/password - Change password (requires current password)
- GET /api/user/export - Export all user data as CSV

**Profile Features**:
- Display user information (email, display name, role)
- Edit display name
- Change password (requires current password)
- Export all expenses, budgets, recurring expenses as CSV

#### Acceptance Criteria
- [ ] User can view their profile
- [ ] User can update display name
- [ ] User can change password with current password
- [ ] Password change requires correct current password
- [ ] User can export their data as CSV
- [ ] Export includes all user's data
- [ ] All tests pass

#### Test Plan
- **Unit Tests**:
  - Profile update logic
  - Password change validation
  - CSV export generation

- **Integration Tests**:
  - Update profile flow
  - Change password flow
  - Export data flow

- **Manual Testing**:
  - View profile page
  - Update display name
  - Change password
  - Export data and verify CSV content

#### Rollback Strategy
- Remove profile template and JS
- Remove profile endpoints
- Users can still use system, just no profile management

#### Risks
- **Risk**: Password change without verification
  - **Mitigation**: Require current password before change

- **Risk**: Large data export timeout
  - **Mitigation**: Stream CSV response, implement pagination if needed

#### Evaluation Discussion Points
- Is the profile page useful and clear?
- Is password change flow secure?
- Is exported data complete and useful?

---

### Phase 7: CLI Commands & Documentation
**Status**: pending
**Dependencies**: Phase 6

#### Objectives
- Finalize CLI commands for admin management
- Create comprehensive documentation
- Add setup guide for initial deployment
- Document recovery procedures

#### Deliverables
- [ ] CLI command documentation
- [ ] Setup guide in README.md
- [ ] Admin user creation guide
- [ ] Password recovery procedures
- [ ] API endpoint documentation
- [ ] Deployment checklist
- [ ] Security best practices guide

#### Implementation Details
**CLI Commands to Document**:
- `flask create-admin` - Create first admin user
- `flask reset-password` - Reset any user's password
- `flask list-users` - List all users (for debugging)
- `flask activate-user` - Reactivate locked user

**Documentation Files**:
- Update README.md with authentication setup
- Create DEPLOYMENT.md with deployment guide
- Create SECURITY.md with security practices
- Update API documentation with auth requirements

**Setup Guide Contents**:
1. Install dependencies
2. Run database migrations
3. Create first admin user
4. Start application
5. Login as admin
6. Create additional users

#### Acceptance Criteria
- [ ] All CLI commands documented
- [ ] Setup guide is clear and complete
- [ ] Recovery procedures documented
- [ ] API documentation updated
- [ ] Security best practices documented
- [ ] Deployment checklist created
- [ ] All documentation reviewed

#### Test Plan
- **Manual Testing**:
  - Follow setup guide from scratch
  - Test all CLI commands
  - Verify recovery procedures
  - Check all documentation links

#### Rollback Strategy
- N/A (documentation only)

#### Risks
- **Risk**: Incomplete or unclear documentation
  - **Mitigation**: Have someone else follow the guide

#### Evaluation Discussion Points
- Is the setup guide clear and complete?
- Are CLI commands well-documented?
- Are recovery procedures adequate?

---

## Dependency Map
```
Phase 1 (Backend)
    ↓
Phase 2 (Login UI)
    ↓
Phase 3 (Admin UI)
    ↓
Phase 4 (DB Migration)
    ↓
Phase 5 (Enforcement)
    ↓
Phase 6 (Profile)
    ↓
Phase 7 (Docs)
```

## Resource Requirements

### Development Resources
- **Engineers**: 1 full-stack developer with Flask and vanilla JS experience
- **Environment**:
  - Development: Local SQLite database
  - Testing: Separate test database
  - Staging: Optional for larger deployments

### Infrastructure
- **Database Changes**:
  - New tables: users, login_attempts
  - Modified tables: expenses, budgets, recurring_expenses (add user_id)
  - Indexes on user_id and email columns
- **New Dependencies**: Flask-Login, Flask-Migrate, bcrypt, Flask-Limiter
- **Configuration**:
  - SECRET_KEY for session encryption
  - Session timeout settings
  - Rate limiting configuration
- **Monitoring**: Login attempt tracking, failed login alerts

## Integration Points

### External Systems
None - fully self-contained system

### Internal Systems
- **Expense Management**:
  - Integration: User filtering on all queries
  - Phase: Phase 5
  - Fallback: Existing functionality works with admin user

- **Budget Management**:
  - Integration: User filtering on all queries
  - Phase: Phase 5
  - Fallback: Existing functionality works with admin user

- **Recurring Expenses**:
  - Integration: User filtering on all queries
  - Phase: Phase 5
  - Fallback: Existing functionality works with admin user

## Risk Analysis

### Technical Risks
| Risk | Probability | Impact | Mitigation | Owner |
|------|------------|--------|------------|-------|
| Data loss during migration | Low | High | Full backup, test migration, rollback plan | Developer |
| Session management issues | Low | Medium | Use Flask-Login defaults, thorough testing | Developer |
| Performance degradation | Low | Medium | Add indexes, test with realistic data | Developer |
| Security vulnerabilities | Medium | High | Follow OWASP practices, security review | Developer |
| CLI admin creation fails | Low | High | Document manual SQL alternative | Developer |

### Schedule Risks
| Risk | Probability | Impact | Mitigation | Owner |
|------|------------|--------|------------|-------|
| Phase dependencies block progress | Medium | Medium | Clear acceptance criteria, early testing | Developer |
| Test coverage insufficient | Low | Medium | Write tests during implementation | Developer |
| Documentation incomplete | Medium | Low | Document as you build, review at end | Developer |

## Validation Checkpoints

1. **After Phase 1**:
   - Admin user can be created via CLI
   - Login/logout works correctly
   - Account lockout functions properly

2. **After Phase 3**:
   - Admin can manage all users
   - Role-based access properly enforced
   - UI is intuitive and complete

3. **After Phase 5**:
   - Data isolation verified
   - All endpoints require authentication
   - Performance is acceptable

4. **Before Production**:
   - All tests passing (>90% coverage)
   - Security review completed
   - Documentation complete
   - Backup and recovery tested

## Monitoring and Observability

### Metrics to Track
- Login success/failure rate (alert if >20% failure rate)
- Account lockouts per hour (alert if >5)
- Session creation rate
- API response times (target <500ms p95)
- Active user count
- Failed authentication attempts by IP

### Logging Requirements
- All login attempts (success and failure) with timestamp, IP, email
- Account lockouts with reason
- Admin actions (user creation, deletion, password resets)
- Authorization failures (403 errors)
- Retention: 90 days minimum

### Alerting
- **Critical**: Multiple failed admin login attempts from single IP (>10/hour)
- **Warning**: High general login failure rate (>20%)
- **Warning**: Account lockout rate spike
- **Info**: New admin user created
- **Notify**: Development team via logs/email

## Documentation Updates Required
- [x] Specification documented
- [ ] Implementation plan documented
- [ ] API documentation (authentication endpoints)
- [ ] Architecture diagrams (updated with auth flow)
- [ ] Setup/deployment guide
- [ ] Admin user management guide
- [ ] CLI commands reference
- [ ] Security best practices
- [ ] Recovery procedures
- [ ] User guide for login and profile

## Post-Implementation Tasks
- [ ] Performance validation (load test with 100 concurrent users)
- [ ] Security audit (check OWASP Top 10)
- [ ] Penetration testing (SQL injection, XSS, session fixation)
- [ ] User acceptance testing with actual users
- [ ] Monitoring validation (verify alerts work)
- [ ] Backup and recovery drill

## Expert Review
**Protocol**: Spider-Solo (no multi-agent consultation)
**Date**: 2025-10-17
**Reason**: Zen MCP not available

**Self-Review Notes**:
- Phased approach minimizes risk of data loss
- Each phase is independently testable and reversible
- Clear acceptance criteria for each phase
- Database migration strategy accounts for existing data
- CLI commands provide recovery path if admin locked out
- Role-based access properly implemented throughout
- Security considerations addressed at each phase

**Plan Validation**:
- All specification requirements covered
- Phases are logically ordered with clear dependencies
- Rollback strategies defined for each phase
- Test coverage planned for each phase
- Performance and security considerations included

## Approval
- [x] Technical Lead Review (User) - Approved 2025-10-17
- [x] Engineering Manager Approval (User) - Approved 2025-10-17
- [x] Resource Allocation Confirmed (User) - Approved 2025-10-17

## Change Log
| Date | Change | Reason | Author |
|------|--------|--------|--------|
| 2025-10-17 | Initial plan created | Specification approved | Claude |

## Notes
- This plan follows the SPIDER protocol without multi-agent consultation (spider-solo variant)
- Each phase must be completed with I-D-E cycle (Implement, Defend with tests, Evaluate)
- Each phase requires a git commit before proceeding to next phase
- CLI commands are critical for system recovery - must be thoroughly tested
- First admin user must be created before system can be used
- Consider adding 2FA and OAuth2 in future iterations (out of scope for this plan)
