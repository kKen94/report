import { NewsDto, StoryDto } from 'dto';
import type { AssistantStory, ChosenStory, News, NewsDay } from '@models';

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
 * @returns what the assistant reads of them: every story, and whether it is one of those to read.
 */
export function toAssistantNews({ day, gatheredAt, stories, chosen }: NewsDay): {
  day: string;
  gatheredAt: string;
  stories: AssistantStory[];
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
 * @returns what the assistant checks of it.
 */
export function toAssistantChoice({ title, site, summary, why }: ChosenStory): {
  title: string;
  site: string;
  summary?: string;
  why?: string;
} {
  return { title, site, summary: summary ?? undefined, why: why ?? undefined };
}
