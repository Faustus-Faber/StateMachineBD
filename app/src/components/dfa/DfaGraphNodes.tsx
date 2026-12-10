import {
  BaseEdge,
  EdgeLabelRenderer,
  Handle,
  Position,
  getBezierPath,
  type EdgeProps,
  type NodeProps,
} from '@xyflow/react';
import { motion } from 'framer-motion';

export interface DfaStateNodeData extends Record<string, unknown> {
  label: string;
  sublabel?: string;
  laneTag: string;
  isStart: boolean;
  isCurrent: boolean;
  isAccepting: boolean;
  isConflictHit: boolean;
  isBlockedGhost: boolean;
  deontic: 'silent' | 'obligatory' | 'permitted' | 'forbidden';
  tier: string;
}

export interface SyncGateNodeData extends Record<string, unknown> {
  curA: string;
  curB: string;
  outA: { deontic: string; tier: string };
  outB: { deontic: string; tier: string };
  isHit: boolean;
  isEmpty: boolean;
  blockedPulse: number;
  reachableCount: number;
}

export interface AnimatedEdgeData extends Record<string, unknown> {
  label?: string;
  fullEvent?: string;
  isActive?: boolean;
  isConflict?: boolean;
  isBlocked?: boolean;
  isSync?: boolean;
  isSelfLoop?: boolean;
  syncColor?: string;
}

const DEONTIC_BADGE: Record<string, string> = {
  forbidden: 'bg-[#FBEAEA] text-[#991B1B] border-[#B91C1C]/45',
  obligatory: 'bg-[#FBF3E4] text-[#7A440B] border-[#8C4F0E]/40',
  permitted: 'bg-[#E6F3EE] text-[#00573F] border-[#006A4E]/40',
  silent: 'bg-[#EFEAE0] text-[#4E4B44] border-[#D8D1C4]',
};

/** Textbook-grade Formal Automaton State Plate (critically damped Apple spring, double-ring accepting states). */
export function DfaStateNode({ data }: NodeProps) {
  const d = data as DfaStateNodeData;
  const ds = DEONTIC_BADGE[d.deontic] || DEONTIC_BADGE.silent;

  const surfaceCls = d.isCurrent
    ? d.isConflictHit
      ? 'bg-[#FBEAEA] border-[#B91C1C] border-2'
      : 'bg-[#E6F3EE] border-[#006A4E] border-2'
    : d.isBlockedGhost
      ? 'bg-[#F7F4EC] border-dashed border-[#A8A090] opacity-70'
      : 'bg-[#FFFEFA] border-[#141413] border';

  const doubleRingCls = d.isAccepting
    ? d.isConflictHit
      ? 'outline outline-2 outline-offset-3 outline-[#B91C1C]'
      : 'outline outline-1 outline-offset-3 outline-[#726D62]'
    : '';

  return (
    <motion.div
      animate={{ scale: d.isCurrent ? 1.03 : 1 }}
      transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
      className={`relative w-[178px] rounded-[3px] px-3.5 py-2.5 transition-colors ${surfaceCls} ${doubleRingCls}`}
    >
      {/* Explicit textbook 'start →' entry indicator on q0 */}
      {d.isStart && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-[52px] top-1/2 -translate-y-1/2 flex items-center gap-1 font-mono text-[10px] font-semibold text-[#4E4B44]"
        >
          <span>start</span>
          <span className="text-[#141413]">→</span>
        </div>
      )}

      <Handle
        type="target"
        position={Position.Left}
        className="!w-2 !h-2 !bg-[#141413] !border-[#FFFEFA]"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!w-2 !h-2 !bg-[#141413] !border-[#FFFEFA]"
      />
      {/* Top handles strictly for clean non-overlapping self-loop arcs */}
      <Handle
        id="loop-out"
        type="source"
        position={Position.Top}
        style={{ left: '36%' }}
        className="!w-1.5 !h-1.5 !opacity-0"
      />
      <Handle
        id="loop-in"
        type="target"
        position={Position.Top}
        style={{ left: '64%' }}
        className="!w-1.5 !h-1.5 !opacity-0"
      />

      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="font-mono text-[10px] font-semibold text-[#726D62]">{d.laneTag}</span>
        <div className="flex items-center gap-1.5">
          {d.isStart && (
            <span className="font-mono text-[10px] font-bold text-[#141413] border border-[#141413] px-1 leading-tight">
              q₀
            </span>
          )}
          {d.isBlockedGhost && (
            <span
              title="Unreachable under active constitutional law (L = ∅)"
              className="font-mono text-[10px] font-semibold text-[#006A4E]"
            >
              ∅ unreachable
            </span>
          )}
          {d.isCurrent && (
            <span
              className={`h-2 w-2 rounded-full ${
                d.isConflictHit ? 'bg-[#B91C1C]' : 'bg-[#006A4E]'
              }`}
            />
          )}
        </div>
      </div>

      <div className="font-mono text-[13px] font-bold text-[#141413] tracking-tight truncate">
        {d.label}
      </div>
      {d.sublabel && (
        <div className="font-mono text-[10px] text-[#726D62] mt-0.5 truncate">{d.sublabel}</div>
      )}

      <div className="mt-2 flex items-center gap-1.5">
        <span
          className={`inline-flex items-center rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${ds}`}
        >
          {d.deontic}
        </span>
        {d.tier !== 'normal' && (
          <span className="inline-flex items-center rounded-[2px] border border-[#D8D1C4] bg-[#F7F4EC] px-1.5 py-0.5 font-mono text-[9.5px] text-[#4E4B44]">
            {d.tier}
          </span>
        )}
      </div>
    </motion.div>
  );
}

/** Synchronous Product Synchronizer Plate evaluating signalsConflict(out_A, out_B). */
export function SyncGateNode({ data }: NodeProps) {
  const d = data as SyncGateNodeData;

  const boxCls = d.isHit
    ? 'bg-[#FBEAEA] border-2 border-[#B91C1C] outline outline-2 outline-offset-3 outline-[#B91C1C]'
    : d.isEmpty
      ? 'bg-[#E6F3EE] border-2 border-[#006A4E]'
      : 'bg-[#FFFEFA] border-2 border-[#141413]';

  return (
    <motion.div
      key={d.blockedPulse ? `blk-${d.blockedPulse}` : d.isHit ? 'hit' : 'idle'}
      animate={d.blockedPulse ? { scale: [1, 1.04, 1] } : { scale: 1 }}
      transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
      className={`relative w-[262px] rounded-[3px] p-3.5 ${boxCls}`}
    >
      <Handle
        id="in-a"
        type="target"
        position={Position.Left}
        style={{ top: '30%' }}
        className="!w-2.5 !h-2.5 !bg-[#141413] !border-[#FFFEFA]"
      />
      <Handle
        id="in-b"
        type="target"
        position={Position.Left}
        style={{ top: '70%' }}
        className="!w-2.5 !h-2.5 !bg-[#141413] !border-[#FFFEFA]"
      />

      <div className="font-mono text-[10px] text-[#726D62] pb-1.5 border-b border-[#D8D1C4] flex items-center justify-between gap-2 whitespace-nowrap">
        <span>Product Gate</span>
        <span>|Reach| = {d.reachableCount}</span>
      </div>

      <div
        className={`mt-2 font-editorial text-[16px] font-bold leading-tight ${
          d.isHit ? 'text-[#991B1B]' : d.isEmpty ? 'text-[#00573F]' : 'text-[#141413]'
        }`}
      >
        {d.isHit
          ? 'Conflict state reached'
          : d.isEmpty
            ? 'Proved empty · L(M) = ∅'
            : 'Conflict reachable'}
      </div>

      <div className="mt-2.5 bg-[#FFFEFA] border border-[#D8D1C4] p-2 font-mono text-[11px] space-y-1 text-[#141413]">
        <div className="flex justify-between">
          <span className="text-[#726D62]">q_A</span>
          <span className="font-semibold">{d.curA}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#726D62]">q_B</span>
          <span className="font-semibold">{d.curB}</span>
        </div>
        <div className="pt-1 border-t border-[#D8D1C4] flex justify-between text-[10.5px]">
          <span className="text-[#726D62]">signalsConflict</span>
          <span className={`font-bold ${d.isHit ? 'text-[#B91C1C]' : 'text-[#006A4E]'}`}>
            {String(d.isHit)}
          </span>
        </div>
      </div>

      <div className="mt-2 font-mono text-[10px] text-[#4E4B44] flex justify-between">
        <span>
          {d.outA.deontic} ⊥ {d.outB.deontic}
        </span>
        <span>{d.isEmpty ? '∀ w, M(w) = false' : '∃ w, M(w) = true'}</span>
      </div>
    </motion.div>
  );
}

/** Crisp Archival Ink Edge supporting BOTH forward Bezier paths AND graceful overhead self-loops. */
export function AnimatedDfaEdge(props: EdgeProps) {
  const { id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition } = props;
  const d = (props.data || {}) as AnimatedEdgeData;

  let edgePath = '';
  let labelX = 0;
  let labelY = 0;

  if (d.isSelfLoop) {
    // Graceful overhead loop arc from top-left handle to top-right handle of the SAME node
    const x1 = sourceX;
    const y1 = sourceY;
    const x2 = targetX;
    const y2 = targetY;
    const midX = (x1 + x2) / 2;
    const arcH = 44;
    edgePath = `M ${x1} ${y1} C ${x1 - 24} ${y1 - arcH}, ${x2 + 24} ${y2 - arcH}, ${x2} ${y2}`;
    labelX = midX;
    labelY = y1 - arcH - 6;
  } else {
    const [p, lx, ly] = getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
      curvature: 0.2,
    });
    edgePath = p;
    labelX = lx;
    labelY = ly - 15;
  }

  const strokeColor = d.isBlocked
    ? '#006A4E'
    : d.isConflict
      ? '#B91C1C'
      : d.isActive
        ? '#006A4E'
        : d.isSync
          ? d.syncColor || '#4E4B44'
          : d.isSelfLoop
            ? '#726D62'
            : '#8E8677';

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: strokeColor,
          strokeWidth: d.isActive || d.isConflict ? 2.4 : d.isSync ? 1.6 : 1.5,
          strokeDasharray: d.isBlocked ? '5 4' : d.isSync ? '4 4' : undefined,
        }}
      />

      {/* Crisp ink signal bead traveling along active or sync paths */}
      {(d.isActive || d.isConflict || d.isSync) && !d.isBlocked && (
        <circle r={d.isConflict ? 4.5 : 3.5} fill={d.isConflict ? '#B91C1C' : '#006A4E'}>
          <animateMotion
            dur={d.isSync ? '1.8s' : '0.85s'}
            repeatCount="indefinite"
            path={edgePath}
          />
        </circle>
      )}

      {d.label && (
        <EdgeLabelRenderer>
          <div
            title={d.fullEvent || d.label}
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'none',
              zIndex: 30,
            }}
            className={`whitespace-nowrap rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
              d.isBlocked
                ? 'bg-[#E6F3EE] border-[#006A4E] text-[#00573F]'
                : d.isConflict
                  ? 'bg-[#FBEAEA] border-[#B91C1C] text-[#991B1B]'
                  : d.isActive
                    ? 'bg-[#E6F3EE] border-[#006A4E] text-[#00573F]'
                    : 'bg-[#FFFEFA] border-[#D8D1C4] text-[#4E4B44]'
            }`}
          >
            {d.isBlocked ? '× ' : ''}
            {d.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const dfaNodeTypes = {
  dfaState: DfaStateNode,
  syncGate: SyncGateNode,
};

export const dfaEdgeTypes = {
  animatedDfa: AnimatedDfaEdge,
};
