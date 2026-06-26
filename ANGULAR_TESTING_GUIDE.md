
# Comprehensive Testing Guide for Angular 21 Standalone Components with Vitest

## Overview

This guide summarizes all the testing patterns, conventions, and best practices established throughout our test development work. It covers the complete testing ecosystem for Angular 21 standalone components using Vitest, jsdom, and zoneless change detection.

---

## 1. Test Environment Setup

### 1.1 Initial Configuration

```typescript
// test-setup.ts - Global test environment initialization
import { TestBed } from '@angular/core/testing';
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from '@angular/platform-browser/testing';

TestBed.initTestEnvironment(
  BrowserTestingModule,
  platformBrowserTesting()
);
```

### 1.2 Test File Structure

Every test file follows this standard pattern:

```typescript
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideZonelessChangeDetection, NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { By } from '@angular/platform-browser';
import { of, throwError } from 'rxjs';
import { expect, describe, it, beforeEach, vi } from 'vitest';

// ---------------------------------------------------------------------------
// ENVIRONMENT INITIALIZATION
// ---------------------------------------------------------------------------
try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Environment already initialized
}

// ---------------------------------------------------------------------------
// MOCK SERVICES
// ---------------------------------------------------------------------------
// Define all mocks here

// ---------------------------------------------------------------------------
// MOCK DATA
// ---------------------------------------------------------------------------
// Define mock data here

// ---------------------------------------------------------------------------
// TEST SUITE
// ---------------------------------------------------------------------------
describe('ComponentName', () => {
  // Tests go here
});
```

### 1.3 Key Concepts

| Term | Meaning |
|------|---------|
| **TestBed** | Angular's primary testing utility for creating and configuring test modules |
| **NO_ERRORS_SCHEMA** | Tells Angular to ignore unknown elements and attributes in templates (essential for isolated component testing) |
| **provideZonelessChangeDetection()** | Enables zoneless change detection in tests |
| **provideRouter([])** | Provides empty router configuration for testing navigation |
| **signal** | Angular signal for reactive state management in tests |
| **vi.fn()** | Vitest's mock function creator |
| **vi.clearAllMocks()** | Clears all mock function calls between tests |

---

## 2. Mocking Patterns

### 2.1 Service Mocks

```typescript
// Basic service mock
const mockUserService = {
  getAll: vi.fn(),
  getById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
};

// Service with signal
const mockSnackbarService = {
  error: vi.fn(),
  success: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
  open: vi.fn(),
  dismiss: vi.fn(),
  current: signal(null),  // Signal mock
};

// Service with Observable
const mockRouter = {
  navigate: vi.fn(),
};

const mockActivatedRoute = {
  snapshot: {
    paramMap: {
      get: vi.fn(),
    },
    queryParamMap: {
      get: vi.fn(),
    },
  },
};
```

### 2.2 Mock Data

```typescript
// Mock entity data
const mockUser: UserDto = {
  id: '1',
  userName: 'john.doe',
  email: 'john@example.com',
  emailConfirmed: true,
  phoneNumber: '+1234567890',
  phoneNumberConfirmed: true,
  lockoutEnabled: false,
  twoFactorEnabled: true,
  accessFailedCount: 0,
  lockoutEnd: null,
};

// Mock paginated response
const mockPaginatedResponse = {
  items: mockUsers,
  totalCount: 2,
  page: 1,
  pageSize: 10,
  skip: 0,
  take: 10,
  hasNext: false,
  sort: null,
  search: null,
  filter: null,
};

// Mock empty response
const emptyResponse = {
  items: [],
  totalCount: 0,
  page: 1,
  pageSize: 10,
  skip: 0,
  take: 10,
  hasNext: false,
  sort: null,
  search: null,
  filter: null,
};
```

### 2.3 Mock Setup in beforeEach

```typescript
beforeEach(async () => {
  vi.clearAllMocks();

  await TestBed.configureTestingModule({
    imports: [ComponentUnderTest],
    providers: [
      provideZonelessChangeDetection(),
      provideRouter([]),
      { provide: Router, useValue: mockRouter },
      { provide: UserService, useValue: mockUserService },
      { provide: SnackbarService, useValue: mockSnackbarService },
      { provide: ConfirmDialogService, useValue: mockConfirmDialogService },
    ],
    schemas: [NO_ERRORS_SCHEMA]
  }).compileComponents();

  // Default mock implementations
  mockUserService.getAll.mockReturnValue(of(mockPaginatedResponse));
  mockUserService.delete.mockReturnValue(of(void 0));
});
```

---

## 3. Testing Patterns

### 3.1 Helper Functions

```typescript
// Component creation helper
function createComponent(mode: 'create' | 'edit' | 'view' = 'create', userId?: string) {
  mockActivatedRoute.snapshot.paramMap.get.mockReturnValue(userId || null);
  mockActivatedRoute.snapshot.queryParamMap.get.mockReturnValue(mode);
  
  fixture = TestBed.createComponent(ComponentUnderTest);
  component = fixture.componentInstance;
  fixture.detectChanges();
  
  return { component, fixture };
}

// Async wait helper
async function waitForAsync() {
  await fixture.whenStable();
  fixture.detectChanges();
}

// Error wait helper
async function waitForError() {
  await fixture.whenStable();
  fixture.detectChanges();
  await new Promise(resolve => setTimeout(resolve, 10));
  fixture.detectChanges();
}
```

### 3.2 Test Structure (Arrange-Act-Assert)

Every test follows the AAA pattern:

```typescript
it('does something specific', async () => {
  // ARRANGE - Set up test data and mocks
  const mockData = { ... };
  mockService.method.mockReturnValue(of(mockData));
  
  // ACT - Perform the action being tested
  component.doSomething();
  await waitForAsync();
  
  // ASSERT - Verify the expected outcome
  expect(mockService.method).toHaveBeenCalledWith(expectedParams);
  expect(component.result()).toEqual(expectedResult);
});
```

### 3.3 Test Categories

#### Component Creation Tests
```typescript
describe('Component Creation', () => {
  it('creates the component instance successfully', () => {
    const { component } = createComponent();
    expect(component).toBeTruthy();
  });

  it('initializes with default mode as view', () => {
    const { component } = createComponent();
    expect(component.mode()).toBe('view');
    expect(component.isViewMode()).toBe(true);
  });
});
```

#### Data Loading Tests
```typescript
describe('Data Loading', () => {
  it('loads data with default parameters on initialization', async () => {
    const getSpy = mockService.getAll;
    
    createComponent();
    await waitForAsync();

    expect(getSpy).toHaveBeenCalledWith(1, 10, [], '');
  });

  it('shows skeleton loader during data fetch', async () => {
    mockService.getAll.mockReturnValue(of(mockResponse).pipe(delay(100)));
    fixture = TestBed.createComponent(ComponentUnderTest);
    component = fixture.componentInstance;
    fixture.detectChanges();
    
    expect(component.loading()).toBe(true);
    
    await fixture.whenStable();
    fixture.detectChanges();
    expect(component.loading()).toBe(false);
  });
});
```

#### Error Handling Tests
```typescript
describe('Error Handling', () => {
  it('displays error snackbar when API request fails', async () => {
    const errorMessage = 'Failed to load data.';
    mockService.getAll.mockReturnValue(
      throwError(() => new Error(errorMessage))
    );
    
    const { component } = await createComponentWithError();
    
    expect(mockSnackbarService.error).toHaveBeenCalledWith(
      errorMessage,
      { duration: 5000 }
    );
  });
});
```

#### User Action Tests
```typescript
describe('Delete Functionality', () => {
  it('opens confirmation dialog when attempting to delete', () => {
    const { component } = createComponent();
    const item = mockItems[0];

    component.deleteItem(item.id);

    expect(mockConfirmDialogService.open).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Delete item?',
        variant: 'danger',
        confirmLabel: 'Delete',
        onConfirm: expect.any(Function),
      })
    );
  });

  it('deletes item and refreshes list after confirmation', async () => {
    const { component } = createComponent();
    const item = mockItems[0];
    const deleteSpy = mockService.delete;

    let onConfirmCallback: () => void;
    mockConfirmDialogService.open.mockImplementation((config: any) => {
      onConfirmCallback = config.onConfirm;
    });

    component.deleteItem(item.id);
    onConfirmCallback!();
    await waitForAsync();

    expect(deleteSpy).toHaveBeenCalledWith(item.id);
    expect(mockSnackbarService.success).toHaveBeenCalledWith('Item deleted successfully');
  });
});
```

#### Navigation Tests
```typescript
describe('Navigation', () => {
  it('navigates to create form', () => {
    const { component } = createComponent();
    const navigateSpy = mockRouter.navigate;

    component.onCreate();

    expect(navigateSpy).toHaveBeenCalledWith(
      ['/app/items/form'],
      { state: { mode: 'create' } }
    );
  });
});
```

#### Form Validation Tests
```typescript
describe('Form Validation', () => {
  it('requires field to be filled', () => {
    const { component } = createComponent('create');
    const control = component.form.get('fieldName');
    
    control?.setValue('');
    expect(control?.valid).toBe(false);
    expect(control?.errors?.['required']).toBe(true);
    
    control?.setValue('Valid Value');
    expect(control?.valid).toBe(true);
  });
});
```

#### Template Rendering Tests
```typescript
describe('Template Rendering', () => {
  it('displays data in the first column of each row', async () => {
    const { fixture } = await createComponentAndWait(mockResponse);

    const cells = fixture.debugElement.queryAll(By.css('tbody tr td:first-child'));
    expect(cells.length).toBe(2);
    expect(cells[0].nativeElement.textContent.trim()).toBe('Expected Value');
    expect(cells[1].nativeElement.textContent.trim()).toBe('Expected Value');
  });
});
```

---

## 4. Common Testing Scenarios

### 4.1 Testing rxResource

```typescript
// Component with rxResource
readonly #resource = rxResource({
  params: () => ({
    page: this.page(),
    pageSize: this.pageSize(),
    search: this.search(),
  }),
  stream: ({ params }) =>
    this.#service.getData(
      params.page,
      params.pageSize,
      params.search,
    ),
});

// Test for rxResource
it('loads data on initialization', async () => {
  const getSpy = mockService.getData;
  mockService.getData.mockReturnValue(of(mockResponse));
  
  createComponent();
  await waitForAsync();

  expect(getSpy).toHaveBeenCalledWith(1, 10, '');
  expect(component.items()).toEqual(mockItems);
});
```

### 4.2 Testing Signals and Computed Values

```typescript
// Component with signals
readonly page = signal(1);
readonly pageSize = signal(10);

readonly pagination = computed(() => ({
  totalCount: this.data()?.totalCount ?? 0,
  page: this.page(),
  pageSize: this.pageSize(),
}));

// Test signals
it('updates page and page size when pagination changes', async () => {
  const { component } = createComponent();
  const pageEvent = { page: 2, pageSize: 20 };
  const getSpy = mockService.getData;

  component.onPageChange(pageEvent);
  await waitForAsync();

  expect(component.page()).toBe(2);
  expect(component.pageSize()).toBe(20);
  expect(getSpy).toHaveBeenCalledWith(2, 20, '');
});
```

### 4.3 Testing Mode Switching

```typescript
// Component with modes
type Mode = 'create' | 'edit' | 'view';

it('switches from view to edit mode successfully', () => {
  const { component } = createComponent('view');
  
  component.enableEdit();
  
  expect(component.mode()).toBe('edit');
  expect(component.isEditMode()).toBe(true);
  expect(component.form.enabled).toBe(true);
});
```

### 4.4 Testing Confirmation Dialogs

```typescript
it('opens confirmation dialog when attempting to delete', () => {
  const { component } = createComponent();
  const item = mockItems[0];

  component.deleteItem(item.id);

  expect(mockConfirmDialogService.open).toHaveBeenCalledWith(
    expect.objectContaining({
      title: 'Delete item?',
      message: expect.stringContaining(item.email),
      variant: 'danger',
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      onConfirm: expect.any(Function),
    })
  );
});
```

---

## 5. Wrapper Component Testing

For wrapper components that only render a child component:

```typescript
// Wrapper component
@Component({
  selector: 'app-wrapper',
  imports: [ChildComponent],
  templateUrl: './wrapper.html',
})
export class WrapperComponent {}

// Test
describe('WrapperComponent', () => {
  it('creates the component instance successfully', () => {
    expect(component).toBeTruthy();
  });

  it('renders the child component', () => {
    const child = fixture.debugElement.query(By.css('app-child'));
    expect(child).toBeTruthy();
  });

  it('renders exactly one element in the template', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const children = compiled.children;
    expect(children.length).toBe(1);
    expect(children[0].tagName.toLowerCase()).toBe('app-child');
  });
});
```

---

## 6. Best Practices

### 6.1 Test Description Guidelines

| ❌ Bad | ✅ Good |
|--------|---------|
| "should create the component" | "creates the component instance successfully" |
| "should load data on initialization" | "loads data with default parameters on initialization" |
| "should handle error" | "displays error snackbar when API request fails" |
| "should delete item" | "deletes item and refreshes list after confirmation" |
| "should navigate to form" | "navigates to create form with correct state" |
| "should validate email" | "requires email field to be filled" |

### 6.2 Test Organization

1. **Group tests by feature** using nested `describe` blocks
2. **Use consistent naming** across all test files
3. **Keep tests focused** - one assertion or behavior per test
4. **Use descriptive names** that explain what the test verifies

### 6.3 Common Patterns

```typescript
// Mock service with error
mockService.method.mockReturnValue(throwError(() => new Error('Error message')));

// Mock service with delay (for loading states)
mockService.method.mockReturnValue(of(mockResponse).pipe(delay(100)));

// Mock service with multiple calls
mockService.method
  .mockReturnValueOnce(of(mockResponse1))
  .mockReturnValueOnce(of(mockResponse2));

// Expect with object containing partial match
expect(mockService.method).toHaveBeenCalledWith(
  expect.objectContaining({
    id: '1',
    property: 'value',
  })
);
```

---

## 7. Key Takeaways

1. **Always use NO_ERRORS_SCHEMA** for isolated component testing
2. **Use signals for reactive state** in tests
3. **Mock all services** and provide them via `useValue`
4. **Use `whenStable()`** for async operations
5. **Follow Arrange-Act-Assert** pattern
6. **Use active voice** in test descriptions
7. **Test behavior, not implementation** details
8. **Keep tests isolated** and independent
9. **Use helper functions** to reduce duplication
10. **Test error scenarios** as well as success paths

---

## 8. Quick Reference

| Element | Import | Purpose |
|---------|--------|---------|
| TestBed | `@angular/core/testing` | Configure test module |
| NO_ERRORS_SCHEMA | `@angular/core` | Ignore unknown elements |
| signal | `@angular/core` | Create reactive state |
| vi | `vitest` | Mock functions |
| By | `@angular/platform-browser` | CSS selectors |
| of/throwError | `rxjs` | Create Observables |
| provideRouter | `@angular/router` | Router testing |
| provideZonelessChangeDetection | `@angular/core` | Zoneless mode |

---

## 9. File Naming Conventions

| File Type | Naming Pattern | Example |
|-----------|----------------|---------|
| Component Test | `*.spec.ts` | `user-list.spec.ts` |
| Service Test | `*.spec.ts` | `user-service.spec.ts` |
| Setup File | `test-setup.ts` | `test-setup.ts` |
| Config File | `vitest.config.ts` | `vitest.config.ts` |

---

## 10. Troubleshooting Common Issues

### Issue: "Need to call TestBed.initTestEnvironment() first"

**Solution**: Add this at the top of your test file:

```typescript
try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Environment already initialized
}
```

### Issue: "Cannot read properties of null (reading 'ngModule')"

**Solution**: Ensure you have `NO_ERRORS_SCHEMA` in your TestBed configuration:

```typescript
schemas: [NO_ERRORS_SCHEMA]
```

### Issue: Tests not waiting for async operations

**Solution**: Use `whenStable()` or custom wait helpers:

```typescript
await fixture.whenStable();
fixture.detectChanges();

// Or for setTimeout delays:
await new Promise(resolve => setTimeout(resolve, 1100));
```

### Issue: Component not rendering template content

**Solution**: With `NO_ERRORS_SCHEMA`, custom directives may not render properly. Use text content checks:

```typescript
const allText = fixture.nativeElement.textContent;
expect(allText).toContain('Expected Text');
```

---

This guide provides a comprehensive reference for testing Angular 21 standalone components with Vitest. Use it as a starting point for creating new tests and as a reference for common testing patterns and best practices.
```
