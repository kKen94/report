import { z } from 'zod';
import { CONSTANTS } from '@constants';

/**
 * The Zod schemas of the news, which their MCP tools share. The descriptions are what the assistant reads; the rules,
 * such as a story that has to be of the day, are in the service alone.
 */

/** The id of a story. */
const storyIdSchema = z.string().describe('The id of the story, as list_news gives it.');

/** A story of the day, as the assistant reads it. */
export const assistantStorySchema = z.object({
  id: storyIdSchema,
  topic: z.string().describe('What the person says its site is about.'),
  site: z.string().describe('The site it comes from.'),
  title: z.string().describe('Its title, as the site writes it.'),
  text: z.string().optional().describe('How it begins, or what the site says of it.'),
  publishedAt: z.string().describe('When it came out, in ISO 8601.'),
  isChosen: z.boolean().describe('Whether it is one of the stories the person has to read today.'),
});

/** A story to read, as the assistant writes it. */
export const storyChoiceSchema = z
  .object({
    id: storyIdSchema,
    summary: z
      .string()
      .optional()
      .describe(
        'What the story says, in Italian, in two or three short sentences: only what its text says. Left out, the app ' +
          'shows the text of the site.',
      )
      .meta({ maxLength: CONSTANTS.NEWS.SUMMARY_LENGTH }),
    why: z
      .string()
      .optional()
      .describe(
        'Why the person has it, in Italian, as the end of the sentence "Perché la vedi: …", without a capital nor a ' +
          'full stop: "segui lo sviluppo web".',
      )
      .meta({ maxLength: CONSTANTS.NEWS.WHY_LENGTH }),
  })
  .strict();

/** A story to read, as it is once chosen. */
export const chosenStorySchema = z.object({
  title: z.string().describe('Its title.'),
  site: z.string().describe('The site it comes from.'),
  summary: z.string().optional().describe('What the app says of it.'),
  why: z.string().optional().describe('Why the person has it.'),
});
