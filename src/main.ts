import { Plugin, PluginSettingTab, App, Setting } from 'obsidian';
import { NodeManagerView, NODE_MANAGER_VIEW_ID } from './NodeManagerView';
import { NodeScanner } from './NodeScanner';
import { NodeAdder } from './NodeAdder';
import { NodeRemover } from './NodeRemover';
import { OperationLog } from './OperationLog';

interface NodeManagerSettings {
  mySetting: string;
}

const DEFAULT_SETTINGS: NodeManagerSettings = {
  mySetting: 'default'
};

export default class NodeManagerPlugin extends Plugin {
  settings: NodeManagerSettings;
  scanner: NodeScanner;
  adder: NodeAdder;
  remover: NodeRemover;
  operationLog: OperationLog;

  async onload() {
    await this.loadSettings();

    // Initialize modules
    this.scanner = new NodeScanner(this.app);
    this.adder = new NodeAdder(this.app);
    this.remover = new NodeRemover(this.app);
    this.operationLog = new OperationLog(this.app);

    // Register sidebar view
    this.registerView(
      NODE_MANAGER_VIEW_ID,
      (leaf) => new NodeManagerView(leaf, this)
    );

    // Add ribbon icon
    this.addRibbonIcon('network', 'Node Manager', async () => {
      await this.activateView();
    });

    // Register commands
    this.addCommand({
      id: 'open-node-manager',
      name: 'Open Panel',
      callback: async () => { await this.activateView(); }
    });

    this.addCommand({
      id: 'quick-add-node',
      name: 'Quick Add Node',
      callback: async () => {
        const view = await this.activateView();
        if (view instanceof NodeManagerView) {
          view.switchTab('add');
        }
      },
    });

    this.addCommand({
      id: 'show-dashboard',
      name: 'Show Dashboard',
      callback: async () => {
        const view = await this.activateView();
        if (view instanceof NodeManagerView) {
          view.switchTab('dashboard');
        }
      },
    });

    this.addCommand({
      id: 'undo-last-operation',
      name: 'Undo Last Operation',
      callback: async () => {
        const lastOp = await this.operationLog.getLastOperation();
        if (lastOp) {
          const view = await this.activateView();
          if (view instanceof NodeManagerView) {
            view.switchTab('history');
          }
        }
      },
    });

    // Add settings tab
    this.addSettingTab(new NodeManagerSettingTab(this.app, this));
  }

  onunload() {
    // Clean up
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  async activateView(): Promise<NodeManagerView | null> {
    const { workspace } = this.app;

    let leaf = workspace.getLeavesOfType(NODE_MANAGER_VIEW_ID)[0];

    if (!leaf) {
      leaf = workspace.getRightLeaf(false);
      if (leaf) {
        await leaf.setViewState({ type: NODE_MANAGER_VIEW_ID, active: true });
      }
    }

    if (leaf) {
      workspace.revealLeaf(leaf);
      return leaf.view as NodeManagerView;
    }

    return null;
  }
}

class NodeManagerSettingTab extends PluginSettingTab {
  plugin: NodeManagerPlugin;

  constructor(app: App, plugin: NodeManagerPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;

    containerEl.empty();

    new Setting(containerEl)
      .setName('Node Manager Settings')
      .setDesc('Configure Node Manager behavior')
      .addToggle(toggle => toggle
        .setValue(false)
        .onChange(async (value) => {
          this.plugin.settings.mySetting = value ? 'enabled' : 'disabled';
          await this.plugin.saveSettings();
        }));
  }
}
