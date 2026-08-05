import { mkdir, writeFile, readFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { simpleGit } from 'simple-git';
import {
  MARKDOWN_SCHEMA,
  PROJECT_MD_FILENAME,
  TASKS_MD_FILENAME,
  serializeProjectMarkdown,
} from '@mp/shared';
import { env } from '../config/env.js';

export function projectRepoAbsPath(repoPath: string): string {
  return join(env.gitReposRoot, repoPath);
}

export async function initProjectRepo(input: {
  projectId: string;
  slug: string;
  title: string;
}): Promise<string> {
  const rel = input.projectId;
  const abs = projectRepoAbsPath(rel);
  await mkdir(abs, { recursive: true });
  const git = simpleGit(abs);
  await git.init();
  await git.addConfig('user.name', 'mp-project');
  await git.addConfig('user.email', 'mp@localhost');

  const projectMd = buildSeedProjectMd(input);
  const tasksMd = buildSeedTasksMd(input.projectId);
  await writeFile(join(abs, PROJECT_MD_FILENAME), projectMd, 'utf8');
  await writeFile(join(abs, TASKS_MD_FILENAME), tasksMd, 'utf8');
  await git.add([PROJECT_MD_FILENAME, TASKS_MD_FILENAME]);
  await git.commit('Initial project scaffold');
  return rel;
}

function buildSeedProjectMd(input: {
  projectId: string;
  slug: string;
  title: string;
}): string {
  const now = new Date().toISOString();
  return serializeProjectMarkdown({
    schema: MARKDOWN_SCHEMA,
    id: input.projectId,
    slug: input.slug,
    title: input.title,
    status: 'draft',
    priority: 'medium',
    startDate: null,
    endDate: null,
    createdAt: now,
    updatedAt: now,
    labels: [],
    summary: 'Describe this project.',
    goals: [],
    plan: '### Phase 1\n\n...',
    notes: '',
  });
}

function buildSeedTasksMd(projectId: string): string {
  return `---
schema: ${MARKDOWN_SCHEMA}
project_id: ${projectId}
---

# Tasks

## groups

## open

## done
`;
}

export async function readWorkingFile(
  repoPath: string,
  filename: string,
): Promise<string> {
  return readFile(join(projectRepoAbsPath(repoPath), filename), 'utf8');
}

export async function writeWorkingFile(
  repoPath: string,
  filename: string,
  content: string,
): Promise<void> {
  await writeFile(join(projectRepoAbsPath(repoPath), filename), content, 'utf8');
}

export async function repoExists(repoPath: string): Promise<boolean> {
  try {
    await access(join(projectRepoAbsPath(repoPath), '.git'));
    return true;
  } catch {
    return false;
  }
}

export async function publishRepo(input: {
  repoPath: string;
  version: number;
  message: string;
}): Promise<{ tag: string; sha: string }> {
  const abs = projectRepoAbsPath(input.repoPath);
  const git = simpleGit(abs);
  await git.add([PROJECT_MD_FILENAME, TASKS_MD_FILENAME]);
  const tag = `v${input.version}`;
  const commitMessage = input.message || `Publish ${tag}`;
  const status = await git.status();
  if (status.files.length > 0 || status.staged.length > 0) {
    await git.commit(commitMessage);
  } else {
    await git.commit(commitMessage, undefined, { '--allow-empty': null });
  }
  await git.addAnnotatedTag(tag, commitMessage);
  const sha = (await git.revparse(['HEAD'])).trim();
  return { tag, sha };
}

export async function showFileAtTag(
  repoPath: string,
  tag: string,
  filename: string,
): Promise<string> {
  const git = simpleGit(projectRepoAbsPath(repoPath));
  return git.show([`${tag}:${filename}`]);
}

export async function restoreFilesFromTag(
  repoPath: string,
  tag: string,
): Promise<void> {
  const projectMd = await showFileAtTag(repoPath, tag, PROJECT_MD_FILENAME);
  const tasksMd = await showFileAtTag(repoPath, tag, TASKS_MD_FILENAME);
  await writeWorkingFile(repoPath, PROJECT_MD_FILENAME, projectMd);
  await writeWorkingFile(repoPath, TASKS_MD_FILENAME, tasksMd);
}

export async function hasUncommittedChanges(repoPath: string): Promise<boolean> {
  const status = await simpleGit(projectRepoAbsPath(repoPath)).status();
  return status.files.length > 0 || status.staged.length > 0;
}

export async function diffTags(
  repoPath: string,
  fromTag: string,
  toTag: string,
): Promise<string> {
  const git = simpleGit(projectRepoAbsPath(repoPath));
  return git.diff([`${fromTag}..${toTag}`]);
}
