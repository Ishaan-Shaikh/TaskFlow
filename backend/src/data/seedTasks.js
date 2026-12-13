import { DEMO_USER_IDS } from "./demoUsers.js";
import { getDateOffset } from "../utils/date.js";

function createdAt(daysAgo) {
  return new Date(Date.now() - daysAgo * 86_400_000).toISOString();
}

export function createSeedTasks(userId = DEMO_USER_IDS.member) {
  return [
    {
      id: "10000000-0000-4000-8000-000000000001",
      title: "Finalize the onboarding flow",
      description:
        "Polish the empty states and connect the last screens before handoff.",
      status: "in-progress",
      priority: "high",
      category: "Design",
      dueDate: getDateOffset(0),
      completedAt: null,
      createdAt: createdAt(6),
      updatedAt: createdAt(1),
    },
    {
      id: "10000000-0000-4000-8000-000000000002",
      title: "Build reusable filter components",
      description:
        "Turn the filter bar into small, accessible components for the task API.",
      status: "todo",
      priority: "high",
      category: "Development",
      dueDate: getDateOffset(1),
      completedAt: null,
      createdAt: createdAt(5),
      updatedAt: createdAt(2),
    },
    {
      id: "10000000-0000-4000-8000-000000000003",
      title: "Review Q3 campaign performance",
      description:
        "Pull the channel breakdown and note the two biggest conversion wins.",
      status: "todo",
      priority: "medium",
      category: "Marketing",
      dueDate: getDateOffset(3),
      completedAt: null,
      createdAt: createdAt(4),
      updatedAt: createdAt(4),
    },
    {
      id: "10000000-0000-4000-8000-000000000004",
      title: "Prepare the sprint demo",
      description:
        "Record a short walkthrough of the new dashboard and task interactions.",
      status: "in-progress",
      priority: "medium",
      category: "Development",
      dueDate: getDateOffset(2),
      completedAt: null,
      createdAt: createdAt(3),
      updatedAt: createdAt(1),
    },
    {
      id: "10000000-0000-4000-8000-000000000005",
      title: "Ship navigation accessibility fixes",
      description:
        "Resolve focus order and label issues found during the latest audit.",
      status: "in-progress",
      priority: "high",
      category: "Development",
      dueDate: getDateOffset(-2),
      completedAt: null,
      createdAt: createdAt(9),
      updatedAt: createdAt(2),
    },
    {
      id: "10000000-0000-4000-8000-000000000006",
      title: "Update the product design tokens",
      description:
        "Align spacing and surface colors with the refreshed visual language.",
      status: "done",
      priority: "low",
      category: "Design",
      dueDate: getDateOffset(-1),
      completedAt: createdAt(1),
      createdAt: createdAt(8),
      updatedAt: createdAt(1),
    },
    {
      id: "10000000-0000-4000-8000-000000000007",
      title: "Research notification patterns",
      description:
        "Compare quiet hours, digest emails, and notification preferences.",
      status: "todo",
      priority: "low",
      category: "Research",
      dueDate: getDateOffset(5),
      completedAt: null,
      createdAt: createdAt(2),
      updatedAt: createdAt(2),
    },
    {
      id: "10000000-0000-4000-8000-000000000008",
      title: "Write the release notes",
      description:
        "Summarize the board view, list view, and theme improvements.",
      status: "done",
      priority: "low",
      category: "Marketing",
      dueDate: getDateOffset(0),
      completedAt: createdAt(0),
      createdAt: createdAt(3),
      updatedAt: createdAt(0),
    },
    {
      id: "10000000-0000-4000-8000-000000000009",
      title: "Plan next week’s priorities",
      description:
        "Pick three outcomes for the week and block focus time on the calendar.",
      status: "todo",
      priority: "medium",
      category: "Personal",
      dueDate: getDateOffset(1),
      completedAt: null,
      createdAt: createdAt(1),
      updatedAt: createdAt(1),
    },
    {
      id: "10000000-0000-4000-8000-000000000010",
      title: "Document the tasks API contract",
      description:
        "Capture request validation, error shapes, and ownership rules for the backend.",
      status: "todo",
      priority: "high",
      category: "Development",
      dueDate: getDateOffset(4),
      completedAt: null,
      createdAt: createdAt(2),
      updatedAt: createdAt(2),
    },
    {
      id: "10000000-0000-4000-8000-000000000011",
      title: "Audit color contrast in dark mode",
      description:
        "Check the sidebar, badges, and muted text against WCAG AA contrast.",
      status: "todo",
      priority: "medium",
      category: "Design",
      dueDate: getDateOffset(6),
      completedAt: null,
      createdAt: createdAt(2),
      updatedAt: createdAt(2),
    },
    {
      id: "10000000-0000-4000-8000-000000000012",
      title: "Share the team retro notes",
      description:
        "Collect action items from the retro and assign clear owners.",
      status: "done",
      priority: "medium",
      category: "Personal",
      dueDate: getDateOffset(-3),
      completedAt: createdAt(3),
      createdAt: createdAt(7),
      updatedAt: createdAt(3),
    },
  ].map((task) => ({ ...task, userId }));
}
