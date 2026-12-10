#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! minikube status >/dev/null 2>&1; then
  echo "Starting Minikube..."
  minikube start --cpus=4 --memory=6144
fi

SERVICES=(
  api-gateway
  auth-service
  product-service
  order-service
  notification-services
  frontend
)

for svc in "${SERVICES[@]}"; do
  echo "Building ecommerce/${svc}:latest inside Minikube..."
  minikube image build -t "ecommerce/${svc}:latest" -f "${svc}/Dockerfile" .
done

echo "Applying Kubernetes manifests..."
kubectl apply -k k8s/

echo "Waiting for deployments to become ready..."
for deploy in postgres rabbitmq auth-service product-service order-service notification-services api-gateway frontend; do
  kubectl rollout status "deployment/${deploy}" -n ecommerce --timeout=180s
done

echo ""
echo "All services are running in namespace 'ecommerce':"
kubectl get pods,svc -n ecommerce
echo ""
echo "Access the app:"
echo "  Frontend:    minikube service frontend -n ecommerce"
echo "  API Gateway: minikube service api-gateway -n ecommerce"
echo "  Or port-forward locally:"
echo "    kubectl port-forward svc/frontend -n ecommerce 5173:80"
echo "    kubectl port-forward svc/api-gateway -n ecommerce 8000:8000"
