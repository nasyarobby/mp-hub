import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseTaskPlanMarkdown } from './tasks-parse.js';

const FRONTMATTER = `---
schema: mp/v1
project_id: prj_test
---

# Tasks
`;

describe('bare open checklist', () => {
  it('accepts - [ ] under ## open as todo with generated id', () => {
    const md = `${FRONTMATTER}
## open

- [ ] Name of the task

## done
`;
    const result = parseTaskPlanMarkdown(md);
    assert.equal(result.synthesized, true);
    assert.equal(result.tasks.length, 1);
    assert.match(result.tasks[0].id, /^tsk_/);
    assert.equal(result.tasks[0].title, 'Name of the task');
    assert.equal(result.tasks[0].status, 'todo');
    assert.equal(result.tasks[0].priority, 'medium');
  });
});

describe('checkbox vs H2', () => {
  it('uses checkbox: - [x] under ## open is done', () => {
    const md = `${FRONTMATTER}
## open

- [x] Finished early

## done
`;
    const result = parseTaskPlanMarkdown(md);
    assert.equal(result.synthesized, true);
    assert.equal(result.tasks[0].status, 'done');
    assert.ok(result.tasks[0].completedAt);
  });

  it('uses checkbox: - [ ] under ## done is todo', () => {
    const md = `${FRONTMATTER}
## open

## done

- [ ] Still open
`;
    const result = parseTaskPlanMarkdown(md);
    assert.equal(result.synthesized, true);
    assert.equal(result.tasks[0].status, 'todo');
    assert.equal(result.tasks[0].completedAt, null);
  });
});

describe('headed doing and groups section', () => {
  it('preserves headed doing despite unchecked checkbox', () => {
    const md = `${FRONTMATTER}
## open

### task:tsk_doing
- [ ] In progress
  status: doing
  priority: medium
  created_at: 2026-01-01T00:00:00.000Z
  updated_at: 2026-01-01T00:00:00.000Z

## done
`;
    const result = parseTaskPlanMarkdown(md);
    assert.equal(result.synthesized, false);
    assert.equal(result.tasks[0].status, 'doing');
  });

  it('ignores bare checklists under ## groups', () => {
    const md = `${FRONTMATTER}
## groups

- [ ] Not a task

### group:grp_1
  title: Backend
  parent_group_id:

## open

## done
`;
    const result = parseTaskPlanMarkdown(md);
    assert.equal(result.synthesized, false);
    assert.equal(result.tasks.length, 0);
    assert.equal(result.groups.length, 1);
  });
});

describe('mixed headed and bare', () => {
  it('mixes headed tasks with bare lines', () => {
    const md = `${FRONTMATTER}
## open

### task:tsk_existing
- [ ] Headed task
  status: todo
  priority: medium
  created_at: 2026-01-01T00:00:00.000Z
  updated_at: 2026-01-01T00:00:00.000Z

- [ ] Bare task

## done
`;
    const result = parseTaskPlanMarkdown(md);
    assert.equal(result.synthesized, true);
    assert.equal(result.tasks.length, 2);
    assert.equal(result.tasks[0].id, 'tsk_existing');
    assert.equal(result.tasks[1].title, 'Bare task');
    assert.match(result.tasks[1].id, /^tsk_/);
  });
});
