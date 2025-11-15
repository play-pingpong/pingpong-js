#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import inquirer from 'inquirer';
import { HttpClient } from './httpClient';
import { Storage } from './storage';
import { Formatter } from './formatter';
import { HttpRequest, HistoryItem } from './types';

const client = new HttpClient();
const storage = new Storage();
const program = new Command();

program
  .name('pingpong')
  .description('🏓 Fast & Beautiful CLI API Testing Tool')
  .version('1.0.0');

// Send command
program
  .command('send <method> <url>')
  .description('Send HTTP request')
  .option('-H, --header <headers...>', 'Headers (Key:Value format)')
  .option('-d, --data <body>', 'Request body (JSON string or @file)')
  .option('-t, --timeout <ms>', 'Timeout in milliseconds')
  .option('--no-redirect', 'Do not follow redirects')
  .option('--no-save', 'Do not save to history')
  .action(async (method: string, url: string, options: any) => {
    try {
      // Parse headers
      const headers: Record<string, string> = {};
      if (options.header) {
        options.header.forEach((h: string) => {
          const colonIndex = h.indexOf(':');
          if (colonIndex > 0) {
            const key = h.substring(0, colonIndex).trim();
            const value = h.substring(colonIndex + 1).trim();
            headers[key] = value;
          }
        });
      }

      // Parse body
      let body = options.data;
      if (body && body.startsWith('@')) {
        const fs = require('fs');
        body = fs.readFileSync(body.substring(1), 'utf-8');
      }

      const request: HttpRequest = {
        method: method.toUpperCase(),
        url,
        headers,
        body
      };

      // Show spinner
      const spinner = ora({
        text: `Sending ${chalk.cyan(request.method)} ${chalk.gray(url)}`,
        color: 'cyan'
      }).start();

      const config = storage.getConfig();
      const response = await client.send(request, {
        timeout: options.timeout ? parseInt(options.timeout) : config.defaultTimeout,
        followRedirects: options.redirect
      });

      spinner.stop();

      // Save to history
      if (options.save !== false && config.autoSaveHistory) {
        const historyItem: HistoryItem = {
          id: Date.now().toString(),
          timestamp: new Date().toISOString(),
          request,
          response
        };
        storage.addHistory(historyItem);
      }

      // Display response
      console.log('\n' + Formatter.formatResponse(response));

    } catch (error: any) {
      Formatter.error(`Request failed: ${error.message}`);
      process.exit(1);
    }
  });

// Interactive mode
program
  .command('request')
  .alias('i')
  .description('Interactive request builder')
  .action(async () => {
    try {
      const answers = await inquirer.prompt([
        {
          type: 'list',
          name: 'method',
          message: 'Select HTTP method:',
          choices: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
          default: 'GET'
        },
        {
          type: 'input',
          name: 'url',
          message: 'Enter URL:',
          validate: (input: string) => input.length > 0 || 'URL is required'
        },
        {
          type: 'confirm',
          name: 'addHeaders',
          message: 'Add headers?',
          default: false
        }
      ]);

      let headers: Record<string, string> = {};
      if (answers.addHeaders) {
        const headerAnswers = await inquirer.prompt([
          {
            type: 'editor',
            name: 'headers',
            message: 'Enter headers (Key: Value, one per line):'
          }
        ]);

        headerAnswers.headers.split('\n').forEach((line: string) => {
          const colonIndex = line.indexOf(':');
          if (colonIndex > 0) {
            const key = line.substring(0, colonIndex).trim();
            const value = line.substring(colonIndex + 1).trim();
            headers[key] = value;
          }
        });
      }

      let body: string | undefined;
      if (['POST', 'PUT', 'PATCH'].includes(answers.method)) {
        const bodyAnswer = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'addBody',
            message: 'Add request body?',
            default: false
          }
        ]);

        if (bodyAnswer.addBody) {
          const bodyData = await inquirer.prompt([
            {
              type: 'editor',
              name: 'body',
              message: 'Enter request body (JSON):'
            }
          ]);
          body = bodyData.body;
        }
      }

      const request: HttpRequest = {
        method: answers.method,
        url: answers.url,
        headers,
        body
      };

      const spinner = ora('Sending request...').start();
      const response = await client.send(request);
      spinner.stop();

      // Save to history
      const config = storage.getConfig();
      if (config.autoSaveHistory) {
        storage.addHistory({
          id: Date.now().toString(),
          timestamp: new Date().toISOString(),
          request,
          response
        });
      }

      console.log('\n' + Formatter.formatResponse(response));

    } catch (error: any) {
      Formatter.error(`Request failed: ${error.message}`);
      process.exit(1);
    }
  });

// History commands
program
  .command('history')
  .alias('h')
  .description('View request history')
  .option('-c, --clear', 'Clear history')
  .option('-e, --export <file>', 'Export history to file')
  .option('-i, --import <file>', 'Import history from file')
  .action(async (options: any) => {
    try {
      if (options.clear) {
        const answer = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'confirm',
            message: 'Are you sure you want to clear all history?',
            default: false
          }
        ]);

        if (answer.confirm) {
          storage.clearHistory();
          Formatter.success('History cleared');
        }
        return;
      }

      if (options.export) {
        storage.exportHistory(options.export);
        Formatter.success(`History exported to ${options.export}`);
        return;
      }

      if (options.import) {
        storage.importHistory(options.import);
        Formatter.success(`History imported from ${options.import}`);
        return;
      }

      // Show history
      const items = storage.getHistory();
      console.log(chalk.cyan.bold('\n📜 Request History\n'));
      console.log(Formatter.formatHistoryTable(items));
      console.log(chalk.gray(`\nShowing ${Math.min(items.length, 20)} of ${items.length} total requests\n`));

    } catch (error: any) {
      Formatter.error(`History operation failed: ${error.message}`);
      process.exit(1);
    }
  });

// Config commands
program
  .command('config')
  .description('View or update configuration')
  .option('-s, --set <key=value>', 'Set configuration value')
  .option('-g, --get <key>', 'Get configuration value')
  .action(async (options: any) => {
    try {
      if (options.set) {
        const [key, value] = options.set.split('=');
        const parsedValue = value === 'true' ? true : value === 'false' ? false : isNaN(value) ? value : Number(value);
        storage.setConfig(key, parsedValue);
        Formatter.success(`Set ${key} = ${parsedValue}`);
        return;
      }

      if (options.get) {
        const config = storage.getConfig();
        const value = (config as any)[options.get];
        console.log(chalk.cyan(options.get) + ': ' + chalk.white(value));
        return;
      }

      // Show all config
      const config = storage.getConfig();
      console.log(chalk.cyan.bold('\n⚙️  Configuration\n'));
      Object.entries(config).forEach(([key, value]) => {
        console.log(chalk.gray('  •') + ' ' + chalk.cyan(key) + ': ' + chalk.white(value));
      });
      console.log();

    } catch (error: any) {
      Formatter.error(`Config operation failed: ${error.message}`);
      process.exit(1);
    }
  });

// Show banner on help
program.on('--help', () => {
  console.log('');
  console.log('Examples:');
  console.log('  $ pingpong send GET https://api.github.com/users/octocat');
  console.log('  $ pingpong send POST https://api.example.com/users -H "Content-Type: application/json" -d \'{"name":"John"}\'');
  console.log('  $ pingpong request  # Interactive mode');
  console.log('  $ pingpong history');
  console.log('  $ pingpong config --set defaultTimeout=5000');
  console.log('');
});

// Show banner if no command
if (process.argv.length === 2) {
  Formatter.banner();
  program.help();
}

program.parse();
