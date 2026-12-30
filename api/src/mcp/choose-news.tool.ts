import { z } from 'zod';
import { CONSTANTS } from '@constants';
import { toAssistantChoice } from '@mappers';
import type { McpTool } from '@models';
import { chosenStorySchema, storyChoiceSchema } from '@schemas';
import { newsService } from '@services';

/** `choose_news`: the few stories to read today, with what they say. */
export class ChooseNewsTool implements McpTool {
  readonly name = 'choose_news';
  readonly title = 'Choose the news of the day';
  readonly description =
    `Chooses the stories the person reads today in the app, ${CONSTANTS.NEWS.MOST} at most, in order, in place of the ` +
    'ones there are. Read them all with list_news first, and pick the ones that matter to this person, of different ' +
    'topics: few, because they are meant to be finished. Put the most important one first: it is the one on the page ' +
    'of the day. Say what each one says, and why the person has it. It takes only the ones of today, which are there from ' +
    `${CONSTANTS.NEWS.FIRST_HOUR} in the morning on, in the place of the report.`;
  readonly inputSchema = z
    .object({ stories: z.array(storyChoiceSchema).describe('The stories to read, the most important one first.') })
    .strict();
  readonly outputSchema = z.object({
    stories: z.array(chosenStorySchema).describe('The stories, as the app has them.'),
  });
  readonly annotations = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false };

  /**
   * @param choice - the stories, in order.
   * @returns the stories, as the app has them.
   * @throws BadRequestError when a rule is broken, such as a story that is not of the day, or the news of today are not
   * there yet: then nothing changes.
   * @throws NotFoundError when there are no news yet.
   */
  async run({ stories }: z.output<ChooseNewsTool['inputSchema']>): Promise<z.output<ChooseNewsTool['outputSchema']>> {
    const chosen = await newsService.choose(
      stories.map(({ id, summary, why }) => ({ id, summary: summary ?? null, why: why ?? null })),
    );
    return this.outputSchema.parse({ stories: chosen.map(story => toAssistantChoice(story)) });
  }
}

/** The instance the MCP server registers. */
export const chooseNewsTool = new ChooseNewsTool();
