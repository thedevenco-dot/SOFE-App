import { DATABASE_INDEX_DEFINITIONS, createAllIndexes } from './create-indexes';

describe('Database Index Migration Definitions', () => {
  it('registers all 37 collections with exact matching schema collection names', () => {
    expect(DATABASE_INDEX_DEFINITIONS.length).toBe(37);
    const seenCollections = new Set<string>();

    for (const def of DATABASE_INDEX_DEFINITIONS) {
      expect(seenCollections.has(def.collectionName)).toBe(false);
      seenCollections.add(def.collectionName);

      const schemaCollection = def.schema.get('collection');
      if (schemaCollection) {
        expect(schemaCollection).toBe(def.collectionName);
      }
    }
  });

  it('declares critical unique and query indexes across key learner and webhook collections', () => {
    const byName = new Map(DATABASE_INDEX_DEFINITIONS.map((d) => [d.collectionName, d.schema]));

    const hasIndex = (
      collection: string,
      expectedKey: Record<string, 1 | -1>,
      expectUnique?: boolean,
    ) => {
      const schema = byName.get(collection);
      expect(schema).toBeDefined();
      const indexes = schema!.indexes();
      const found = indexes.find(
        ([key, opts]) =>
          JSON.stringify(key) === JSON.stringify(expectedKey) &&
          (expectUnique === undefined || Boolean(opts?.unique) === expectUnique),
      );
      expect(found).toBeDefined();
    };

    hasIndex('webhookEvents', { provider: 1, eventId: 1 }, true);
    hasIndex('pointsLedger', { userId: 1, createdAt: -1 });
    hasIndex('enrollments', { userId: 1, courseId: 1 }, true);
    hasIndex('enrollments', { userId: 1, status: 1, 'progress.lastAccessedAt': -1 });
    hasIndex('lessonProgress', { userId: 1, lessonId: 1 }, true);
    hasIndex('lessonProgress', { userId: 1, courseId: 1, status: 1 });
    hasIndex('practiceAttempts', { userId: 1, passed: 1, quizId: 1 });
    hasIndex('practiceSchedule', { userId: 1, dateKey: 1 }, true);
    hasIndex('dailyPlans', { userId: 1, dateKey: 1 }, true);
    hasIndex('streakDays', { userId: 1, dateKey: 1 }, true);
    hasIndex('notifications', { userId: 1, readAt: 1, createdAt: -1 });
    hasIndex('rewardRedemptions', { idempotencyKey: 1 }, true);
    hasIndex('userAchievements', { userId: 1, achievementId: 1 }, true);
    hasIndex('bookmarks', { userId: 1, targetType: 1, targetId: 1 }, true);
    hasIndex('topicFollows', { userId: 1, topicId: 1 }, true);
  });

  it('fails fast in production when MONGODB_URI or MONGODB_DB_NAME is missing or dev-targeted', async () => {
    const origNodeEnv = process.env['NODE_ENV'];
    const origUri = process.env['MONGODB_URI'];
    const origDb = process.env['MONGODB_DB_NAME'];

    try {
      process.env['NODE_ENV'] = 'production';
      delete process.env['MONGODB_URI'];
      delete process.env['MONGODB_DB_NAME'];

      await expect(createAllIndexes({ silent: true })).rejects.toThrow(/MONGODB_URI/);

      await expect(
        createAllIndexes({
          uri: 'mongodb://user:supersecretpass@host:27017/sofe_dev',
          dbName: 'sofe_prod',
          silent: true,
        }),
      ).rejects.toThrow(/MONGODB_URI/);
    } finally {
      process.env['NODE_ENV'] = origNodeEnv;
      if (origUri !== undefined) process.env['MONGODB_URI'] = origUri;
      else delete process.env['MONGODB_URI'];
      if (origDb !== undefined) process.env['MONGODB_DB_NAME'] = origDb;
      else delete process.env['MONGODB_DB_NAME'];
    }
  });
});
