"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Artifact } from "@/components/chat/create-artifact";
import { DocumentSkeleton } from "@/components/chat/document-skeleton";
import { CopyIcon } from "@/components/chat/icons";

type AssignmentStatus = "pending" | "in-progress" | "completed";
type AssignmentPriority = "high" | "medium" | "low";

type Assignment = {
  id: string;
  subject: string;
  title: string;
  description: string;
  dueDate: string;
  priority: AssignmentPriority;
  status: AssignmentStatus;
  estimatedMinutes: number;
  topics: string[];
};

type CurriculumUnit = {
  name: string;
  topics: string[];
  completedTopics: number;
};

type CurriculumSubject = {
  name: string;
  color: string;
  units: CurriculumUnit[];
};

type RoadmapWeek = {
  label: string;
  dateRange: string;
  focus: string;
  milestones: string[];
  assignments: string[];
};

type HomeworkData = {
  title: string;
  assignments: Assignment[];
  curriculum: CurriculumSubject[];
  roadmap: RoadmapWeek[];
};

function parseHomeworkData(content: string): HomeworkData | null {
  try {
    const parsed = JSON.parse(content);
    if (parsed && Array.isArray(parsed.assignments)) {
      return parsed as HomeworkData;
    }
    return null;
  } catch {
    return null;
  }
}

function getSubjectColor(
  subject: string,
  curriculum: CurriculumSubject[]
): string {
  const entry = curriculum.find(
    (c) => c.name.toLowerCase() === subject.toLowerCase()
  );
  return entry?.color ?? "#6B7280";
}

function formatDueDate(dateStr: string): {
  label: string;
  urgency: "overdue" | "soon" | "upcoming" | "later";
} {
  const due = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) return { label: "Overdue", urgency: "overdue" };
  if (diffDays === 0) return { label: "Due Today", urgency: "soon" };
  if (diffDays === 1) return { label: "Due Tomorrow", urgency: "soon" };
  if (diffDays <= 7)
    return { label: `Due in ${diffDays} days`, urgency: "upcoming" };
  return {
    label: due.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    urgency: "later",
  };
}

const urgencyClasses: Record<string, string> = {
  overdue: "text-red-500 font-semibold",
  soon: "text-amber-500 font-semibold",
  upcoming: "text-blue-500",
  later: "text-muted-foreground",
};

const priorityConfig: Record<
  AssignmentPriority,
  { label: string; classes: string }
> = {
  high: {
    label: "High",
    classes: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  },
  medium: {
    label: "Medium",
    classes:
      "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  low: {
    label: "Low",
    classes:
      "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  },
};

const statusConfig: Record<
  AssignmentStatus,
  { label: string; icon: string; classes: string }
> = {
  pending: { label: "Pending", icon: "○", classes: "text-muted-foreground" },
  "in-progress": {
    label: "In Progress",
    icon: "◑",
    classes: "text-blue-500",
  },
  completed: { label: "Done", icon: "●", classes: "text-green-500" },
};

type Tab = "assignments" | "insights" | "roadmap" | "curriculum";

function AssignmentsTab({
  data,
  onToggleStatus,
}: {
  data: HomeworkData;
  onToggleStatus: (id: string) => void;
}) {
  const sorted = [...data.assignments].sort((a, b) => {
    const statusOrder = { "in-progress": 0, pending: 1, completed: 2 };
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    const statusDiff = statusOrder[a.status] - statusOrder[b.status];
    if (statusDiff !== 0) return statusDiff;
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  return (
    <div className="space-y-3 p-4">
      {sorted.map((assignment) => {
        const color = getSubjectColor(assignment.subject, data.curriculum);
        const { label: dueDateLabel, urgency } = formatDueDate(
          assignment.dueDate
        );
        const priority = priorityConfig[assignment.priority];
        const statusInfo = statusConfig[assignment.status];
        const isCompleted = assignment.status === "completed";

        return (
          <div
            key={assignment.id}
            className={`rounded-lg border bg-card transition-opacity ${isCompleted ? "opacity-60" : "opacity-100"}`}
            style={{ borderLeftWidth: 4, borderLeftColor: color }}
          >
            <div className="flex items-start gap-3 p-3">
              <button
                aria-label={`Toggle status for ${assignment.title}`}
                className={`mt-0.5 flex-none text-lg leading-none transition-colors hover:scale-110 ${statusInfo.classes}`}
                onClick={() => onToggleStatus(assignment.id)}
                type="button"
              >
                {statusInfo.icon}
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-sm font-semibold ${isCompleted ? "line-through text-muted-foreground" : ""}`}
                  >
                    {assignment.title}
                  </span>
                  <span
                    className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white"
                    style={{ backgroundColor: color }}
                  >
                    {assignment.subject}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${priority.classes}`}
                  >
                    {priority.label}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                  {assignment.description}
                </p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs">
                  <span className={urgencyClasses[urgency]}>
                    {dueDateLabel}
                  </span>
                  <span className="text-muted-foreground">
                    ~{assignment.estimatedMinutes} min
                  </span>
                </div>
                {assignment.topics.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {assignment.topics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function InsightsTab({ data }: { data: HomeworkData }) {
  const total = data.assignments.length;
  const completed = data.assignments.filter(
    (a) => a.status === "completed"
  ).length;
  const inProgress = data.assignments.filter(
    (a) => a.status === "in-progress"
  ).length;
  const pending = data.assignments.filter((a) => a.status === "pending").length;
  const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;

  const totalMinutes = data.assignments
    .filter((a) => a.status !== "completed")
    .reduce((sum, a) => sum + a.estimatedMinutes, 0);
  const totalHours = Math.floor(totalMinutes / 60);
  const remainingMins = totalMinutes % 60;

  const subjectStats = data.curriculum.map((subject) => {
    const subjectAssignments = data.assignments.filter(
      (a) => a.subject.toLowerCase() === subject.name.toLowerCase()
    );
    const doneCount = subjectAssignments.filter(
      (a) => a.status === "completed"
    ).length;
    return {
      name: subject.name,
      color: subject.color,
      total: subjectAssignments.length,
      done: doneCount,
      pct:
        subjectAssignments.length > 0
          ? Math.round((doneCount / subjectAssignments.length) * 100)
          : 0,
    };
  });

  const upcoming = [...data.assignments]
    .filter((a) => a.status !== "completed")
    .sort(
      (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    )
    .slice(0, 4);

  const circumference = 2 * Math.PI * 36;
  const dashOffset = circumference - (completionPct / 100) * circumference;

  return (
    <div className="space-y-4 p-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center gap-4 rounded-lg border bg-card p-4">
          <svg className="-rotate-90" height="88" viewBox="0 0 88 88" width="88">
            <circle
              className="text-muted/30"
              cx="44"
              cy="44"
              fill="none"
              r="36"
              stroke="currentColor"
              strokeWidth="8"
            />
            <circle
              className="transition-all duration-700"
              cx="44"
              cy="44"
              fill="none"
              r="36"
              stroke={completionPct >= 80 ? "#10B981" : completionPct >= 50 ? "#F59E0B" : "#3B82F6"}
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              strokeWidth="8"
            />
          </svg>
          <div>
            <div className="text-2xl font-bold">{completionPct}%</div>
            <div className="text-xs text-muted-foreground">Complete</div>
            <div className="mt-1 text-xs">
              <span className="text-green-500">{completed} done</span>
              {" · "}
              <span className="text-blue-500">{inProgress} active</span>
              {" · "}
              <span className="text-muted-foreground">{pending} pending</span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border bg-card p-4">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Time Remaining
          </div>
          <div className="mt-1 text-2xl font-bold">
            {totalHours > 0 ? `${totalHours}h ` : ""}
            {remainingMins}m
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            Across {pending + inProgress} assignments
          </div>
          <div className="mt-2 text-xs">
            <span className="text-amber-500">
              {data.assignments.filter((a) => a.priority === "high" && a.status !== "completed").length} high priority
            </span>
          </div>
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Progress by Subject
        </div>
        <div className="space-y-3">
          {subjectStats.map((s) => (
            <div key={s.name}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium">
                  <span
                    className="inline-block size-2 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.name}
                </span>
                <span className="text-muted-foreground">
                  {s.done}/{s.total}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${s.pct}%`, backgroundColor: s.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4">
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Upcoming Deadlines
        </div>
        <div className="space-y-2">
          {upcoming.map((a) => {
            const color = getSubjectColor(a.subject, data.curriculum);
            const { label, urgency } = formatDueDate(a.dueDate);
            return (
              <div key={a.id} className="flex items-center gap-2 text-xs">
                <span
                  className="inline-block size-2 flex-none rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="flex-1 truncate font-medium">{a.title}</span>
                <span className={urgencyClasses[urgency]}>{label}</span>
              </div>
            );
          })}
          {upcoming.length === 0 && (
            <div className="text-xs text-muted-foreground">
              All assignments completed!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function RoadmapTab({
  data,
}: {
  data: HomeworkData;
}) {
  const today = new Date();

  return (
    <div className="space-y-0 p-4">
      {data.roadmap.map((week, index) => {
        const weekAssignments = data.assignments.filter((a) =>
          week.assignments.includes(a.id)
        );
        const doneCount = weekAssignments.filter(
          (a) => a.status === "completed"
        ).length;
        const isFirst = index === 0;

        return (
          <div key={week.label} className="relative flex gap-4">
            <div className="flex flex-col items-center">
              <div
                className={`z-10 flex size-8 flex-none items-center justify-center rounded-full border-2 text-xs font-bold ${
                  isFirst
                    ? "border-blue-500 bg-blue-500 text-white"
                    : doneCount === weekAssignments.length && weekAssignments.length > 0
                    ? "border-green-500 bg-green-500 text-white"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                {index + 1}
              </div>
              {index < data.roadmap.length - 1 && (
                <div className="mt-1 h-full w-0.5 bg-border" />
              )}
            </div>

            <div className="mb-6 min-w-0 flex-1 rounded-lg border bg-card p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{week.label}</span>
                {isFirst && (
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                    Current
                  </span>
                )}
                <span className="ml-auto text-xs text-muted-foreground">
                  {week.dateRange}
                </span>
              </div>
              <div className="mt-1 text-xs font-medium text-muted-foreground">
                Focus: {week.focus}
              </div>

              {week.milestones.length > 0 && (
                <div className="mt-2 space-y-1">
                  {week.milestones.map((milestone) => (
                    <div
                      key={milestone}
                      className="flex items-start gap-1.5 text-xs"
                    >
                      <span className="mt-0.5 text-blue-500">▸</span>
                      <span>{milestone}</span>
                    </div>
                  ))}
                </div>
              )}

              {weekAssignments.length > 0 && (
                <div className="mt-3 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Assignments ({doneCount}/{weekAssignments.length} done)
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all duration-500"
                      style={{
                        width: `${weekAssignments.length > 0 ? (doneCount / weekAssignments.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {weekAssignments.map((a) => {
                      const color = getSubjectColor(a.subject, data.curriculum);
                      return (
                        <span
                          key={a.id}
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${a.status === "completed" ? "opacity-50 line-through" : ""}`}
                          style={{
                            backgroundColor: `${color}20`,
                            color: color,
                          }}
                        >
                          {a.title}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CurriculumTab({ data }: { data: HomeworkData }) {
  const [expandedUnit, setExpandedUnit] = useState<string | null>(null);

  return (
    <div className="space-y-4 p-4">
      {data.curriculum.map((subject) => {
        const totalTopics = subject.units.reduce(
          (sum, u) => sum + u.topics.length,
          0
        );
        const completedTopics = subject.units.reduce(
          (sum, u) => sum + Math.min(u.completedTopics, u.topics.length),
          0
        );
        const pct =
          totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

        return (
          <div
            key={subject.name}
            className="overflow-hidden rounded-lg border bg-card"
          >
            <div
              className="px-4 py-3"
              style={{ backgroundColor: `${subject.color}18` }}
            >
              <div className="flex items-center gap-2">
                <span
                  className="size-3 rounded-full"
                  style={{ backgroundColor: subject.color }}
                />
                <span
                  className="font-bold"
                  style={{ color: subject.color }}
                >
                  {subject.name}
                </span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {completedTopics}/{totalTopics} topics
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/50 dark:bg-black/20">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: subject.color }}
                />
              </div>
            </div>

            <div className="divide-y divide-border">
              {subject.units.map((unit) => {
                const unitKey = `${subject.name}-${unit.name}`;
                const isExpanded = expandedUnit === unitKey;
                const unitPct =
                  unit.topics.length > 0
                    ? Math.round(
                        (Math.min(unit.completedTopics, unit.topics.length) /
                          unit.topics.length) *
                          100
                      )
                    : 0;

                return (
                  <div key={unit.name}>
                    <button
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm transition-colors hover:bg-muted/50"
                      onClick={() =>
                        setExpandedUnit(isExpanded ? null : unitKey)
                      }
                      type="button"
                    >
                      <span className="flex-1 font-medium">{unit.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {unitPct}%
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {isExpanded ? "▲" : "▼"}
                      </span>
                    </button>
                    {isExpanded && (
                      <div className="flex flex-wrap gap-1.5 px-4 pb-3">
                        {unit.topics.map((topic, i) => {
                          const isDone =
                            i < Math.min(unit.completedTopics, unit.topics.length);
                          return (
                            <span
                              key={topic}
                              className={`rounded-full px-2.5 py-1 text-xs font-medium transition-all ${
                                isDone
                                  ? "bg-green-100 text-green-700 line-through opacity-70 dark:bg-green-900/30 dark:text-green-400"
                                  : "bg-muted text-foreground"
                              }`}
                            >
                              {isDone ? "✓ " : ""}{topic}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function HomeworkDashboard({
  data,
  onSaveContent,
  isCurrentVersion,
  status,
}: {
  data: HomeworkData;
  onSaveContent: (content: string, debounce: boolean) => void;
  isCurrentVersion: boolean;
  status: "streaming" | "idle";
}) {
  const [activeTab, setActiveTab] = useState<Tab>("assignments");

  const handleToggleStatus = (id: string) => {
    if (!isCurrentVersion || status === "streaming") return;

    const cycleStatus: Record<AssignmentStatus, AssignmentStatus> = {
      pending: "in-progress",
      "in-progress": "completed",
      completed: "pending",
    };

    const updated: HomeworkData = {
      ...data,
      assignments: data.assignments.map((a) =>
        a.id === id ? { ...a, status: cycleStatus[a.status] } : a
      ),
    };

    onSaveContent(JSON.stringify(updated, null, 2), false);
  };

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "assignments", label: "Assignments", icon: "📋" },
    { id: "insights", label: "Insights", icon: "📊" },
    { id: "roadmap", label: "Roadmap", icon: "🗺" },
    { id: "curriculum", label: "Curriculum", icon: "🎓" },
  ];

  const completedCount = data.assignments.filter(
    (a) => a.status === "completed"
  ).length;
  const totalCount = data.assignments.length;

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border/50 px-4 pb-3 pt-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-foreground">{data.title}</h2>
            <p className="text-xs text-muted-foreground">
              {completedCount}/{totalCount} assignments complete
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-xs">
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-green-500 transition-all duration-500"
                  style={{
                    width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%`,
                  }}
                />
              </div>
              <span className="text-muted-foreground">
                {totalCount > 0
                  ? Math.round((completedCount / totalCount) * 100)
                  : 0}
                %
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3 flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
              onClick={() => setActiveTab(tab.id)}
              type="button"
            >
              <span>{tab.icon}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === "assignments" && (
          <AssignmentsTab data={data} onToggleStatus={handleToggleStatus} />
        )}
        {activeTab === "insights" && <InsightsTab data={data} />}
        {activeTab === "roadmap" && <RoadmapTab data={data} />}
        {activeTab === "curriculum" && <CurriculumTab data={data} />}
      </div>
    </div>
  );
}

export const homeworkArtifact = new Artifact<"homework">({
  kind: "homework",
  description:
    "Useful for homework assignment tracking with insights, roadmaps, and curriculum.",
  onStreamPart: ({ streamPart, setArtifact }) => {
    if (streamPart.type === "data-homeworkDelta") {
      setArtifact((draft) => ({
        ...draft,
        content: streamPart.data,
        isVisible:
          draft.status === "streaming" && draft.content.length > 200
            ? true
            : draft.isVisible,
        status: "streaming",
      }));
    }
  },
  content: ({ content, isLoading, onSaveContent, isCurrentVersion, status }) => {
    if (isLoading) {
      return <DocumentSkeleton artifactKind="text" />;
    }

    const data = parseHomeworkData(content);

    if (!data) {
      return (
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
          {status === "streaming" ? "Generating homework plan..." : "Unable to load homework data."}
        </div>
      );
    }

    return (
      <HomeworkDashboard
        data={data}
        isCurrentVersion={isCurrentVersion}
        onSaveContent={onSaveContent}
        status={status}
      />
    );
  },
  actions: [
    {
      icon: <CopyIcon size={18} />,
      description: "Copy JSON to clipboard",
      onClick: ({ content }) => {
        navigator.clipboard.writeText(content);
        toast.success("Copied to clipboard!");
      },
    },
  ],
  toolbar: [
    {
      icon: <span className="text-sm">➕</span>,
      description: "Add assignment",
      onClick: ({ sendMessage }) => {
        sendMessage({
          role: "user",
          parts: [
            {
              type: "text",
              text: "Please add a new assignment to this homework plan.",
            },
          ],
        });
      },
    },
    {
      icon: <span className="text-sm">🗓</span>,
      description: "Extend roadmap by one week",
      onClick: ({ sendMessage }) => {
        sendMessage({
          role: "user",
          parts: [
            {
              type: "text",
              text: "Extend the roadmap by one additional week with appropriate assignments and milestones.",
            },
          ],
        });
      },
    },
  ],
});
