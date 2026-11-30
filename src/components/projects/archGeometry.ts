import type { ArchEdge } from './architectureSpecs';

export interface EdgeEndpoints {
  start: [number, number];
  end: [number, number];
}

export function getEdgeEndpoints(d: string): EdgeEndpoints | null {
  const nums = d.match(/-?\d+(?:\.\d+)?/g);
  if (!nums || nums.length < 4) return null;
  return {
    start: [Number(nums[0]), Number(nums[1])],
    end: [Number(nums[nums.length - 2]), Number(nums[nums.length - 1])],
  };
}

export function getConnectedState(
  edges: ArchEdge[],
  activeNodeId: string | null,
  traceEdgeId?: string
): { activeEdgeIds: Set<string>; connectedNodeIds: Set<string> } {
  const activeEdgeIds = new Set<string>();
  const connectedNodeIds = new Set<string>();
  if (!activeNodeId) {
    return { activeEdgeIds, connectedNodeIds };
  }
  connectedNodeIds.add(activeNodeId);

  if (traceEdgeId) {
    const edge = edges.find((item) => item.id === traceEdgeId);
    if (edge) {
      activeEdgeIds.add(edge.id);
      connectedNodeIds.add(edge.from);
      connectedNodeIds.add(edge.to);
    }
    return { activeEdgeIds, connectedNodeIds };
  }

  for (const edge of edges) {
    if (edge.from === activeNodeId || edge.to === activeNodeId) {
      activeEdgeIds.add(edge.id);
      connectedNodeIds.add(edge.from);
      connectedNodeIds.add(edge.to);
    }
  }
  return { activeEdgeIds, connectedNodeIds };
}

export function getEdgeDirection(
  edge: ArchEdge,
  traceReverse?: boolean
): { reverse: boolean; endpoints: EdgeEndpoints | null; targetPoint: [number, number] | null } {
  const endpoints = getEdgeEndpoints(edge.d);
  if (!endpoints) {
    return { reverse: Boolean(traceReverse), endpoints: null, targetPoint: null };
  }
  const reverse = Boolean(traceReverse);
  return {
    reverse,
    endpoints,
    targetPoint: reverse ? endpoints.start : endpoints.end,
  };
}
