import { App, TFile } from 'obsidian';

export class NodeAdder {
  constructor(private app: App) {}

  async findCaseVariants(term: string): Promise<string[]> {
    const variantsSet = new Set<string>();
    const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const bracketedPattern = /\[\[[^\]]+\]\]/g;

    const allFiles = this.app.vault.getFiles()
      .filter(f => (f.path.startsWith('Chats/') || f.path.startsWith('Daily/')) && f.extension === 'md');

    for (const file of allFiles) {
      const content = await this.app.vault.read(file);
      const bare = content.replace(bracketedPattern, '');
      const casePattern = new RegExp(`\\b${escapedTerm}\\b`, 'gi');
      let match;
      while ((match = casePattern.exec(bare)) !== null) {
        variantsSet.add(match[0]);
      }
    }

    return Array.from(variantsSet);
  }

  async previewAddition(term: string): Promise<AdditionPreview> {
    const files: FileHit[] = [];
    const bracketPattern = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g');
    const bracketedPattern = /\[\[[^\]]+\]\]/g;

    const allFiles = this.app.vault.getFiles()
      .filter(f => (f.path.startsWith('Chats/') || f.path.startsWith('Daily/')) && f.extension === 'md');

    let totalBrackets = 0;

    for (const file of allFiles) {
      const content = await this.app.vault.read(file);

      // Remove already-bracketed terms
      const bare = content.replace(bracketedPattern, '');

      // Count matches
      const matches = bare.match(bracketPattern) || [];
      if (matches.length > 0) {
        files.push({
          path: file.path.replace(/\.md$/, ''),
          count: matches.length
        });
        totalBrackets += matches.length;
      }
    }

    // Check if node exists
    const nodeFile = this.app.vault.getAbstractFileByPath(`Nodes/${term}.md`);
    const nodeExists = nodeFile instanceof TFile;

    return { files, totalBrackets, nodeExists };
  }

  async addNode(term: string, filesToModify: string[] | null = null): Promise<AdditionResult> {
    let filesUpdated = 0;
    let bracketsAdded = 0;
    const modifiedFiles: string[] = [];

    const bracketPattern = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g');
    const bracketedPattern = /\[\[[^\]]+\]\]/g;

    const allFiles = this.app.vault.getFiles()
      .filter(f => (f.path.startsWith('Chats/') || f.path.startsWith('Daily/')) && f.extension === 'md');

    for (const file of allFiles) {
      const cleanPath = file.path.replace(/\.md$/, '');
      if (filesToModify && !filesToModify.includes(cleanPath)) continue;

      const content = await this.app.vault.read(file);
      const bare = content.replace(bracketedPattern, '');

      const matches = bare.match(bracketPattern) || [];
      if (matches.length === 0) continue;

      // Add brackets
      const stashMap = new Map<string, string>();
      let stashCounter = 0;

      let modified = content
        .replace(bracketedPattern, (match) => {
          const token = `\x00PH${stashCounter}\x00`;
          stashMap.set(token, match);
          stashCounter++;
          return token;
        });

      modified = modified.replace(bracketPattern, `[[${term}]]`);

      stashMap.forEach((orig, token) => {
        modified = modified.replace(token, orig);
      });

      await this.app.vault.modify(file, modified);
      filesUpdated++;
      bracketsAdded += matches.length;
      modifiedFiles.push(cleanPath);
    }

    // Create or update node file
    // Use case-insensitive lookup so variants like gap/Gap/GAP all map to the same node file on Windows
    let nodeCreated = false;
    let nodeFile = this.app.vault.getAbstractFileByPath(`Nodes/${term}.md`);
    if (!(nodeFile instanceof TFile)) {
      const termLower = term.toLowerCase();
      const existing = this.app.vault.getFiles()
        .find(f => f.path.startsWith('Nodes/') && f.extension === 'md' && f.basename.toLowerCase() === termLower);
      if (existing) nodeFile = existing;
    }

    if (nodeFile instanceof TFile) {
      // Append to existing node
      let content = await this.app.vault.read(nodeFile);
      if (!content.includes('## Mentioned in')) {
        content += '\n## Mentioned in\n';
      }
      // Add new references
      for (const filePath of modifiedFiles) {
        const ref = `- [[${filePath}]]\n`;
        if (!content.includes(`[[${filePath}`)) {
          content += ref;
        }
      }
      await this.app.vault.modify(nodeFile, content);
    } else {
      // Create new node
      const nodeDir = this.app.vault.getAbstractFileByPath('Nodes');
      if (!nodeDir) {
        await this.app.vault.createFolder('Nodes');
      }

      let nodeContent = `# ${term}\n\n## Mentioned in\n\n`;
      for (const filePath of modifiedFiles) {
        nodeContent += `- [[${filePath}]]\n`;
      }

      await this.app.vault.create(`Nodes/${term}.md`, nodeContent);
      nodeCreated = true;
    }

    return { filesUpdated, bracketsAdded, nodeCreated, modifiedFiles };
  }
}

export interface FileHit {
  path: string;
  count: number;
}

export interface AdditionPreview {
  files: FileHit[];
  totalBrackets: number;
  nodeExists: boolean;
}

export interface AdditionResult {
  filesUpdated: number;
  bracketsAdded: number;
  nodeCreated: boolean;
  modifiedFiles: string[];
}
