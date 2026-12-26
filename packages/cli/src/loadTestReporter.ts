import { writeFileSync } from 'fs';
/**
 * Load test metrics reporter and formatter
 */

import chalk from 'chalk';
import Table from 'cli-table3';
import prettyMilliseconds from 'pretty-ms';
import boxen from 'boxen';
import type { LoadTestMetrics, LoadTestResult } from '@pingpong-js/core';

export class LoadTestReporter {
  /**
   * Format duration in human-readable format
   */
  private static formatDuration(ms: number): string {
    if (ms < 1000) return `${ms.toFixed(0)}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
    const minutes = Math.floor(ms / 60000);
    const seconds = ((ms % 60000) / 1000).toFixed(0);
    return `${minutes}m ${seconds}s`;
  }

  /**
   * Format bytes in human-readable format
   */
  private static formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes.toFixed(0)} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    if (bytes < 1024 * 1024 * 1024)
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  /**
   * Display live metrics during test execution
   */
  static displayLiveMetrics(metrics: LoadTestMetrics): void {
    const elapsed = Date.now() - metrics.startTime;
    const completed = metrics.requests.completed;
    const failed = metrics.requests.failed;
    const total = metrics.requests.total;
    const rps =
      elapsed > 0 ? ((completed / elapsed) * 1000).toFixed(2) : '0.00';

    const successRate =
      total > 0 ? (((completed - failed) / total) * 100).toFixed(1) : '100.0';

    const avgLatency =
      metrics.latency.values.length > 0
        ? (
            metrics.latency.values.reduce((a, b) => a + b, 0) /
            metrics.latency.values.length
          ).toFixed(0)
        : '0';

    // Clear line and move cursor to start
    process.stdout.write('\r\x1b[K');

    const output = [
      chalk.gray(`[${this.formatDuration(elapsed)}]`),
      chalk.cyan(`${completed}/${total}`),
      chalk.gray('reqs'),
      `•`,
      chalk.yellow(`${rps} req/s`),
      `•`,
      chalk.blue(`${avgLatency}ms avg`),
      `•`,
      chalk.green(`${successRate}% success`),
      `•`,
      chalk.magenta(`${metrics.virtualUsers.current} VUs`),
    ].join(' ');

    process.stdout.write(output);
  }

  /**
   * Display final summary report
   */
  static displaySummary(result: LoadTestResult): void {
    console.log('\n');
    console.log(chalk.bold.cyan('═'.repeat(70)));
    console.log(
      chalk.bold.cyan('  LOAD TEST RESULTS') +
        chalk.gray(` (${this.formatDuration(result.metrics.duration)})`)
    );
    console.log(chalk.bold.cyan('═'.repeat(70)));
    console.log();

    // Requests Summary
    const { requests, latency, throughput, statusCodes, virtualUsers } =
      result.metrics;

    const successRate =
      requests.total > 0
        ? (((requests.completed - requests.failed) / requests.total) * 100).toFixed(
            2
          )
        : '100.00';

    const requestsTable = new Table({
      head: [chalk.cyan('Metric'), chalk.cyan('Value')],
      style: { head: [], border: ['gray'] },
    });

    requestsTable.push(
      ['Total Requests', chalk.white(requests.total.toLocaleString())],
      [
        'Completed',
        chalk.green(`${requests.completed.toLocaleString()} (${successRate}%)`),
      ],
      ['Failed', chalk.red(requests.failed.toLocaleString())],
      [
        'Requests/sec',
        chalk.yellow(throughput.requestsPerSecond.toFixed(2)),
      ],
      ['Throughput', chalk.blue(this.formatBytes(throughput.bytesPerSecond))],
      [
        'Virtual Users',
        chalk.magenta(
          `${virtualUsers.min} - ${virtualUsers.max} (peak: ${virtualUsers.max})`
        ),
      ]
    );

    console.log(requestsTable.toString());
    console.log();

    // Latency Summary
    const latencyTable = new Table({
      head: [chalk.cyan('Latency'), chalk.cyan('Time')],
      style: { head: [], border: ['gray'] },
    });

    latencyTable.push(
      ['Min', chalk.green(this.formatDuration(latency.min))],
      ['Mean', chalk.white(this.formatDuration(latency.mean))],
      ['Median', chalk.white(this.formatDuration(latency.median))],
      ['P95', chalk.yellow(this.formatDuration(latency.p95))],
      ['P99', chalk.red(this.formatDuration(latency.p99))],
      ['Max', chalk.red(this.formatDuration(latency.max))]
    );

    console.log(latencyTable.toString());
    console.log();

    // Status Codes
    if (Object.keys(statusCodes).length > 0) {
      const statusTable = new Table({
        head: [chalk.cyan('Status Code'), chalk.cyan('Count')],
        style: { head: [], border: ['gray'] },
      });

      Object.entries(statusCodes)
        .sort(([a], [b]) => Number(a) - Number(b))
        .forEach(([code, count]) => {
          const codeNum = Number(code);
          const coloredCode =
            codeNum >= 200 && codeNum < 300
              ? chalk.green(code)
              : codeNum >= 400
              ? chalk.red(code)
              : chalk.yellow(code);

          statusTable.push([coloredCode, count.toLocaleString()]);
        });

      console.log(statusTable.toString());
      console.log();
    }

    // Errors
    if (Object.keys(requests.errors).length > 0) {
      console.log(chalk.bold.red('Errors:'));
      const errorTable = new Table({
        head: [chalk.cyan('Error'), chalk.cyan('Count')],
        style: { head: [], border: ['gray'] },
      });

      Object.entries(requests.errors)
        .sort(([, a], [, b]) => b - a)
        .forEach(([error, count]) => {
          errorTable.push([chalk.red(error), count.toLocaleString()]);
        });

      console.log(errorTable.toString());
      console.log();
    }

    // Summary indicators
    const indicators = [];
    if (parseFloat(successRate) >= 99) {
      indicators.push(chalk.green('✓ Excellent success rate'));
    } else if (parseFloat(successRate) >= 95) {
      indicators.push(chalk.yellow('⚠ Good success rate'));
    } else {
      indicators.push(chalk.red('✗ Poor success rate'));
    }

    if (latency.p95 < 500) {
      indicators.push(chalk.green('✓ Fast response times'));
    } else if (latency.p95 < 1000) {
      indicators.push(chalk.yellow('⚠ Acceptable response times'));
    } else {
      indicators.push(chalk.red('✗ Slow response times'));
    }

    if (indicators.length > 0) {
      console.log(indicators.join('  '));
      console.log();
    }

    console.log(chalk.bold.cyan('═'.repeat(70)));
  }

  /**
   * Export results to JSON
   */
  static exportJSON(result: LoadTestResult, filepath: string): void {
    writeFileSync(filepath, JSON.stringify(result, null, 2));
  }

  /**
   * Display progress bar
   */
  static displayProgressBar(progress: number, width: number = 40): string {
    const filled = Math.round(width * progress);
    const empty = width - filled;
    const bar = chalk.green('█'.repeat(filled)) + chalk.gray('░'.repeat(empty));
    return `[${bar}] ${(progress * 100).toFixed(1)}%`;
  }
}
