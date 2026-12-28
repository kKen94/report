import { addDeadlineTool } from './add-deadline.tool.ts';
import { addTripTool } from './add-trip.tool.ts';
import { changeDeadlineTool } from './change-deadline.tool.ts';
import { changeTripTool } from './change-trip.tool.ts';
import { checkServiceTool } from './check-service.tool.ts';
import { chooseNewsTool } from './choose-news.tool.ts';
import { findPlacesTool } from './find-places.tool.ts';
import { listDeadlinesTool } from './list-deadlines.tool.ts';
import { listNewsTool } from './list-news.tool.ts';
import { listParcelsTool } from './list-parcels.tool.ts';
import { listTripsTool } from './list-trips.tool.ts';
import { removeDeadlineTool } from './remove-deadline.tool.ts';
import { removeTripTool } from './remove-trip.tool.ts';
import { saveParcelTool } from './save-parcel.tool.ts';

export { AddDeadlineTool } from './add-deadline.tool.ts';
export { AddTripTool } from './add-trip.tool.ts';
export { ChangeDeadlineTool } from './change-deadline.tool.ts';
export { ChangeTripTool } from './change-trip.tool.ts';
export { CheckServiceTool } from './check-service.tool.ts';
export { ChooseNewsTool } from './choose-news.tool.ts';
export { FindPlacesTool } from './find-places.tool.ts';
export { ListDeadlinesTool } from './list-deadlines.tool.ts';
export { ListNewsTool } from './list-news.tool.ts';
export { ListParcelsTool } from './list-parcels.tool.ts';
export { ListTripsTool } from './list-trips.tool.ts';
export { RemoveDeadlineTool } from './remove-deadline.tool.ts';
export { RemoveTripTool } from './remove-trip.tool.ts';
export { SaveParcelTool } from './save-parcel.tool.ts';

/** Every tool of the MCP server, in the order `tools/list` gives them (app.ts). */
export const MCP_TOOLS = [
  checkServiceTool,
  listDeadlinesTool,
  addDeadlineTool,
  changeDeadlineTool,
  removeDeadlineTool,
  listTripsTool,
  findPlacesTool,
  addTripTool,
  changeTripTool,
  removeTripTool,
  listNewsTool,
  chooseNewsTool,
  listParcelsTool,
  saveParcelTool,
];
