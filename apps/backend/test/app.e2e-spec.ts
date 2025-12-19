import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';

interface AuthResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
  };
}

interface ListDto {
  id: string;
  isTemplate: boolean;
}

interface ListItemDto {
  id: string;
  text: string;
  count: number;
  isChecked: boolean;
}

function uniqueEmail(prefix: string): string {
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
  return `${prefix}-${suffix}@example.com`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readStringField(record: Record<string, unknown>, field: string): string {
  const value = record[field];
  if (typeof value !== 'string') {
    throw new Error(`Expected string field: ${field}`);
  }
  return value;
}

function readBooleanField(record: Record<string, unknown>, field: string): boolean {
  const value = record[field];
  if (typeof value !== 'boolean') {
    throw new Error(`Expected boolean field: ${field}`);
  }
  return value;
}

function readNumberField(record: Record<string, unknown>, field: string): number {
  const value = record[field];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Expected number field: ${field}`);
  }
  return value;
}

function readAuthResponse(body: unknown): AuthResponse {
  if (!isRecord(body)) {
    throw new Error('Expected object body');
  }
  const accessToken = readStringField(body, 'accessToken');
  const userValue = body.user;
  if (!isRecord(userValue)) {
    throw new Error('Expected user object');
  }
  const userId = readStringField(userValue, 'id');
  const email = readStringField(userValue, 'email');
  return { accessToken, user: { id: userId, email } };
}

function readList(body: unknown): ListDto {
  if (!isRecord(body)) {
    throw new Error('Expected list object');
  }
  const id = readStringField(body, 'id');
  const isTemplate = readBooleanField(body, 'isTemplate');
  return { id, isTemplate };
}

function readListItems(body: unknown): ListItemDto[] {
  if (!Array.isArray(body)) {
    throw new Error('Expected items array');
  }
  return body.map((value) => {
    if (!isRecord(value)) {
      throw new Error('Expected item object');
    }
    const id = readStringField(value, 'id');
    const text = readStringField(value, 'text');
    const count = readNumberField(value, 'count');
    const isChecked = readBooleanField(value, 'isChecked');
    return { id, text, count, isChecked };
  });
}

describe('XList API (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    process.env.DB_PATH = ':memory:';
    process.env.JWT_SECRET = 'test-secret';
    process.env.JWT_EXPIRES_IN = '24h';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('rejects unauthenticated list access', async () => {
    await request(app.getHttpServer()).get('/api/lists').expect(401);
  });

  it('serves Swagger UI and OpenAPI JSON', async () => {
    const docsRes = await request(app.getHttpServer())
      .get('/api/docs')
      .set('Accept', 'text/html')
      .redirects(1)
      .expect(200);

    expect(docsRes.text.toLowerCase().includes('swagger')).toBe(true);

    const jsonRes = await request(app.getHttpServer()).get('/api/docs-json').expect(200);
    const body: unknown = jsonRes.body;
    if (!isRecord(body)) {
      throw new Error('Expected OpenAPI object');
    }

    const openapi = readStringField(body, 'openapi');
    expect(openapi.startsWith('3.')).toBe(true);

    const pathsValue = body.paths;
    if (!isRecord(pathsValue)) {
      throw new Error('Expected OpenAPI paths object');
    }
    expect(Object.keys(pathsValue).includes('/api/auth/login')).toBe(true);
    expect(Object.keys(pathsValue).includes('/api/lists')).toBe(true);
  });

  it('registers and logs in', async () => {
    const email = uniqueEmail('user');
    const password = 'password-123';

    const registerRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ email, password })
      .expect(201);

    const registerBody = readAuthResponse(registerRes.body);
    expect(registerBody.accessToken).toBeTruthy();
    expect(registerBody.user.email).toBe(email);

    const loginRes = await request(app.getHttpServer()).post('/api/auth/login').send({ email, password }).expect(201);
    const loginBody = readAuthResponse(loginRes.body);
    expect(loginBody.accessToken).toBeTruthy();
    expect(loginBody.user.email).toBe(email);
  });

  it('rejects duplicate registration', async () => {
    const email = uniqueEmail('dupe');
    const password = 'password-123';

    await request(app.getHttpServer()).post('/api/auth/register').send({ email, password }).expect(201);
    await request(app.getHttpServer()).post('/api/auth/register').send({ email, password }).expect(400);
  });

  it('rejects invalid login', async () => {
    const email = uniqueEmail('login');
    const password = 'password-123';

    await request(app.getHttpServer()).post('/api/auth/register').send({ email, password }).expect(201);
    await request(app.getHttpServer()).post('/api/auth/login').send({ email, password: 'wrong-password' }).expect(401);
  });

  it('creates lists, items, template actions, and extract actions', async () => {
    const email = uniqueEmail('flow');
    const password = 'password-123';

    const registerRes = await request(app.getHttpServer()).post('/api/auth/register').send({ email, password }).expect(201);
    const { accessToken } = readAuthResponse(registerRes.body);

    const auth = { Authorization: `Bearer ${accessToken}` };

    const listRes = await request(app.getHttpServer())
      .post('/api/lists')
      .set(auth)
      .send({ title: 'Groceries' })
      .expect(201);
    const list = readList(listRes.body);
    const listId = list.id;

    await request(app.getHttpServer()).get(`/api/lists/${listId}`).set(auth).expect(200);

    const updatedListRes = await request(app.getHttpServer())
      .put(`/api/lists/${listId}`)
      .set(auth)
      .send({ title: 'Groceries (updated)' })
      .expect(200);
    expect(isRecord(updatedListRes.body) ? readStringField(updatedListRes.body, 'title') : '').toBe('Groceries (updated)');

    const lists01Res = await request(app.getHttpServer()).get('/api/lists?isTemplate=0').set(auth).expect(200);
    expect(Array.isArray(lists01Res.body)).toBe(true);
    if (!Array.isArray(lists01Res.body)) {
      throw new Error('Expected lists array');
    }
    const list01Found = lists01Res.body.some((value) => isRecord(value) && readStringField(value, 'id') === listId);
    expect(list01Found).toBe(true);

    const templates01Res = await request(app.getHttpServer()).get('/api/lists?isTemplate=1').set(auth).expect(200);
    expect(Array.isArray(templates01Res.body)).toBe(true);
    if (!Array.isArray(templates01Res.body)) {
      throw new Error('Expected templates array');
    }
    expect(templates01Res.body).toHaveLength(0);

    const listsBoolRes = await request(app.getHttpServer()).get('/api/lists?isTemplate=false').set(auth).expect(200);
    expect(Array.isArray(listsBoolRes.body)).toBe(true);
    if (!Array.isArray(listsBoolRes.body)) {
      throw new Error('Expected lists array');
    }
    const listFound = listsBoolRes.body.some((value) => isRecord(value) && readStringField(value, 'id') === listId);
    expect(listFound).toBe(true);

    await request(app.getHttpServer()).get('/api/lists?isTemplate=2').set(auth).expect(400);

    await request(app.getHttpServer()).get('/api/lists/search').set(auth).expect(400);
    const listSearchRes = await request(app.getHttpServer()).get('/api/lists/search?q=Groc').set(auth).expect(200);
    const listsSearchBody = listSearchRes.body;
    expect(Array.isArray(listsSearchBody)).toBe(true);
    if (!Array.isArray(listsSearchBody)) {
      throw new Error('Expected lists array');
    }
    const found = listsSearchBody.some((value) => isRecord(value) && readStringField(value, 'id') === listId);
    expect(found).toBe(true);

    const item1Res = await request(app.getHttpServer())
      .post(`/api/lists/${listId}/items`)
      .set(auth)
      .send({ text: 'Milk', count: 2 })
      .expect(201);
    const item1 = readListItems([item1Res.body])[0];
    if (!item1) {
      throw new Error('Missing item1');
    }
    expect(item1.count).toBe(2);
    const item1Id = item1.id;

    const item2Res = await request(app.getHttpServer())
      .post(`/api/lists/${listId}/items`)
      .set(auth)
      .send({ text: 'Bread' })
      .expect(201);
    const item2 = readListItems([item2Res.body])[0];
    if (!item2) {
      throw new Error('Missing item2');
    }
    expect(item2.count).toBe(1);
    const item2Id = item2.id;

    const item3Res = await request(app.getHttpServer())
      .post(`/api/lists/${listId}/items`)
      .set(auth)
      .send({ text: 'Cheese', count: 3 })
      .expect(201);
    const item3 = readListItems([item3Res.body])[0];
    if (!item3) {
      throw new Error('Missing item3');
    }
    expect(item3.count).toBe(3);
    const item3Id = item3.id;

    await request(app.getHttpServer())
      .post(`/api/lists/${listId}/items`)
      .set(auth)
      .send({ text: 'Invalid', count: 0 })
      .expect(400);

    const listItemsRes = await request(app.getHttpServer()).get(`/api/lists/${listId}/items`).set(auth).expect(200);
    const listItems = readListItems(listItemsRes.body);
    const itemIds = listItems.map((i) => i.id);
    expect(itemIds.includes(item1Id)).toBe(true);
    expect(itemIds.includes(item2Id)).toBe(true);
    expect(itemIds.includes(item3Id)).toBe(true);

    await request(app.getHttpServer())
      .put(`/api/items/${item1Id}`)
      .set(auth)
      .send({ isChecked: true })
      .expect(200);

    await request(app.getHttpServer())
      .put(`/api/items/${item2Id}`)
      .set(auth)
      .send({ count: 7 })
      .expect(200);

    await request(app.getHttpServer())
      .put(`/api/items/${item2Id}`)
      .set(auth)
      .send({ count: 0 })
      .expect(400);

    await request(app.getHttpServer()).get('/api/items/search').set(auth).expect(400);
    const itemSearchRes = await request(app.getHttpServer()).get('/api/items/search?q=Bre').set(auth).expect(200);
    const searchedItems = readListItems(itemSearchRes.body);
    expect(searchedItems.some((i) => i.id === item2Id)).toBe(true);
    expect(searchedItems.find((i) => i.id === item2Id)?.count).toBe(7);

    await request(app.getHttpServer()).delete(`/api/items/${item3Id}`).set(auth).expect(200);
    const itemsAfterDeleteRes = await request(app.getHttpServer()).get(`/api/lists/${listId}/items`).set(auth).expect(200);
    const itemsAfterDelete = readListItems(itemsAfterDeleteRes.body);
    expect(itemsAfterDelete.some((i) => i.id === item3Id)).toBe(false);

    const copiedTemplateRes = await request(app.getHttpServer())
      .post(`/api/lists/${listId}/copy-to-template`)
      .set(auth)
      .expect(201);
    const copiedTemplate = readList(copiedTemplateRes.body);
    const templateId = copiedTemplate.id;
    expect(copiedTemplate.isTemplate).toBe(true);

    const templates01WithTemplateRes = await request(app.getHttpServer())
      .get('/api/lists?isTemplate=1')
      .set(auth)
      .expect(200);
    expect(Array.isArray(templates01WithTemplateRes.body)).toBe(true);
    if (!Array.isArray(templates01WithTemplateRes.body)) {
      throw new Error('Expected templates array');
    }
    const template01Found = templates01WithTemplateRes.body.some(
      (value) => isRecord(value) && readStringField(value, 'id') === templateId,
    );
    expect(template01Found).toBe(true);

    const templatesBoolRes = await request(app.getHttpServer()).get('/api/lists?isTemplate=true').set(auth).expect(200);
    expect(Array.isArray(templatesBoolRes.body)).toBe(true);
    if (!Array.isArray(templatesBoolRes.body)) {
      throw new Error('Expected templates array');
    }
    const templateFound = templatesBoolRes.body.some((value) => isRecord(value) && readStringField(value, 'id') === templateId);
    expect(templateFound).toBe(true);

    const templateItemsRes = await request(app.getHttpServer()).get(`/api/lists/${templateId}/items`).set(auth).expect(200);
    const templateItems = readListItems(templateItemsRes.body);
    expect(templateItems.every((i) => i.isChecked === false)).toBe(true);
    expect(templateItems.find((i) => i.text === 'Milk')?.count).toBe(2);
    expect(templateItems.find((i) => i.text === 'Bread')?.count).toBe(7);

    await request(app.getHttpServer())
      .post(`/api/lists/${listId}/create-from-template`)
      .set(auth)
      .send({ title: 'Not a template' })
      .expect(400);

    const fromTemplateRes = await request(app.getHttpServer())
      .post(`/api/lists/${templateId}/create-from-template`)
      .set(auth)
      .send({ title: 'From template' })
      .expect(201);
    const fromTemplateList = fromTemplateRes.body;
    expect(isRecord(fromTemplateList) ? readStringField(fromTemplateList, 'title') : '').toBe('From template');
    const createdFromTemplate = readList(fromTemplateList);
    expect(createdFromTemplate.isTemplate).toBe(false);

    const createdFromTemplateItemsRes = await request(app.getHttpServer())
      .get(`/api/lists/${createdFromTemplate.id}/items`)
      .set(auth)
      .expect(200);
    const createdFromTemplateItems = readListItems(createdFromTemplateItemsRes.body);
    expect(createdFromTemplateItems.length).toBe(templateItems.length);
    expect(createdFromTemplateItems.every((i) => i.isChecked === false)).toBe(true);
    const createdFromTemplateTexts = createdFromTemplateItems.map((i) => i.text);
    expect(createdFromTemplateTexts.includes('Milk')).toBe(true);
    expect(createdFromTemplateTexts.includes('Bread')).toBe(true);
    expect(createdFromTemplateItems.find((i) => i.text === 'Milk')?.count).toBe(2);
    expect(createdFromTemplateItems.find((i) => i.text === 'Bread')?.count).toBe(7);

    const movedRes = await request(app.getHttpServer()).post(`/api/lists/${listId}/move-to-template`).set(auth).expect(201);
    const movedList = readList(movedRes.body);
    expect(movedList.isTemplate).toBe(true);

    const movedItemsRes = await request(app.getHttpServer()).get(`/api/lists/${listId}/items`).set(auth).expect(200);
    const movedItems = readListItems(movedItemsRes.body);
    const movedItem1 = movedItems.find((i) => i.id === item1Id);
    expect(movedItem1?.isChecked).toBe(false);

    const extractTemplateRes = await request(app.getHttpServer())
      .post('/api/items/extract-to-template')
      .set(auth)
      .send({ itemIds: [item1Id], title: 'From selection' })
      .expect(201);
    const extractedTemplate = readList(extractTemplateRes.body);
    const extractedTemplateId = extractedTemplate.id;
    const extractedTemplateItemsRes = await request(app.getHttpServer())
      .get(`/api/lists/${extractedTemplateId}/items`)
      .set(auth)
      .expect(200);
    const extractedTemplateItems = readListItems(extractedTemplateItemsRes.body);
    expect(extractedTemplateItems).toHaveLength(1);
    expect(extractedTemplateItems[0]?.isChecked).toBe(false);
    expect(extractedTemplateItems[0]?.count).toBe(2);

    const extractListRes = await request(app.getHttpServer())
      .post('/api/items/extract-to-list')
      .set(auth)
      .send({ itemIds: [item2Id], title: 'Moved items' })
      .expect(201);
    const extractedList = readList(extractListRes.body);
    const extractedListId = extractedList.id;

    const extractedListItemsRes = await request(app.getHttpServer())
      .get(`/api/lists/${extractedListId}/items`)
      .set(auth)
      .expect(200);
    const extractedListItems = readListItems(extractedListItemsRes.body);
    expect(extractedListItems.some((i) => i.id === item2Id)).toBe(true);
    expect(extractedListItems.find((i) => i.id === item2Id)?.count).toBe(7);

    const originalItemsAfterMoveRes = await request(app.getHttpServer()).get(`/api/lists/${listId}/items`).set(auth).expect(200);
    const originalItemsAfterMove = readListItems(originalItemsAfterMoveRes.body);
    expect(originalItemsAfterMove.some((i) => i.id === item2Id)).toBe(false);

    await request(app.getHttpServer()).delete(`/api/lists/${templateId}`).set(auth).expect(200);
    await request(app.getHttpServer()).get(`/api/lists/${templateId}`).set(auth).expect(404);
  });

  it('enforces ownership across users', async () => {
    const password = 'password-123';

    const email1 = uniqueEmail('owner1');
    const email2 = uniqueEmail('owner2');

    const reg1 = await request(app.getHttpServer()).post('/api/auth/register').send({ email: email1, password }).expect(201);
    const reg2 = await request(app.getHttpServer()).post('/api/auth/register').send({ email: email2, password }).expect(201);

    const token1 = readAuthResponse(reg1.body).accessToken;
    const token2 = readAuthResponse(reg2.body).accessToken;

    const auth1 = { Authorization: `Bearer ${token1}` };
    const auth2 = { Authorization: `Bearer ${token2}` };

    const listRes = await request(app.getHttpServer()).post('/api/lists').set(auth1).send({ title: 'Private' }).expect(201);
    const listId = readList(listRes.body).id;

    await request(app.getHttpServer()).get(`/api/lists/${listId}`).set(auth2).expect(404);

    const itemRes = await request(app.getHttpServer())
      .post(`/api/lists/${listId}/items`)
      .set(auth1)
      .send({ text: 'Secret' })
      .expect(201);
    const firstItem = readListItems([itemRes.body])[0];
    if (!firstItem) {
      throw new Error('Missing created item');
    }
    const itemId = firstItem.id;

    await request(app.getHttpServer()).put(`/api/items/${itemId}`).set(auth2).send({ text: 'Hack' }).expect(404);
    await request(app.getHttpServer()).delete(`/api/items/${itemId}`).set(auth2).expect(404);
  });

  it('validates extract payloads', async () => {
    const email = uniqueEmail('validate');
    const password = 'password-123';
    const registerRes = await request(app.getHttpServer()).post('/api/auth/register').send({ email, password }).expect(201);
    const { accessToken } = readAuthResponse(registerRes.body);
    const auth = { Authorization: `Bearer ${accessToken}` };

    await request(app.getHttpServer()).post('/api/items/extract-to-template').set(auth).send({ itemIds: [] }).expect(400);
    await request(app.getHttpServer()).post('/api/items/extract-to-list').set(auth).send({ itemIds: [], title: 'x' }).expect(400);
  });

  it('does not route Swagger UI through the SPA fallback', async () => {
    const originalCwd = process.cwd();
    const tempRoot = mkdtempSync(join(tmpdir(), 'xlist-swagger-e2e-'));
    let tempApp: NestExpressApplication | null = null;

    try {
      const publicDir = join(tempRoot, 'public');
      mkdirSync(publicDir, { recursive: true });
      writeFileSync(
        join(publicDir, 'index.html'),
        '<!doctype html><html><body><app-root>FAKE</app-root></body></html>',
        { encoding: 'utf8' },
      );

      process.chdir(tempRoot);

      const moduleRef = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      tempApp = moduleRef.createNestApplication<NestExpressApplication>();
      configureApp(tempApp);
      await tempApp.init();

      const swaggerRes = await request(tempApp.getHttpServer())
        .get('/api/docs')
        .set('Accept', 'text/html')
        .redirects(1)
        .expect(200);
      expect(swaggerRes.text.includes('<app-root>FAKE</app-root>')).toBe(false);
      expect(swaggerRes.text.toLowerCase().includes('swagger')).toBe(true);

      const spaRes = await request(tempApp.getHttpServer()).get('/app/lists').set('Accept', 'text/html').expect(200);
      expect(spaRes.text.includes('<app-root>FAKE</app-root>')).toBe(true);
    } finally {
      process.chdir(originalCwd);
      if (tempApp) {
        await tempApp.close();
      }
      rmSync(tempRoot, { recursive: true, force: true });
    }
  });
});
