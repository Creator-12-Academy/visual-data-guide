const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const appSource = fs.readFileSync(path.join(__dirname, '..', 'assets', 'app.js'), 'utf8');

function createThemeApp(savedTheme) {
  const attributes = {};
  const button = {
    attributes: {},
    listeners: {},
    addEventListener(event, listener) {
      this.listeners[event] = listener;
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    }
  };
  const values = new Map(savedTheme === undefined ? [] : [['c12_theme', savedTheme]]);
  const localStorage = {
    getItem(key) {
      return values.get(key) || null;
    },
    setItem(key, value) {
      values.set(key, value);
    }
  };
  const context = {
    document: {
      documentElement: {
        getAttribute(name) {
          return attributes[name] || null;
        },
        setAttribute(name, value) {
          attributes[name] = value;
        }
      },
      getElementById(id) {
        return id === 'theme-toggle' ? button : null;
      }
    },
    localStorage,
    window: {}
  };

  vm.createContext(context);
  vm.runInContext(appSource, context);

  return {
    app: vm.runInContext('App', context),
    attributes,
    button,
    values
  };
}

test('defaults to dark when no saved theme exists', () => {
  const { app, attributes, button } = createThemeApp();

  app.initTheme();

  assert.equal(attributes['data-theme'], 'dark');
  assert.equal(button.textContent, '☀️ Light mode');
  assert.equal(button.attributes['aria-label'], 'Switch to light mode');
});

test('restores a valid saved theme', () => {
  const { app, attributes, button } = createThemeApp('light');

  app.initTheme();

  assert.equal(attributes['data-theme'], 'light');
  assert.equal(button.textContent, '🌙 Dark mode');
  assert.equal(button.attributes['aria-label'], 'Switch to dark mode');
});

test('ignores an invalid saved theme without overwriting it', () => {
  const { app, attributes, values } = createThemeApp('sepia');

  app.initTheme();

  assert.equal(attributes['data-theme'], 'dark');
  assert.equal(values.get('c12_theme'), 'sepia');
});

test('switches themes and persists the explicit selection', () => {
  const { app, attributes, button, values } = createThemeApp();

  app.initTheme();
  button.listeners.click();

  assert.equal(attributes['data-theme'], 'light');
  assert.equal(values.get('c12_theme'), 'light');
  button.listeners.click();
  assert.equal(attributes['data-theme'], 'dark');
  assert.equal(values.get('c12_theme'), 'dark');
});

test('switches themes when browser storage is unavailable', () => {
  const theme = createThemeApp();
  theme.localStorage.getItem = () => {
    throw new Error('Storage disabled');
  };
  theme.localStorage.setItem = () => {
    throw new Error('Storage disabled');
  };

  assert.doesNotThrow(() => theme.app.initTheme());
  assert.equal(theme.attributes['data-theme'], 'dark');
  assert.doesNotThrow(() => theme.app.toggleTheme());
  assert.equal(theme.attributes['data-theme'], 'light');
});
