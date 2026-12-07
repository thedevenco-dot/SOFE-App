import {
  flattenPublishedCourseLessons,
  resolveAdjacentLessons,
  resolveResumeLessonId,
} from './learning-helpers';
import type { ApiModuleOutline } from './api-client';

const unsortedModules: ApiModuleOutline[] = [
  {
    id: 'mod-2',
    title: 'Module 2: Scale',
    order: 2,
    lessons: [
      {
        id: 'les-m2-2',
        title: 'Unit Economics Quiz',
        type: 'quiz',
        order: 2,
        isFreePreview: false,
      },
      {
        id: 'les-m2-1',
        title: 'Pricing Strategy',
        type: 'reading',
        order: 1,
        isFreePreview: true,
      },
    ],
  },
  {
    id: 'mod-1',
    title: 'Module 1: Foundations',
    order: 1,
    lessons: [
      {
        id: 'les-m1-2',
        title: 'Locked Video Deep Dive',
        type: 'video',
        order: 2,
        isFreePreview: false,
      },
      {
        id: 'les-m1-1',
        title: 'Intro Preview',
        type: 'reading',
        order: 1,
        isFreePreview: true,
      },
    ],
  },
];

describe('learning-helpers (Phase 3.5 navigation & resume)', () => {
  it('orders published modules and lessons strictly by order and skips draft/archived entries', () => {
    const withUnpublished = [
      ...unsortedModules,
      {
        id: 'mod-3',
        title: 'Module 3: Draft',
        order: 3,
        lessons: [
          {
            id: 'les-draft',
            title: 'Unpublished Draft',
            type: 'reading',
            order: 1,
            isFreePreview: true,
            status: 'draft',
          } as unknown as ApiModuleOutline['lessons'][number],
        ],
      },
    ];

    const flat = flattenPublishedCourseLessons(withUnpublished);
    expect(flat.map((item) => item.lessonId)).toEqual([
      'les-m1-1',
      'les-m1-2',
      'les-m2-1',
      'les-m2-2',
    ]);
  });

  it('resolves Previous/Next boundaries accurately for enrolled learners', () => {
    const first = resolveAdjacentLessons(unsortedModules, 'les-m1-1', true);
    expect(first.currentPosition).toBe(1);
    expect(first.totalPublishedLessons).toBe(4);
    expect(first.previousLesson).toBeNull();
    expect(first.nextLesson?.lessonId).toBe('les-m1-2');

    const middle = resolveAdjacentLessons(unsortedModules, 'les-m2-1', true);
    expect(middle.currentPosition).toBe(3);
    expect(middle.previousLesson?.lessonId).toBe('les-m1-2');
    expect(middle.nextLesson?.lessonId).toBe('les-m2-2');

    const last = resolveAdjacentLessons(unsortedModules, 'les-m2-2', true);
    expect(last.currentPosition).toBe(4);
    expect(last.previousLesson?.lessonId).toBe('les-m2-1');
    expect(last.nextLesson).toBeNull();
  });

  it('restricts preview navigation exclusively to free-preview lessons and never links locked lessons', () => {
    const previewFirst = resolveAdjacentLessons(unsortedModules, 'les-m1-1', false);
    expect(previewFirst.previousLesson).toBeNull();
    expect(previewFirst.nextLesson?.lessonId).toBe('les-m2-1');
    expect(previewFirst.nextLockedLesson?.lessonId).toBe('les-m1-2');

    const previewLast = resolveAdjacentLessons(unsortedModules, 'les-m2-1', false);
    expect(previewLast.previousLesson?.lessonId).toBe('les-m1-1');
    expect(previewLast.nextLesson).toBeNull();
    expect(previewLast.nextLockedLesson?.lessonId).toBe('les-m2-2');
  });

  it('resumes saved valid published lesson and falls back when saved lesson is missing or unpublished', () => {
    expect(resolveResumeLessonId(unsortedModules, 'les-m2-1', true)).toEqual({
      lessonId: 'les-m2-1',
      usedFallback: false,
    });

    expect(
      resolveResumeLessonId(
        unsortedModules,
        { _id: 'unpublished-or-deleted-id', title: 'Old Lesson' },
        true,
      ),
    ).toEqual({
      lessonId: 'les-m1-1',
      usedFallback: true,
    });

    expect(resolveResumeLessonId(unsortedModules, null, true)).toEqual({
      lessonId: 'les-m1-1',
      usedFallback: false,
    });
  });
});
