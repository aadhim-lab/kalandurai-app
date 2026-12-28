# Runbook: Kalandurai v2

## Deployment

### Prerequisites
- Ensure that the LiveKit server is configured and accessible at `wss://livekit.intelliaadhi.io`.
- Set up environment variables for LiveKit API key and secret, as well as the backend and admin URLs.
- Ensure PostgreSQL is running and accessible with the correct credentials.

### Steps
1. Clone the repository and install dependencies using `npm install`.
2. Configure the `.env.example` file with the appropriate environment variables.
3. Build the backend, admin, and public components using the provided Dockerfiles.
4. Deploy the application to the Kubernetes cluster using the provided Kubernetes manifests.
5. Verify the deployment by accessing the admin web app and public website.

## Backup

### Database Backup
- Use the PostgreSQL backup tool to create a backup of the database.
- Store the backup in a secure location with appropriate access controls.

### Application Backup
- Use Kubernetes tools to create a backup of the application state.
- Store the backup in a secure location with appropriate access controls.

## Restore

### Database Restore
- Use the PostgreSQL restore tool to restore the database from a backup.
- Ensure that the backup is compatible with the current PostgreSQL version.

### Application Restore
- Use Kubernetes tools to restore the application state from a backup.
- Ensure that the backup is compatible with the current application version.

## Rollback

### Rollback Process
- Use the version control system to revert to a previous version of the application.
- Rebuild and redeploy the application using the previous version's Dockerfiles and Kubernetes manifests.
- Verify that the rollback was successful by testing the application's functionality.

## Monitoring

- Use Kubernetes monitoring tools to monitor the application's performance and health.
- Use PostgreSQL monitoring tools to monitor the database's performance and health.
- Use LiveKit monitoring tools to monitor the video and audio meeting service.

## Health Checks
- Ensure that the health check endpoints are accessible and return a healthy status.
- Monitor the health check endpoints regularly to detect and resolve issues promptly.