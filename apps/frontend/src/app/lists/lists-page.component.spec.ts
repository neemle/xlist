import { TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatDialog } from '@angular/material/dialog';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTabGroupHarness } from '@angular/material/tabs/testing';
import { Router } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import type { ApiList, ApiListItem } from '../core/api/api-types';
import { ItemsApiService } from '../core/api/items-api.service';
import { ListsApiService } from '../core/api/lists-api.service';
import { PdfService } from '../pdf/pdf.service';
import { ListsPageComponent } from './lists-page.component';

describe(ListsPageComponent.name, () => {
  it('creates a list from a template after prompting for a name', async () => {
    const template: ApiList = { id: 't1', title: 'Weekly routine', isTemplate: true, createdAt: '', updatedAt: '' };
    const createCalls: Array<{ templateId: string; title: string }> = [];

    const listsApi = {
      getLists: (isTemplate: boolean) => of(isTemplate ? [template] : []),
      searchLists: (_query: string, isTemplate: boolean) => of(isTemplate ? [template] : []),
      getList: (_id: string) => of(template),
      createList: (_title: string) => of({ id: 'l', title: 'x', isTemplate: false, createdAt: '', updatedAt: '' }),
      updateList: (_id: string, _title: string) => of({ id: 'l', title: 'x', isTemplate: false, createdAt: '', updatedAt: '' }),
      deleteList: (_id: string) => of(undefined),
      copyToTemplate: (_id: string) => of(template),
      moveToTemplate: (_id: string) => of(template),
      createFromTemplate: (templateId: string, title: string) => {
        createCalls.push({ templateId, title });
        const created: ApiList = { id: 'l-from-template', title, isTemplate: false, createdAt: '', updatedAt: '' };
        return of(created);
      },
    };

    const navigations: Array<readonly unknown[]> = [];
    const router = {
      navigate: (commands: readonly unknown[]) => {
        navigations.push(commands);
        return Promise.resolve(true);
      },
    };

    const dialog = {
      open: () => ({
        afterClosed: () => of(' New list '),
      }),
    };

    const snackBar = { open: () => undefined };

    const itemsApi = { getItems: (_listId: string) => of([] satisfies ApiListItem[]) };
    const pdfService = { downloadList: () => undefined };

    TestBed.configureTestingModule({
      imports: [ListsPageComponent],
      providers: [
        { provide: ListsApiService, useValue: listsApi },
        { provide: ItemsApiService, useValue: itemsApi },
        { provide: PdfService, useValue: pdfService },
        { provide: MatSnackBar, useValue: snackBar },
        { provide: Router, useValue: router },
        provideNoopAnimations(),
      ],
    });
    TestBed.overrideProvider(MatDialog, { useValue: dialog });

    const fixture = TestBed.createComponent(ListsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const loader = TestbedHarnessEnvironment.loader(fixture);
    const tabGroup = await loader.getHarness(MatTabGroupHarness);
    const tabs = await tabGroup.getTabs();
    expect(tabs.length).toBe(2);
    await tabs[1].select();
    fixture.detectChanges();
    await fixture.whenStable();

    const menu = await loader.getHarness(MatMenuHarness.with({ triggerIconName: 'more_vert' }));
    await menu.open();
    const menuItems = await menu.getItems();
    const itemTexts = await Promise.all(menuItems.map((item) => item.getText()));
    expect(itemTexts.some((text) => text.includes('Export PDF'))).toBe(false);
    await menu.clickItem({ text: /Create list from template/ });
    await fixture.whenStable();

    expect(createCalls).toEqual([{ templateId: 't1', title: 'New list' }]);
    expect(navigations.length).toBe(1);
    expect(navigations[0]).toEqual(['/app/list', 'l-from-template']);
  });

  it('exports a list from the actions menu', async () => {
    const list: ApiList = { id: 'l1', title: 'Groceries', isTemplate: false, createdAt: '', updatedAt: '' };
    const pdfCalls: Array<{ list: ApiList; items: ApiListItem[] }> = [];

    const listsApi = {
      getLists: (isTemplate: boolean) => of(isTemplate ? [] : [list]),
      searchLists: (_query: string, isTemplate: boolean) => of(isTemplate ? [] : [list]),
      getList: (_id: string) => of(list),
      createList: (_title: string) => of({ id: 'l', title: 'x', isTemplate: false, createdAt: '', updatedAt: '' }),
      updateList: (_id: string, _title: string) => of({ id: 'l', title: 'x', isTemplate: false, createdAt: '', updatedAt: '' }),
      deleteList: (_id: string) => of(undefined),
      copyToTemplate: (_id: string) => of({ ...list, isTemplate: true }),
      moveToTemplate: (_id: string) => of({ ...list, isTemplate: true }),
      createFromTemplate: (_templateId: string, _title: string) =>
        of({ id: 'l-from-template', title: 'x', isTemplate: false, createdAt: '', updatedAt: '' }),
    };

    const router = {
      navigate: (_commands: readonly unknown[]) => Promise.resolve(true),
    };

    const dialog = {
      open: () => ({
        afterClosed: () => of(undefined),
      }),
    };

    const snackBar = { open: () => undefined };

    const itemsApi = { getItems: (_listId: string) => of([] satisfies ApiListItem[]) };
    const pdfService = {
      downloadList: (downloadedList: ApiList, items: ApiListItem[]) => {
        pdfCalls.push({ list: downloadedList, items });
      },
    };

    TestBed.configureTestingModule({
      imports: [ListsPageComponent],
      providers: [
        { provide: ListsApiService, useValue: listsApi },
        { provide: ItemsApiService, useValue: itemsApi },
        { provide: PdfService, useValue: pdfService },
        { provide: MatSnackBar, useValue: snackBar },
        { provide: Router, useValue: router },
        provideNoopAnimations(),
      ],
    });
    TestBed.overrideProvider(MatDialog, { useValue: dialog });

    const fixture = TestBed.createComponent(ListsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const loader = TestbedHarnessEnvironment.loader(fixture);
    const menu = await loader.getHarness(MatMenuHarness.with({ triggerIconName: 'more_vert' }));
    await menu.clickItem({ text: /Export PDF/ });
    await fixture.whenStable();

    expect(pdfCalls.length).toBe(1);
    expect(pdfCalls[0]?.list.id).toBe('l1');
    expect(pdfCalls[0]?.items).toEqual([]);
  });
});
