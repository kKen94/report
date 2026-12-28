import { NewsDto, StoryDto } from 'dto';
import type { ChosenStory, ClaudeStory, News, NewsDay } from '@models';

/**
 * @param news - the news of the report.
 * @returns the dto the client reads: what nobody has said is left out.
 */
export function toNewsDto({ gatheredAt, stories }: News): NewsDto {
  return Object.assign(new NewsDto(), {
    gatheredAt: gatheredAt?.toISOString(),
    stories: stories.map(({ summary, why, ...story }) =>
      Object.assign(new StoryDto(), { ...story, summary: summary ?? undefined, why: why ?? undefined }),
    ),
  } satisfies NewsDto);
}

/**
 * @param news - the news of a day, from NewsService.
 * @returns what Claude reads of them: every story, and whether it is one of those to read.
 */
export function toClaudeNews({ day, gatheredAt, stories, chosen }: NewsDay): {
  day: string;
  gatheredAt: string;
  stories: ClaudeStory[];
} {
  return {
    day,
    gatheredAt: gatheredAt.toISOString(),
    stories: stories.map(({ id, topic, site, title, text, publishedAt }) => ({
      id,
      topic,
      site,
      title,
      text: text ?? undefined,
      publishedAt,
      isChosen: chosen.some(choice => choice.id === id),
    })),
  };
}

/**
 * @param story - a story to read.
 * @returns what Claude checks of it.
 */
export function toClaudeChoice({ title, site, summary, why }: ChosenStory): {
  title: string;
  site: string;
  summary?: string;
  why?: string;
} {
  return { title, site, summary: summary ?? undefined, why: why ?? undefined };
}
