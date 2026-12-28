# Security Review for Kalandurai v2

## Threat Model (STRIDE)

### Authentication
- **Spoofing**: Risk of credential stuffing or weak password policies. Mitigated by optional MFA but not enforced.
- **Tampering**: Session tokens could be intercepted if not using HTTPS. End-to-end TLS is required.
- **Repudiation**: Audit logs capture admin actions but may not cover all user actions.
- **Information Disclosure**: Sensitive data (meeting IDs, passcodes) exposed in logs or error messages.
- **Denial of Service**: Brute force attacks on login endpoints.
- **Elevation of Privilege**: Missing RBAC checks in some admin endpoints.

### Database Layer
- **Spoofing**: SQL injection risks if queries are not parameterized.
- **Tampering**: Unauthorized data modifications due to missing RBAC.
- **Information Disclosure**: Sensitive data in audit logs without proper access controls.
- **Denial of Service**: Complex queries causing database timeouts.

### Backend Services
- **Spoofing**: LiveKit API secrets exposed in client-side code (fixed in T-FIX81).
- **Tampering**: Unauthorized meeting modifications via API abuse.
- **Information Disclosure**: Health checks leaking configuration details.
- **Denial of Service**: Improper error handling in health checks.

### Mobile App
- **Spoofing**: LiveKit API secrets previously exposed (fixed).
- **Tampering**: Client-side token minting risks.
- **Information Disclosure**: Sensitive data in local storage.

### Admin Interface
- **Elevation of Privilege**: Missing RBAC checks in admin.js (fixed in T-FIX82).
- **Information Disclosure**: Usage reports exposing sensitive data.

## Security Findings and Fixes

### Database Layer
1. **SQL Injection Vulnerabilities**
   - **Files**: `db/data_access_layer/meetings.js`, `db/data_access_layer/admin.js`
   - **Fix**: Parameterized queries in `getMeetingByMeetingId` and admin functions.
   - **Status**: Fixed in T-FIX38, T-FIX79, T-FIX82, T-FIX112, T-FIX113, T-FIX135.

2. **Missing RBAC Enforcement**
   - **Files**: `db/data_access_layer/admin.js`
   - **Fix**: Added role checks for admin actions.
   - **Status**: Fixed in T-FIX79, T-FIX82, T-FIX112, T-FIX113, T-FIX133, T-FIX135.

3. **Audit Logging Improvements**
   - **Files**: `db/data_access_layer/audit.js`
   - **Fix**: Enhanced to capture IP and user agent for GDPR compliance.
   - **Status**: Fixed in T-FIX38.

### Backend Services
1. **SQL Injection in DB Config**
   - **Files**: `src/config/db.js`
   - **Fix**: Parameterized queries.
   - **Status**: Fixed in T-FIX35, T-FIX50, T-FIX83.

2. **Missing RBAC in Roles**
   - **Files**: `src/config/roles.js`
   - **Fix**: Implemented role-based access control.
   - **Status**: Fixed in T-FIX50, T-FIX83.

3. **LiveKit Secret Exposure**
   - **Files**: `backend/health-check.js`
   - **Fix**: Health check no longer attempts room operations.
   - **Status**: Fixed in T-FIX37, T-FIX80, T-FIX134.

### Mobile App
1. **LiveKit Secret in Client Code**
   - **Files**: `mobile/lib/screens/meeting_room_screen.dart`
   - **Fix**: Token minting moved to backend.
   - **Status**: Fixed in T-FIX81, T-FIX78.

### DevOps
1. **CI/CD Pipeline Security**
   - **Files**: `ci/pipeline.yaml`
   - **Fix**: Added static analysis and dependency scanning.
   - **Status**: Fixed in T-FIX37, T-FIX80.

2. **Health Check Improvements**
   - **Files**: `backend/health-check.js`, `admin/health-check.js`
   - **Fix**: Removed destructive operations and improved error handling.
   - **Status**: Fixed in T-FIX37, T-FIX80, T-FIX134.

## Remaining Risks

1. **SQL Injection in Admin Queries**
   - **Severity**: High
   - **File**: `db/data_access_layer/admin.js`
   - **Message**: Some admin queries may still use string concatenation.

2. **RBAC Enforcement Gaps**
   - **Severity**: High
   - **File**: `db/data_access_layer/admin.js`
   - **Message**: Not all admin endpoints enforce RBAC checks.

3. **LiveKit API Secret Handling**
   - **Severity**: Medium
   - **File**: `backend/health-check.js`
   - **Message**: Health check may leak LiveKit configuration details.

4. **Audit Log Access Control**
   - **Severity**: Medium
   - **File**: `db/data_access_layer/audit.js`
   - **Message**: Audit logs may be accessible to non-admin users.

5. **Session Management**
   - **Severity**: Medium
   - **File**: N/A
   - **Message**: No explicit session timeout or invalidation mechanisms.

## Recommendations

1. **Enforce MFA for Admin Users**: Require MFA for all admin accounts.
2. **Implement Rate Limiting**: Protect login and meeting join endpoints.
3. **Review RBAC Implementation**: Ensure all admin endpoints enforce role checks.
4. **Secure Audit Logs**: Restrict access to audit logs to admin users only.
5. **Regular Dependency Scanning**: Update CI/CD pipeline to scan all dependencies.
6. **Secret Management**: Use a secrets manager for LiveKit and other credentials.
7. **Session Management**: Implement session timeouts and invalidation.
8. **Error Handling**: Ensure errors do not leak sensitive information.

## Compliance

- **GDPR**: Audit logs capture IP and user agent for compliance. Data export/deletion endpoints are required.
- **Acceptance Criteria**: All security fixes align with AC-01 to AC-04.
