#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { analyzeRepository, compareRepositories } from '../src/analyzer.js';
import { formatTable, formatJson, formatMarkdown } from '../src/formatters.js';

const program = new Command();

program
  .name('onboarding-complexity')
  .description('Estimate developer onboarding time from repository structure')
  .version('1.0.0');

program
  .command('analyze [path]')
  .description('Estimate onboarding time for a repository')
  .option('--format <format>', 'Output format (table, json, markdown)', 'table')
  .option('--experience <level>', 'Developer experience level (junior, mid, senior)', 'mid')
  .action(async (path = '.', options) => {
    try {
      const spinner = ora('Analyzing repository structure...').start();

      const result = await analyzeRepository(path, {
        experience: options.experience,
      });

      spinner.succeed('Analysis complete');
      console.log();

      let output;
      if (options.format === 'json') {
        output = formatJson(result);
        console.log(output);
      } else if (options.format === 'markdown') {
        output = formatMarkdown(result);
        console.log(output);
      } else {
        output = formatTable(result);
        console.log(output);
      }
    } catch (error) {
      console.error(chalk.red('Error:'), error.message);
      process.exit(1);
    }
  });

program
  .command('compare <path1> <path2>')
  .description('Compare onboarding complexity of two repositories')
  .option('--format <format>', 'Output format (table, json, markdown)', 'table')
  .option('--experience <level>', 'Developer experience level (junior, mid, senior)', 'mid')
  .action(async (path1, path2, options) => {
    try {
      const spinner = ora('Analyzing repositories...').start();

      const result = await compareRepositories(path1, path2, {
        experience: options.experience,
      });

      spinner.succeed('Comparison complete');
      console.log();

      let output;
      if (options.format === 'json') {
        output = formatJson(result);
        console.log(output);
      } else if (options.format === 'markdown') {
        output = formatMarkdown(result, true);
        console.log(output);
      } else {
        output = formatTable(result, true);
        console.log(output);
      }
    } catch (error) {
      console.error(chalk.red('Error:'), error.message);
      process.exit(1);
    }
  });

program.parse(process.argv);

if (process.argv.length < 3) {
  program.outputHelp();
}
