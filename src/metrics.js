import fs from 'fs';
import path from 'path';
import { promises as fsPromises } from 'fs';
import { simpleGit } from 'simple-git';

const LANGUAGE_EXTENSIONS = {
  '.js': 'JavaScript',
  '.ts': 'TypeScript',
  '.jsx': 'JavaScript',
  '.tsx': 'TypeScript',
  '.py': 'Python',
  '.java': 'Java',
  '.go': 'Go',
  '.rs': 'Rust',
  '.rb': 'Ruby',
  '.php': 'PHP',
  '.cs': 'C#',
  '.cpp': 'C++',
  '.c': 'C',
  '.swift': 'Swift',
  '.kt': 'Kotlin',
  '.scala': 'Scala',
  '.sh': 'Shell',
  '.bash': 'Bash',
  '.html': 'HTML',
  '.css': 'CSS',
  '.scss': 'SCSS',
  '.sql': 'SQL',
  '.json': 'JSON',
  '.yaml': 'YAML',
  '.yml': 'YAML',
};

const IGNORE_DIRS = new Set([
  'node_modules',
  '.git',
  '.next',
  'dist',
  'build',
  'out',
  '.venv',
  'venv',
  '__pycache__',
  '.pytest_cache',
  '.mypy_cache',
  'coverage',
  '.nyc_output',
  'target',
  'bin',
  'obj',
  '.gradle',
  '.maven',
]);

export async function getLanguageDiversity(repoPath) {
  const languages = new Map();
  let totalFiles = 0;

  async function walkDir(dir) {
    try {
      const entries = await fsPromises.readdir(dir);
      for (const entry of entries) {
        if (IGNORE_DIRS.has(entry)) continue;

        const fullPath = path.join(dir, entry);
        const stat = await fsPromises.stat(fullPath);

        if (stat.isDirectory()) {
          await walkDir(fullPath);
        } else {
          const ext = path.extname(entry);
          if (LANGUAGE_EXTENSIONS[ext]) {
            const lang = LANGUAGE_EXTENSIONS[ext];
            languages.set(lang, (languages.get(lang) || 0) + 1);
            totalFiles++;
          }
        }
      }
    } catch (error) {
      // Skip inaccessible directories
    }
  }

  await walkDir(repoPath);

  if (languages.size === 0) {
    return 0;
  }

  const sorted = Array.from(languages.entries())
    .sort((a, b) => b[1] - a[1]);

  const primary = sorted[0][1];
  const secondary = sorted.slice(1).reduce((sum, [, count]) => sum + count, 0);

  const languageRatio = secondary > 0 ? secondary / primary : 0;
  const diversityScore = Math.min(10, Math.floor((languages.size * 1.5) + (languageRatio * 2)));

  return Math.max(1, Math.min(10, diversityScore));
}

export async function getArchitectureComplexity(repoPath) {
  let maxDepth = 0;
  let directoryCount = 0;
  let configFiles = 0;

  async function walkDir(dir, depth = 0) {
    maxDepth = Math.max(maxDepth, depth);

    try {
      const entries = await fsPromises.readdir(dir);
      for (const entry of entries) {
        if (IGNORE_DIRS.has(entry)) continue;

        const fullPath = path.join(dir, entry);
        const stat = await fsPromises.stat(fullPath);

        if (stat.isDirectory()) {
          directoryCount++;
          if (depth < 5) {
            await walkDir(fullPath, depth + 1);
          }
        } else {
          const name = entry.toLowerCase();
          if (
            name.includes('config') ||
            name.includes('dockerfile') ||
            name.includes('makefile') ||
            name.includes('.env') ||
            name === 'docker-compose.yml' ||
            name === 'docker-compose.yaml'
          ) {
            configFiles++;
          }
        }
      }
    } catch (error) {
      // Skip inaccessible directories
    }
  }

  await walkDir(repoPath);

  const depthScore = Math.min(5, maxDepth - 1);
  const dirScore = Math.min(5, Math.floor(directoryCount / 20));
  const configScore = Math.min(5, configFiles);

  return Math.min(10, depthScore + dirScore + configScore);
}

export async function getDocumentationGap(repoPath) {
  let score = 0;

  // Check for README
  const readmeFiles = [
    'README.md',
    'README.txt',
    'README',
    'readme.md',
  ];

  let hasReadme = false;
  let readmeSize = 0;

  for (const file of readmeFiles) {
    const filePath = path.join(repoPath, file);
    try {
      const stat = await fsPromises.stat(filePath);
      if (stat.isFile()) {
        hasReadme = true;
        readmeSize = stat.size;
        break;
      }
    } catch (error) {
      // File doesn't exist
    }
  }

  if (!hasReadme) {
    score += 0;
  } else if (readmeSize > 2000) {
    score += 3;
  } else if (readmeSize > 500) {
    score += 1.5;
  } else {
    score += 0.5;
  }

  // Check comment ratio
  let commentLines = 0;
  let codeLines = 0;

  async function walkDir(dir) {
    try {
      const entries = await fsPromises.readdir(dir);
      for (const entry of entries) {
        if (IGNORE_DIRS.has(entry)) continue;

        const fullPath = path.join(dir, entry);
        const stat = await fsPromises.stat(fullPath);

        if (stat.isDirectory()) {
          await walkDir(fullPath);
        } else {
          const ext = path.extname(entry);
          if (['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.go'].includes(ext)) {
            try {
              const content = await fsPromises.readFile(fullPath, 'utf-8');
              const lines = content.split('\n');
              for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('*')) {
                  commentLines++;
                } else if (trimmed.length > 0 && !trimmed.startsWith('*')) {
                  codeLines++;
                }
              }
            } catch (error) {
              // Skip unreadable files
            }
          }
        }
      }
    } catch (error) {
      // Skip inaccessible directories
    }
  }

  await walkDir(repoPath);

  if (codeLines > 0) {
    const commentRatio = commentLines / (commentLines + codeLines);
    if (commentRatio > 0.2) {
      score += 4;
    } else if (commentRatio > 0.1) {
      score += 2;
    } else if (commentRatio > 0.05) {
      score += 1;
    }
  }

  return Math.min(10, Math.max(0, 10 - Math.floor(score)));
}

export async function getDependencyComplexity(repoPath) {
  let totalDeps = 0;
  let frameworks = new Set();

  // Check package.json
  try {
    const packageJsonPath = path.join(repoPath, 'package.json');
    const content = await fsPromises.readFile(packageJsonPath, 'utf-8');
    const packageJson = JSON.parse(content);

    const deps = packageJson.dependencies || {};
    const devDeps = packageJson.devDependencies || {};

    totalDeps = Object.keys(deps).length + Object.keys(devDeps).length;

    const frameworkNames = ['react', 'vue', 'angular', 'express', 'nestjs', 'fastapi', 'django', 'spring', 'rails'];
    for (const frameworkName of frameworkNames) {
      if (deps[frameworkName] || devDeps[frameworkName]) {
        frameworks.add(frameworkName);
      }
    }
  } catch (error) {
    // No package.json
  }

  // Check requirements.txt
  try {
    const reqPath = path.join(repoPath, 'requirements.txt');
    const content = await fsPromises.readFile(reqPath, 'utf-8');
    const lines = content.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#'));
    totalDeps += lines.length;
  } catch (error) {
    // No requirements.txt
  }

  // Check Gemfile
  try {
    const gemfilePath = path.join(repoPath, 'Gemfile');
    const content = await fsPromises.readFile(gemfilePath, 'utf-8');
    const gemLines = content.split('\n').filter((l) => l.trim().startsWith('gem'));
    totalDeps += gemLines.length;
  } catch (error) {
    // No Gemfile
  }

  const depScore = Math.min(5, Math.floor(totalDeps / 50));
  const frameworkScore = Math.min(5, frameworks.size * 2);

  return Math.min(10, depScore + frameworkScore);
}

export async function getKnowledgeConcentration(repoPath) {
  try {
    const git = simpleGit(repoPath);

    // Get commit history
    const log = await git.log({ maxCount: 100 });
    const commitsByAuthor = new Map();

    for (const commit of log.all) {
      const author = commit.author_email || commit.author_name || 'unknown';
      commitsByAuthor.set(author, (commitsByAuthor.get(author) || 0) + 1);
    }

    if (commitsByAuthor.size === 0) {
      return 5;
    }

    const sortedAuthors = Array.from(commitsByAuthor.values()).sort((a, b) => b - a);
    const topContributor = sortedAuthors[0];
    const totalCommits = sortedAuthors.reduce((a, b) => a + b, 0);
    const topContributorRatio = topContributor / totalCommits;

    // Bus factor: score increases as concentration decreases
    let busFactor = 5;
    if (topContributorRatio > 0.8) {
      busFactor = 10; // Very high risk
    } else if (topContributorRatio > 0.6) {
      busFactor = 8;
    } else if (topContributorRatio > 0.4) {
      busFactor = 6;
    } else if (topContributorRatio > 0.2) {
      busFactor = 3;
    } else {
      busFactor = 1; // Well distributed
    }

    return busFactor;
  } catch (error) {
    // Not a git repo or git error
    return 5;
  }
}

export async function getCodebaseSize(repoPath) {
  let totalFiles = 0;
  let estimatedLoc = 0;

  async function walkDir(dir) {
    try {
      const entries = await fsPromises.readdir(dir);
      for (const entry of entries) {
        if (IGNORE_DIRS.has(entry)) continue;

        const fullPath = path.join(dir, entry);
        const stat = await fsPromises.stat(fullPath);

        if (stat.isDirectory()) {
          await walkDir(fullPath);
        } else {
          const ext = path.extname(entry);
          if (LANGUAGE_EXTENSIONS[ext]) {
            totalFiles++;
            try {
              const content = await fsPromises.readFile(fullPath, 'utf-8');
              estimatedLoc += content.split('\n').length;
            } catch (error) {
              // Skip unreadable files
            }
          }
        }
      }
    } catch (error) {
      // Skip inaccessible directories
    }
  }

  await walkDir(repoPath);

  const fileScore = Math.min(5, Math.floor(totalFiles / 100));
  const locScore = Math.min(5, Math.floor(estimatedLoc / 10000));

  return Math.min(10, fileScore + locScore);
}
