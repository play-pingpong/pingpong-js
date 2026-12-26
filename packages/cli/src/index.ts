#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import inquirer from 'inquirer';
import { HttpClient, proxyFetch } from '@pingpong-js/fetch/node';
import type { HttpRequest as FetchHttpRequest, RequestOptions } from '@pingpong-js/fetch';
import { VariableResolver, AssertionEngine, JSONPath, LoadTester } from '@pingpong-js/core';
import type { Collection, Environment, SavedRequest, LoadTestConfig } from '@pingpong-js/core';
import { Storage } from './storage';
import { Formatter } from './formatter';
import { HttpRequest, HttpMethod, HistoryItem } from './types';
import { collectionStorage } from './collectionStorage';
import { cookieStorage } from './cookieStorage';
import { MultipartBuilder } from './multipart';
import { LoadTestReporter } from './loadTestReporter';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Get package version
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const packageJson = JSON.parse(readFileSync(join(__dirname, '../package.json'), 'utf-8'));
const version = packageJson.version;

const client = new HttpClient();
const storage = new Storage();
const program = new Command();

// Runtime variables for request chaining
const runtimeVariables = new VariableResolver();

/**
 * Run collection as a load test
 */
async function runCollectionLoadTest(
  collection: Collection,
  requestName: string | undefined,
  options: any
): Promise<void> {
  try {
    // Filter requests
    const requests = requestName
      ? collection.requests.filter((r: SavedRequest) => r.name === requestName)
      : collection.requests;

    if (requests.length === 0) {
      Formatter.info('No requests to run');
      return;
    }

    // Load environment
    const resolver = new VariableResolver();
    if (options.env) {
      const env = collectionStorage.getEnvironment(options.env);
      if (env) {
        for (const [key, value] of Object.entries(env.variables)) {
          resolver.set(key, String(value));
        }
      }
    }

    // Build config
    const iterations = parseInt(options.requests);
    const concurrency = parseInt(options.concurrency);
    const duration = options.duration ? parseInt(options.duration) : undefined;

    const config: LoadTestConfig = {
      target: collection.baseURL,
      phases: duration
        ? [{ duration, arrivalRate: concurrency }]
        : [
            {
              duration: Math.ceil((iterations * requests.length) / concurrency),
              arrivalRate: concurrency,
            },
          ],
      timeout: storage.getConfig().defaultTimeout,
      maxVusers: concurrency,
    };

    console.log(chalk.bold.cyan('\n🏓 Starting Collection Load Test\n'));
    console.log(chalk.gray('Collection:'), chalk.white(collection.name));
    console.log(chalk.gray('Requests:'), chalk.white(requests.length));
    console.log(chalk.gray('Iterations:'), chalk.white(iterations));
    console.log(chalk.gray('Concurrency:'), chalk.white(concurrency));
    if (duration) {
      console.log(chalk.gray('Duration:'), chalk.white(`${duration}s`));
    }
    console.log();

    // Create load tester
    const loadTester = new LoadTester(config);

    // Setup live metrics
    const metricsInterval = setInterval(() => {
      const metrics = loadTester.getCurrentMetrics();
      LoadTestReporter.displayLiveMetrics(metrics);
    }, 100);

    // Run load test by iterating through collection requests
    let lastResponse: any = null;
    const result = await loadTester.run(async (req) => {
      // Execute each request in the collection sequentially
      for (const savedReq of requests) {
        let url = savedReq.url;
        if (collection.baseURL && !url.startsWith('http')) {
          url = collection.baseURL + url;
        }
        url = resolver.resolve(url);

        let headers: Record<string, string> | undefined;
        if (savedReq.headers) {
          headers = {};
          for (const [key, value] of Object.entries(savedReq.headers)) {
            headers[key] = Array.isArray(value) ? value.join(', ') : value;
          }
          headers = resolver.resolveObject(headers) as Record<string, string>;
        }

        const body = savedReq.body ? resolver.resolve(savedReq.body) : undefined;

        const request: FetchHttpRequest = {
          method: savedReq.method as any,
          url,
          headers,
          body,
        };

        const response = await client.send(request as any, {
          timeout: config.timeout,
        });

        lastResponse = response;

        // Extract variables for next request in sequence
        if (savedReq.extracts && savedReq.extracts.length > 0) {
          try {
            const responseData = response.json();
            for (const extraction of savedReq.extracts) {
              const extract = extraction as any;
              if (extract.type === 'json' && extract.path) {
                const value = JSONPath.extract(responseData, extract.path);
                resolver.set(extract.name, value);
              }
            }
          } catch (error) {
            // Silent extraction errors in load test
          }
        }
      }

      // Return last response
      return lastResponse || {
        status: 200,
        statusText: 'OK',
        headers: {},
        body: '',
        time: 0,
        size: 0,
      };
    }, {} as FetchHttpRequest);

    // Stop metrics
    clearInterval(metricsInterval);
    process.stdout.write('\n');

    // Display summary
    LoadTestReporter.displaySummary(result);

    // Export if requested
    if (options.output) {
      LoadTestReporter.exportJSON(result, options.output);
      Formatter.success(`Results exported to ${options.output}`);
    }

    if (result.metrics.requests.failed > 0) {
      process.exit(1);
    }
  } catch (error: any) {
    Formatter.error(error.message);
    process.exit(1);
  }
}

program
  .name('pingpong')
  .description('🏓 Fast & Beautiful CLI API Testing Tool')
  .version(version);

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
  .option('-e, --extract <extracts...>', 'Extract variables (varName=$.path format)')
  .option('-c, --concurrent <number>', 'Send N requests concurrently')
  .option('-p, --pick <path>', 'Display only a part of the response body (JSONPath, e.g. $.token)')
  .option('--no-redirect', 'Do not follow redirects')
  .option('--no-cookies', 'Disable automatic cookie handling')
  .option('--no-save', 'Do not save to history')
  .option('--no-body', 'Suppress response body output')
  .option('--show-headers', 'Display response headers')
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

      // Resolve variables in URL, headers, and body
      const resolvedUrl = runtimeVariables.resolve(url);
      const resolvedHeaders = runtimeVariables.resolveObject(headers) as Record<string, string>;
      const resolvedBody = body ? runtimeVariables.resolve(body) : undefined;

      // Add cookies from jar if enabled
      if (options.cookies !== false) {
        const cookieHeader = cookieStorage.getJar().getCookieHeader(resolvedUrl);
        if (cookieHeader) {
          resolvedHeaders['Cookie'] = cookieHeader;
        }
      }

      const request: HttpRequest = {
        method: method.toUpperCase() as HttpMethod,
        url: resolvedUrl,
        headers: resolvedHeaders,
        body: resolvedBody
      };

      const config = storage.getConfig();
      const requestOptions = {
        timeout: options.timeout ? parseInt(options.timeout) : config.defaultTimeout,
        followRedirects: options.redirect
      };
      const sender = options.proxy ? new HttpClient({ fetch: proxyFetch(options.proxy) }) : client;

      // --- Concurrent mode ---
      const concurrency = options.concurrent ? parseInt(options.concurrent) : 1;
      if (concurrency > 1) {
        const spinner = ora({
          text: `Sending ${chalk.cyan(concurrency)} concurrent ${chalk.cyan(request.method)} requests to ${chalk.gray(url)}`,
          color: 'cyan'
        }).start();

        const results = await Promise.allSettled(
          Array.from({ length: concurrency }, () => sender.send(request, requestOptions))
        );

        spinner.stop();

        let succeeded = 0;
        let failed = 0;
        let assertionsFailed = 0;
        const times: number[] = [];

        for (const result of results) {
          if (result.status === 'fulfilled') {
            succeeded++;
            times.push(result.value.time);
          } else {
            failed++;
          }
        }

        times.sort((a, b) => a - b);
        const minTime = times.length > 0 ? times[0] : 0;
        const maxTime = times.length > 0 ? times[times.length - 1] : 0;
        const avgTime = times.length > 0 ? Math.round(times.reduce((s, t) => s + t, 0) / times.length) : 0;
        const p95Time = times.length > 0 ? times[Math.floor(times.length * 0.95)] : 0;

        console.log(chalk.bold.cyan(`\n⚡ Concurrent Results (${concurrency} requests)\n`));
        console.log(`  ${chalk.green('✓')} Succeeded : ${chalk.green(succeeded)}`);
        if (failed > 0) {
          console.log(`  ${chalk.red('✗')} Failed    : ${chalk.red(failed)}`);
        }
        console.log(`  ${chalk.gray('⏱')}  Min / Avg / P95 / Max : ${minTime}ms / ${avgTime}ms / ${p95Time}ms / ${maxTime}ms`);

        if (options.assert && options.assert.length > 0) {
          console.log('\n' + chalk.bold('Assertions (per response):\n'));
          for (const result of results) {
            if (result.status !== 'fulfilled') continue;
            const assertions = AssertionEngine.runAssertions(result.value, options.assert);
            for (const assertion of assertions) {
              if (!assertion.passed) {
                assertionsFailed++;
                const icon = chalk.red('✗');
                console.log(`  ${icon} ${chalk.red('FAIL')} ${chalk.gray(assertion.condition)}: ${chalk.dim(assertion.message)}`);
              }
            }
          }
          const totalChecks = succeeded * options.assert.length;
          const totalPassed = totalChecks - assertionsFailed;
          console.log(`\n  ${chalk.gray('Assertions:')} ${chalk.green(totalPassed + '/' + totalChecks)} passed`);
        }

        console.log();

        if (failed > 0 || assertionsFailed > 0) {
          process.exit(1);
        }
        return;
      }

      // --- Single request mode ---
      const spinner = ora({
        text: `Sending ${chalk.cyan(request.method)} ${chalk.gray(url)}`,
        color: 'cyan'
      }).start();

      const response = await sender.send(request, requestOptions);

      // Store cookies from response if enabled
      if (options.cookies !== false && response.headers['set-cookie']) {
        const setCookieHeaders = Array.isArray(response.headers['set-cookie']) 
          ? response.headers['set-cookie']
          : [response.headers['set-cookie']];
        
        for (const setCookie of setCookieHeaders) {
          cookieStorage.getJar().setCookieFromHeader(setCookie, resolvedUrl);
        }
        cookieStorage.save();
      }

      spinner.stop();

      // Display response
      if (options.pick) {
        const statusColor = response.status >= 200 && response.status < 300
          ? chalk.green
          : response.status >= 400
          ? chalk.red
          : chalk.yellow;
        console.log('\n' + statusColor.bold(`${response.status} ${response.statusText}`));
        console.log(chalk.gray(`⏱  ${response.time}ms`));
        try {
          const responseData = response.json();
          const picked = JSONPath.extract(responseData, options.pick);
          console.log('\n' + chalk.cyan.bold(`${options.pick}:`) + '\n' + Formatter.formatJSON(typeof picked === 'object' ? picked : picked));
        } catch {
          console.log(`\n  ${chalk.red('✗')} Could not pick ${chalk.cyan(options.pick)} — response is not valid JSON or path not found`);
        }
      } else {
        console.log('\n' + Formatter.formatResponse(response, options.showHeaders, options.body !== false));
      }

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

      // Extract variables from response
      if (options.extract && options.extract.length > 0) {
        console.log('\n' + chalk.bold('Extracted Variables:\n'));
        
        try {
          const responseData = response.json();
          
          for (const extraction of options.extract) {
            const [varName, jsonPath] = extraction.split('=');
            if (!varName || !jsonPath) {
              console.log(`  ${chalk.red('✗')} Invalid format: ${extraction} (use: varName=$.path)`);
              continue;
            }
            
            try {
              const value = JSONPath.extract(responseData, jsonPath);
              runtimeVariables.set(varName.trim(), value);
              
              const displayValue = typeof value === 'string' ? value : JSON.stringify(value);
              const truncated = displayValue.length > 100 ? displayValue.substring(0, 100) + '...' : displayValue;
              console.log(`  ${chalk.green('✓')} ${chalk.cyan(varName.trim())} = ${chalk.gray(truncated)}`);
            } catch (error) {
              console.log(`  ${chalk.red('✗')} Failed to extract ${varName}: ${error instanceof Error ? error.message : String(error)}`);
            }
          }
        } catch (error) {
          console.log(`  ${chalk.red('✗')} Failed to parse response as JSON: ${error instanceof Error ? error.message : String(error)}`);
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

      console.log('\n' + Formatter.formatResponse(response, false));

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
      id: Math.random().toString(36).substring(2, 11),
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
  .option('-e, --extract <extracts...>', 'Extract variables (varName=$.path format)')
  .option('-a, --assert <assertions...>', 'Response assertions')
  .action((collectionName: string, requestName: string, options: any) => {
    const headers: Record<string, string> = {};
    if (options.header) {
      options.header.forEach((h: string) => {
        const [key, ...valueParts] = h.split(':');
        headers[key.trim()] = valueParts.join(':').trim();
      });
    }

    const request: SavedRequest = {
      id: Math.random().toString(36).substring(2, 11),
      name: requestName,
      method: options.method.toUpperCase(),
      url: options.url,
      headers: Object.keys(headers).length > 0 ? headers : undefined,
      body: options.data,
      extracts: options.extract,
      assertions: options.assert
    };

    collectionStorage.addRequestToCollection(collectionName, request);
    Formatter.success(`Added '${requestName}' to collection '${collectionName}'`);
  });

program
  .command('collection:run <collection> [request]')
  .description('Run requests from a collection or JSON file')
  .option('-e, --env <environment>', 'Use environment variables')
  .option('-f, --file', 'Load collection from JSON file')
  .option('--load', 'Run as load test')
  .option('-n, --requests <number>', 'Number of iterations (load test)', '10')
  .option('-c, --concurrency <number>', 'Concurrent requests (load test)', '5')
  .option('-d, --duration <seconds>', 'Test duration in seconds (load test)')
  .option('-o, --output <file>', 'Export load test results to JSON')
  .option('--show-headers', 'Display response headers')
  .action(async (collectionName: string, requestName: string | undefined, options: any) => {
    let collection: Collection;

    // Load from file if --file flag is used
    if (options.file) {
      try {
        const fs = require('fs');
        const fileContent = fs.readFileSync(collectionName, 'utf-8');
        collection = JSON.parse(fileContent);
        console.log(chalk.gray(`Loaded collection from ${collectionName}`));
      } catch (error: any) {
        Formatter.error(`Failed to load collection from file: ${error.message}`);
        return;
      }
    } else {
      // Load from storage
      const storedCollection = collectionStorage.getCollection(collectionName);
      if (!storedCollection) {
        Formatter.error(`Collection '${collectionName}' not found`);
        return;
      }
      collection = storedCollection;
    }

    // Handle load test mode
    if (options.load) {
      return await runCollectionLoadTest(collection, requestName, options);
    }

    // Get environment and combine with runtime variables
    const resolver = new VariableResolver();
    
    // Load environment variables if specified
    if (options.env) {
      const env = collectionStorage.getEnvironment(options.env);
      if (!env) {
        Formatter.error(`Environment '${options.env}' not found`);
        return;
      }
      for (const [key, value] of Object.entries(env.variables)) {
        resolver.set(key, String(value));
      }
    }
    
    // Add runtime variables from previous extractions
    for (const [key, value] of Object.entries(runtimeVariables['variables'])) {
      resolver.set(key, String(value));
    }

    // Filter requests
    const requests = requestName
      ? collection.requests.filter((r: SavedRequest) => r.name === requestName)
      : collection.requests;

    if (requests.length === 0) {
      Formatter.info('No requests to run');
      return;
    }

    // Run requests with chaining
    for (const savedReq of requests) {
      const spinner = ora(`Running ${chalk.cyan(savedReq.name)}`).start();

      try {
        let url = savedReq.url;
        if (collection.baseURL && !url.startsWith('http')) {
          url = collection.baseURL + url;
        }

        // Resolve variables in URL
        url = resolver.resolve(url);

        // Convert and resolve headers
        let headers: Record<string, string> | undefined;
        if (savedReq.headers) {
          headers = {};
          for (const [key, value] of Object.entries(savedReq.headers)) {
            headers[key] = Array.isArray(value) ? value.join(', ') : value;
          }
          headers = resolver.resolveObject(headers) as Record<string, string>;
        }

        // Resolve body
        const body = savedReq.body ? resolver.resolve(savedReq.body) : undefined;

        const request: HttpRequest = {
          method: savedReq.method,
          url,
          headers,
          body
        };

        const response = await client.send(request, { timeout: storage.getConfig().defaultTimeout });
        spinner.stop();
        
        console.log(`\n${chalk.bold(savedReq.name)}`);
        console.log(Formatter.formatResponse(response, options.showHeaders));

        // Run assertions if defined
        if (savedReq.assertions && savedReq.assertions.length > 0) {
          console.log('\n' + chalk.bold('Assertions:\n'));
          
          // Resolve variables in assertions
          const resolvedAssertions = (savedReq.assertions || []).map((assertion: any) => {
            if (typeof assertion === 'string') {
              return resolver.resolve(assertion);
            }
            return assertion;
          });
          
          const assertions = AssertionEngine.runAssertions(response, resolvedAssertions);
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
            Formatter.error(`Assertions failed for '${savedReq.name}', stopping collection run`);
            process.exit(1);
          }
        }

        // Extract variables for next requests
        if (savedReq.extracts && savedReq.extracts.length > 0) {
          console.log('\n' + chalk.bold('Extracted Variables:\n'));
          
          try {
            const responseData = response.json();
            
            for (const extraction of savedReq.extracts) {
              const extract = extraction as any;
              if (!extract.name || !extract.path) {
                console.log(`  ${chalk.red('✗')} Invalid extract format`);
                continue;
              }
              
              try {
                let value: any;
                if (extract.type === 'json') {
                  value = JSONPath.extract(responseData, extract.path);
                } else if (extract.type === 'header') {
                  // Skip header extraction in CLI for now
                  continue;
                } else if (extract.type === 'regex') {
                  const regex = new RegExp(extract.path);
                  const match = response.body.match(regex);
                  value = match ? match[1] || match[0] : undefined;
                }
                
                if (value !== undefined) {
                resolver.set(extract.name, value);
                runtimeVariables.set(extract.name, value);
                
                const displayValue = typeof value === 'string' ? value : JSON.stringify(value);
                const truncated = displayValue.length > 100 ? displayValue.substring(0, 100) + '...' : displayValue;
                console.log(`  ${chalk.green('✓')} ${chalk.cyan(extract.name)} = ${chalk.gray(truncated)}`);
                }
              } catch (error) {
                console.log(`  ${chalk.red('✗')} Failed to extract ${extract.name}: ${error instanceof Error ? error.message : String(error)}`);
              }
            }
          } catch (error) {
            console.log(`  ${chalk.red('✗')} Failed to parse response as JSON`);
          }
        }
      } catch (error: any) {
        spinner.stop();
        Formatter.error(`${savedReq.name}: ${error.message}`);
        return;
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

// Cookie commands
program
  .command('cookies')
  .description('List all stored cookies')
  .action(() => {
    const cookies = cookieStorage.getAll();
    const domains = Object.keys(cookies);

    if (domains.length === 0) {
      Formatter.info('No cookies stored');
      return;
    }

    console.log(chalk.bold('\n🍪 Stored Cookies:\n'));
    for (const domain of domains) {
      console.log(chalk.cyan(`  ${domain}:`));
      for (const cookie of cookies[domain]) {
        const expires = cookie.expires ? ` (expires: ${new Date(cookie.expires).toLocaleDateString()})` : '';
        const flags = [];
        if (cookie.httpOnly) flags.push('httpOnly');
        if (cookie.secure) flags.push('secure');
        if (cookie.sameSite) flags.push(`sameSite=${cookie.sameSite}`);
        const flagStr = flags.length > 0 ? chalk.dim(` [${flags.join(', ')}]`) : '';
        console.log(`    ${chalk.gray('-')} ${cookie.name}=${cookie.value}${expires}${flagStr}`);
      }
    }
  });

program
  .command('cookies:clear [domain]')
  .description('Clear cookies for a domain or all cookies')
  .option('-a, --all', 'Clear all cookies')
  .action(async (domain: string | undefined, options: any) => {
    if (options.all || !domain) {
      const answer = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'confirm',
          message: 'Clear all cookies?',
          default: false
        }
      ]);

      if (answer.confirm) {
        cookieStorage.clearAll();
        Formatter.success('Cleared all cookies');
      }
    } else {
      cookieStorage.clearDomain(domain);
      Formatter.success(`Cleared cookies for ${domain}`);
    }
  });

program
  .command('cookies:export <file>')
  .description('Export cookies to JSON file')
  .action((file: string) => {
    try {
      const json = cookieStorage.export();
      require('fs').writeFileSync(file, json);
      Formatter.success(`Exported cookies to ${file}`);
    } catch (error: any) {
      Formatter.error(error.message);
    }
  });

program
  .command('cookies:import <file>')
  .description('Import cookies from JSON file')
  .action((file: string) => {
    try {
      const json = require('fs').readFileSync(file, 'utf-8');
      cookieStorage.import(json);
      Formatter.success(`Imported cookies from ${file}`);
    } catch (error: any) {
      Formatter.error(error.message);
    }
  });

// Load test command
program
  .command('load <url>')
  .description('Run load test on URL or collection')
  .option('-m, --method <method>', 'HTTP method', 'GET')
  .option('-H, --header <headers...>', 'Headers')
  .option('-d, --data <body>', 'Request body')
  .option('-n, --requests <number>', 'Total number of requests', '100')
  .option('-c, --concurrency <number>', 'Concurrent requests', '10')
  .option('-t, --duration <seconds>', 'Test duration in seconds')
  .option('-r, --ramp-up <seconds>', 'Ramp-up time in seconds', '0')
  .option('--rate <rps>', 'Requests per second')
  .option('--timeout <ms>', 'Request timeout', '30000')
  .option('-o, --output <file>', 'Export results to JSON file')
  .option('-q, --quiet', 'Minimal output')
  .action(async (url: string, options: any) => {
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

      // Build request
      const request: FetchHttpRequest = {
        method: options.method.toUpperCase() as any,
        url,
        headers: Object.keys(headers).length > 0 ? headers : undefined,
        body: options.data,
      };

      // Build load test config
      const totalRequests = parseInt(options.requests);
      const concurrency = parseInt(options.concurrency);
      const duration = options.duration ? parseInt(options.duration) : undefined;
      const rampUp = parseInt(options.rampUp);
      const rate = options.rate ? parseFloat(options.rate) : undefined;

      const config: LoadTestConfig = {
        target: url,
        phases: [],
        timeout: parseInt(options.timeout),
        maxVusers: concurrency,
      };

      // Configure phases
      if (duration) {
        // Duration-based test
        config.phases.push({
          duration,
          arrivalRate: rate || concurrency,
          rampTo: rampUp > 0 ? (rate || concurrency) : undefined,
        });
      } else {
        // Request count-based test
        const requestsPerSecond = rate || concurrency;
        const testDuration = Math.ceil(totalRequests / requestsPerSecond);
        config.phases.push({
          duration: testDuration,
          arrivalRate: requestsPerSecond,
          rampTo: rampUp > 0 ? requestsPerSecond : undefined,
        });
      }

      if (!options.quiet) {
        console.log(chalk.bold.cyan('\n🏓 Starting Load Test\n'));
        console.log(chalk.gray('Target:'), chalk.white(url));
        console.log(chalk.gray('Method:'), chalk.white(options.method.toUpperCase()));
        console.log(chalk.gray('Phases:'), chalk.white(config.phases.length));
        if (duration) {
          console.log(chalk.gray('Duration:'), chalk.white(`${duration}s`));
        } else {
          console.log(chalk.gray('Requests:'), chalk.white(totalRequests));
        }
        console.log(chalk.gray('Concurrency:'), chalk.white(concurrency));
        if (rate) {
          console.log(chalk.gray('Rate:'), chalk.white(`${rate} req/s`));
        }
        console.log();
      }

      // Create load tester
      const loadTester = new LoadTester(config);

      // Setup live metrics display
      let metricsInterval: NodeJS.Timeout | undefined;
      if (!options.quiet) {
        metricsInterval = setInterval(() => {
          const metrics = loadTester.getCurrentMetrics();
          LoadTestReporter.displayLiveMetrics(metrics);
        }, 100);
      }

      // Run load test
      const result = await loadTester.run(
        async (req) => {
          return await client.send(req as any, {
            timeout: req.timeout,
          });
        },
        request
      );

      // Stop live metrics
      if (metricsInterval) {
        clearInterval(metricsInterval);
        process.stdout.write('\n');
      }

      // Display summary
      if (!options.quiet) {
        LoadTestReporter.displaySummary(result);
      }

      // Export results
      if (options.output) {
        LoadTestReporter.exportJSON(result, options.output);
        Formatter.success(`Results exported to ${options.output}`);
      }

      // Exit with error code if there were failures
      if (result.metrics.requests.failed > 0) {
        process.exit(1);
      }
    } catch (error: any) {
      Formatter.error(error.message);
      process.exit(1);
    }
  });

// Show banner on help
program.on('--help', () => {
  console.log('');
  console.log('Examples:');
  console.log('  $ pingpong send GET https://api.lemock.dev/users');
  console.log('  $ pingpong send POST https://api.lemock.dev/users -H "Content-Type: application/json" -d \'{"name":"John"}\'');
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
