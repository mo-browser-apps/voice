import { app, Menu, MenuItem, MenuWithRole } from '@mobrowser/api';
import type { ApplicationWindow } from '../settings/ApplicationWindow';

/**
 * The main system menu of the application.
 */
export class MainMenu {
  constructor(private readonly applicationWindow: ApplicationWindow) {}

  /**
   * Installs the native menu used by macOS.
   */
  create(): void {
    app.setMenu(new Menu({
      items: [
        this.createAppMenu(),
        this.createEditMenu(),
        this.createHelpMenu(),
      ],
    }));
  }

  /**
   * Creates the app menu containing settings and standard macOS visibility actions.
   */
  private createAppMenu(): MenuWithRole {
    return new MenuWithRole({
      role: 'macAppMenu',
      items: [
        new MenuItem({
          id: 'openAbout',
          label: 'About MōVoice',
          action: () => { this.applicationWindow.showSection('about'); },
        }),
        // Left out by the framework in builds without an update server.
        'checkForUpdates',
        'separator',
        new MenuItem({
          id: 'openSettings',
          label: 'Settings...',
          shortcut: 'CommandOrControl+,',
          action: () => { this.applicationWindow.showSection('settings'); },
        }),
        'separator',
        'macHideApp',
        'macHideOthers',
        'macShowAll',
        'separator',
        'quit',
      ],
    });
  }

  /**
   * Creates the Edit menu, which gives text fields the standard macOS editing shortcuts.
   */
  private createEditMenu(): MenuWithRole {
    return new MenuWithRole({
      role: 'editMenu',
      items: [
        'undo',
        'redo',
        'separator',
        'cut',
        'copy',
        'paste',
        'selectAll',
      ],
    });
  }

  /**
   * Creates the Help menu with the entry point to the feedback form.
   */
  private createHelpMenu(): MenuWithRole {
    return new MenuWithRole({
      role: 'helpMenu',
      items: [
        new MenuItem({
          id: 'sendFeedback',
          label: 'Send Feedback...',
          action: () => { this.applicationWindow.showSection('feedback'); },
        }),
      ],
    });
  }
}
