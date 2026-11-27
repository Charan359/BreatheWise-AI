import { API_BASE, requestJson } from './apiClient';

export interface SystemIntegrationStatus {
  id: string;
  name: string;
  status: string;
  configured: boolean;
  note: string;
}

export interface SystemHealthResponse {
  status: string;
  service: string;
  phase: string;
  environment: string;
  nodeVersion: string;
  timestamp: string;
  components: {
    backend: { status: string; label: string };
    database: { status: string; detail: string; readyState: number };
    integrations: SystemIntegrationStatus[];
  };
  performance: {
    uptimeSeconds: number;
    totalRequests: number;
    sampledRequests: number;
    avgResponseMs: number;
    p95ResponseMs: number;
    serverErrors: number;
    memoryRssMb: number;
    heapUsedMb: number;
  };
}

export interface SecurityAuditResponse {
  auditedAt: string;
  overallStatus: string;
  controls: Array<{
    id: string;
    name: string;
    status: string;
    detail: string;
  }>;
  limitations: string[];
}

export interface TestResultsResponse {
  runner: string;
  command: string;
  suiteCount: number;
  totalTests: number;
  suites: Array<{
    file: string;
    name: string;
    testCount: number;
  }>;
  note: string;
}

export async function fetchSystemHealth(): Promise<{
  data: SystemHealthResponse;
  roundtripMs: number;
}> {
  const start = performance.now();
  const data = await requestJson<SystemHealthResponse>(`${API_BASE}/system/health`);
  const roundtripMs = Math.round(performance.now() - start);
  return { data, roundtripMs };
}

export async function fetchSecurityAudit(): Promise<SecurityAuditResponse> {
  return requestJson<SecurityAuditResponse>(`${API_BASE}/system/security-audit`);
}

export async function fetchTestResults(): Promise<TestResultsResponse> {
  return requestJson<TestResultsResponse>(`${API_BASE}/system/test-results`);
}
