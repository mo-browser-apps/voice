import { app, type AppUpdate } from '@mobrowser/api';

/**
 * Offers new versions of the application when it starts. The app menu has its own item for
 * checks the user starts.
 */
export class UpdateChecker {
  constructor(private readonly serverUrl: string) {}

  /**
   * Checks for a new version and shows a dialog only when there is one. Does nothing in builds
   * without an update server.
   */
  async checkOnStartup(): Promise<void> {
    if (this.serverUrl === '') return;

    const update = await app.checkForUpdate(this.serverUrl);
    if (typeof update === 'string') {
      console.warn('[UpdateChecker] Update check failed:', update);
      return;
    }
    if (update) {
      await this.offer(update);
    }
  }

  /**
   * Asks whether to download the update, then installs it.
   */
  private async offer(update: AppUpdate): Promise<void> {
    const { button } = await app.showMessageDialog({
      type: 'info',
      title: 'Update Available',
      message: `MōVoice ${update.version} is available`,
      informativeText: `You have version ${app.version}. Download and install the update now?`,
      buttons: [
        { label: 'Later', type: 'secondary' },
        { label: 'Download', type: 'primary' },
      ],
    });
    if (button.type !== 'primary') {
      update.dismiss();
      return;
    }
    await this.install(update);
  }

  /**
   * Downloads the update and asks to restart into the new version.
   */
  private async install(update: AppUpdate): Promise<void> {
    const download = await update.download();
    if (!download.success) {
      await app.showMessageDialog({
        type: 'error',
        title: 'Update Available',
        message: 'Could not download the update',
        informativeText: download.error ?? '',
        buttons: [{ label: 'OK', type: 'primary' }],
      });
      return;
    }

    const { button } = await app.showMessageDialog({
      type: 'info',
      title: 'Update Ready',
      message: `MōVoice ${update.version} is ready to install`,
      informativeText: 'Restart MōVoice to finish updating.',
      buttons: [
        { label: 'Later', type: 'secondary' },
        { label: 'Restart Now', type: 'primary' },
      ],
    });
    if (button.type === 'primary') {
      app.restart();
    }
  }
}
