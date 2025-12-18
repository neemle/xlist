import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/**/*.spec.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  collectCoverage: true,
  collectCoverageFrom: ['<rootDir>/../src/**/*.ts'],
  coverageDirectory: '<rootDir>/../coverage/unit',
  passWithNoTests: true
};

export default config;

