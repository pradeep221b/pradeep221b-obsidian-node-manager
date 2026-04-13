import { App, TFile, TFolder } from 'obsidian';

export class OperationLog {
  private logPath = '_System/operation-log.md';

  constructor(private app: App) {}

  async getLastOperation(): Promise<Operation | null> {
    try {
      const file = this.app.vault.getAbstractFileByPath(this.logPath);
      if (!file || !(file instanceof TFile)) return null;

      const content = await this.app.vault.read(file);
      const entries = content.split('\n## ').reverse();

      for (const entry of entries) {
        if (entry.trim().startsWith('202')) { // year pattern
          const op = this.parseEntry('## ' + entry);
          if (op) return op;
        }
      }
    } catch (e) {
      console.log('Error reading operation log:', e);
    }
    return null;
  }

  async getRecentOperations(limit: number = 20): Promise<Operation[]> {
    try {
      const file = this.app.vault.getAbstractFileByPath(this.logPath);
      if (!file || !(file instanceof TFile)) return [];

      const content = await this.app.vault.read(file);
      const entries = content.split('\n## ').reverse();
      const operations: Operation[] = [];

      for (const entry of entries) {
        if (entry.trim().startsWith('202') && operations.length < limit) {
          const op = this.parseEntry('## ' + entry);
          if (op) operations.push(op);
        }
      }

      return operations;
    } catch (e) {
      console.log('Error reading operation log:', e);
    }
    return [];
  }

  async log(timestamp: string, operationType: string, term: string,
            filesModified: number, brackets: number, details: string = ''): Promise<void> {
    try {
      const systemFolder = this.app.vault.getAbstractFileByPath('_System');
      if (!systemFolder || !(systemFolder instanceof TFolder)) {
        await this.app.vault.createFolder('_System');
      }

      const entry = `\n## ${timestamp} — ${operationType}: [[${term}]]\n- Files modified: ${filesModified}\n- Connections: ${brackets}\n${details}\n`;

      const file = this.app.vault.getAbstractFileByPath(this.logPath);
      if (file instanceof TFile) {
        const content = await this.app.vault.read(file);
        await this.app.vault.modify(file, content + entry);
      } else {
        await this.app.vault.create(this.logPath, entry);
      }
    } catch (e) {
      console.log('Error writing to operation log:', e);
    }
  }

  private parseEntry(entry: string): Operation | null {
    const lines = entry.split('\n');
    const headerMatch = lines[0]?.match(/##\s+([\d\-\s:]+)\s+—\s+(\w+):\s+\[\[([^\]]+)\]\]/);

    if (!headerMatch) return null;

    return {
      timestamp: headerMatch[1],
      type: headerMatch[2],
      term: headerMatch[3],
      fullEntry: entry
    };
  }
}

export interface Operation {
  timestamp: string;
  type: string;
  term: string;
  fullEntry: string;
}
