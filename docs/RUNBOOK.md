# Runbook for Kalandurai v2

## Deployment

To deploy Kalandurai v2, follow these steps:
1. Set up the environment variables in the `.env.example` file with the appropriate values.
2. Build the Docker images for the backend, admin web app, and public website using the provided Dockerfiles.
3. Deploy the Docker images to the Kubernetes cluster using the provided Kubernetes manifests.
4. Configure the LiveKit integration by providing the necessary credentials in the environment variables.

## Backup

To back up the data for Kalandurai v2:
1. Use the PostgreSQL backup tools to back up the database.
2. Ensure that all configuration files and environment variables are backed up separately.

## Restore

To restore the data for Kalandurai v2:
1. Restore the PostgreSQL database from the backup.
2. Reconfigure the environment variables and configuration files as needed.

## Rollback

To rollback Kalandurai v2 to a previous version:
1. Use the version control system to checkout the previous version of the code.
2. Rebuild and redeploy the Docker images for the backend, admin web app, and public website.
3. Ensure that the environment variables and configuration files are set to the previous version.

## Monitoring

To monitor Kalandurai v2:
1. Use the health check endpoints provided in the backend and admin web app.
2. Monitor the logs for any errors or issues.
3. Use the audit log feature to track admin actions and system events.