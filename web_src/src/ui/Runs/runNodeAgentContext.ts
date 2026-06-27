import type { CanvasesCanvasNodeExecution, CanvasesCanvasRun, SuperplaneComponentsNode as ComponentsNode } from "@/api-client";
import { openCanvasToolSidebarTab } from "@/components/CanvasToolSidebar/events";
import { setAgentBootContext, type TemplateAgentBootContext } from "@/lib/agentBootContext";
import type { RunNodeDetailTabData } from "./runNodeDetailModel";

const MAX_CONTEXT_CHARS = 1800;

export type RunNodeAgentChatContext = TemplateAgentBootContext;

export function buildRunNodeAgentChatContext({
  run,
  nodeId,
  nodeName,
  workflowNode,
  execution,
  tabData,
}: {
  run: CanvasesCanvasRun;
  nodeId: string;
  nodeName: string;
  workflowNode?: ComponentsNode;
  execution?: CanvasesCanvasNodeExecution | null;
  tabData: RunNodeDetailTabData | null;
}): RunNodeAgentChatContext | null {
  if (!execution) {
    return null;
  }

  const status = formatExecutionStatus(execution);
  const errorMessage = execution.resultMessage?.trim() || extractErrorMessage(tabData?.details);
  const inputPayload = execution.rootEvent?.data;
  const outputPayload = tabData?.payload;
  const detailsPayload = tabData?.details;
  const configuration = tabData?.configuration ?? workflowNode?.configuration;

  const summarySections = [
    `Run ID: ${run.id || "unknown"}`,
    `Node: ${nodeName}`,
    `Node ID: ${nodeId}`,
    `Execution status: ${status}`,
    errorMessage ? `Error message: ${errorMessage}` : null,
    formatPayloadSection("Input payload", inputPayload),
    formatPayloadSection("Output payload", outputPayload),
    formatPayloadSection("Execution details", detailsPayload),
    formatPayloadSection("Node configuration", configuration),
  ].filter((section): section is string => Boolean(section));

  if (summarySections.length === 0) {
    return null;
  }

  return {
    instructions:
      "You are helping debug a failed SuperPlane execution. Use the context below to explain the failure, identify the most likely root cause, and suggest the smallest useful fix. Do not ask the user to re-share the context already provided.",
    initialMessage: ["Please help me debug this execution.", ...summarySections].join("\n\n"),
  };
}

export function sendRunNodeExecutionToAgentChat({
  canvasId,
  context,
}: {
  canvasId: string;
  context: RunNodeAgentChatContext;
}): void {
  if (typeof window === "undefined") return;

  window.localStorage.setItem("canvasAgentSidebarOpen", "true");
  window.localStorage.setItem("canvasSidebarOpen", "false");
  setAgentBootContext(canvasId, context);
  openCanvasToolSidebarTab("agent");
}

function formatExecutionStatus(execution: CanvasesCanvasNodeExecution): string {
  if (execution.result === "RESULT_CANCELLED") {
    return "cancelled";
  }

  if (execution.result === "RESULT_FAILED") {
    return execution.resultReason === "RESULT_REASON_ERROR" ? "failed with error" : "failed";
  }

  return execution.result?.replace("RESULT_", "").toLowerCase() || execution.state || "unknown";
}

function extractErrorMessage(details: Record<string, unknown> | undefined): string | null {
  const error = details?.Error;
  if (!error || typeof error !== "object") return null;

  const message = (error as { message?: unknown }).message;
  return typeof message === "string" && message.trim() !== "" ? message.trim() : null;
}

function formatPayloadSection(label: string, value: unknown): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  const formatted = formatStructuredValue(value);
  if (!formatted) {
    return null;
  }

  return `${label}:\n\`\`\`json\n${formatted}\n\`\`\``;
}

function formatStructuredValue(value: unknown): string {
  let rendered: string;
  try {
    rendered = JSON.stringify(value, null, 2);
  } catch {
    rendered = String(value);
  }

  if (rendered.length <= MAX_CONTEXT_CHARS) {
    return rendered;
  }

  return `${rendered.slice(0, MAX_CONTEXT_CHARS).trimEnd()}\n...truncated...`;
}
