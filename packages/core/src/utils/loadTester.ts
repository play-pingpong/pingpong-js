/**
 * Load testing utility for simulating concurrent requests
 */

import type {
  HttpRequest,
  HttpResponse,
  LoadTestConfig,
  LoadTestMetrics,
  LoadTestPhase,
  LoadTestResult,
  SavedRequest,
} from '../types.js';

export class LoadTester {
  private startTime: number = 0;
  private metrics: LoadTestMetrics;
  private activeVirtualUsers: number = 0;
  private requestQueue: Array<() => Promise<void>> = [];
  private isRunning: boolean = false;

  constructor(private config: LoadTestConfig) {
    this.metrics = this.initializeMetrics();
  }

  private initializeMetrics(): LoadTestMetrics {
    return {
      startTime: 0,
      duration: 0,
      requests: {
        total: 0,
        completed: 0,
        failed: 0,
        errors: {},
      },
      latency: {
        min: Infinity,
        max: 0,
        mean: 0,
        median: 0,
        p95: 0,
        p99: 0,
        values: [],
      },
      throughput: {
        requestsPerSecond: 0,
        bytesPerSecond: 0,
      },
      statusCodes: {},
      virtualUsers: {
        min: 0,
        max: 0,
        current: 0,
      },
    };
  }

  /**
   * Run load test with the given request executor
   */
  async run(
    executor: (request: HttpRequest) => Promise<HttpResponse>,
    request: HttpRequest
  ): Promise<LoadTestResult> {
    this.startTime = Date.now();
    this.metrics.startTime = this.startTime;
    this.isRunning = true;

    const errors: LoadTestResult['errors'] = [];

    try {
      // Execute all phases
      for (const phase of this.config.phases) {
        if (!this.isRunning) break;

        // Pause if configured
        if (phase.pause) {
          await this.sleep(phase.pause * 1000);
        }

        await this.executePhase(phase, executor, request, errors);
      }
    } finally {
      this.isRunning = false;
      this.metrics.endTime = Date.now();
      this.metrics.duration = this.metrics.endTime - this.startTime;
      this.calculateFinalMetrics();
    }

    return {
      config: this.config,
      metrics: this.metrics,
      errors,
    };
  }

  /**
   * Execute a single phase of the load test
   */
  private async executePhase(
    phase: LoadTestPhase,
    executor: (request: HttpRequest) => Promise<HttpResponse>,
    request: HttpRequest,
    errors: LoadTestResult['errors']
  ): Promise<void> {
    const duration = phase.duration * 1000; // convert to ms
    const startTime = Date.now();
    const endTime = startTime + duration;

    let arrivalRate = phase.arrivalRate || 1;
    const rampTo = phase.rampTo;

    // Calculate interval between requests
    let interval = 1000 / arrivalRate; // ms between requests

    const requestPromises: Promise<void>[] = [];

    while (Date.now() < endTime && this.isRunning) {
      const elapsed = Date.now() - startTime;
      const progress = elapsed / duration;

      // Ramp up arrival rate if configured
      if (rampTo !== undefined) {
        const currentRate = arrivalRate + (rampTo - arrivalRate) * progress;
        interval = 1000 / currentRate;
      }

      // Respect max virtual users limit
      if (
        !this.config.maxVusers ||
        this.activeVirtualUsers < this.config.maxVusers
      ) {
        const promise = this.executeRequest(executor, request, errors);
        requestPromises.push(promise);

        // Don't wait for completion, fire and forget
        promise.catch(() => {}); // Handle rejections
      }

      // Wait for next request
      await this.sleep(interval);
    }

    // Wait for all requests in this phase to complete
    await Promise.allSettled(requestPromises);
  }

  /**
   * Execute a single request and track metrics
   */
  private async executeRequest(
    executor: (request: HttpRequest) => Promise<HttpResponse>,
    request: HttpRequest,
    errors: LoadTestResult['errors']
  ): Promise<void> {
    this.metrics.requests.total++;
    this.activeVirtualUsers++;
    this.metrics.virtualUsers.current = this.activeVirtualUsers;

    if (this.activeVirtualUsers > this.metrics.virtualUsers.max) {
      this.metrics.virtualUsers.max = this.activeVirtualUsers;
    }

    if (
      this.metrics.virtualUsers.min === 0 ||
      this.activeVirtualUsers < this.metrics.virtualUsers.min
    ) {
      this.metrics.virtualUsers.min = this.activeVirtualUsers;
    }

    const startTime = Date.now();

    try {
      const response = await executor({
        ...request,
        timeout: this.config.timeout,
      });

      const duration = Date.now() - startTime;

      // Track metrics
      this.metrics.requests.completed++;
      this.metrics.latency.values.push(duration);

      if (duration < this.metrics.latency.min) {
        this.metrics.latency.min = duration;
      }
      if (duration > this.metrics.latency.max) {
        this.metrics.latency.max = duration;
      }

      // Track status codes
      this.metrics.statusCodes[response.status] =
        (this.metrics.statusCodes[response.status] || 0) + 1;

      // Track bytes
      this.metrics.throughput.bytesPerSecond += response.size;
    } catch (error: any) {
      this.metrics.requests.failed++;

      const errorKey = error.code || error.message || 'Unknown';
      this.metrics.requests.errors[errorKey] =
        (this.metrics.requests.errors[errorKey] || 0) + 1;

      errors.push({
        timestamp: Date.now(),
        message: error.message || String(error),
        request: `${request.method} ${request.url}`,
      });
    } finally {
      this.activeVirtualUsers--;
      this.metrics.virtualUsers.current = this.activeVirtualUsers;
    }
  }

  /**
   * Calculate final statistics
   */
  private calculateFinalMetrics(): void {
    const values = this.metrics.latency.values.sort((a, b) => a - b);

    if (values.length > 0) {
      // Mean
      const sum = values.reduce((acc, val) => acc + val, 0);
      this.metrics.latency.mean = sum / values.length;

      // Median
      const mid = Math.floor(values.length / 2);
      this.metrics.latency.median =
        values.length % 2 === 0
          ? (values[mid - 1] + values[mid]) / 2
          : values[mid];

      // Percentiles
      this.metrics.latency.p95 = this.percentile(values, 95);
      this.metrics.latency.p99 = this.percentile(values, 99);
    }

    // Calculate throughput
    const durationSeconds = this.metrics.duration / 1000;
    if (durationSeconds > 0) {
      this.metrics.throughput.requestsPerSecond =
        this.metrics.requests.completed / durationSeconds;
      this.metrics.throughput.bytesPerSecond =
        this.metrics.throughput.bytesPerSecond / durationSeconds;
    }
  }

  /**
   * Calculate percentile
   */
  private percentile(values: number[], p: number): number {
    const index = Math.ceil((values.length * p) / 100) - 1;
    return values[Math.max(0, Math.min(index, values.length - 1))];
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Stop the load test
   */
  stop(): void {
    this.isRunning = false;
  }

  /**
   * Get current metrics (for real-time updates)
   */
  getCurrentMetrics(): LoadTestMetrics {
    return { ...this.metrics };
  }
}
