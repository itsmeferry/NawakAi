export type SkillStack =
  | 'android-native'
  | 'react-native'
  | 'flutter'
  | 'web-react'
  | 'python'
  | 'multi-stack'
  | 'unknown';

export interface SkillCandidateLike {
  id: string;
  description?: string;
  category?: string;
}

export interface SkillCompatibility {
  compatible: boolean;
  stack: SkillStack;
  reason: string;
}

export interface SkillQualityReport {
  stack: SkillStack;
  evaluatedCount: number;
  compatibleCount: number;
  excludedSkillIds: string[];
  conflictCount: number;
  conflicts: string[];
  compatibilityScore: number;
  status: 'pass' | 'warning' | 'degraded';
}

export interface SkillUsageTelemetry {
  selectedSkillIds: string[];
  loadedSkillIds: string[];
  failedSkillIds: string[];
  excludedSkillIds: string[];
  selectedCount: number;
  loadedCount: number;
  failedCount: number;
  excludedCount: number;
  conflictCount: number;
}

const STACK_PATTERNS: Array<[SkillStack, RegExp]> = [
  ['android-native', /\b(android|kotlin|jetpack compose|compose ui|apk|gradle)\b/i],
  ['react-native', /\b(react native|react-native|expo)\b/i],
  ['flutter', /\b(flutter|dart)\b/i],
  ['web-react', /\b(react(?![\s-]*native)|next\.js|vite|typescript|javascript|pwa|web app|website)\b/i],
  ['python', /\b(python|pytest|fastapi|django|pandas)\b/i],
];

export function inferSkillStack(prompt: string): SkillStack {
  const matches = STACK_PATTERNS
    .filter(([, pattern]) => pattern.test(prompt))
    .map(([stack]) => stack);
  const unique = [...new Set(matches)];
  if (unique.length === 0) return 'unknown';
  if (unique.length > 1) {
    if (unique.includes('android-native') && unique.includes('react-native')) return 'multi-stack';
    if (unique.includes('web-react') && unique.includes('android-native')) return 'multi-stack';
    if (unique.includes('python') && unique.length > 1) return 'multi-stack';
    return unique[0];
  }
  return unique[0];
}

const PYTHON_SKILLS = new Set([
  'python-pro',
  'python-patterns',
  'python-testing-patterns',
  'async-python-patterns',
]);

export function assessSkillCompatibility(
  skill: SkillCandidateLike,
  stack: SkillStack
): SkillCompatibility {
  const id = skill.id.toLowerCase();
  if (stack === 'unknown' || stack === 'multi-stack') {
    return { compatible: true, stack, reason: 'No single-stack exclusion applies.' };
  }
  if (id === 'react-native-architecture' && stack !== 'react-native') {
    return {
      compatible: false,
      stack,
      reason: 'React Native / Expo architecture guidance is not applicable to this non-React-Native task.',
    };
  }
  if (PYTHON_SKILLS.has(id) && stack !== 'python') {
    return {
      compatible: false,
      stack,
      reason: 'Python-specific guidance is excluded because the task does not target Python.',
    };
  }
  if (id === 'frontend-developer' && stack === 'android-native') {
    return {
      compatible: false,
      stack,
      reason: 'React / Next.js frontend guidance is excluded from a native Kotlin / Compose task.',
    };
  }
  if (id === 'mobile-developer' && !['android-native', 'react-native', 'flutter'].includes(stack)) {
    return {
      compatible: false,
      stack,
      reason: 'Mobile implementation guidance is not applicable to the detected non-mobile stack.',
    };
  }
  return { compatible: true, stack, reason: 'Skill is compatible with the detected task stack.' };
}

const EXCLUSIVE_DIRECTIVES: Array<{ label: string; pattern: RegExp }> = [
  { label: 'package manager', pattern: /\b(?:must use|always use|use only|standardize on)\s+(npm|pnpm|yarn|bun)\b/gi },
  { label: 'frontend framework', pattern: /\b(?:must use|always use|use only|standardize on)\s+(react|vue|angular|svelte)\b/gi },
];

export function detectSkillInstructionConflicts(
  skills: Array<{ id: string; content: string }>
): string[] {
  const conflicts: string[] = [];
  for (const directive of EXCLUSIVE_DIRECTIVES) {
    const found = new Map<string, string[]>();
    for (const skill of skills) {
      const matches = [...skill.content.matchAll(directive.pattern)];
      for (const match of matches) {
        const value = (match[1] ?? '').toLowerCase();
        if (!value) continue;
        const ids = found.get(value) ?? [];
        ids.push(skill.id);
        found.set(value, ids);
      }
    }
    if (found.size > 1) {
      const details = [...found.entries()]
        .map(([value, ids]) => `${value} (${[...new Set(ids)].join(', ')})`)
        .join(' vs ');
      conflicts.push(`Conflicting ${directive.label} directives: ${details}.`);
    }
  }
  return conflicts;
}

export function evaluateSkillQuality(params: {
  stack: SkillStack;
  candidates: SkillCandidateLike[];
  compatibleCandidates: SkillCandidateLike[];
  conflicts: string[];
  failedSkillIds: string[];
}): SkillQualityReport {
  const excludedSkillIds = params.candidates
    .filter((candidate) => !params.compatibleCandidates.some((item) => item.id === candidate.id))
    .map((candidate) => candidate.id);
  const evaluatedCount = params.candidates.length;
  const compatibleCount = params.compatibleCandidates.length;
  const compatibilityScore = evaluatedCount === 0
    ? 0
    : Math.round((compatibleCount / evaluatedCount) * 100);
  const status = params.conflicts.length > 0 || excludedSkillIds.length > 0
    ? 'warning'
    : compatibleCount === 0 || params.failedSkillIds.length > 0
      ? 'degraded'
      : 'pass';
  return {
    stack: params.stack,
    evaluatedCount,
    compatibleCount,
    excludedSkillIds,
    conflictCount: params.conflicts.length,
    conflicts: params.conflicts,
    compatibilityScore,
    status,
  };
}

export function createSkillUsageTelemetry(params: {
  selectedSkillIds: string[];
  loadedSkillIds: string[];
  failedSkillIds: string[];
  excludedSkillIds: string[];
  conflictCount: number;
}): SkillUsageTelemetry {
  const selectedSkillIds = [...new Set(params.selectedSkillIds)];
  const loadedSkillIds = [...new Set(params.loadedSkillIds)];
  const failedSkillIds = [...new Set(params.failedSkillIds)];
  const excludedSkillIds = [...new Set(params.excludedSkillIds)];
  return {
    selectedSkillIds,
    loadedSkillIds,
    failedSkillIds,
    excludedSkillIds,
    selectedCount: selectedSkillIds.length,
    loadedCount: loadedSkillIds.length,
    failedCount: failedSkillIds.length,
    excludedCount: excludedSkillIds.length,
    conflictCount: params.conflictCount,
  };
}
