export type HistoryTabMode = 'obrolan' | 'studio';

export interface HistoryConversationLite {
  id: string;
  title: string;
  previewText: string;
  archived?: boolean;
  pinned?: boolean;
}

export interface HistoryStudioLite {
  id: string;
  name: string;
  goal: string;
  template: string;
  archived?: boolean;
  pinned?: boolean;
}

export function filterHistoryConversations<T extends HistoryConversationLite>(
  conversations: T[],
  query: string
): T[] {
  const q = query.trim().toLowerCase();
  const visible = conversations.filter((c) => !c.archived);
  const filtered = q
    ? visible.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.previewText.toLowerCase().includes(q)
      )
    : visible;
  return [...filtered].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
}

export function filterHistoryStudioProjects<T extends HistoryStudioLite>(
  projects: T[],
  query: string
): T[] {
  const q = query.trim().toLowerCase();
  const visible = projects.filter((p) => !p.archived);
  const filtered = q
    ? visible.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.goal.toLowerCase().includes(q) ||
          p.template.toLowerCase().includes(q)
      )
    : visible;
  return [...filtered].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
}
