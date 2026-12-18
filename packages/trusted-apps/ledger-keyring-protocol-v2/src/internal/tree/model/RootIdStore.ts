// The kit keeps only the rootId of its tree, and fetches the tree from the
// backend when it needs it. The rootId comes from the build input, or later
// from `createTree` or `requestMembership`.
export class RootIdStore {
  constructor(private rootId?: string) {}

  get(): string | undefined {
    return this.rootId;
  }

  set(rootId: string): void {
    this.rootId = rootId;
  }
}
