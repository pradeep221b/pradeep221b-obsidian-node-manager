import { App, TFile, TFolder } from 'obsidian';

export class NodeScanner {
  constructor(private app: App) {}

  async scanVault(): Promise<VaultStats> {
    const nodeConnections = new Map<string, number>();
    const allBracketedTerms = new Set<string>();
    let totalConnections = 0;

    const bracketPattern = /\[\[([^\]|]+)/g;
    const chatsFolder = this.app.vault.getAbstractFileByPath('Chats');
    const dailyFolder = this.app.vault.getAbstractFileByPath('Daily');

    if (chatsFolder instanceof TFolder) {
      const chatFiles = this.app.vault.getFiles()
        .filter(f => f.path.startsWith('Chats/') && f.extension === 'md');

      for (const file of chatFiles) {
        const content = await this.app.vault.read(file);
        let match;
        while ((match = bracketPattern.exec(content)) !== null) {
          const term = match[1].split('|')[0].trim();
          if (!term.includes('/')) {
            nodeConnections.set(term, (nodeConnections.get(term) || 0) + 1);
            allBracketedTerms.add(term);
            totalConnections++;
          }
        }
      }
    }

    if (dailyFolder instanceof TFolder) {
      const dailyFiles = this.app.vault.getFiles()
        .filter(f => f.path.startsWith('Daily/') && f.extension === 'md');

      for (const file of dailyFiles) {
        const content = await this.app.vault.read(file);
        let match;
        while ((match = bracketPattern.exec(content)) !== null) {
          const term = match[1].split('|')[0].trim();
          if (!term.includes('/')) {
            nodeConnections.set(term, (nodeConnections.get(term) || 0) + 1);
            allBracketedTerms.add(term);
            totalConnections++;
          }
        }
      }
    }

    return {
      nodeConnections: Object.fromEntries(nodeConnections),
      allBracketedTerms,
      totalConnections
    };
  }

  async getAllNodes(): Promise<string[]> {
    try {
      const nodesFolder = this.app.vault.getAbstractFileByPath('Nodes');
      if (!nodesFolder || !(nodesFolder instanceof TFolder)) return [];

      const nodeFiles = this.app.vault.getFiles()
        .filter(f => f.path.startsWith('Nodes/') && f.extension === 'md');

      return nodeFiles.map(f => f.basename);
    } catch {
      return [];
    }
  }

  findOrphans(nodeConnections: Record<string, number>, allNodes: string[]): string[] {
    return allNodes.filter(node => !nodeConnections[node] || nodeConnections[node] === 0);
  }

  findBrokenLinks(allBracketedTerms: Set<string>, allNodes: string[]): string[] {
    return Array.from(allBracketedTerms).filter(term => !allNodes.includes(term));
  }

  calculateHealthScore(orphans: string[], brokenLinks: string[]): { score: number; breakdown: HealthBreakdown } {
    const orphanPenalty = Math.min(orphans.length * 2, 100);
    const brokenPenalty = Math.min(brokenLinks.length * 5, 100);
    const totalPenalty = Math.min(orphanPenalty + brokenPenalty, 100);
    const score = Math.max(0, 100 - totalPenalty);

    return {
      score,
      breakdown: {
        orphans: orphans.length,
        orphanPenalty,
        brokenLinks: brokenLinks.length,
        brokenPenalty,
        totalPenalty
      }
    };
  }

  async findFilesContainingBracket(term: string): Promise<string[]> {
    const files: string[] = [];
    const bracketRegex = new RegExp(`\\[\\[${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]\\]`);

    const allFiles = this.app.vault.getFiles()
      .filter(f => (f.path.startsWith('Chats/') || f.path.startsWith('Daily/')) && f.extension === 'md');

    for (const file of allFiles) {
      const content = await this.app.vault.read(file);
      if (bracketRegex.test(content)) {
        files.push(file.path.replace(/\.md$/, ''));
      }
    }

    return files;
  }
}

export interface VaultStats {
  nodeConnections: Record<string, number>;
  allBracketedTerms: Set<string>;
  totalConnections: number;
}

export interface HealthBreakdown {
  orphans: number;
  orphanPenalty: number;
  brokenLinks: number;
  brokenPenalty: number;
  totalPenalty: number;
}
