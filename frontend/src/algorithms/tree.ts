export interface TreeNode {
  key: number;
  left: TreeNode | null;
  right: TreeNode | null;
}

export const TRAVERSALS = ['inorder-traversal', 'preorder-traversal', 'postorder-traversal', 'level-order-traversal'] as const;
export type Traversal = (typeof TRAVERSALS)[number];

/** Inserts a key into a binary search tree (duplicates are ignored) and returns the new root. */
export function insert(root: TreeNode | null, key: number): TreeNode {
  if (!root) return { key, left: null, right: null };
  if (key < root.key) return { ...root, left: insert(root.left, key) };
  if (key > root.key) return { ...root, right: insert(root.right, key) };
  return root;
}

/** Builds a binary search tree by inserting the keys in order. */
export function buildTree(keys: number[]): TreeNode | null {
  return keys.reduce<TreeNode | null>((root, key) => insert(root, key), null);
}

/** Returns the keys visited while searching for `key`, and whether it was found. */
export function searchPath(root: TreeNode | null, key: number): { path: number[]; found: boolean } {
  const path: number[] = [];
  let node = root;
  while (node) {
    path.push(node.key);
    if (key === node.key) return { path, found: true };
    node = key < node.key ? node.left : node.right;
  }
  return { path, found: false };
}

/** Removes a key using the in-order successor for nodes with two children. */
export function remove(root: TreeNode | null, key: number): TreeNode | null {
  if (!root) return null;
  if (key < root.key) return { ...root, left: remove(root.left, key) };
  if (key > root.key) return { ...root, right: remove(root.right, key) };
  if (!root.left) return root.right;
  if (!root.right) return root.left;
  let successor = root.right;
  while (successor.left) successor = successor.left;
  return { key: successor.key, left: root.left, right: remove(root.right, successor.key) };
}

/** Returns the keys in the order of the given traversal. */
export function traverse(root: TreeNode | null, kind: Traversal): number[] {
  const out: number[] = [];
  const walk = (node: TreeNode | null) => {
    if (!node) return;
    if (kind === 'preorder-traversal') out.push(node.key);
    walk(node.left);
    if (kind === 'inorder-traversal') out.push(node.key);
    walk(node.right);
    if (kind === 'postorder-traversal') out.push(node.key);
  };
  if (kind === 'level-order-traversal') {
    const queue = root ? [root] : [];
    while (queue.length) {
      const node = queue.shift()!;
      out.push(node.key);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
  } else {
    walk(root);
  }
  return out;
}

/** Height of the tree (an empty tree has height 0). */
export function height(root: TreeNode | null): number {
  return root ? 1 + Math.max(height(root.left), height(root.right)) : 0;
}

export interface PositionedNode { key: number; x: number; y: number; parent: number | null }

/** Computes drawing coordinates: x by in-order rank, y by depth. */
export function layoutTree(root: TreeNode | null): PositionedNode[] {
  const nodes: PositionedNode[] = [];
  let rank = 0;
  const walk = (node: TreeNode | null, depth: number, parent: number | null) => {
    if (!node) return;
    walk(node.left, depth + 1, node.key);
    nodes.push({ key: node.key, x: rank++, y: depth, parent });
    walk(node.right, depth + 1, node.key);
  };
  walk(root, 0, null);
  return nodes;
}
