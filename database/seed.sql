-- TaskFlow demo data.
-- Fixed UUIDs make the seed idempotent; dates are relative to the day it runs.

insert into tasks (
  id, user_id, title, description, status, priority, category,
  due_date, completed_at, created_at, updated_at
) values
  (
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    'Finalize the onboarding flow',
    'Polish the empty states and connect the last screens before handoff.',
    'in-progress', 'high', 'Design',
    $1::date, null,
    now() - interval '6 days', now() - interval '1 day'
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000001',
    'Build reusable filter components',
    'Turn the filter bar into small, accessible components for the task API.',
    'todo', 'high', 'Development',
    $1::date + 1, null,
    now() - interval '5 days', now() - interval '2 days'
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000001',
    'Review Q3 campaign performance',
    'Pull the channel breakdown and note the two biggest conversion wins.',
    'todo', 'medium', 'Marketing',
    $1::date + 3, null,
    now() - interval '4 days', now() - interval '4 days'
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000001',
    'Prepare the sprint demo',
    'Record a short walkthrough of the new dashboard and task interactions.',
    'in-progress', 'medium', 'Development',
    $1::date + 2, null,
    now() - interval '3 days', now() - interval '1 day'
  ),
  (
    '10000000-0000-4000-8000-000000000005',
    '20000000-0000-4000-8000-000000000001',
    'Ship navigation accessibility fixes',
    'Resolve focus order and label issues found during the latest audit.',
    'in-progress', 'high', 'Development',
    $1::date - 2, null,
    now() - interval '9 days', now() - interval '2 days'
  ),
  (
    '10000000-0000-4000-8000-000000000006',
    '20000000-0000-4000-8000-000000000001',
    'Update the product design tokens',
    'Align spacing and surface colors with the refreshed visual language.',
    'done', 'low', 'Design',
    $1::date - 1, now() - interval '1 day',
    now() - interval '8 days', now() - interval '1 day'
  ),
  (
    '10000000-0000-4000-8000-000000000007',
    '20000000-0000-4000-8000-000000000001',
    'Research notification patterns',
    'Compare quiet hours, digest emails, and notification preferences.',
    'todo', 'low', 'Research',
    $1::date + 5, null,
    now() - interval '2 days', now() - interval '2 days'
  ),
  (
    '10000000-0000-4000-8000-000000000008',
    '20000000-0000-4000-8000-000000000001',
    'Write the release notes',
    'Summarize the board view, list view, and theme improvements.',
    'done', 'low', 'Marketing',
    $1::date, now(),
    now() - interval '3 days', now()
  ),
  (
    '10000000-0000-4000-8000-000000000009',
    '20000000-0000-4000-8000-000000000001',
    'Plan next week''s priorities',
    'Pick three outcomes for the week and block focus time on the calendar.',
    'todo', 'medium', 'Personal',
    $1::date + 1, null,
    now() - interval '1 day', now() - interval '1 day'
  ),
  (
    '10000000-0000-4000-8000-000000000010',
    '20000000-0000-4000-8000-000000000001',
    'Document the tasks API contract',
    'Capture request validation, error shapes, and ownership rules for the backend.',
    'todo', 'high', 'Development',
    $1::date + 4, null,
    now() - interval '2 days', now() - interval '2 days'
  ),
  (
    '10000000-0000-4000-8000-000000000011',
    '20000000-0000-4000-8000-000000000001',
    'Audit color contrast in dark mode',
    'Check the sidebar, badges, and muted text against WCAG AA contrast.',
    'todo', 'medium', 'Design',
    $1::date + 6, null,
    now() - interval '2 days', now() - interval '2 days'
  ),
  (
    '10000000-0000-4000-8000-000000000012',
    '20000000-0000-4000-8000-000000000001',
    'Share the team retro notes',
    'Collect action items from the retro and assign clear owners.',
    'done', 'medium', 'Personal',
    $1::date - 3, now() - interval '3 days',
    now() - interval '7 days', now() - interval '3 days'
  )
on conflict (id) do nothing;
