# Angular Testing Guide: Understanding Test File Components

## Introduction

This guide explains each part of an Angular test file, what it does, and why it's needed. Use this as a reference when writing or understanding test files.

---

## 1. Complete Test File Structure with Annotations

```typescript
// =============================================================================
// SECTION 1: IMPORTS
// =============================================================================

// Angular testing utilities
import { TestBed } from '@angular/core/testing';           // Main testing utility
import { provideRouter } from '@angular/router';          // Router configuration for tests
import { provideZonelessChangeDetection, NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { By } from '@angular/platform-browser';            // CSS selector utility

// RxJS utilities for mocking async operations
import { of, throwError } from 'rxjs';                    // Create observables for mocks

// Vitest testing functions
import { expect, describe, it, beforeEach, vi } from 'vitest';

// Application imports (the component and services being tested)
import { UserList } from './user-list';
import { UserService, UserDto, RoleDto } from '@lta/users';
import { SnackbarService } from '@lta/ui';
import { ConfirmDialogService } from '@lta/shared/components';
import { FilterItem } from '@lta/shared/components';


// =============================================================================
// SECTION 2: TEST ENVIRONMENT INITIALIZATION
// =============================================================================

/*
 * This initializes the Angular testing environment.
 * It needs to run once before any tests.
 * The try/catch prevents errors if it's already initialized.
 */
try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Environment already initialized - safe to ignore
}


// =============================================================================
// SECTION 3: MOCK SERVICES
// =============================================================================

/*
 * Why mock services?
 * - Tests should be isolated from real backend calls
 * - We control the data and behavior
 * - Tests run faster and are more reliable
 * - We can test error scenarios easily
 */

// Mock Router - handles navigation
const mockRouter = {
  navigate: vi.fn(),  // vi.fn() creates a mock function we can spy on
};

// Mock ActivatedRoute - handles route parameters and query params
const mockActivatedRoute = {
  snapshot: {
    paramMap: {
      get: vi.fn(),    // Mock getting route parameters (e.g., :id)
    },
    queryParamMap: {
      get: vi.fn(),    // Mock getting query parameters (?mode=edit)
    },
  },
};

// Mock Service - handles API calls
const mockUserService = {
  getAll: vi.fn(),     // Mock get all users
  getRoles: vi.fn(),   // Mock get user roles
  delete: vi.fn(),     // Mock delete user
  update: vi.fn(),     // Mock update user
  getById: vi.fn(),    // Mock get user by ID
  create: vi.fn(),     // Mock create user
};

// Mock Snackbar Service - shows toast notifications
const mockSnackbarService = {
  error: vi.fn(),      // Mock error notification
  success: vi.fn(),    // Mock success notification
  warning: vi.fn(),    // Mock warning notification
  info: vi.fn(),       // Mock info notification
  open: vi.fn(),       // Mock open snackbar
  dismiss: vi.fn(),    // Mock dismiss snackbar
  current: signal(null), // Signal for current snackbar state
};

// Mock Confirm Dialog Service - shows confirmation dialogs
const mockConfirmDialogService = {
  open: vi.fn(),       // Mock open confirmation dialog
  confirm: vi.fn(),    // Mock confirm action
  cancel: vi.fn(),     // Mock cancel action
  close: vi.fn(),      // Mock close dialog
  current: signal(null), // Signal for current dialog state
};


// =============================================================================
// SECTION 4: MOCK DATA
// =============================================================================

/*
 * Mock data represents what the real API would return.
 * This keeps tests predictable and repeatable.
 */

// Mock Roles
const mockRoles: RoleDto[] = [
  { id: '1', name: 'Admin' },
  { id: '2', name: 'User' },
];

// Mock User - represents a single user from the API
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

// Mock Paginated Response - what the API returns for list endpoints
const mockPaginatedResponse = {
  items: mockUsers,      // Array of items
  totalCount: 2,         // Total count across all pages
  page: 1,               // Current page
  pageSize: 10,          // Items per page
  skip: 0,               // Items skipped
  take: 10,              // Items taken
  hasNext: false,        // Whether there's a next page
  sort: null,            // Sort field
  search: null,          // Search term
  filter: null,          // Filter object
};

// Mock Empty Response - for empty state testing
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


// =============================================================================
// SECTION 5: TEST SUITE
// =============================================================================

describe('UserList', () => {
  // ===========================================================================
  // 5.1: TEST VARIABLES
  // ===========================================================================
  
  /*
   * These variables hold the component instance and fixture for each test.
   * They are recreated for each test to ensure isolation.
   */
  let component: UserList;
  let fixture: any;


  // ===========================================================================
  // 5.2: HELPER FUNCTIONS
  // ===========================================================================
  
  /*
   * Helper functions reduce code duplication and make tests cleaner.
   * They handle common setup tasks.
   */

  // Creates a component instance and returns it
  function createComponent() {
    fixture = TestBed.createComponent(UserList);
    component = fixture.componentInstance;
    fixture.detectChanges(); // Trigger change detection
    return { component, fixture };
  }

  // Waits for all async operations to complete
  async function waitForAsync() {
    await fixture.whenStable(); // Wait for all async operations
    fixture.detectChanges();     // Update the view
  }

  // Creates a component with a specific mode (create/edit/view)
  function createComponentWithMode(mode: 'create' | 'edit' | 'view' = 'create', userId?: string) {
    // Mock route parameters
    mockActivatedRoute.snapshot.paramMap.get.mockReturnValue(userId || null);
    mockActivatedRoute.snapshot.queryParamMap.get.mockReturnValue(mode);
    
    fixture = TestBed.createComponent(ComponentUnderTest);
    component = fixture.componentInstance;
    fixture.detectChanges();
    
    return { component, fixture };
  }


  // ===========================================================================
  // 5.3: BEFORE EACH HOOK
  // ===========================================================================
  
  /*
   * beforeEach runs before every test.
   * It sets up the test environment and mocks.
   * This ensures each test starts with a clean slate.
   */
  beforeEach(async () => {
    // Clear all mock call history
    vi.clearAllMocks();

    // Configure the test module
    await TestBed.configureTestingModule({
      imports: [UserList],  // Import the component being tested
      providers: [
        provideZonelessChangeDetection(), // Enable zoneless mode
        provideRouter([]),               // Provide empty router config
        { provide: Router, useValue: mockRouter },  // Provide router mock
        { provide: UserService, useValue: mockUserService },  // Provide service mock
        { provide: SnackbarService, useValue: mockSnackbarService },
        { provide: ConfirmDialogService, useValue: mockConfirmDialogService },
      ],
      schemas: [NO_ERRORS_SCHEMA]  // Ignore unknown elements in templates
    }).compileComponents();

    // Setup default mock return values
    mockUserService.getAll.mockReturnValue(of(mockPaginatedResponse));
    mockUserService.getRoles.mockReturnValue(of(mockRolesResponse));
    mockUserService.delete.mockReturnValue(of(void 0));
    mockUserService.update.mockReturnValue(of({}));
  });


  // ===========================================================================
  // 5.4: TEST GROUPS (DESCRIBE BLOCKS)
  // ===========================================================================
  
  /*
   * describe blocks organize tests by feature or functionality.
   * They can be nested for better organization.
   */

  // --------------------------------------------------------------------------
  // 5.4.1: COMPONENT CREATION TESTS
  // --------------------------------------------------------------------------
  
  describe('Component Creation', () => {
    it('creates the component instance successfully', () => {
      // ARRANGE - Setup test
      // ACT - Create component
      const { component } = createComponent();
      
      // ASSERT - Verify expected outcome
      expect(component).toBeTruthy();
    });

    it('initializes with default mode as view', () => {
      const { component } = createComponent();
      
      expect(component.mode()).toBe('view');
      expect(component.isViewMode()).toBe(true);
      expect(component.isEditMode()).toBe(false);
    });
  });

  // --------------------------------------------------------------------------
  // 5.4.2: DATA LOADING TESTS
  // --------------------------------------------------------------------------
  
  describe('Data Loading', () => {
    it('loads data with default parameters on initialization', async () => {
      // ARRANGE - Setup spy
      const getAllSpy = mockUserService.getAll;
      
      // ACT - Create component and wait for load
      createComponent();
      await waitForAsync();

      // ASSERT - Verify correct parameters were used
      expect(getAllSpy).toHaveBeenCalledWith(1, 10, [], '');
    });

    it('shows skeleton loader during data fetch', async () => {
      // ARRANGE - Mock a delayed response to simulate loading
      mockUserService.getAll.mockReturnValue(
        of(mockPaginatedResponse).pipe(delay(100))
      );
      
      // ACT - Create component
      fixture = TestBed.createComponent(UserList);
      component = fixture.componentInstance;
      fixture.detectChanges();
      
      // ASSERT - Check loading state
      expect(component.loading()).toBe(true);
      
      // Wait for loading to complete
      await fixture.whenStable();
      fixture.detectChanges();
      
      // ASSERT - Check loading complete
      expect(component.loading()).toBe(false);
    });
  });

  // --------------------------------------------------------------------------
  // 5.4.3: ERROR HANDLING TESTS
  // --------------------------------------------------------------------------
  
  describe('Error Handling', () => {
    it('displays error snackbar when API request fails', async () => {
      // ARRANGE - Mock an error response
      const errorMessage = 'Failed to load data.';
      mockUserService.getAll.mockReturnValue(
        throwError(() => new Error(errorMessage))
      );
      
      // ACT - Create component with error
      fixture = TestBed.createComponent(UserList);
      component = fixture.componentInstance;
      await fixture.whenStable();
      fixture.detectChanges();

      // ASSERT - Verify error was shown
      expect(mockSnackbarService.error).toHaveBeenCalledWith(
        errorMessage,
        { duration: 5000 }
      );
    });
  });

  // --------------------------------------------------------------------------
  // 5.4.4: USER ACTION TESTS
  // --------------------------------------------------------------------------
  
  describe('Delete Functionality', () => {
    it('opens confirmation dialog when attempting to delete', () => {
      // ARRANGE
      const { component } = createComponent();
      const user = mockUsers[0];

      // ACT
      component.deleteUser(user);

      // ASSERT - Verify dialog was opened with correct config
      expect(mockConfirmDialogService.open).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Delete user?',
          message: expect.stringContaining(user.email),
          variant: 'danger',
          confirmLabel: 'Delete',
          cancelLabel: 'Cancel',
          onConfirm: expect.any(Function),
        })
      );
    });

    it('deletes user and refreshes list after confirmation', async () => {
      // ARRANGE
      const { component } = createComponent();
      const user = mockUsers[0];
      const deleteSpy = mockUserService.delete;

      // Capture the onConfirm callback
      let onConfirmCallback: () => void;
      mockConfirmDialogService.open.mockImplementation((config: any) => {
        onConfirmCallback = config.onConfirm;
      });

      // ACT
      component.deleteUser(user);
      onConfirmCallback!();  // Trigger the confirm action
      await waitForAsync();

      // ASSERT - Verify delete was called
      expect(deleteSpy).toHaveBeenCalledWith(user.id);
      expect(mockSnackbarService.success).toHaveBeenCalledWith(
        'User deleted successfully'
      );
    });
  });

  // --------------------------------------------------------------------------
  // 5.4.5: TEMPLATE RENDERING TESTS
  // --------------------------------------------------------------------------
  
  describe('Template Rendering', () => {
    it('displays username in the first column of each row', async () => {
      // ARRANGE
      const { fixture } = await createComponentWithData();
      
      // ACT - Wait for rendering
      await waitForAsync();

      // ASSERT - Query the DOM
      const usernameCells = fixture.debugElement.queryAll(
        By.css('tbody tr td:first-child')
      );
      
      // Verify data is displayed
      expect(usernameCells.length).toBe(2);
      expect(usernameCells[0].nativeElement.textContent.trim()).toBe('john.doe');
      expect(usernameCells[1].nativeElement.textContent.trim()).toBe('jane.smith');
    });
  });


  // ===========================================================================
  // 5.5: SPECIALIZED TEST PATTERNS
  // ===========================================================================

  // --------------------------------------------------------------------------
  // 5.5.1: TESTING RXRESOURCE
  // --------------------------------------------------------------------------
  
  /*
   * rxResource is Angular's reactive resource for data fetching.
   * It needs special handling in tests.
   */
  it('loads data on initialization', async () => {
    // ARRANGE - Mock the service call
    const getSpy = mockService.getData;
    mockService.getData.mockReturnValue(of(mockResponse));
    
    // ACT - Create component and wait
    createComponent();
    await waitForAsync();

    // ASSERT - Verify data was loaded
    expect(getSpy).toHaveBeenCalledWith(1, 10, '');
    expect(component.items()).toEqual(mockItems);
  });

  // --------------------------------------------------------------------------
  // 5.5.2: TESTING SIGNALS
  // --------------------------------------------------------------------------
  
  /*
   * Signals are Angular's reactive state primitives.
   * They can be tested by setting and checking values.
   */
  it('updates page when pagination changes', async () => {
    const { component } = createComponent();
    const pageEvent = { page: 2, pageSize: 20 };

    // ACT - Call the handler
    component.onPageChange(pageEvent);
    
    // ASSERT - Check signal values
    expect(component.page()).toBe(2);
    expect(component.pageSize()).toBe(20);
  });

  // --------------------------------------------------------------------------
  // 5.5.3: TESTING FORMS
  // --------------------------------------------------------------------------
  
  /*
   * Reactive forms are tested by manipulating controls
   * and checking validity and values.
   */
  it('requires username field to be filled', () => {
    const { component } = createComponent('create');
    const control = component.form.get('userName');
    
    // Test invalid state
    control?.setValue('');
    expect(control?.valid).toBe(false);
    expect(control?.errors?.['required']).toBe(true);
    
    // Test valid state
    control?.setValue('john.doe');
    expect(control?.valid).toBe(true);
  });

  // --------------------------------------------------------------------------
  // 5.5.4: TESTING MODES
  // --------------------------------------------------------------------------
  
  /*
   * Components often have different modes (create/edit/view).
   * Each mode should be tested separately.
   */
  it('creates component in create mode with correct flags', () => {
    const { component } = createComponentWithMode('create');
    
    expect(component.isCreateMode).toBe(true);
    expect(component.isEditMode).toBe(false);
    expect(component.isViewMode).toBe(false);
  });

  it('creates component in edit mode with data loaded', () => {
    const { component } = createComponentWithMode('edit', '1');
    
    expect(component.isCreateMode).toBe(false);
    expect(component.isEditMode).toBe(true);
    expect(component.isViewMode).toBe(false);
    expect(component.user()).toEqual(mockUser);
  });

  // --------------------------------------------------------------------------
  // 5.5.5: TESTING NAVIGATION
  // --------------------------------------------------------------------------
  
  /*
   * Navigation tests verify that the correct routes are called
   * with the correct parameters.
   */
  it('navigates to create form', () => {
    const { component } = createComponent();
    const navigateSpy = mockRouter.navigate;

    component.onCreate();

    expect(navigateSpy).toHaveBeenCalledWith(
      ['/app/users/user-form'],
      { state: { mode: 'create' } }
    );
  });

  // --------------------------------------------------------------------------
  // 5.5.6: TESTING CONFIRMATION DIALOGS
  // --------------------------------------------------------------------------
  
  /*
   * Confirmation dialogs are tested by capturing the onConfirm callback
   * and triggering it manually.
   */
  it('performs action when user confirms', async () => {
    // ARRANGE - Setup the mock
    let onConfirmCallback: () => void;
    mockConfirmDialogService.open.mockImplementation((config: any) => {
      onConfirmCallback = config.onConfirm;
    });

    // ACT - Trigger the action
    component.deleteItem(item);
    
    // Trigger the confirm callback
    onConfirmCallback!();
    await waitForAsync();

    // ASSERT - Verify the action was performed
    expect(mockService.delete).toHaveBeenCalled();
    expect(mockSnackbarService.success).toHaveBeenCalled();
  });


  // ===========================================================================
  // 5.6: WRAPPER COMPONENT TESTING
  // ===========================================================================
  
  /*
   * Wrapper components simply render a child component.
   * Tests should verify the child component is rendered correctly.
   */
  describe('WrapperComponent', () => {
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
});


// =============================================================================
// SECTION 6: TEST PATTERNS REFERENCE
// =============================================================================

/*
 * ARRANGE-ACT-ASSERT (AAA) PATTERN
 * 
 * Every test should follow this pattern:
 * 
 * ARRANGE: Set up the test data and mocks
 * ACT: Perform the action being tested
 * ASSERT: Verify the expected outcome
 */

/*
 * COMMON MOCK PATTERNS
 */

// Mock successful API call
mockService.method.mockReturnValue(of(mockData));

// Mock API error
mockService.method.mockReturnValue(throwError(() => new Error('Error message')));

// Mock delayed response (for loading states)
mockService.method.mockReturnValue(of(mockData).pipe(delay(100)));

// Mock multiple calls in sequence
mockService.method
  .mockReturnValueOnce(of(mockResponse1))
  .mockReturnValueOnce(of(mockResponse2));

// Verify method was called with specific parameters
expect(mockService.method).toHaveBeenCalledWith('param1', 'param2');

// Verify method was called with object containing specific properties
expect(mockService.method).toHaveBeenCalledWith(
  expect.objectContaining({
    id: '1',
    property: 'value',
  })
);

// Verify method was not called
expect(mockService.method).not.toHaveBeenCalled();

// Verify method was called exactly once
expect(mockService.method).toHaveBeenCalledTimes(1);

/*
 * COMMON ASSERTION PATTERNS
 */

// Check truthiness
expect(value).toBeTruthy();
expect(value).toBeFalsy();

// Check exact equality
expect(value).toBe('expected');
expect(value).toEqual({ key: 'value' });

// Check array length
expect(array.length).toBe(2);
expect(array).toHaveLength(2);

// Check array contains
expect(array).toContain('item');
expect(array).toEqual(expect.arrayContaining(['item']));

// Check object contains properties
expect(obj).toMatchObject({ key: 'value' });
expect(obj).toEqual(expect.objectContaining({ key: 'value' }));

// Check error conditions
expect(() => function()).toThrow();
expect(value).toBeUndefined();
expect(value).toBeNull();
```


## 2. Quick Reference: What Each Part Does

| Part | What It Does | When to Use |
|------|--------------|-------------|
| **Imports** | Brings in necessary testing and application code | Always at top of file |
| **Test Environment Init** | Sets up Angular testing environment | Once per file |
| **Mock Services** | Simulates real services | Always - to isolate tests |
| **Mock Data** | Provides test data | Always - for predictable tests |
| **describe()** | Groups related tests | Always - organizes tests |
| **beforeEach()** | Runs setup before each test | When tests share setup |
| **it()** | Defines an individual test | Always - one per behavior |
| **createComponent()** | Helper to create component | When creation logic is reused |
| **waitForAsync()** | Waits for async operations | When testing async behavior |
| **ARRANGE** | Sets up test | First step of every test |
| **ACT** | Performs action | Second step of every test |
| **ASSERT** | Verifies outcome | Third step of every test |
| **fixture** | Component wrapper | To access component and DOM |
| **debugElement** | DOM element wrapper | To query and interact with DOM |
| **By.css()** | CSS selector | To find elements in DOM |
| **vi.fn()** | Creates mock function | To create spies and mocks |
| **signal()** | Creates reactive state | When testing signals |
| **of()** | Creates observable from data | When mocking successful calls |
| **throwError()** | Creates error observable | When mocking error calls |
| **whenStable()** | Waits for async completion | When async operations finish |


## 3. Troubleshooting Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| "Need to call TestBed.initTestEnvironment() first" | Environment not initialized | Add init block at top |
| "Cannot read properties of null" | Component not created correctly | Check TestBed configuration |
| Tests timing out | Async operations not completed | Use `await fixture.whenStable()` |
| Template not rendering | NO_ERRORS_SCHEMA not used | Add schemas: [NO_ERRORS_SCHEMA] |
| Mock not called | Wrong mock or not provided | Check provider configuration |
| Signal not updating | Change detection not triggered | Call fixture.detectChanges() |


## 4. Best Practices Summary

1. **Always use NO_ERRORS_SCHEMA** - Isolates component testing
2. **Mock all services** - No real API calls
3. **Use helper functions** - Reduce code duplication
4. **Follow AAA pattern** - Arrange, Act, Assert
5. **Test behavior, not implementation** - Focus on what the component does
6. **Keep tests isolated** - No test should depend on another
7. **Use active voice** - "creates the component" not "should create the component"
8. **Test error scenarios** - Not just happy paths
9. **Use signals for state** - In both components and tests
10. **Comment complex parts** - Explain why, not what


This guide should help you understand every part of the test files and enable you to write new tests more quickly and confidently.# Angular Testing Guide: Understanding Test File Components

## Introduction

This guide explains each part of an Angular test file, what it does, and why it's needed. Use this as a reference when writing or understanding test files.

---

## 1. Complete Test File Structure with Annotations

```typescript
// =============================================================================
// SECTION 1: IMPORTS
// =============================================================================

// Angular testing utilities
import { TestBed } from '@angular/core/testing';           // Main testing utility
import { provideRouter } from '@angular/router';          // Router configuration for tests
import { provideZonelessChangeDetection, NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { By } from '@angular/platform-browser';            // CSS selector utility

// RxJS utilities for mocking async operations
import { of, throwError } from 'rxjs';                    // Create observables for mocks

// Vitest testing functions
import { expect, describe, it, beforeEach, vi } from 'vitest';

// Application imports (the component and services being tested)
import { UserList } from './user-list';
import { UserService, UserDto, RoleDto } from '@lta/users';
import { SnackbarService } from '@lta/ui';
import { ConfirmDialogService } from '@lta/shared/components';
import { FilterItem } from '@lta/shared/components';


// =============================================================================
// SECTION 2: TEST ENVIRONMENT INITIALIZATION
// =============================================================================

/*
 * This initializes the Angular testing environment.
 * It needs to run once before any tests.
 * The try/catch prevents errors if it's already initialized.
 */
try {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
} catch {
  // Environment already initialized - safe to ignore
}


// =============================================================================
// SECTION 3: MOCK SERVICES
// =============================================================================

/*
 * Why mock services?
 * - Tests should be isolated from real backend calls
 * - We control the data and behavior
 * - Tests run faster and are more reliable
 * - We can test error scenarios easily
 */

// Mock Router - handles navigation
const mockRouter = {
  navigate: vi.fn(),  // vi.fn() creates a mock function we can spy on
};

// Mock ActivatedRoute - handles route parameters and query params
const mockActivatedRoute = {
  snapshot: {
    paramMap: {
      get: vi.fn(),    // Mock getting route parameters (e.g., :id)
    },
    queryParamMap: {
      get: vi.fn(),    // Mock getting query parameters (?mode=edit)
    },
  },
};

// Mock Service - handles API calls
const mockUserService = {
  getAll: vi.fn(),     // Mock get all users
  getRoles: vi.fn(),   // Mock get user roles
  delete: vi.fn(),     // Mock delete user
  update: vi.fn(),     // Mock update user
  getById: vi.fn(),    // Mock get user by ID
  create: vi.fn(),     // Mock create user
};

// Mock Snackbar Service - shows toast notifications
const mockSnackbarService = {
  error: vi.fn(),      // Mock error notification
  success: vi.fn(),    // Mock success notification
  warning: vi.fn(),    // Mock warning notification
  info: vi.fn(),       // Mock info notification
  open: vi.fn(),       // Mock open snackbar
  dismiss: vi.fn(),    // Mock dismiss snackbar
  current: signal(null), // Signal for current snackbar state
};

// Mock Confirm Dialog Service - shows confirmation dialogs
const mockConfirmDialogService = {
  open: vi.fn(),       // Mock open confirmation dialog
  confirm: vi.fn(),    // Mock confirm action
  cancel: vi.fn(),     // Mock cancel action
  close: vi.fn(),      // Mock close dialog
  current: signal(null), // Signal for current dialog state
};


// =============================================================================
// SECTION 4: MOCK DATA
// =============================================================================

/*
 * Mock data represents what the real API would return.
 * This keeps tests predictable and repeatable.
 */

// Mock Roles
const mockRoles: RoleDto[] = [
  { id: '1', name: 'Admin' },
  { id: '2', name: 'User' },
];

// Mock User - represents a single user from the API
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

// Mock Paginated Response - what the API returns for list endpoints
const mockPaginatedResponse = {
  items: mockUsers,      // Array of items
  totalCount: 2,         // Total count across all pages
  page: 1,               // Current page
  pageSize: 10,          // Items per page
  skip: 0,               // Items skipped
  take: 10,              // Items taken
  hasNext: false,        // Whether there's a next page
  sort: null,            // Sort field
  search: null,          // Search term
  filter: null,          // Filter object
};

// Mock Empty Response - for empty state testing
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


// =============================================================================
// SECTION 5: TEST SUITE
// =============================================================================

describe('UserList', () => {
  // ===========================================================================
  // 5.1: TEST VARIABLES
  // ===========================================================================
  
  /*
   * These variables hold the component instance and fixture for each test.
   * They are recreated for each test to ensure isolation.
   */
  let component: UserList;
  let fixture: any;


  // ===========================================================================
  // 5.2: HELPER FUNCTIONS
  // ===========================================================================
  
  /*
   * Helper functions reduce code duplication and make tests cleaner.
   * They handle common setup tasks.
   */

  // Creates a component instance and returns it
  function createComponent() {
    fixture = TestBed.createComponent(UserList);
    component = fixture.componentInstance;
    fixture.detectChanges(); // Trigger change detection
    return { component, fixture };
  }

  // Waits for all async operations to complete
  async function waitForAsync() {
    await fixture.whenStable(); // Wait for all async operations
    fixture.detectChanges();     // Update the view
  }

  // Creates a component with a specific mode (create/edit/view)
  function createComponentWithMode(mode: 'create' | 'edit' | 'view' = 'create', userId?: string) {
    // Mock route parameters
    mockActivatedRoute.snapshot.paramMap.get.mockReturnValue(userId || null);
    mockActivatedRoute.snapshot.queryParamMap.get.mockReturnValue(mode);
    
    fixture = TestBed.createComponent(ComponentUnderTest);
    component = fixture.componentInstance;
    fixture.detectChanges();
    
    return { component, fixture };
  }


  // ===========================================================================
  // 5.3: BEFORE EACH HOOK
  // ===========================================================================
  
  /*
   * beforeEach runs before every test.
   * It sets up the test environment and mocks.
   * This ensures each test starts with a clean slate.
   */
  beforeEach(async () => {
    // Clear all mock call history
    vi.clearAllMocks();

    // Configure the test module
    await TestBed.configureTestingModule({
      imports: [UserList],  // Import the component being tested
      providers: [
        provideZonelessChangeDetection(), // Enable zoneless mode
        provideRouter([]),               // Provide empty router config
        { provide: Router, useValue: mockRouter },  // Provide router mock
        { provide: UserService, useValue: mockUserService },  // Provide service mock
        { provide: SnackbarService, useValue: mockSnackbarService },
        { provide: ConfirmDialogService, useValue: mockConfirmDialogService },
      ],
      schemas: [NO_ERRORS_SCHEMA]  // Ignore unknown elements in templates
    }).compileComponents();

    // Setup default mock return values
    mockUserService.getAll.mockReturnValue(of(mockPaginatedResponse));
    mockUserService.getRoles.mockReturnValue(of(mockRolesResponse));
    mockUserService.delete.mockReturnValue(of(void 0));
    mockUserService.update.mockReturnValue(of({}));
  });


  // ===========================================================================
  // 5.4: TEST GROUPS (DESCRIBE BLOCKS)
  // ===========================================================================
  
  /*
   * describe blocks organize tests by feature or functionality.
   * They can be nested for better organization.
   */

  // --------------------------------------------------------------------------
  // 5.4.1: COMPONENT CREATION TESTS
  // --------------------------------------------------------------------------
  
  describe('Component Creation', () => {
    it('creates the component instance successfully', () => {
      // ARRANGE - Setup test
      // ACT - Create component
      const { component } = createComponent();
      
      // ASSERT - Verify expected outcome
      expect(component).toBeTruthy();
    });

    it('initializes with default mode as view', () => {
      const { component } = createComponent();
      
      expect(component.mode()).toBe('view');
      expect(component.isViewMode()).toBe(true);
      expect(component.isEditMode()).toBe(false);
    });
  });

  // --------------------------------------------------------------------------
  // 5.4.2: DATA LOADING TESTS
  // --------------------------------------------------------------------------
  
  describe('Data Loading', () => {
    it('loads data with default parameters on initialization', async () => {
      // ARRANGE - Setup spy
      const getAllSpy = mockUserService.getAll;
      
      // ACT - Create component and wait for load
      createComponent();
      await waitForAsync();

      // ASSERT - Verify correct parameters were used
      expect(getAllSpy).toHaveBeenCalledWith(1, 10, [], '');
    });

    it('shows skeleton loader during data fetch', async () => {
      // ARRANGE - Mock a delayed response to simulate loading
      mockUserService.getAll.mockReturnValue(
        of(mockPaginatedResponse).pipe(delay(100))
      );
      
      // ACT - Create component
      fixture = TestBed.createComponent(UserList);
      component = fixture.componentInstance;
      fixture.detectChanges();
      
      // ASSERT - Check loading state
      expect(component.loading()).toBe(true);
      
      // Wait for loading to complete
      await fixture.whenStable();
      fixture.detectChanges();
      
      // ASSERT - Check loading complete
      expect(component.loading()).toBe(false);
    });
  });

  // --------------------------------------------------------------------------
  // 5.4.3: ERROR HANDLING TESTS
  // --------------------------------------------------------------------------
  
  describe('Error Handling', () => {
    it('displays error snackbar when API request fails', async () => {
      // ARRANGE - Mock an error response
      const errorMessage = 'Failed to load data.';
      mockUserService.getAll.mockReturnValue(
        throwError(() => new Error(errorMessage))
      );
      
      // ACT - Create component with error
      fixture = TestBed.createComponent(UserList);
      component = fixture.componentInstance;
      await fixture.whenStable();
      fixture.detectChanges();

      // ASSERT - Verify error was shown
      expect(mockSnackbarService.error).toHaveBeenCalledWith(
        errorMessage,
        { duration: 5000 }
      );
    });
  });

  // --------------------------------------------------------------------------
  // 5.4.4: USER ACTION TESTS
  // --------------------------------------------------------------------------
  
  describe('Delete Functionality', () => {
    it('opens confirmation dialog when attempting to delete', () => {
      // ARRANGE
      const { component } = createComponent();
      const user = mockUsers[0];

      // ACT
      component.deleteUser(user);

      // ASSERT - Verify dialog was opened with correct config
      expect(mockConfirmDialogService.open).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Delete user?',
          message: expect.stringContaining(user.email),
          variant: 'danger',
          confirmLabel: 'Delete',
          cancelLabel: 'Cancel',
          onConfirm: expect.any(Function),
        })
      );
    });

    it('deletes user and refreshes list after confirmation', async () => {
      // ARRANGE
      const { component } = createComponent();
      const user = mockUsers[0];
      const deleteSpy = mockUserService.delete;

      // Capture the onConfirm callback
      let onConfirmCallback: () => void;
      mockConfirmDialogService.open.mockImplementation((config: any) => {
        onConfirmCallback = config.onConfirm;
      });

      // ACT
      component.deleteUser(user);
      onConfirmCallback!();  // Trigger the confirm action
      await waitForAsync();

      // ASSERT - Verify delete was called
      expect(deleteSpy).toHaveBeenCalledWith(user.id);
      expect(mockSnackbarService.success).toHaveBeenCalledWith(
        'User deleted successfully'
      );
    });
  });

  // --------------------------------------------------------------------------
  // 5.4.5: TEMPLATE RENDERING TESTS
  // --------------------------------------------------------------------------
  
  describe('Template Rendering', () => {
    it('displays username in the first column of each row', async () => {
      // ARRANGE
      const { fixture } = await createComponentWithData();
      
      // ACT - Wait for rendering
      await waitForAsync();

      // ASSERT - Query the DOM
      const usernameCells = fixture.debugElement.queryAll(
        By.css('tbody tr td:first-child')
      );
      
      // Verify data is displayed
      expect(usernameCells.length).toBe(2);
      expect(usernameCells[0].nativeElement.textContent.trim()).toBe('john.doe');
      expect(usernameCells[1].nativeElement.textContent.trim()).toBe('jane.smith');
    });
  });


  // ===========================================================================
  // 5.5: SPECIALIZED TEST PATTERNS
  // ===========================================================================

  // --------------------------------------------------------------------------
  // 5.5.1: TESTING RXRESOURCE
  // --------------------------------------------------------------------------
  
  /*
   * rxResource is Angular's reactive resource for data fetching.
   * It needs special handling in tests.
   */
  it('loads data on initialization', async () => {
    // ARRANGE - Mock the service call
    const getSpy = mockService.getData;
    mockService.getData.mockReturnValue(of(mockResponse));
    
    // ACT - Create component and wait
    createComponent();
    await waitForAsync();

    // ASSERT - Verify data was loaded
    expect(getSpy).toHaveBeenCalledWith(1, 10, '');
    expect(component.items()).toEqual(mockItems);
  });

  // --------------------------------------------------------------------------
  // 5.5.2: TESTING SIGNALS
  // --------------------------------------------------------------------------
  
  /*
   * Signals are Angular's reactive state primitives.
   * They can be tested by setting and checking values.
   */
  it('updates page when pagination changes', async () => {
    const { component } = createComponent();
    const pageEvent = { page: 2, pageSize: 20 };

    // ACT - Call the handler
    component.onPageChange(pageEvent);
    
    // ASSERT - Check signal values
    expect(component.page()).toBe(2);
    expect(component.pageSize()).toBe(20);
  });

  // --------------------------------------------------------------------------
  // 5.5.3: TESTING FORMS
  // --------------------------------------------------------------------------
  
  /*
   * Reactive forms are tested by manipulating controls
   * and checking validity and values.
   */
  it('requires username field to be filled', () => {
    const { component } = createComponent('create');
    const control = component.form.get('userName');
    
    // Test invalid state
    control?.setValue('');
    expect(control?.valid).toBe(false);
    expect(control?.errors?.['required']).toBe(true);
    
    // Test valid state
    control?.setValue('john.doe');
    expect(control?.valid).toBe(true);
  });

  // --------------------------------------------------------------------------
  // 5.5.4: TESTING MODES
  // --------------------------------------------------------------------------
  
  /*
   * Components often have different modes (create/edit/view).
   * Each mode should be tested separately.
   */
  it('creates component in create mode with correct flags', () => {
    const { component } = createComponentWithMode('create');
    
    expect(component.isCreateMode).toBe(true);
    expect(component.isEditMode).toBe(false);
    expect(component.isViewMode).toBe(false);
  });

  it('creates component in edit mode with data loaded', () => {
    const { component } = createComponentWithMode('edit', '1');
    
    expect(component.isCreateMode).toBe(false);
    expect(component.isEditMode).toBe(true);
    expect(component.isViewMode).toBe(false);
    expect(component.user()).toEqual(mockUser);
  });

  // --------------------------------------------------------------------------
  // 5.5.5: TESTING NAVIGATION
  // --------------------------------------------------------------------------
  
  /*
   * Navigation tests verify that the correct routes are called
   * with the correct parameters.
   */
  it('navigates to create form', () => {
    const { component } = createComponent();
    const navigateSpy = mockRouter.navigate;

    component.onCreate();

    expect(navigateSpy).toHaveBeenCalledWith(
      ['/app/users/user-form'],
      { state: { mode: 'create' } }
    );
  });

  // --------------------------------------------------------------------------
  // 5.5.6: TESTING CONFIRMATION DIALOGS
  // --------------------------------------------------------------------------
  
  /*
   * Confirmation dialogs are tested by capturing the onConfirm callback
   * and triggering it manually.
   */
  it('performs action when user confirms', async () => {
    // ARRANGE - Setup the mock
    let onConfirmCallback: () => void;
    mockConfirmDialogService.open.mockImplementation((config: any) => {
      onConfirmCallback = config.onConfirm;
    });

    // ACT - Trigger the action
    component.deleteItem(item);
    
    // Trigger the confirm callback
    onConfirmCallback!();
    await waitForAsync();

    // ASSERT - Verify the action was performed
    expect(mockService.delete).toHaveBeenCalled();
    expect(mockSnackbarService.success).toHaveBeenCalled();
  });


  // ===========================================================================
  // 5.6: WRAPPER COMPONENT TESTING
  // ===========================================================================
  
  /*
   * Wrapper components simply render a child component.
   * Tests should verify the child component is rendered correctly.
   */
  describe('WrapperComponent', () => {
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
});


// =============================================================================
// SECTION 6: TEST PATTERNS REFERENCE
// =============================================================================

/*
 * ARRANGE-ACT-ASSERT (AAA) PATTERN
 * 
 * Every test should follow this pattern:
 * 
 * ARRANGE: Set up the test data and mocks
 * ACT: Perform the action being tested
 * ASSERT: Verify the expected outcome
 */

/*
 * COMMON MOCK PATTERNS
 */

// Mock successful API call
mockService.method.mockReturnValue(of(mockData));

// Mock API error
mockService.method.mockReturnValue(throwError(() => new Error('Error message')));

// Mock delayed response (for loading states)
mockService.method.mockReturnValue(of(mockData).pipe(delay(100)));

// Mock multiple calls in sequence
mockService.method
  .mockReturnValueOnce(of(mockResponse1))
  .mockReturnValueOnce(of(mockResponse2));

// Verify method was called with specific parameters
expect(mockService.method).toHaveBeenCalledWith('param1', 'param2');

// Verify method was called with object containing specific properties
expect(mockService.method).toHaveBeenCalledWith(
  expect.objectContaining({
    id: '1',
    property: 'value',
  })
);

// Verify method was not called
expect(mockService.method).not.toHaveBeenCalled();

// Verify method was called exactly once
expect(mockService.method).toHaveBeenCalledTimes(1);

/*
 * COMMON ASSERTION PATTERNS
 */

// Check truthiness
expect(value).toBeTruthy();
expect(value).toBeFalsy();

// Check exact equality
expect(value).toBe('expected');
expect(value).toEqual({ key: 'value' });

// Check array length
expect(array.length).toBe(2);
expect(array).toHaveLength(2);

// Check array contains
expect(array).toContain('item');
expect(array).toEqual(expect.arrayContaining(['item']));

// Check object contains properties
expect(obj).toMatchObject({ key: 'value' });
expect(obj).toEqual(expect.objectContaining({ key: 'value' }));

// Check error conditions
expect(() => function()).toThrow();
expect(value).toBeUndefined();
expect(value).toBeNull();
```


## 2. Quick Reference: What Each Part Does

| Part | What It Does | When to Use |
|------|--------------|-------------|
| **Imports** | Brings in necessary testing and application code | Always at top of file |
| **Test Environment Init** | Sets up Angular testing environment | Once per file |
| **Mock Services** | Simulates real services | Always - to isolate tests |
| **Mock Data** | Provides test data | Always - for predictable tests |
| **describe()** | Groups related tests | Always - organizes tests |
| **beforeEach()** | Runs setup before each test | When tests share setup |
| **it()** | Defines an individual test | Always - one per behavior |
| **createComponent()** | Helper to create component | When creation logic is reused |
| **waitForAsync()** | Waits for async operations | When testing async behavior |
| **ARRANGE** | Sets up test | First step of every test |
| **ACT** | Performs action | Second step of every test |
| **ASSERT** | Verifies outcome | Third step of every test |
| **fixture** | Component wrapper | To access component and DOM |
| **debugElement** | DOM element wrapper | To query and interact with DOM |
| **By.css()** | CSS selector | To find elements in DOM |
| **vi.fn()** | Creates mock function | To create spies and mocks |
| **signal()** | Creates reactive state | When testing signals |
| **of()** | Creates observable from data | When mocking successful calls |
| **throwError()** | Creates error observable | When mocking error calls |
| **whenStable()** | Waits for async completion | When async operations finish |


## 3. Troubleshooting Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| "Need to call TestBed.initTestEnvironment() first" | Environment not initialized | Add init block at top |
| "Cannot read properties of null" | Component not created correctly | Check TestBed configuration |
| Tests timing out | Async operations not completed | Use `await fixture.whenStable()` |
| Template not rendering | NO_ERRORS_SCHEMA not used | Add schemas: [NO_ERRORS_SCHEMA] |
| Mock not called | Wrong mock or not provided | Check provider configuration |
| Signal not updating | Change detection not triggered | Call fixture.detectChanges() |


## 4. Best Practices Summary

1. **Always use NO_ERRORS_SCHEMA** - Isolates component testing
2. **Mock all services** - No real API calls
3. **Use helper functions** - Reduce code duplication
4. **Follow AAA pattern** - Arrange, Act, Assert
5. **Test behavior, not implementation** - Focus on what the component does
6. **Keep tests isolated** - No test should depend on another
7. **Use active voice** - "creates the component" not "should create the component"
8. **Test error scenarios** - Not just happy paths
9. **Use signals for state** - In both components and tests
10. **Comment complex parts** - Explain why, not what


This guide should help you understand every part of the test files and enable you to write new tests more quickly and confidently.
