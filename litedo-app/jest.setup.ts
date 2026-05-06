// Fix Expo SDK 54 winter runtime issue
// The winter runtime tries to register globals that don't exist in Jest
// We need to mock it before any expo module loads
jest.mock('expo', () => ({
  default: {},
  registerRootComponent: jest.fn(),
}));

// Ensure globals exist
if (typeof globalThis.structuredClone === 'undefined') {
  (globalThis as any).structuredClone = (obj: any) => JSON.parse(JSON.stringify(obj));
}
if (typeof (globalThis as any).__ExpoImportMetaRegistry === 'undefined') {
  (globalThis as any).__ExpoImportMetaRegistry = {
    register: jest.fn(),
    resolve: jest.fn(),
  };
}

// Mock expo modules that have native dependencies
jest.mock('expo-sqlite', () => ({
  openDatabaseSync: jest.fn(() => ({
    execAsync: jest.fn(),
    getAllAsync: jest.fn(() => []),
    getFirstAsync: jest.fn(() => null),
    runAsync: jest.fn(),
    closeAsync: jest.fn(),
  })),
}));

jest.mock('expo-notifications', () => ({
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('notif-id')),
  cancelAllScheduledNotificationsAsync: jest.fn(() => Promise.resolve()),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  getPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  setNotificationHandler: jest.fn(),
  SchedulableTriggerInputTypes: { DATE: 'date', TIME_INTERVAL: 'timeInterval' },
}));

// Mock react-native-reanimated with a full manual mock
jest.mock('react-native-reanimated', () => {
  const View = require('react-native').View;
  return {
    __esModule: true,
    default: {
      View,
      Text: require('react-native').Text,
      createAnimatedComponent: (component: any) => component,
      call: () => {},
    },
    useSharedValue: (init: any) => ({ value: init }),
    useAnimatedStyle: (style: any) => style(),
    withTiming: (val: any) => val,
    withSpring: (val: any) => val,
    withSequence: (...args: any[]) => args[args.length - 1],
    withDelay: (_delay: any, val: any) => val,
    runOnJS: (fn: any) => fn,
    Easing: {
      bezier: () => (t: number) => t,
      in: (e: any) => e,
      out: (e: any) => e,
      inOut: (e: any) => e,
      linear: (t: number) => t,
      ease: (t: number) => t,
    },
    Extrapolate: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
    interpolate: (val: any) => val,
    FadeIn: { duration: () => ({ build: () => ({}) }) },
    FadeOut: { duration: () => ({ build: () => ({}) }) },
    Layout: { springify: () => ({ build: () => ({}) }) },
    SlideInRight: { build: () => ({}) },
    SlideOutRight: { build: () => ({}) },
  };
});

// Mock react-native-gesture-handler
jest.mock('react-native-gesture-handler', () => {
  const View = require('react-native').View;
  return {
    GestureHandlerRootView: View,
    GestureDetector: View,
    Gesture: {
      Pan: () => ({
        onStart: () => ({}),
        onUpdate: () => ({}),
        onEnd: () => ({}),
        enabled: () => ({}),
        activeOffsetX: () => ({}),
        failOffsetY: () => ({}),
      }),
      Tap: () => ({
        onStart: () => ({}),
        onEnd: () => ({}),
      }),
    },
    Swipeable: View,
    PanGestureHandler: View,
    State: {},
  };
});

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
  }),
  useLocalSearchParams: () => ({}),
  usePathname: () => '/',
  Link: 'Link',
  Stack: {
    Screen: 'Screen',
  },
}));

jest.mock('expo-linking', () => ({
  openURL: jest.fn(() => Promise.resolve()),
  openSettings: jest.fn(() => Promise.resolve()),
  createURL: jest.fn((path: string) => `litedo://${path}`),
}));

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

jest.mock('expo-file-system', () => {
  class MockFile {
    uri: string;
    constructor(uriOrDir?: string, subpath?: string) {
      this.uri = subpath ? `${uriOrDir}/${subpath}` : (uriOrDir || 'file:///test/file');
    }
    write = jest.fn(() => Promise.resolve());
    text = jest.fn(() => Promise.resolve(''));
    delete = jest.fn(() => Promise.resolve());
    exists = jest.fn(() => true);
  }
  return {
    documentDirectory: 'file:///test/',
    cacheDirectory: 'file:///test/cache/',
    File: MockFile,
    Paths: {
      cache: 'file:///test/cache/',
      document: 'file:///test/',
    },
    writeAsStringAsync: jest.fn(() => Promise.resolve()),
    readAsStringAsync: jest.fn(() => Promise.resolve('')),
    deleteAsync: jest.fn(() => Promise.resolve()),
    getInfoAsync: jest.fn(() => Promise.resolve({ exists: true })),
    makeDirectoryAsync: jest.fn(() => Promise.resolve()),
  };
});

jest.mock('expo-sharing', () => ({
  shareAsync: jest.fn(() => Promise.resolve()),
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
}));

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(() => Promise.resolve({ type: 'success', uri: 'file:///test.json', name: 'test.json' })),
}));

jest.mock('expo-constants', () => ({
  default: { appOwnership: 'standalone' },
  appOwnership: 'standalone',
}));

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: 'LinearGradient',
}));

jest.mock('@expo/vector-icons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    Feather: (props: any) => React.createElement(Text, { testID: `icon-${props.name}`, style: props.style }, props.name),
    MaterialIcons: (props: any) => React.createElement(Text, { testID: `icon-${props.name}` }, props.name),
    Ionicons: (props: any) => React.createElement(Text, { testID: `icon-${props.name}` }, props.name),
  };
});

// Mock drizzle-orm — condition objects use _op/_col/_val to be compatible with mockDb evaluator
jest.mock('drizzle-orm', () => ({
  eq: jest.fn((a, b) => ({ _op: 'eq', _col: a, _val: b })),
  and: jest.fn((...args) => ({ _op: 'and', _conditions: args })),
  or: jest.fn((...args) => ({ _op: 'or', _conditions: args })),
  isNull: jest.fn((col) => ({ _op: 'isNull', _col: col })),
  isNotNull: jest.fn((col) => ({ _op: 'isNotNull', _col: col })),
  lt: jest.fn((a, b) => ({ _op: 'lt', _col: a, _val: b })),
  asc: jest.fn((col) => ({ _op: 'asc', _col: col })),
  like: jest.fn((col, pattern) => ({ _op: 'like', _col: col, _val: pattern })),
  sql: jest.fn((strings: any, ...values: any[]) => ({ _op: 'sql', strings, values })),
}));

jest.mock('drizzle-orm/sqlite-core', () => ({
  sqliteTable: jest.fn((name: string, columns: any) => ({ name, columns })),
  text: jest.fn(() => ({ primaryKey: () => ({}), notNull: () => ({ default: () => ({}) }), default: () => ({}) })),
  integer: jest.fn(() => ({ default: () => ({}) })),
}));

// Mock zustand — fully functional store for tests
jest.mock('zustand', () => ({
  create: jest.fn(() => {
    // create() returns a factory; calling the factory with fn builds the store.
    // This handles the curried pattern: create<T>()(fn)
    const createStore = (fn?: any) => {
      let state: Record<string, any> = {};
      const listeners = new Set<(state: any) => void>();

      const setState = (partial: any) => {
        const next = typeof partial === 'function' ? partial(state) : partial;
        state = { ...state, ...next };
        listeners.forEach((listener) => listener(state));
      };

      const getState = () => state;

      const subscribe = (listener: (state: any) => void) => {
        listeners.add(listener);
        return () => { listeners.delete(listener); };
      };

      const getInitialState = () => state;

      if (fn) {
        const initial = fn(setState, getState, { setState, getState, getInitialState, subscribe });
        if (initial) state = { ...state, ...initial };
      }

      const useStore: any = () => state;
      useStore.getState = getState;
      useStore.setState = setState;
      useStore.subscribe = subscribe;
      useStore.getInitialState = getInitialState;
      return useStore;
    };
    return createStore;
  }),
}));

// Silence console noise in tests
const originalWarn = console.warn;
const originalError = console.error;
console.warn = (...args: unknown[]) => {
  if (typeof args[0] === 'string' && (
    args[0].includes('Animated') ||
    args[0].includes('reanimated') ||
    args[0].includes('Non-serializable')
  )) return;
  originalWarn(...args);
};
console.error = (...args: unknown[]) => {
  if (typeof args[0] === 'string' && (
    args[0].includes('Animated') ||
    args[0].includes('reanimated')
  )) return;
  originalError(...args);
};
