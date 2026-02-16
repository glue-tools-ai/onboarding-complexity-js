import assert from 'assert';
import { describe, it, before } from 'node:test';
import { analyzeRepository, compareRepositories } from '../src/analyzer.js';
import { formatTable, formatJson, formatMarkdown } from '../src/formatters.js';

describe('Analyzer', () => {
  it('should analyze current directory', async () => {
    const result = await analyzeRepository('.');

    assert.ok(result.repo);
    assert.ok(result.scores);
    assert.ok(typeof result.overall === 'number');
    assert.ok(typeof result.weeks === 'number');
    assert.ok(result.weeks > 0);
  });

  it('should respect experience level multiplier', async () => {
    const midResult = await analyzeRepository('.', { experience: 'mid' });
    const juniorResult = await analyzeRepository('.', { experience: 'junior' });
    const seniorResult = await analyzeRepository('.', { experience: 'senior' });

    assert.ok(juniorResult.weeks > midResult.weeks);
    assert.ok(seniorResult.weeks < midResult.weeks);
  });

  it('should return scores for all dimensions', async () => {
    const result = await analyzeRepository('.');

    assert.ok('languageDiversity' in result.scores);
    assert.ok('architectureComplexity' in result.scores);
    assert.ok('documentationGap' in result.scores);
    assert.ok('dependencyComplexity' in result.scores);
    assert.ok('knowledgeConcentration' in result.scores);
    assert.ok('codebaseSize' in result.scores);

    for (const [key, value] of Object.entries(result.scores)) {
      assert.ok(value >= 0 && value <= 10, `Score ${key} should be 0-10, got ${value}`);
    }
  });

  it('should have overall score between 0-10', async () => {
    const result = await analyzeRepository('.');
    assert.ok(result.overall >= 0 && result.overall <= 10);
  });

  it('should compare two repositories', async () => {
    const comparison = await compareRepositories('.', '.', { experience: 'mid' });

    assert.ok(comparison.repo1);
    assert.ok(comparison.repo2);
    assert.ok(comparison.comparison.weeksDifference >= 0);
    assert.ok(comparison.comparison.percentDifference);
  });
});

describe('Formatters', () => {
  let result;

  before(async () => {
    result = await analyzeRepository('.');
  });

  it('should format as table', async () => {
    const output = formatTable(result);
    assert.ok(typeof output === 'string');
    assert.ok(output.includes('Onboarding Complexity Report'));
    assert.ok(output.includes('weeks'));
  });

  it('should format as JSON', async () => {
    const output = formatJson(result);
    assert.ok(typeof output === 'string');
    const parsed = JSON.parse(output);
    assert.ok(parsed.repo);
    assert.ok(parsed.scores);
  });

  it('should format as markdown', async () => {
    const output = formatMarkdown(result);
    assert.ok(typeof output === 'string');
    assert.ok(output.includes('# Onboarding Complexity Report'));
    assert.ok(output.includes('| Dimension | Score |'));
  });

  it('should format comparison as table', async () => {
    const comparison = await compareRepositories('.', '.');
    const output = formatTable(comparison, true);
    assert.ok(typeof output === 'string');
    assert.ok(output.includes('Comparison'));
  });

  it('should format comparison as markdown', async () => {
    const comparison = await compareRepositories('.', '.');
    const output = formatMarkdown(comparison, true);
    assert.ok(typeof output === 'string');
    assert.ok(output.includes('# Onboarding Complexity Comparison'));
  });
});
