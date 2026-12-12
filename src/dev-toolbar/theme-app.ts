import { defineToolbarApp } from 'astro/toolbar';

const THEME_STORAGE_KEY = 'emwave-theme';
const THEME_EVENT = 'emwave-theme-change';
const INJECTED_ATTR = 'data-emwave-dark-mode-row';

function isDarkModeEnabled(): boolean {
  return document.documentElement.classList.contains('dark');
}

function setDarkModeEnabled(isDark: boolean): void {
  document.documentElement.classList.toggle('dark', isDark);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
  } catch {
    // Ignore storage errors in restricted environments
  }
  window.dispatchEvent(
    new CustomEvent(THEME_EVENT, { detail: { isDark } })
  );
}

function createDarkModeToggle(): HTMLElement & { input: HTMLInputElement } {
  const toggle = document.createElement('astro-dev-toolbar-toggle') as HTMLElement & {
    input: HTMLInputElement;
  };
  toggle.setAttribute('toggle-style', 'purple');
  toggle.input.checked = isDarkModeEnabled();

  toggle.input.addEventListener('change', () => {
    setDarkModeEnabled(toggle.input.checked);
  });

  window.addEventListener(THEME_EVENT, (evt) => {
    const custom = evt as CustomEvent<{ isDark?: boolean }>;
    if (typeof custom.detail?.isDark === 'boolean') {
      toggle.input.checked = custom.detail.isDark;
    }
  });

  return toggle;
}

function injectDarkModeIntoAstroSettings(): void {
  const toolbar = document.querySelector('astro-dev-toolbar');
  const settingsCanvas = toolbar?.shadowRoot?.querySelector(
    'astro-dev-toolbar-app-canvas[data-app-id="astro:settings"]'
  );
  const settingsRoot = settingsCanvas?.shadowRoot;
  if (!settingsRoot) return;

  const tryInject = (): boolean => {
    const generalHr = settingsRoot.querySelector('#general');
    if (!generalHr) return false;
    if (settingsRoot.querySelector(`[${INJECTED_ATTR}]`)) return true;

    const row = document.createElement('label');
    row.classList.add('setting-row');
    row.setAttribute(INJECTED_ATTR, 'true');

    const section = document.createElement('section');
    section.innerHTML =
      '<h3>Dark Mode</h3>Switch between paper-white light and monochrome dark mode.';

    const toggle = createDarkModeToggle();
    row.append(section, toggle);

    generalHr.after(document.createElement('hr'));
    generalHr.after(row);
    return true;
  };

  if (tryInject()) return;

  const observer = new MutationObserver(() => {
    if (tryInject()) {
      observer.disconnect();
    }
  });
  observer.observe(settingsRoot, { childList: true, subtree: true });
}

export default defineToolbarApp({
  init(canvas, eventTarget) {
    // 1. Inject Dark Mode row directly into the Astro Dev Toolbar's Settings window
    injectDarkModeIntoAstroSettings();
    document.addEventListener('astro:after-swap', injectDarkModeIntoAstroSettings);

    // 2. Also provide a dedicated window when clicking the Dark Mode icon in the bottom toolbar
    const renderWindow = () => {
      canvas.innerHTML = '';
      const win = document.createElement('astro-dev-toolbar-window') as HTMLElement & {
        placement?: string;
      };
      win.innerHTML = `
        <style>
          header {
            display: flex;
            align-items: center;
            gap: 8px;
          }
          h1 {
            margin: 0;
            font-size: 20px;
            font-weight: 600;
            color: #fff;
          }
          .row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            padding: 8px 0;
          }
          h3 {
            margin: 0 0 4px;
            font-size: 15px;
            font-weight: 500;
            color: #fff;
          }
          p {
            margin: 0;
            font-size: 13px;
            color: rgba(255, 255, 255, 0.72);
          }
        </style>
        <header>
          <h1>Appearance</h1>
        </header>
        <hr />
        <label class="row">
          <div>
            <h3>Dark Mode</h3>
            <p>Toggle monochrome dark canvas for the calculator UI.</p>
          </div>
        </label>
      `;

      const row = win.querySelector('.row');
      if (row) {
        row.append(createDarkModeToggle());
      }
      canvas.append(win);
    };

    renderWindow();
    document.addEventListener('astro:after-swap', renderWindow);

    document.addEventListener(
      'click',
      (event) => {
        const target = event.target as HTMLElement | null;
        if (!target || !target.closest) return;
        if (target.closest('astro-dev-toolbar')) return;
        eventTarget.toggleState({ state: false });
      },
      true
    );
  },
});
