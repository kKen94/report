import { DeadlineController } from './deadline.controller.ts';
import { HealthController } from './health.controller.ts';
import { NewsController } from './news.controller.ts';
import { NoticeController } from './notice.controller.ts';
import { ParcelController } from './parcel.controller.ts';
import { PlaceController } from './place.controller.ts';
import { ReportController } from './report.controller.ts';
import { StoryController } from './story.controller.ts';

/** Every controller, in the order routing-controllers registers them (app.ts). */
export const CONTROLLERS = [
  HealthController,
  ReportController,
  PlaceController,
  DeadlineController,
  ParcelController,
  NewsController,
  StoryController,
  NoticeController,
];
