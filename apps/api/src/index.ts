import { mkdir } from 'node:fs/promises';
import { env } from './config/env.js';
import { startApp } from './app.js';

await mkdir(env.gitReposRoot, { recursive: true });
await startApp();
