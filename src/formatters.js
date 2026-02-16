import chalk from 'chalk';

export function formatTable(result, isComparison = false) {
  let output = '';

  if (isComparison) {
    output += chalk.bold('\nOnboarding Complexity Comparison\n');
    output += chalk.gray('='.repeat(70)) + '\n';

    const repo1 = result.repo1;
    const repo2 = result.repo2;

    output += chalk.bold.cyan('Repository 1') + ' vs ' + chalk.bold.magenta('Repository 2') + '\n';
    output += chalk.gray('-'.repeat(70)) + '\n';

    output += formatScoresComparison(repo1, repo2);

    output += chalk.gray('\n' + '='.repeat(70)) + '\n';
    output += 'Estimated Onboarding Time (' + chalk.yellow(result.experience) + ' level):\n';
    output += chalk.gray('-'.repeat(70)) + '\n';

    output += chalk.cyan(`  ${repo1.repo.padEnd(30)} ${repo1.weeks.toFixed(1).padStart(8)} weeks\n`);
    output += chalk.magenta(`  ${repo2.repo.padEnd(30)} ${repo2.weeks.toFixed(1).padStart(8)} weeks\n`);

    const diff = Math.abs(repo1.weeks - repo2.weeks);
    const diffPercent = ((diff / Math.min(repo1.weeks, repo2.weeks)) * 100).toFixed(1);
    const easier = repo1.weeks < repo2.weeks ? 'Repository 1' : 'Repository 2';
    output += chalk.gray(`\nDifference: ${diff.toFixed(1)} weeks (${diffPercent}% easier: ${easier})\n`);
  } else {
    output += chalk.bold('\nOnboarding Complexity Report\n');
    output += chalk.gray('='.repeat(70)) + '\n';

    output += formatScores(result);

    output += chalk.gray('\n' + '='.repeat(70)) + '\n';
    output += `Overall Score: ${chalk.bold(result.overall.toFixed(1))}/10\n`;
    output += chalk.gray('-'.repeat(70)) + '\n';

    output += '\nEstimated Onboarding Time (' + chalk.yellow(result.experience) + ' level):\n';
    output += chalk.green(`  ${result.weeks.toFixed(1)} weeks`) + ' to productivity\n';

    if (result.experience !== 'junior') {
      const juniorWeeks = result.weeks * (10 / 5.75);
      output += chalk.gray(`\nFor Junior Developers:\n`);
      output += chalk.yellow(`  ${juniorWeeks.toFixed(2)} weeks`) + ' (1.75x multiplier)\n';
    }

    if (result.experience !== 'senior') {
      const seniorWeeks = result.weeks * (2.875 / 10);
      output += chalk.gray(`\nFor Senior Developers:\n`);
      output += chalk.cyan(`  ${seniorWeeks.toFixed(2)} weeks`) + ' (0.5x multiplier)\n';
    }
  }

  output += chalk.gray('\n' + '='.repeat(70)) + '\n';
  output += chalk.dim('Powered by Glue - getglueapp.com\n');

  return output;
}

function formatScores(result) {
  const scores = result.scores;
  const items = [
    { label: 'Language Diversity', score: scores.languageDiversity, color: chalk.blue },
    { label: 'Architecture Complexity', score: scores.architectureComplexity, color: chalk.cyan },
    { label: 'Documentation Gap', score: scores.documentationGap, color: chalk.yellow },
    { label: 'Dependency Complexity', score: scores.dependencyComplexity, color: chalk.magenta },
    { label: 'Knowledge Concentration', score: scores.knowledgeConcentration, color: chalk.red },
    { label: 'Codebase Size', score: scores.codebaseSize, color: chalk.green },
  ];

  let output = '';
  for (const item of items) {
    const barLength = 30;
    const filled = Math.round((item.score / 10) * barLength);
    const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);
    output += `${item.label.padEnd(28)} ${item.color(bar)} ${item.score.toFixed(1)}/10\n`;
  }

  return output;
}

function formatScoresComparison(repo1, repo2) {
  const items = [
    { label: 'Language Diversity', score1: repo1.scores.languageDiversity, score2: repo2.scores.languageDiversity },
    { label: 'Architecture Complexity', score1: repo1.scores.architectureComplexity, score2: repo2.scores.architectureComplexity },
    { label: 'Documentation Gap', score1: repo1.scores.documentationGap, score2: repo2.scores.documentationGap },
    { label: 'Dependency Complexity', score1: repo1.scores.dependencyComplexity, score2: repo2.scores.dependencyComplexity },
    { label: 'Knowledge Concentration', score1: repo1.scores.knowledgeConcentration, score2: repo2.scores.knowledgeConcentration },
    { label: 'Codebase Size', score1: repo1.scores.codebaseSize, score2: repo2.scores.codebaseSize },
  ];

  let output = '';
  for (const item of items) {
    const diff = Math.abs(item.score1 - item.score2);
    const symbol = item.score1 < item.score2 ? chalk.green('↓') : item.score1 > item.score2 ? chalk.red('↑') : '=';
    output += `${item.label.padEnd(28)} ${item.score1.toFixed(1).padStart(4)}/10  ${symbol}  ${item.score2.toFixed(1).padStart(4)}/10\n`;
  }

  return output;
}

export function formatJson(result, isComparison = false) {
  return JSON.stringify(result, null, 2);
}

export function formatMarkdown(result, isComparison = false) {
  let output = '';

  if (isComparison) {
    output += '# Onboarding Complexity Comparison\n\n';
    output += `## Repository Comparison\n\n`;
    output += `| Metric | Repository 1 | Repository 2 |\n`;
    output += `|--------|--------------|---------------|\n`;

    const repo1 = result.repo1;
    const repo2 = result.repo2;

    output += `| Language Diversity | ${repo1.scores.languageDiversity.toFixed(1)}/10 | ${repo2.scores.languageDiversity.toFixed(1)}/10 |\n`;
    output += `| Architecture Complexity | ${repo1.scores.architectureComplexity.toFixed(1)}/10 | ${repo2.scores.architectureComplexity.toFixed(1)}/10 |\n`;
    output += `| Documentation Gap | ${repo1.scores.documentationGap.toFixed(1)}/10 | ${repo2.scores.documentationGap.toFixed(1)}/10 |\n`;
    output += `| Dependency Complexity | ${repo1.scores.dependencyComplexity.toFixed(1)}/10 | ${repo2.scores.dependencyComplexity.toFixed(1)}/10 |\n`;
    output += `| Knowledge Concentration | ${repo1.scores.knowledgeConcentration.toFixed(1)}/10 | ${repo2.scores.knowledgeConcentration.toFixed(1)}/10 |\n`;
    output += `| Codebase Size | ${repo1.scores.codebaseSize.toFixed(1)}/10 | ${repo2.scores.codebaseSize.toFixed(1)}/10 |\n`;
    output += `| **Overall Score** | **${repo1.overall.toFixed(1)}/10** | **${repo2.overall.toFixed(1)}/10** |\n\n`;

    output += `## Estimated Onboarding Time (${result.experience} level)\n\n`;
    output += `- **Repository 1**: ${repo1.weeks.toFixed(1)} weeks\n`;
    output += `- **Repository 2**: ${repo2.weeks.toFixed(1)} weeks\n`;
    output += `- **Difference**: ${Math.abs(repo1.weeks - repo2.weeks).toFixed(1)} weeks\n\n`;
  } else {
    output += '# Onboarding Complexity Report\n\n';
    output += `**Repository**: ${result.repo || '.'}\n\n`;

    output += '## Complexity Scores\n\n';
    output += `| Dimension | Score |\n`;
    output += `|-----------|-------|\n`;
    output += `| Language Diversity | ${result.scores.languageDiversity.toFixed(1)}/10 |\n`;
    output += `| Architecture Complexity | ${result.scores.architectureComplexity.toFixed(1)}/10 |\n`;
    output += `| Documentation Gap | ${result.scores.documentationGap.toFixed(1)}/10 |\n`;
    output += `| Dependency Complexity | ${result.scores.dependencyComplexity.toFixed(1)}/10 |\n`;
    output += `| Knowledge Concentration | ${result.scores.knowledgeConcentration.toFixed(1)}/10 |\n`;
    output += `| Codebase Size | ${result.scores.codebaseSize.toFixed(1)}/10 |\n\n`;

    output += `**Overall Score**: ${result.overall.toFixed(1)}/10\n\n`;

    output += `## Estimated Onboarding Time\n\n`;
    output += `- **${result.experience} Developer**: ${result.weeks.toFixed(1)} weeks\n`;
    output += `- **Junior Developer**: ${(result.weeks * 1.75).toFixed(1)} weeks\n`;
    output += `- **Mid-level Developer**: ${(result.weeks / (result.experience === 'junior' ? 1.75 : result.experience === 'senior' ? 0.5 : 1)).toFixed(1)} weeks\n`;
    output += `- **Senior Developer**: ${(result.weeks * 0.5 / (result.experience === 'junior' ? 1.75 : result.experience === 'senior' ? 0.5 : 1)).toFixed(1)} weeks\n\n`;
  }

  output += '---\n\n';
  output += '*Generated by [@glue-tools-ai/onboarding-complexity](https://github.com/glue-tools-ai/onboarding-complexity)*\n';
  output += '*Powered by [Glue](https://getglueapp.com) - Developer experience platform for engineering teams*\n';

  return output;
}
