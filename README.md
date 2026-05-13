# HPA Lab: Black Friday Autoscaling on Amazon EKS

## Overview

This lab demonstrates how to configure and test **Horizontal Pod Autoscaler (HPA)** on Amazon EKS using a simulated e-commerce API under Black Friday traffic conditions.

You will deploy a CPU-intensive application, expose it via AWS LoadBalancer, configure Kubernetes HPA, and validate automatic scaling under heavy load.

---

# Objectives

* Understand how HPA works
* Deploy a scalable Kubernetes workload
* Install and verify Metrics Server
* Configure basic and production HPA
* Simulate Black Friday traffic spikes with k6
* Observe scaling events
* Tune HPA for production stability
* Prevent thrashing
* Learn common HPA pitfalls

---

# Architecture

```txt id="crum10"
Users → AWS LoadBalancer → ShopNow API Pods → HPA → Kubernetes Cluster
```

---

# Prerequisites

Install:

* `kubectl`
* `eksctl`
* `helm`
* `k6`

### Verify:

```bash id="5ovd6z"
kubectl version --client
helm version
k6 version
```

---

# Step 1: Verify Cluster Access

```bash id="4icd8v"
kubectl get nodes
```

---

# Step 2: Create Namespace

```bash id="9iwnpb"
kubectl create namespace shopnow
kubectl config set-context --current --namespace=shopnow
```

---

# Step 3: Install Metrics Server

## Install:

```bash id="pavv2j"
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
```

---

## Patch for EKS:

```bash id="l6bdh3"
kubectl patch deployment metrics-server -n kube-system \
  --type='json' \
  -p='[
    {"op":"add","path":"/spec/template/spec/hostNetwork","value":true},
    {"op":"add","path":"/spec/template/spec/dnsPolicy","value":"ClusterFirstWithHostNet"},
    {"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"},
    {"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-preferred-address-types=InternalIP"}
  ]'
```

---

## Restart:

```bash id="i3u2od"
kubectl rollout restart deployment metrics-server -n kube-system
```

---

## Verify:

```bash id="3jrbnj"
kubectl top nodes
kubectl top pods
```

---

# Step 4: Deploy ShopNow API

```bash id="w2hm0d"
kubectl apply -f manifests/api-deployment.yaml
```

---

## Verify:

```bash id="xy1u6v"
kubectl rollout status deployment/shopnow-api
```

---

# Step 5: Expose API via LoadBalancer

```bash id="7t5lxh"
kubectl apply -f manifests/api-service.yaml
```

---

## Watch:

```bash id="6sn9hb"
kubectl get svc shopnow-api -w
```

---

## Save URL:

```bash id="jjlwm2"
export API_URL=$(kubectl get service shopnow-api \
  -o jsonpath='{.status.loadBalancer.ingress[0].hostname}')

echo "Your API is at: http://$API_URL"
```

---

# Step 6: Smoke Test

```bash id="q0tks1"
curl http://$API_URL/health
curl http://$API_URL/work
```

---

# Step 7: Apply Basic HPA

```bash id="2z5j3d"
kubectl apply -f manifests/hpa-basic.yaml
```

---

## Verify:

```bash id="u2j0t4"
kubectl describe hpa shopnow-api
```

---

# Step 8: Watch Scaling Live

```bash id="ijjlwm"
watch -n 5 "kubectl get hpa shopnow-api && echo '---' && kubectl get pods -l app=shopnow-api"
```

---

# Step 9: Simulate Black Friday Load

```bash id="q3q4d0"
k6 run load-tests/black-friday.js --env API_URL=http://$API_URL
```

---

# Step 10: Observe Scaling Events

```bash id="ljlwm3"
kubectl get events --field-selector reason=SuccessfulRescale -n shopnow
```

---

# Step 11: Apply Production HPA

```bash id="m4whmq"
kubectl apply -f manifests/hpa-production.yaml
```

---

## Key Enhancements:

* Fast scale-up
* Controlled scale-down
* Thrashing prevention
* Better production stability

---

# Step 12: Flash Sale Load Test

```bash id="vjlwm4"
k6 run load-tests/flash-sale.js --env API_URL=http://$API_URL
```

---

# Key HPA Formula

```txt id="nyjlwm"
desiredReplicas = ceil(currentReplicas × (currentCPU / targetCPU))
```

### Example:

```txt id="3jlwm5"
2 pods at 90% CPU, target 50%
→ ceil(2 × 90/50) = 4 pods
```

---

# Common Production Pitfalls

## Missing `resources.requests`

HPA requires:

```yaml id="zjlwm6"
resources:
  requests:
    cpu: "200m"
```

Without it:

```txt id="jlwm7"
HPA cannot calculate CPU percentage
```

---

## Thrashing

Prevent with:

```yaml id="jlwm8"
scaleDown:
  stabilizationWindowSeconds: 300
```

---

# Useful Commands

## Cluster:

```bash id="jlwm9"
kubectl get pods
kubectl get svc
kubectl get hpa
kubectl top pods
kubectl top nodes
```

---

## Rollout:

```bash id="jlwm10"
kubectl rollout status deployment/shopnow-api
```

---

## HPA Details:

```bash id="jlwm11"
kubectl describe hpa shopnow-api
```

---

# Cleanup

```bash id="jlwm12"
kubectl delete namespace shopnow
kubectl config set-context --current --namespace=default
```

---

# Lessons Learned

* HPA scales based on metrics
* Metrics Server is mandatory
* CPU requests are essential
* Production tuning prevents thrashing
* Scaling behavior depends on stabilization windows
* Load testing validates autoscaling
* HPA improves reliability during traffic spikes

---

# Future Enhancements

* Memory-based HPA
* KEDA for queue-based scaling
* Prometheus custom metrics
* Cluster Autoscaler
* Argo Rollouts integration
* Blue/Green deployments

---

# Final Outcome

By completing this lab, you build a production-ready autoscaling foundation capable of handling real-world traffic spikes automatically.

---

DevOps / Cloud Engineering Lab
Amazon EKS + Kubernetes + HPA + k6 + AWS LoadBalancer
