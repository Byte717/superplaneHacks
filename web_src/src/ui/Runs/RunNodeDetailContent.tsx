import { Loader2 } from "lucide-react";
import type {
  CanvasesCanvasNodeExecution,
  CanvasesCanvasRun,
  SuperplaneComponentsNode as ComponentsNode,
} from "@/api-client";
import { useMemo } from "react";
import { buildRunNodeAgentChatContext, sendRunNodeExecutionToAgentChat } from "./runNodeAgentContext";
import { RunNodeDetailHeader } from "./RunNodeDetailHeader";
import { RunNodeDetailTabSection } from "./RunNodeDetailTabSection";
import { useRunNodeDetailEscape, useRunNodeDetailTabs } from "./useRunNodeDetailTabs";
import { useRunNodeDetailPresentation } from "./useRunNodeDetailPresentation";

export interface RunNodeDetailContentProps {
  canvasId: string;
  run: CanvasesCanvasRun;
  nodeId: string;
  workflowNodes?: ComponentsNode[];
  componentIconMap?: Record<string, string>;
  executions: CanvasesCanvasNodeExecution[];
  isExecutionsLoading?: boolean;
  onClose: () => void;
  onNavigateNode?: (nodeId: string) => void;
  testId?: string;
}

export function RunNodeDetailContent({
  canvasId,
  run,
  nodeId,
  workflowNodes = [],
  componentIconMap = {},
  executions,
  isExecutionsLoading = false,
  onClose,
  onNavigateNode,
  testId = "run-node-detail-content",
}: RunNodeDetailContentProps) {
  const presentation = useRunNodeDetailPresentation({ run, nodeId, workflowNodes, executions });
  const { activeTab, selectTab } = useRunNodeDetailTabs(nodeId, presentation.tabAvailability);
  const nodeExecution = useMemo(
    () => executions.find((execution) => execution.nodeId === nodeId) ?? null,
    [executions, nodeId],
  );
  const canSendToAgent = Boolean(nodeExecution && nodeExecution.result !== "RESULT_PASSED");
  const agentContext = useMemo(
    () =>
      buildRunNodeAgentChatContext({
        run,
        nodeId,
        nodeName: presentation.nodeName,
        workflowNode: presentation.workflowNode,
        execution: nodeExecution,
        tabData: presentation.tabData,
      }),
    [nodeExecution, nodeId, presentation.nodeName, presentation.tabData, presentation.workflowNode, run],
  );

  useRunNodeDetailEscape(onClose);

  const handleSendToAgent = () => {
    if (!agentContext) return;
    sendRunNodeExecutionToAgentChat({
      canvasId,
      context: agentContext,
    });
  };

  return (
    <div
      className="flex min-h-0 flex-1 flex-col overflow-hidden bg-white"
      data-testid={testId}
      aria-label={`${presentation.nodeName} run details`}
    >
      <RunNodeDetailHeader
        nodeName={presentation.nodeName}
        workflowNode={presentation.workflowNode}
        componentIconMap={componentIconMap}
        previousNodeId={presentation.previousNodeId}
        nextNodeId={presentation.nextNodeId}
        onClose={onClose}
        onNavigateNode={onNavigateNode}
        onSendToAgent={canSendToAgent && agentContext ? handleSendToAgent : undefined}
      />

      {isExecutionsLoading && !presentation.isTriggerNode ? (
        <div className="flex items-center justify-center gap-2 px-4 py-8 text-xs text-gray-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading run details...
        </div>
      ) : presentation.hasAnyTab ? (
        <RunNodeDetailTabSection
          activeTab={activeTab}
          tabData={presentation.tabData}
          hasDetailsSection={presentation.hasDetailsSection}
          hasPayload={presentation.hasPayload}
          hasConfig={presentation.hasConfig}
          headerEventBadge={presentation.headerEventBadge}
          createdAt={presentation.createdAt}
          onSelectTab={selectTab}
        />
      ) : (
        <div className="px-4 py-6 text-center text-xs text-gray-400">No execution data for this node in this run.</div>
      )}
    </div>
  );
}
