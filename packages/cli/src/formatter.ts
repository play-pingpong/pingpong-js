import chalk from 'chalk';
import Table from 'cli-table3';
import boxen from 'boxen';
import prettyMs from 'pretty-ms';
import { HttpResponse, HistoryItem } from './types';

export class Formatter {
  static formatResponse(response: HttpResponse, showHeaders = false, showBody = true): string {
    const lines: string[] = [];
    
    // Status line with color
    const statusColor = response.status >= 200 && response.status < 300 
      ? chalk.green 
      : response.status >= 400 
      ? chalk.red 
      : chalk.yellow;
    
    lines.push(statusColor.bold(`${response.status} ${response.statusText}`));
    lines.push(chalk.gray(`⏱  ${prettyMs(response.time)} • 📦 ${this.formatBytes(response.size)}`));
    
    // Body (show first - most important)
    if (showBody) {
      lines.push('');
      lines.push(chalk.cyan.bold('Body:'));
      try {
        const parsed = JSON.parse(response.body);
        lines.push(this.formatJSON(parsed));
      } catch {
        lines.push(response.body);
      }
    }
    
    // Headers table (only if --show-headers flag is used)
    if (showHeaders && Object.keys(response.headers).length > 0) {
      lines.push('');
      lines.push(chalk.cyan.bold('Response Headers:'));
      const table = new Table({
        head: [chalk.white('Key'), chalk.white('Value')],
        colWidths: [30, 70],
        style: {
          head: [],
          border: ['gray']
        }
      });
      
      Object.entries(response.headers).forEach(([key, value]) => {
        const headerValue = Array.isArray(value) ? value.join(', ') : String(value);
        table.push([chalk.blue(key) as any, headerValue as any]);
      });
      
      lines.push(table.toString());
    }
    
    return lines.join('\n');
  }

  static formatJSON(obj: any, indent = 0): string {
    const spaces = '  '.repeat(indent);
    
    if (obj === null) return chalk.gray('null');
    if (typeof obj === 'boolean') return chalk.yellow(String(obj));
    if (typeof obj === 'number') return chalk.cyan(String(obj));
    if (typeof obj === 'string') return chalk.green(`"${obj}"`);
    
    if (Array.isArray(obj)) {
      if (obj.length === 0) return chalk.gray('[]');
      const items = obj.map(item => `${spaces}  ${this.formatJSON(item, indent + 1)}`).join(',\n');
      return `${chalk.gray('[')}
${items}
${spaces}${chalk.gray(']')}`;
    }
    
    if (typeof obj === 'object') {
      const entries = Object.entries(obj);
      if (entries.length === 0) return chalk.gray('{}');
      
      const items = entries.map(([key, value]) => 
        `${spaces}  ${chalk.magenta(`"${key}"`)}: ${this.formatJSON(value, indent + 1)}`
      ).join(',\n');
      
      return `${chalk.gray('{')}
${items}
${spaces}${chalk.gray('}')}`;
    }
    
    return String(obj);
  }

  static formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  }

  static formatHistoryTable(items: HistoryItem[]): string {
    if (items.length === 0) {
      return chalk.yellow('No history items found');
    }

    const table = new Table({
      head: [
        chalk.white('Time'),
        chalk.white('Method'),
        chalk.white('URL'),
        chalk.white('Status'),
        chalk.white('Duration')
      ],
      colWidths: [20, 10, 50, 10, 12],
      style: {
        head: [],
        border: ['gray']
      }
    });

    items.slice(0, 20).forEach(item => {
      const statusColor = item.response.status >= 200 && item.response.status < 300 
        ? chalk.green 
        : item.response.status >= 400 
        ? chalk.red 
        : chalk.yellow;
      
      const methodColor = item.request.method === 'GET' 
        ? chalk.blue 
        : item.request.method === 'POST' 
        ? chalk.green 
        : item.request.method === 'DELETE' 
        ? chalk.red 
        : chalk.cyan;

      table.push([
        new Date(item.timestamp).toLocaleString(),
        methodColor(item.request.method),
        item.request.url.substring(0, 47) + (item.request.url.length > 47 ? '...' : ''),
        statusColor(String(item.response.status)),
        prettyMs(item.response.time)
      ]);
    });

    return table.toString();
  }

  static success(message: string): void {
    console.log(chalk.green('✓ ') + message);
  }

  static error(message: string): void {
    console.log(chalk.red('✗ ') + message);
    // Scripts and CI only see the exit code
    process.exitCode = 1;
  }

  static info(message: string): void {
    console.log(chalk.blue('ℹ ') + message);
  }

  static warning(message: string): void {
    console.log(chalk.yellow('⚠ ') + message);
  }

  static banner(): void {
    const banner = boxen(
      chalk.cyan.bold('PingPong CLI') + '\n' +
      chalk.gray('Fast & Beautiful API Testing'),
      {
        padding: 1,
        margin: 1,
        borderStyle: 'round',
        borderColor: 'cyan'
      }
    );
    console.log(banner);
  }
}
