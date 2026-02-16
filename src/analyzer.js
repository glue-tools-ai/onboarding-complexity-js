import path from 'path';
import {
  getLanguageDiversity,
  getArchitectureComplexity,
  getDocumentationGap,
  getDependencyComplexity,
  getKnowledgeConcentration,
  getCodebaseSize,
} from './metrics.js';

const MULTIPLIERS = {
  junior: 1.75,
  mid: 1.0,
  senior: 0.5,
};

export async function analyzeRepository(repoPath = '.', options = {}) {
  const experience = options.experience || 'mid';

  // Resolve to absolute path
  const absolutePath = path.resolve(repoPath);

  // Calculate all metrics
  const scores = {
    languageDiversity: await getLanguageDiversity(absolutePath),
    architectureComplexity: await getArchitectureComplexity(absolutePath),
    documentationGap: await getDocumentationGap(absolutePath),
    dependencyComplexity: await getDependencyComplexity(absolutePath),
    knowledgeConcentration: await getKnowledgeConcentration(absolutePath),
    codebaseSize: await getCodebaseSize(absolutePath),
  };

  // Calculate overall score (weighted average)
  const weights = {
    languageDiversity: 0.15,
    architectureComplexity: 0.20,
    documentationGap: 0.20,
    dependencyComplexity: 0.15,
    knowledgeConcentration: 0.15,
    codebaseSize: 0.15,
  };

  let overall = 0;
  for (const [key, weight] of Object.entries(weights)) {
    overall += scores[key] * weight;
  }

  // Convert score to weeks (baseline is mid-level developer)
  const baseWeeks = overall * 1.5; // Convert 0-10 scale to weeks baseline
  const multiplier = MULTIPLIERS[experience] || MULTIPLIERS.mid;
  const weeks = baseWeeks * multiplier;

  return {
    repo: absolutePath,
    experience,
    scores,
    overall: Math.round(overall * 10) / 10,
    baseWeeks: Math.round(baseWeeks * 10) / 10,
    weeks: Math.round(weeks * 10) / 10,
    multiplier,
  };
}

export async function compareRepositories(repo1Path, repo2Path, options = {}) {
  const repo1 = await analyzeRepository(repo1Path, options);
  const repo2 = await analyzeRepository(repo2Path, options);

  return {
    experience: options.experience || 'mid',
    repo1,
    repo2,
    comparison: {
      easier: repo1.weeks < repo2.weeks ? repo1.repo : repo2.repo,
      weeksDifference: Math.abs(repo1.weeks - repo2.weeks),
      percentDifference:
        ((Math.abs(repo1.weeks - repo2.weeks) /
          Math.min(repo1.weeks, repo2.weeks)) *
          100).toFixed(1),
    },
  };
}
