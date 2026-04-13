import { App } from 'obsidian';
import { NodeAdder } from './NodeAdder';

export class NodeMultiAdd {
  private adder: NodeAdder;

  constructor(app: App) {
    this.adder = new NodeAdder(app);
  }

  async previewMultiAdd(terms: string[]): Promise<MultiAddPreview[]> {
    const previews: MultiAddPreview[] = [];

    for (const term of terms) {
      const preview = await this.adder.previewAddition(term);
      previews.push({
        term,
        files: preview.files.length,
        brackets: preview.totalBrackets,
        nodeExists: preview.nodeExists,
        fileList: preview.files
      });
    }

    return previews;
  }

  async addMultipleNodes(terms: string[]): Promise<MultiAddResult> {
    const results: TermResult[] = [];
    let totalBrackets = 0;
    let totalFiles = new Set<string>();

    for (const term of terms) {
      const result = await this.adder.addNode(term);
      results.push({
        term,
        bracketsAdded: result.bracketsAdded,
        filesUpdated: result.filesUpdated,
        nodeCreated: result.nodeCreated
      });

      totalBrackets += result.bracketsAdded;
      result.modifiedFiles.forEach(f => totalFiles.add(f));
    }

    return {
      results,
      totalBrackets,
      totalFilesAffected: totalFiles.size
    };
  }
}

export interface MultiAddPreview {
  term: string;
  files: number;
  brackets: number;
  nodeExists: boolean;
  fileList: Array<{ path: string; count: number }>;
}

export interface TermResult {
  term: string;
  bracketsAdded: number;
  filesUpdated: number;
  nodeCreated: boolean;
}

export interface MultiAddResult {
  results: TermResult[];
  totalBrackets: number;
  totalFilesAffected: number;
}
