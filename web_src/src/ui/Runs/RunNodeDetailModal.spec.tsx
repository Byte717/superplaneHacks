import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CanvasesCanvasRun, SuperplaneComponentsNode } from "@/api-client";
import { RunNodeDetailModal } from "./RunNodeDetailModal";

const { sendRunNodeExecutionToAgentChat } = vi.hoisted(() => ({
  sendRunNodeExecutionToAgentChat: vi.fn(),
}));

vi.mock("@uiw/react-json-view", () => ({
  default: () => <div data-testid="json-view" />,
}));

vi.mock("@/components/TimeAgo", () => ({
  TimeAgo: () => <span>time ago</span>,
}));

vi.mock("@/hooks/useCanvasData", () => ({
  useEventExecutions: () => ({
    data: {
      executions: [
        {
          nodeId: "node-1",
          createdAt: "2026-05-18T12:00:00Z",
          result: "RESULT_FAILED",
          resultReason: "RESULT_REASON_ERROR",
          resultMessage: "boom",
          outputs: {},
          metadata: {},
          configuration: {},
          rootEvent: { data: { pr: 123 } },
        },
      ],
    },
  }),
}));

vi.mock("@/pages/app/mappers", () => ({
  getExecutionDetails: () => ({
    "Workflow URL": "https://semaphore.example/workflows/123",
  }),
  getState: () => () => "success",
  getStateMap: () => ({
    success: { badgeColor: "bg-emerald-500", label: "passed" },
    triggered: { badgeColor: "bg-blue-500", label: "triggered" },
  }),
}));

vi.mock("@/pages/app/utils", () => ({
  buildExecutionInfo: (execution: unknown) => execution,
}));

vi.mock("./runNodeAgentContext", () => ({
  buildRunNodeAgentChatContext: () => ({
    instructions: "helping debug a failed SuperPlane execution",
    initialMessage: "Please help me debug this execution.",
  }),
  sendRunNodeExecutionToAgentChat: (...args: unknown[]) => sendRunNodeExecutionToAgentChat(...args),
}));

describe("RunNodeDetailModal", () => {
  beforeEach(() => {
    sendRunNodeExecutionToAgentChat.mockClear();
  });

  it("renders URL details as clickable links", () => {
    const run = {
      id: "run-1",
      rootEvent: {
        id: "root-event-1",
        nodeId: "trigger-node",
      },
    } as CanvasesCanvasRun;

    const workflowNodes = [
      {
        id: "node-1",
        name: "Semaphore",
        component: "semaphore.run_workflow",
        type: "TYPE_ACTION",
      },
    ] as SuperplaneComponentsNode[];

    render(
      <RunNodeDetailModal
        canvasId="canvas-1"
        run={run}
        nodeId="node-1"
        workflowNodes={workflowNodes}
        onClose={vi.fn()}
      />,
    );

    const link = screen.getByRole("link", { name: "https://semaphore.example/workflows/123" });
    expect(link).toHaveAttribute("href", "https://semaphore.example/workflows/123");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("opens the agent handoff from the execution header", async () => {
    const user = userEvent.setup();
    const run = {
      id: "run-1",
      rootEvent: {
        id: "root-event-1",
        nodeId: "trigger-node",
      },
    } as CanvasesCanvasRun;

    const workflowNodes = [
      {
        id: "node-1",
        name: "Semaphore",
        component: "semaphore.run_workflow",
        type: "TYPE_ACTION",
      },
    ] as SuperplaneComponentsNode[];

    render(
      <RunNodeDetailModal
        canvasId="canvas-1"
        run={run}
        nodeId="node-1"
        workflowNodes={workflowNodes}
        onClose={vi.fn()}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Send execution to agent" }));

    expect(sendRunNodeExecutionToAgentChat).toHaveBeenCalledWith(
      expect.objectContaining({
        canvasId: "canvas-1",
        context: expect.objectContaining({
          initialMessage: expect.stringContaining("Please help me debug this execution."),
        }),
      }),
    );
  });
});
