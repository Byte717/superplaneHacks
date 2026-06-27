import { describe, expect, it } from "vitest";
import type { CanvasesCanvasNodeExecution, CanvasesCanvasRun, SuperplaneComponentsNode as ComponentsNode } from "@/api-client";
import { buildRunNodeAgentChatContext } from "./runNodeAgentContext";
import type { RunNodeDetailTabData } from "./runNodeDetailModel";

describe("buildRunNodeAgentChatContext", () => {
  it("includes the execution context needed for debugging", () => {
    const context = buildRunNodeAgentChatContext({
      run: { id: "run-1" } as CanvasesCanvasRun,
      nodeId: "node-1",
      nodeName: "Get PR Details",
      workflowNode: {
        id: "node-1",
        name: "Get PR Details",
        component: "github.get_pull_request",
      } as ComponentsNode,
      execution: {
        result: "RESULT_FAILED",
        resultReason: "RESULT_REASON_ERROR",
        resultMessage: "boom",
        rootEvent: { data: { pr: 42 } },
      } as CanvasesCanvasNodeExecution,
      tabData: {
        details: { Status: "failed", Error: { __type: "error", message: "boom" } },
        payload: { issue_number: 99 },
        configuration: { retries: 3 },
      } satisfies RunNodeDetailTabData,
    });

    expect(context).toEqual(
      expect.objectContaining({
        instructions: expect.stringContaining("helping debug a failed SuperPlane execution"),
        initialMessage: expect.stringContaining("Node: Get PR Details"),
      }),
    );
    expect(context?.initialMessage).toContain("Execution status: failed with error");
    expect(context?.initialMessage).toContain("Error message: boom");
    expect(context?.initialMessage).toContain('"pr": 42');
    expect(context?.initialMessage).toContain('"issue_number": 99');
    expect(context?.initialMessage).toContain('"retries": 3');
  });
});
