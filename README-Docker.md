# XSS Challenge Lab - Docker Setup

This document provides instructions for running the XSS Challenge Lab using Docker.

## Prerequisites

- Docker installed on your system
- Docker Compose (usually comes with Docker Desktop)

## Quick Start

### Option 1: Using Docker Compose (Recommended)

1. **Build and run the application:**
   ```bash
   docker-compose up --build
   ```

2. **Access the application:**
   Open your browser and navigate to `http://localhost:5000`

3. **Stop the application:**
   ```bash
   docker-compose down
   ```

### Option 2: Using Docker directly

1. **Build the Docker image:**
   ```bash
   docker build -t xss-challenge .
   ```

2. **Run the container:**
   ```bash
   docker run -p 5000:5000 xss-challenge
   ```

3. **Access the application:**
   Open your browser and navigate to `http://localhost:5000`

## Docker Configuration

### Dockerfile Features

- **Base Image**: Python 3.11 slim for smaller size
- **Security**: Runs as non-root user (appuser)
- **Health Check**: Monitors application health
- **Optimization**: Multi-stage build with dependency caching

### Environment Variables

- `FLASK_ENV=production`: Production environment
- `FLASK_APP=main.py`: Flask application entry point
- `PYTHONPATH=/app`: Python path configuration

### Ports

- **5000**: Web application port

### Volumes

- `./database:/app/database`: Database persistence (optional)

## Development

### Building for Development

```bash
docker build -t xss-challenge:dev --build-arg FLASK_ENV=development .
```

### Running with Debug Mode

```bash
docker run -p 5000:5000 -e FLASK_ENV=development xss-challenge:dev
```

## Troubleshooting

### Common Issues

1. **Port already in use:**
   ```bash
   # Check what's using port 5000
   lsof -i :5000
   
   # Use a different port
   docker run -p 8080:5000 xss-challenge
   ```

2. **Permission issues:**
   ```bash
   # Ensure proper file permissions
   chmod -R 755 .
   ```

3. **Database issues:**
   ```bash
   # Remove existing database
   rm -rf database/
   
   # Rebuild container
   docker-compose down
   docker-compose up --build
   ```

### Logs

```bash
# View container logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f xss-challenge
```

## Security Considerations

- The application runs as a non-root user
- Health checks monitor application status
- Production environment settings are applied
- Database is isolated in a volume

## Production Deployment

For production deployment, consider:

1. **Using a reverse proxy** (nginx, Apache)
2. **SSL/TLS termination**
3. **Environment-specific configurations**
4. **Monitoring and logging**
5. **Backup strategies for the database**

## Cleanup

```bash
# Remove containers and networks
docker-compose down

# Remove containers, networks, and volumes
docker-compose down -v

# Remove images
docker rmi xss-challenge
```
