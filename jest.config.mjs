import nextJest from 'next/jest.js';

const createJestConfig = nextJest({ dir: './' });

const config = createJestConfig({
  testEnvironment: 'node',
  // Hashing passwords is slow on purpose, and slower when the machine is busy.
  testTimeout: 30_000,
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/$1' },
  testPathIgnorePatterns: ['<rootDir>/.next/', '<rootDir>/node_modules/'],
});

const withoutRealDatabase = async () => {
  const ready = await config();
  // A real database must not be what the tests write to, wherever its address came from. See __tests__/armazenamento.test.ts.
  delete process.env.DATABASE_URL;
  return ready;
};

export default withoutRealDatabase;
