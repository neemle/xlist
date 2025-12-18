import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/**/*.e2e-spec.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  setupFiles: ['<rootDir>/setup-env.ts'],
  collectCoverage: true,
  collectCoverageFrom: ['<rootDir>/../src/**/*.ts'],
  coverageDirectory: '<rootDir>/../coverage/e2e',
};

export default config;
