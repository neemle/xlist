import { appConfig } from './app.config';
import { API_BASE_URL } from './core/api/api-base-url.token';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValueProvider(value: unknown): value is { provide: unknown; useValue: unknown } {
  return isRecord(value) && 'provide' in value && 'useValue' in value;
}

describe('appConfig', () => {
  it('sets API_BASE_URL to /api', () => {
    let foundValue: unknown = undefined;

    for (const provider of appConfig.providers) {
      if (!isValueProvider(provider)) {
        continue;
      }
      if (provider['provide'] !== API_BASE_URL) {
        continue;
      }
      foundValue = provider['useValue'];
      break;
    }

    expect(foundValue).toBe('/api');
  });
});
