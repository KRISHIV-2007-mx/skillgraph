import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Background, Controls, Edge, Node, ReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { AnalysisResponse, CareerRole } from "../../types";
import RoleNode from "./RoleNode";
import SkillNode from "./SkillNode";
import YouNode from "./YouNode";

const nodeTypes = {
  youNode: YouNode,
  skillNode: SkillNode,
  roleNode: RoleNode,
};

interface SkillGraphProps {
  studentName: string;
  analysis: AnalysisResponse;
  role: CareerRole | null;
  selectedSkillId: string | null;
  onSelectSkill: (skillId: string) => void;
}

export default function SkillGraph({
  studentName,
  analysis,
  role,
  selectedSkillId,
  onSelectSkill,
}: SkillGraphProps) {
  const navigate = useNavigate();

  const selectedSkill = useMemo(
    () => analysis.skills.find((s) => s.skill_id === selectedSkillId) ?? null,
    [analysis.skills, selectedSkillId]
  );

  const highlightedPrereqs = useMemo(
    () => new Set(selectedSkill?.prerequisites ?? []),
    [selectedSkill]
  );

  const { nodes, edges } = useMemo(() => {
    const builtNodes: Node[] = [];
    const builtEdges: Edge[] = [];

    // Separate foundational (no in-role prereqs) vs advanced skills for clean left-to-right flow
    const roleSkillIds = new Set(analysis.skills.map((s) => s.skill_id));
    const foundationSkills = analysis.skills.filter(
      (s) => !s.prerequisites.some((p) => roleSkillIds.has(p))
    );
    const advancedSkills = analysis.skills.filter((s) =>
      s.prerequisites.some((p) => roleSkillIds.has(p))
    );

    const col1 = foundationSkills.length ? foundationSkills : analysis.skills.slice(0, 4);
    const col2 = foundationSkills.length ? advancedSkills : analysis.skills.slice(4);
    const maxRows = Math.max(col1.length, col2.length, 1);
    const canvasHeight = Math.max(290, maxRows * 68);
    const centerY = canvasHeight / 2 - 45;

    builtNodes.push({
      id: "you",
      type: "youNode",
      position: { x: 20, y: centerY },
      data: { name: studentName.split(" ")[0] || "You", readiness: analysis.readiness },
      draggable: false,
    });

    const placeColumn = (list: typeof analysis.skills, x: number) => {
      const gap = canvasHeight / (list.length + 1);
      list.forEach((sk, idx) => {
        builtNodes.push({
          id: sk.skill_id,
          type: "skillNode",
          position: { x, y: Math.round(gap * (idx + 1) - 24) },
          data: {
            skill: sk,
            selected: selectedSkillId === sk.skill_id,
            highlightedPrereq: highlightedPrereqs.has(sk.skill_id),
          },
        });
      });
    };

    placeColumn(col1, 215);
    placeColumn(col2, 465);

    builtNodes.push({
      id: "target_role",
      type: "roleNode",
      position: { x: col2.length > 0 ? 730 : 490, y: centerY - 25 },
      data: {
        roleName: analysis.role_name,
        matchPercent: analysis.match_percent,
        topCompanies: role?.top_companies ?? ["Google", "Microsoft", "AWS"],
        onExplore: () => navigate("/careers"),
      },
      draggable: false,
    });

    // Connect You -> foundation skills
    col1.forEach((sk) => {
      const weak = sk.status === "missing" || sk.status === "needs_work";
      builtEdges.push({
        id: `you-${sk.skill_id}`,
        source: "you",
        target: sk.skill_id,
        animated: !weak,
        style: {
          stroke: weak ? "#B3263F" : "#E9B44C",
          strokeWidth: 2,
          strokeDasharray: weak ? "6 4" : undefined,
        },
      });
    });

    // Prerequisite edges inside role graph
    const hasIncoming = new Set<string>();
    const hasOutgoing = new Set<string>();
    analysis.prerequisites.forEach((edge) => {
      if (roleSkillIds.has(edge.from) && roleSkillIds.has(edge.to)) {
        hasIncoming.add(edge.to);
        hasOutgoing.add(edge.from);
        const isHighlighted =
          selectedSkillId === edge.to && highlightedPrereqs.has(edge.from);
        builtEdges.push({
          id: `pre-${edge.from}-${edge.to}`,
          source: edge.from,
          target: edge.to,
          animated: true,
          style: {
            stroke: isHighlighted ? "#F6D27A" : "rgba(233,180,76,0.55)",
            strokeWidth: isHighlighted ? 3 : 1.75,
          },
        });
      }
    });

    // Connect You -> any col2 skill that has no in-role incoming edge
    col2.forEach((sk) => {
      if (!hasIncoming.has(sk.skill_id)) {
        const weak = sk.status === "missing" || sk.status === "needs_work";
        builtEdges.push({
          id: `you-${sk.skill_id}`,
          source: "you",
          target: sk.skill_id,
          animated: !weak,
          style: {
            stroke: weak ? "#B3263F" : "#E9B44C",
            strokeWidth: 1.75,
            strokeDasharray: weak ? "6 4" : undefined,
          },
        });
      }
    });

    // Connect skills -> Target Role
    analysis.skills.forEach((sk) => {
      if (!hasOutgoing.has(sk.skill_id) || col2.some((c) => c.skill_id === sk.skill_id)) {
        const weak = sk.status === "missing" || sk.status === "needs_work";
        builtEdges.push({
          id: `${sk.skill_id}-role`,
          source: sk.skill_id,
          target: "target_role",
          animated: !weak,
          style: {
            stroke: weak ? "#B3263F" : "#E9B44C",
            strokeWidth: 2,
            strokeDasharray: weak ? "6 4" : undefined,
          },
        });
      }
    });

    return { nodes: builtNodes, edges: builtEdges };
  }, [analysis, highlightedPrereqs, navigate, role?.top_companies, selectedSkillId, studentName]);

  return (
    <div className="h-[340px] w-full rounded-2xl overflow-hidden bg-[#0E0E14]/90 border border-white/10">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.16 }}
        onNodeClick={(_evt, node) => {
          if (node.id !== "you" && node.id !== "target_role") {
            onSelectSkill(node.id);
          }
        }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="rgba(255,255,255,0.06)" gap={20} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
