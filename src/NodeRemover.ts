import { App, TFile } from 'obsidian';

export class NodeRemover {
  constructor(private app: App) {}

  async findBracketedVariants(term: string): Promise<string[]> {
    const variantsSet = new Set<string>();
    const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const allFiles = this.app.vault.getFiles()
      .filter(f => (f.path.startsWith('Chats/') || f.path.startsWith('Daily/')) && f.extension === 'md');

    for (const file of allFiles) {
      const content = await this.app.vault.read(file);
      const bracketPattern = new RegExp(`\\[\\[${escapedTerm}\\]\\]`, 'gi');
      let match;
      while ((match = bracketPattern.exec(content)) !== null) {
        variantsSet.add(match[0].slice(2, -2));
      }
    }

    // Also check Nodes folder for case-insensitive node file matches
    const nodeFiles = this.app.vault.getFiles()
      .filter(f => f.path.startsWith('Nodes/') && f.extension === 'md');
    const casePattern = new RegExp(`^${escapedTerm}$`, 'i');
    for (const file of nodeFiles) {
      if (casePattern.test(file.basename)) {
        variantsSet.add(file.basename);
      }
    }

    return Array.from(variantsSet);
  }

  async previewRemoval(term: string): Promise<RemovalPreview> {
    const files: FileHit[] = [];
    const bracketPattern = new RegExp(`\\[\\[${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]\\]`, 'g');

    const allFiles = this.app.vault.getFiles()
      .filter(f => (f.path.startsWith('Chats/') || f.path.startsWith('Daily/')) && f.extension === 'md');

    let totalBrackets = 0;

    for (const file of allFiles) {
      const content = await this.app.vault.read(file);
      const matches = content.match(bracketPattern) || [];

      if (matches.length > 0) {
        files.push({
          path: file.path.replace(/\.md$/, ''),
          count: matches.length
        });
        totalBrackets += matches.length;
      }
    }

    const nodeFile = this.app.vault.getAbstractFileByPath(`Nodes/${term}.md`);
    const nodeExists = nodeFile instanceof TFile;

    return { files, totalBrackets, nodeExists };
  }

  async removeNode(term: string, skipFiles: string[] = []): Promise<RemovalResult> {
    let filesUpdated = 0;
    let bracketsRemoved = 0;
    const modifiedFiles: string[] = [];

    const bracketPattern = new RegExp(`\\[\\[${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\]\\]`, 'g');

    const allFiles = this.app.vault.getFiles()
      .filter(f => (f.path.startsWith('Chats/') || f.path.startsWith('Daily/')) && f.extension === 'md');

    for (const file of allFiles) {
      const cleanPath = file.path.replace(/\.md$/, '');
      if (skipFiles.includes(cleanPath)) continue;

      const content = await this.app.vault.read(file);
      const newContent = content.replace(bracketPattern, term);

      if (newContent !== content) {
        const count = (content.match(bracketPattern) || []).length;
        await this.app.vault.modify(file, newContent);
        filesUpdated++;
        bracketsRemoved += count;
        modifiedFiles.push(cleanPath);
      }
    }

    // Delete node file
    let nodeDeleted = false;
    const nodeFile = this.app.vault.getAbstractFileByPath(`Nodes/${term}.md`);
    if (nodeFile instanceof TFile) {
      await this.app.vault.delete(nodeFile);
      nodeDeleted = true;
    }

    return { filesUpdated, bracketsRemoved, nodeDeleted, modifiedFiles };
  }
}

export interface FileHit {
  path: string;
  count: number;
}

export interface RemovalPreview {
  files: FileHit[];
  totalBrackets: number;
  nodeExists: boolean;
}

export interface RemovalResult {
  filesUpdated: number;
  bracketsRemoved: number;
  nodeDeleted: boolean;
  modifiedFiles: string[];
}
