process.env.DB_PATH = process.env.DB_PATH ?? ':memory:';
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-secret';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '24h';
process.env.PORT = process.env.PORT ?? '3000';

