# Security Review for Kalandurai v2

## Threat Model (STRIDE)

### Authentication
- **Spoofing**: Risk of credential stuffing or weak password policies. Mitigated by enforcing strong passwords and MFA.
- **Elevation of Privilege**: Insufficient RBAC checks in admin endpoints (e.g., `admin.js`).

### Data
- **Information Disclosure**: Sensitive data (e.g., meeting passcodes) exposed in logs or responses.
- **Tampering**: Unencrypted data in transit (mitigated by TLS).

### Process
- **Denial of Service**: Unbounded queries or resource-intensive operations (e.g., `getAllMeetings`).

### Other
- **Injection**: SQL injection risks in `meetings.js` and `db.js` due to non-parameterized queries.

## Security Findings

### Critical Risks
1. **Missing RBAC in Admin Endpoints** (`db/data_access_layer/admin.js`)
   - Functions like `updateUserRole` lack role validation, allowing unauthorized privilege escalation.

2. **SQL Injection in Database Queries** (`db/data_access_layer/meetings.js`)
   - Non-parameterized queries in `getMeetingByMeetingId` and `createMeeting`.

### High Risks
1. **Exposure of Meeting Passcodes** (`db/data_access_layer/meetings.js`)
   - Passcodes returned in `getMeetingDetails`, violating confidentiality.

2. **Insecure Health Check** (`backend/health-check.js`)
   - LiveKit API credentials exposed in logs during health checks.

### Medium Risks
1. **Audit Log Data Exposure** (`db/data_access_layer/audit.js`)
   - IP addresses and user agents logged without masking, violating GDPR.

2. **CI/CD Pipeline Security** (`ci/pipeline.yaml`)
   - Hardcoded secrets in pipeline steps (e.g., `SNYK_TOKEN`).

## Recommendations
- Enforce RBAC in all admin endpoints.
- Parameterize all SQL queries.
- Mask sensitive data in logs and responses.
- Rotate and secure CI/CD secrets.
