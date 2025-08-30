# Azure Deployment Guide - XSS Challenge Lab

This guide covers deploying the XSS Challenge Lab to Azure using GitHub Actions, Azure Container Registry (ACR), and Azure Kubernetes Service (AKS).

## Architecture Overview

```
GitHub Repository → GitHub Actions → Azure Container Registry → Azure Kubernetes Service
```

## Prerequisites

### Azure Resources
- Azure Subscription
- Azure Container Registry (ACR)
- Azure Kubernetes Service (AKS) cluster
- Azure Container Instance (optional, for testing)

### GitHub Setup
- GitHub repository with your code
- GitHub Actions enabled
- Azure service principal with appropriate permissions

## Step 1: Azure Resource Setup

### 1.1 Create Azure Container Registry

```bash
# Create resource group
az group create --name xss-challenge-rg --location eastus

# Create ACR
az acr create --resource-group xss-challenge-rg \
    --name xsschallengeacr --sku Basic

# Enable admin user (for simplicity, use managed identity in production)
az acr update -n xsschallengeacr --admin-enabled true
```

### 1.2 Create AKS Cluster

```bash
# Create AKS cluster
az aks create --resource-group xss-challenge-rg \
    --name xss-challenge-aks \
    --node-count 1 \
    --enable-addons monitoring \
    --generate-ssh-keys \
    --attach-acr xsschallengeacr

# Get credentials
az aks get-credentials --resource-group xss-challenge-rg --name xss-challenge-aks
```

## Step 2: GitHub Actions Workflow

Create `.github/workflows/azure-deploy.yml`:

```yaml
name: Deploy to Azure

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

env:
  ACR_NAME: xsschallengeacr
  AKS_CLUSTER_NAME: xss-challenge-aks
  RESOURCE_GROUP: xss-challenge-rg
  IMAGE_NAME: xss-challenge

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Set up Docker Buildx
      uses: docker/setup-buildx-action@v2
    
    - name: Log in to Azure
      uses: azure/login@v1
      with:
        creds: ${{ secrets.AZURE_CREDENTIALS }}
    
    - name: Log in to Azure Container Registry
      uses: azure/docker-login@v1
      with:
        login-server: ${{ env.ACR_NAME }}.azurecr.io
        username: ${{ secrets.ACR_USERNAME }}
        password: ${{ secrets.ACR_PASSWORD }}
    
    - name: Build and push Docker image
      uses: docker/build-push-action@v4
      with:
        context: .
        file: ./src/Dockerfile.azure
        push: true
        tags: ${{ env.ACR_NAME }}.azurecr.io/${{ env.IMAGE_NAME }}:${{ github.sha }}
        cache-from: type=gha
        cache-to: type=gha,mode=max
    
    - name: Deploy to AKS
      uses: azure/aks-set-context@v3
      with:
        resource-group: ${{ env.RESOURCE_GROUP }}
        cluster-name: ${{ env.AKS_CLUSTER_NAME }}
    
    - name: Deploy to Kubernetes
      run: |
        # Update image tag in deployment
        sed -i "s|IMAGE_TAG|${{ env.ACR_NAME }}.azurecr.io/${{ env.IMAGE_NAME }}:${{ github.sha }}|g" k8s/deployment.yaml
        
        # Apply Kubernetes manifests
        kubectl apply -f k8s/
        
        # Wait for deployment
        kubectl rollout status deployment/xss-challenge -n default
```

## Step 3: Kubernetes Manifests

Create `k8s/` directory with the following files:

### `k8s/deployment.yaml`
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: xss-challenge
  labels:
    app: xss-challenge
spec:
  replicas: 2
  selector:
    matchLabels:
      app: xss-challenge
  template:
    metadata:
      labels:
        app: xss-challenge
    spec:
      containers:
      - name: xss-challenge
        image: IMAGE_TAG
        ports:
        - containerPort: 5000
        env:
        - name: FLASK_ENV
          value: "production"
        - name: FLASK_APP
          value: "main.py"
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /
            port: 5000
          initialDelaySeconds: 60
          periodSeconds: 30
        readinessProbe:
          httpGet:
            path: /
            port: 5000
          initialDelaySeconds: 30
          periodSeconds: 10
        volumeMounts:
        - name: database-storage
          mountPath: /app/database
      volumes:
      - name: database-storage
        persistentVolumeClaim:
          claimName: xss-challenge-pvc
```

### `k8s/service.yaml`
```yaml
apiVersion: v1
kind: Service
metadata:
  name: xss-challenge-service
  labels:
    app: xss-challenge
spec:
  type: LoadBalancer
  ports:
  - port: 80
    targetPort: 5000
    protocol: TCP
  selector:
    app: xss-challenge
```

### `k8s/pvc.yaml`
```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: xss-challenge-pvc
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 1Gi
```

### `k8s/ingress.yaml` (Optional - for custom domain)
```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: xss-challenge-ingress
  annotations:
    kubernetes.io/ingress.class: nginx
    cert-manager.io/cluster-issuer: letsencrypt-prod
spec:
  tls:
  - hosts:
    - your-domain.com
    secretName: xss-challenge-tls
  rules:
  - host: your-domain.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: xss-challenge-service
            port:
              number: 80
```

## Step 4: GitHub Secrets Configuration

Add these secrets to your GitHub repository:

1. **AZURE_CREDENTIALS**: Service principal credentials
2. **ACR_USERNAME**: ACR admin username
3. **ACR_PASSWORD**: ACR admin password

### Create Service Principal:
```bash
az ad sp create-for-rbac --name "xss-challenge-sp" \
    --role contributor \
    --scopes /subscriptions/{subscription-id}/resourceGroups/xss-challenge-rg \
    --sdk-auth
```

## Step 5: Local Testing with Azure

### Test with Azure Container Instances:
```bash
# Build and push to ACR
docker build -f src/Dockerfile.azure -t xsschallengeacr.azurecr.io/xss-challenge:latest .
docker push xsschallengeacr.azurecr.io/xss-challenge:latest

# Deploy to ACI for testing
az container create \
    --resource-group xss-challenge-rg \
    --name xss-challenge-test \
    --image xsschallengeacr.azurecr.io/xss-challenge:latest \
    --dns-name-label xss-challenge-test \
    --ports 5000 \
    --environment-variables FLASK_ENV=production
```

## Step 6: Monitoring and Logging

### Azure Monitor Integration:
```yaml
# Add to deployment.yaml
spec:
  template:
    spec:
      containers:
      - name: xss-challenge
        env:
        - name: APPLICATIONINSIGHTS_CONNECTION_STRING
          valueFrom:
            secretKeyRef:
              name: appinsights-secret
              key: connection-string
```

### Log Analytics:
```bash
# Enable container insights
az aks enable-addons --addons monitoring --name xss-challenge-aks --resource-group xss-challenge-rg
```

## Security Considerations

### 1. Network Security
- Use Azure Application Gateway with WAF
- Configure NSG rules
- Enable Azure DDoS Protection

### 2. Container Security
- Scan images with Azure Security Center
- Use Azure Container Registry with vulnerability scanning
- Implement pod security policies

### 3. Secrets Management
- Use Azure Key Vault for secrets
- Implement RBAC
- Enable managed identities

## Troubleshooting

### Common Issues:

1. **Image Pull Errors**:
   ```bash
   kubectl describe pod <pod-name>
   kubectl logs <pod-name>
   ```

2. **ACR Authentication**:
   ```bash
   az aks update -n xss-challenge-aks -g xss-challenge-rg --attach-acr xsschallengeacr
   ```

3. **Resource Limits**:
   ```bash
   kubectl top pods
   kubectl describe node
   ```

### Useful Commands:
```bash
# Check deployment status
kubectl get deployments
kubectl get pods
kubectl get services

# View logs
kubectl logs -f deployment/xss-challenge

# Port forward for local testing
kubectl port-forward service/xss-challenge-service 8080:80
```

## Cost Optimization

1. **Use Spot Instances** for non-critical workloads
2. **Right-size** your AKS cluster
3. **Enable auto-scaling**
4. **Use Azure Reserved Instances** for predictable workloads

## Next Steps

1. Set up CI/CD pipeline
2. Configure monitoring and alerting
3. Implement backup strategies
4. Set up disaster recovery
5. Configure custom domain and SSL
