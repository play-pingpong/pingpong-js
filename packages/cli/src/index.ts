#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import inquirer from 'inquirer';
import { HttpClient } from './httpClient';
import { Storage } from './storage';
import { Formatter } from './formatter';
import { HttpRequest, HistoryItem } from './types';
import { collectionStorage } from './collectionStorage';
import { VariableResolver, AssertionEngine, CookieJar } from '@0xdps/pingpong-core';
import type { Collection, Environment, SavedRequest } from '@0xdps/pingpong-core';
import { MultipartBuilder } from './multipart';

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
  .option('-f, --file <files...>', 'Upload files (name=@path format)')
  .option('-t, --timeout <ms>', 'Timeout in milliseconds')
  .option('-x, --proxy <url>', 'Proxy URL (http://host:port)')
  .option('-a, --assert <assertions...>', 'Response assertions')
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

      let body: string | undefined;
      
      // Handle file uploads
      if (options.file && options.file.length > 0) {
        const builder = new MultipartBuilder();
        
        for (const fileSpec of options.file) {
          const [fieldName, filePath] = fileSpec.split('=');
          if (!filePath || !filePath.startsWith('@')) {
            Formatter.error(`Invalid file format: ${fileSpec}. Use: fieldName=@filepath`);
            process.exit(1);
          }
          builder.addFile(fieldName, filePath.substring(1));
        }
        
        headers['Content-Type'] = builder.getContentType();
        body = builder.getBody().toString('base64'); // Store as base64 for now
      }
      // Parse body
      else if (options.data) {
        body = options.data;
        if (body && body.startsWith('@')) {
          const fs = require('fs');
          body = fs.readFileSync(body.substring(1), 'utf-8');
        }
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
        followRedirects: options.redirect,
        proxy: options.proxy
      });

      spinner.stop();

      // Display response
      console.log('\n' + Formatter.formatResponse(response));

      // Run assertions
      if (options.assert && options.assert.length > 0) {
        console.log('\n' + chalk.bold('Assertions:\n'));
        const assertions = AssertionEngine.runAssertions(response, options.assert);
        let allPassed = true;

        for (const assertion of assertions) {
          const icon = assertion.passed ? chalk.green('✓') : chalk.red('✗');
          const status = assertion.passed ? chalk.green('PASS') : chalk.red('FAIL');
          console.log(`  ${icon} ${status} ${chalk.gray(assertion.condition)}`);
          if (!assertion.passed) {
            console.log(`     ${chalk.dim(assertion.message)}`);
            allPassed = false;
          }
        }

        if (!allPassed) {
          process.exit(1);
        }
      }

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

// Collection commands
program
  .command('collection')
  .alias('col')
  .description('Manage request collections')
  .action(() => {
    const collections = collectionStorage.listCollections();
    if (collections.length === 0) {
      Formatter.info('No collections found');
      return;
    }
    console.log(chalk.bold('\n📁 Collections:\n'));
    collections.forEach(name => {
      const col = collectionStorage.getCollection(name);
      console.log(`  ${chalk.cyan(name)} ${chalk.gray(`(${col?.requests.length || 0} requests)`)}`);
    });
  });

program
  .command('collection:create <name>')
  .description('Create a new collection')
  .option('-u, --base-url <url>', 'Base URL for collection')
  .action((name: string, options: any) => {
    const collection: Collection = {
      name,
      requests: [],
      baseURL: options.baseUrl
    };
    collectionStorage.saveCollection(collection);
    Formatter.success(`Created collection '${name}'`);
  });

program
  .command('collection:add <collection> <name>')
  .description('Add current/last request to collection')
  .requiredOption('-m, --method <method>', 'HTTP method')
  .requiredOption('-u, --url <url>', 'Request URL')
  .option('-H, --header <headers...>', 'Headers')
  .option('-d, --data <body>', 'Request body')
  .action((collectionName: string, requestName: string, options: any) => {
    const headers: Record<string, string> = {};
    if (options.header) {
      options.header.forEach((h: string) => {
        const [key, ...valueParts] = h.split(':');
        headers[key.trim()] = valueParts.join(':').trim();
      });
    }

    const request: SavedRequest = {
      name: requestName,
      method: options.method.toUpperCase(),
      url: options.url,
      headers: Object.keys(headers).length > 0 ? headers : undefined,
      body: options.data
    };

    collectionStorage.addRequestToCollection(collectionName, request);
    Formatter.success(`Added '${requestName}' to collection '${collectionName}'`);
  });

program
  .command('collection:run <collection> [request]')
  .description('Run requests from a collection')
  .option('-e, --env <environment>', 'Use environment variables')
  .action(async (collectionName: string, requestName: string | undefined, options: any) => {
    const collection = collectionStorage.getCollection(collectionName);
    if (!collection) {
      Formatter.error(`Collection '${collectionName}' not found`);
      return;
    }

    // Get environment
    let resolver: VariableResolver | undefined;
    if (options.env) {
      const env = collectionStorage.getEnvironment(options.env);
      if (!env) {
        Formatter.error(`Environment '${options.env}' not found`);
        return;
      }
      resolver = new VariableResolver(env.variables);
    }

    // Filter requests
    const requests = requestName
      ? collection.requests.filter((r: SavedRequest) => r.name === requestName)
      : collection.requests;

    if (requests.length === 0) {
      Formatter.info('No requests to run');
      return;
    }

    // Run requests
    for (const savedReq of requests) {
      const spinner = ora(`Running ${chalk.cyan(savedReq.name)}`).start();

      try {
        let url = savedReq.url;
        if (collection.baseURL && !url.startsWith('http')) {
          url = collection.baseURL + url;
        }

        // Resolve variables
        if (resolver) {
          url = resolver.resolve(url);
        }

        // Convert headers to simple Record<string, string>
        let headers: Record<string, string> | undefined;
        if (savedReq.headers) {
          headers = {};
          for (const [key, value] of Object.entries(savedReq.headers)) {
            headers[key] = Array.isArray(value) ? value.join(', ') : value;
          }
          if (resolver) {
            headers = resolver.resolveObject(headers);
          }
        }

        const request: HttpRequest = {
          method: savedReq.method,
          url,
          headers,
          body: resolver && savedReq.body ? resolver.resolve(savedReq.body) : savedReq.body
        };

        const response = await client.send(request, { timeout: storage.getConfig().defaultTimeout });
        spinner.stop();
        console.log(`\n${chalk.bold(savedReq.name)}`);
        console.log(Formatter.formatResponse(response));
      } catch (error: any) {
        spinner.stop();
        Formatter.error(`${savedReq.name}: ${error.message}`);
      }
    }
  });

program
  .command('collection:export <name> <file>')
  .description('Export collection to JSON file')
  .action((name: string, file: string) => {
    try {
      const json = collectionStorage.exportCollection(name);
      require('fs').writeFileSync(file, json);
      Formatter.success(`Exported collection '${name}' to ${file}`);
    } catch (error: any) {
      Formatter.error(error.message);
    }
  });

program
  .command('collection:import <file>')
  .description('Import collection from JSON file')
  .action((file: string) => {
    try {
      const json = require('fs').readFileSync(file, 'utf-8');
      collectionStorage.importCollection(json);
      Formatter.success(`Imported collection from ${file}`);
    } catch (error: any) {
      Formatter.error(error.message);
    }
  });

program
  .command('collection:delete <name>')
  .description('Delete a collection')
  .action(async (name: string) => {
    const answer = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: `Delete collection '${name}'?`,
        default: false
      }
    ]);

    if (answer.confirm) {
      collectionStorage.deleteCollection(name);
      Formatter.success(`Deleted collection '${name}'`);
    }
  });

// Environment commands
program
  .command('env')
  .description('List all environments')
  .action(() => {
    const environments = collectionStorage.listEnvironments();
    const active = collectionStorage.getActiveEnvironment();
    
    if (environments.length === 0) {
      Formatter.info('No environments found');
      return;
    }

    console.log(chalk.bold('\n🌍 Environments:\n'));
    environments.forEach(name => {
      const isActive = name === active;
      const prefix = isActive ? chalk.green('✓') : ' ';
      console.log(`  ${prefix} ${chalk.cyan(name)} ${isActive ? chalk.gray('(active)') : ''}`);
    });
  });

program
  .command('env:create <name>')
  .description('Create a new environment')
  .action((name: string) => {
    const environment: Environment = {
      name,
      variables: {}
    };
    collectionStorage.saveEnvironment(environment);
    Formatter.success(`Created environment '${name}'`);
  });

program
  .command('env:set <name> <key> <value>')
  .description('Set environment variable')
  .action((name: string, key: string, value: string) => {
    const env = collectionStorage.getEnvironment(name);
    if (!env) {
      Formatter.error(`Environment '${name}' not found`);
      return;
    }

    env.variables[key] = value;
    collectionStorage.saveEnvironment(env);
    Formatter.success(`Set ${key}=${value} in '${name}'`);
  });

program
  .command('env:get <name> [key]')
  .description('Get environment variables')
  .action((name: string, key: string | undefined) => {
    const env = collectionStorage.getEnvironment(name);
    if (!env) {
      Formatter.error(`Environment '${name}' not found`);
      return;
    }

    if (key) {
      const value = env.variables[key];
      if (value) {
        console.log(value);
      } else {
        Formatter.error(`Variable '${key}' not found in environment '${name}'`);
      }
    } else {
      console.log(chalk.bold(`\n${name} variables:\n`));
      Object.entries(env.variables).forEach(([k, v]) => {
        console.log(`  ${chalk.cyan(k)} = ${chalk.gray(v)}`);
      });
    }
  });

program
  .command('env:use <name>')
  .description('Set active environment')
  .action((name: string) => {
    try {
      collectionStorage.setActiveEnvironment(name);
      Formatter.success(`Activated environment '${name}'`);
    } catch (error: any) {
      Formatter.error(error.message);
    }
  });

program
  .command('env:delete <name>')
  .description('Delete an environment')
  .action(async (name: string) => {
    const answer = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: `Delete environment '${name}'?`,
        default: false
      }
    ]);

    if (answer.confirm) {
      collectionStorage.deleteEnvironment(name);
      Formatter.success(`Deleted environment '${name}'`);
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
