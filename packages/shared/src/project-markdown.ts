import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import {
  MARKDOWN_SCHEMA,
  PROJECT_PRIORITIES,
  PROJECT_STATUSES,
} from './constants/markdown-schema.js';
import type { ProjectPriority, ProjectStatus } from './types/project.types.js';
import type { ProjectDocument } from './types/markdown-schema.types.js';

type FrontmatterRaw = {
  schema?: string;
  id?: string;
  slug?: string;
  title?: string;
  status?: string;
  priority?: string;
  start_date?: string;
  end_date?: string;
  created_at?: string;
  updated_at?: string;
  labels?: unknown;
};

function parseOptionalDate(value: string | undefined): string | null {
  if (!value || !value.trim()) return null;
  return value.trim();
}

const SECTION_HEADINGS = [
  { key: 'summary' as const, pattern: /^#\s+Summary\s*$/i },
  { key: 'goals' as const, pattern: /^##\s+Goals\s*$/i },
  { key: 'plan' as const, pattern: /^##\s+Plan\s*$/i },
  { key: 'notes' as const, pattern: /^##\s+Notes\s*$/i },
];

function parseStatus(value: string | undefined): ProjectStatus {
  if (value && (PROJECT_STATUSES as string[]).includes(value)) {
    return value as ProjectStatus;
  }
  return 'draft';
}

function parsePriority(value: string | undefined): ProjectPriority {
  if (value && (PROJECT_PRIORITIES as string[]).includes(value)) {
    return value as ProjectPriority;
  }
  return 'medium';
}

function parseLabels(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function splitFrontmatter(markdown: string): {
  yaml: string;
  body: string;
} {
  const trimmed = markdown.replace(/^\uFEFF/, '');
  if (!trimmed.startsWith('---')) {
    return { yaml: '', body: trimmed };
  }
  const end = trimmed.indexOf('\n---', 3);
  if (end === -1) {
    return { yaml: '', body: trimmed };
  }
  const yaml = trimmed.slice(4, end).trim();
  let body = trimmed.slice(end + 4);
  if (body.startsWith('\r\n')) body = body.slice(2);
  else if (body.startsWith('\n')) body = body.slice(1);
  return { yaml, body };
}

function parseBodySections(body: string): {
  summary: string;
  goals: string[];
  plan: string;
  notes: string;
} {
  const lines = body.split(/\r?\n/);
  const buckets: Record<'summary' | 'goals' | 'plan' | 'notes', string[]> = {
    summary: [],
    goals: [],
    plan: [],
    notes: [],
  };
  let current: keyof typeof buckets | null = null;

  for (const line of lines) {
    const matched = SECTION_HEADINGS.find((h) => h.pattern.test(line));
    if (matched) {
      current = matched.key;
      continue;
    }
    if (current) buckets[current].push(line);
  }

  return {
    summary: buckets.summary.join('\n').trim(),
    goals: buckets.goals
      .map((line) => {
        const m = line.match(/^\s*-\s+(.*)$/);
        return m ? m[1].trim() : '';
      })
      .filter(Boolean),
    plan: buckets.plan.join('\n').trim(),
    notes: buckets.notes.join('\n').trim(),
  };
}

export function parseProjectMarkdown(markdown: string): ProjectDocument {
  const { yaml, body } = splitFrontmatter(markdown);
  const raw = (yaml ? parseYaml(yaml) : {}) as FrontmatterRaw;
  const now = new Date().toISOString();
  const sections = parseBodySections(body);

  return {
    schema: MARKDOWN_SCHEMA,
    id: typeof raw.id === 'string' ? raw.id : '',
    slug: typeof raw.slug === 'string' ? raw.slug : '',
    title: typeof raw.title === 'string' ? raw.title : '',
    status: parseStatus(raw.status),
    priority: parsePriority(raw.priority),
    startDate: parseOptionalDate(
      typeof raw.start_date === 'string' ? raw.start_date : undefined,
    ),
    endDate: parseOptionalDate(
      typeof raw.end_date === 'string' ? raw.end_date : undefined,
    ),
    createdAt: typeof raw.created_at === 'string' ? raw.created_at : now,
    updatedAt: typeof raw.updated_at === 'string' ? raw.updated_at : now,
    labels: parseLabels(raw.labels),
    ...sections,
  };
}

export function serializeProjectMarkdown(doc: ProjectDocument): string {
  const frontmatter = {
    schema: doc.schema || MARKDOWN_SCHEMA,
    id: doc.id,
    slug: doc.slug,
    title: doc.title,
    status: doc.status,
    priority: doc.priority,
    start_date: doc.startDate ?? '',
    end_date: doc.endDate ?? '',
    created_at: doc.createdAt,
    updated_at: doc.updatedAt,
    labels: doc.labels,
  };

  const yamlBlock = stringifyYaml(frontmatter, {
    lineWidth: 0,
    defaultKeyType: 'PLAIN',
    defaultStringType: 'PLAIN',
  }).trimEnd();

  const goalsBlock =
    doc.goals.length > 0
      ? doc.goals.map((g) => `- ${g}`).join('\n')
      : '- ';

  const summary = doc.summary.trim() || 'Describe this project.';
  const plan = doc.plan.trim() || '### Phase 1\n\n...';
  const notes = doc.notes.trim();

  return `---
${yamlBlock}
---

# Summary

${summary}

## Goals

${goalsBlock}

## Plan

${plan}

## Notes

${notes ? `${notes}\n` : ''}`;
}
