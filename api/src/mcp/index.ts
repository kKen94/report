import { addDeadlineTool } from './add-deadline.tool.ts';
import { changeDeadlineTool } from './change-deadline.tool.ts';
import { checkServiceTool } from './check-service.tool.ts';
import { listDeadlinesTool } from './list-deadlines.tool.ts';
import { removeDeadlineTool } from './remove-deadline.tool.ts';

export { AddDeadlineTool } from './add-deadline.tool.ts';
export { ChangeDeadlineTool } from './change-deadline.tool.ts';
export { CheckServiceTool } from './check-service.tool.ts';
export { ListDeadlinesTool } from './list-deadlines.tool.ts';
export { RemoveDeadlineTool } from './remove-deadline.tool.ts';

/** Every tool of the MCP server, in the order `tools/list` gives them (app.ts). */
export const MCP_TOOLS = [checkServiceTool, listDeadlinesTool, addDeadlineTool, changeDeadlineTool, removeDeadlineTool];
