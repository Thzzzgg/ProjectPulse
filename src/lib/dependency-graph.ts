export type DependencyEdge = {
  predecessorId: string;
  successorId: string;
};

// A new predecessor -> successor edge creates a cycle if successor can
// already reach predecessor by following existing edges forward.
export function wouldCreateCycle(
  edges: DependencyEdge[],
  newPredecessorId: string,
  newSuccessorId: string
): boolean {
  if (newPredecessorId === newSuccessorId) {
    return true;
  }

  const adjacency = new Map<string, string[]>();
  for (const edge of edges) {
    const list = adjacency.get(edge.predecessorId) ?? [];
    list.push(edge.successorId);
    adjacency.set(edge.predecessorId, list);
  }

  const visited = new Set<string>();
  const stack = [newSuccessorId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === newPredecessorId) {
      return true;
    }
    if (visited.has(current)) {
      continue;
    }
    visited.add(current);
    for (const next of adjacency.get(current) ?? []) {
      stack.push(next);
    }
  }
  return false;
}
