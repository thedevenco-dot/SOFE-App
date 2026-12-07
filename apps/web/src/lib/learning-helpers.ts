import type {
  ApiCurriculumLesson,
  ApiCurriculumModule,
  ApiEnrollment,
  ApiLessonOutline,
  ApiModuleOutline,
} from './api-client';

export type AnyOutlineModule = ApiModuleOutline | ApiCurriculumModule;
export type AnyOutlineLesson = ApiLessonOutline | ApiCurriculumLesson;

export interface OrderedPublishedLesson {
  lessonId: string;
  moduleId: string;
  moduleTitle: string;
  lesson: AnyOutlineLesson;
}

export interface AdjacentLessonsResult {
  totalPublishedLessons: number;
  currentPosition: number;
  currentModule: AnyOutlineModule | null;
  previousLesson: OrderedPublishedLesson | null;
  nextLesson: OrderedPublishedLesson | null;
  nextLockedLesson: OrderedPublishedLesson | null;
}

export function getEntityId(entity: { id?: string; _id?: string } | null | undefined): string {
  if (!entity) return '';
  return entity.id || entity._id || '';
}

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function toNonNegativeInt(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
}

export function sortModulesAndLessons<T extends AnyOutlineModule>(
  modules: T[] | undefined | null,
): T[] {
  if (!Array.isArray(modules)) return [];
  return [...modules]
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((mod) => ({
      ...mod,
      lessons: [...(mod.lessons || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    }));
}

function isPublishedLessonEntry(lesson: AnyOutlineLesson): boolean {
  const maybeStatus = (lesson as { status?: string }).status;
  // Course outline entries omit status (backend already filters status: 'published').
  // Curriculum entries use `status` for progress ('not_started' | 'in_progress' | 'completed').
  if (maybeStatus === 'draft' || maybeStatus === 'archived') {
    return false;
  }
  return Boolean(getEntityId(lesson as { id?: string; _id?: string }));
}

export function flattenPublishedCourseLessons(
  modules: AnyOutlineModule[] | undefined | null,
): OrderedPublishedLesson[] {
  const sorted = sortModulesAndLessons(modules);
  const flat: OrderedPublishedLesson[] = [];

  for (let mIdx = 0; mIdx < sorted.length; mIdx += 1) {
    const mod = sorted[mIdx];
    const moduleId = getEntityId(mod as { id?: string; _id?: string }) || `mod-${mIdx}`;
    for (const lesson of mod.lessons || []) {
      if (!isPublishedLessonEntry(lesson)) continue;
      const lessonId = getEntityId(lesson as { id?: string; _id?: string });
      flat.push({
        lessonId,
        moduleId,
        moduleTitle: mod.title,
        lesson,
      });
    }
  }

  return flat;
}

export function isLessonAccessible(lesson: AnyOutlineLesson, isEnrolled: boolean): boolean {
  if (!isPublishedLessonEntry(lesson)) return false;
  return isEnrolled || Boolean(lesson.isFreePreview);
}

export function resolveAdjacentLessons(
  modules: AnyOutlineModule[] | undefined | null,
  currentLessonId: string,
  isEnrolled: boolean,
): AdjacentLessonsResult {
  const sorted = sortModulesAndLessons(modules);
  const flat = flattenPublishedCourseLessons(sorted);
  const currentIdx = flat.findIndex((entry) => entry.lessonId === currentLessonId);

  if (currentIdx === -1) {
    return {
      totalPublishedLessons: flat.length,
      currentPosition: -1,
      currentModule: null,
      previousLesson: null,
      nextLesson: null,
      nextLockedLesson: null,
    };
  }

  let previousLesson: OrderedPublishedLesson | null = null;
  for (let i = currentIdx - 1; i >= 0; i -= 1) {
    if (isLessonAccessible(flat[i].lesson, isEnrolled)) {
      previousLesson = flat[i];
      break;
    }
  }

  let nextLesson: OrderedPublishedLesson | null = null;
  let nextLockedLesson: OrderedPublishedLesson | null = null;
  for (let i = currentIdx + 1; i < flat.length; i += 1) {
    if (isLessonAccessible(flat[i].lesson, isEnrolled)) {
      nextLesson = flat[i];
      break;
    } else if (!nextLockedLesson) {
      nextLockedLesson = flat[i];
    }
  }

  const currentModule =
    sorted.find((mod) =>
      (mod.lessons || []).some(
        (l) => getEntityId(l as { id?: string; _id?: string }) === currentLessonId,
      ),
    ) || null;

  return {
    totalPublishedLessons: flat.length,
    currentPosition: currentIdx + 1,
    currentModule,
    previousLesson,
    nextLesson,
    nextLockedLesson,
  };
}

export function resolveResumeLessonId(
  modules: AnyOutlineModule[] | undefined | null,
  lastLessonRef: NonNullable<ApiEnrollment['progress']>['lastLessonId'] | null | undefined,
  isEnrolled: boolean,
): { lessonId: string | null; usedFallback: boolean } {
  const flat = flattenPublishedCourseLessons(modules);
  const accessible = flat.filter((entry) => isLessonAccessible(entry.lesson, isEnrolled));

  const candidateId =
    typeof lastLessonRef === 'string'
      ? lastLessonRef
      : lastLessonRef
        ? getEntityId(lastLessonRef)
        : '';

  if (candidateId && accessible.some((entry) => entry.lessonId === candidateId)) {
    return { lessonId: candidateId, usedFallback: false };
  }

  const fallbackId = accessible[0]?.lessonId || null;
  return {
    lessonId: fallbackId,
    usedFallback: Boolean(candidateId && fallbackId && candidateId !== fallbackId),
  };
}
