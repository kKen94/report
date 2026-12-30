import { CONSTANTS } from '@constants';
import type { Story } from '@models';
import { plainWordsOf } from './plain-words.helper.ts';

/**
 * Finds the story of the day: the one the most sites tell, each with a title of its own. Two titles tell the same story
 * when they have some words in common, and those words are most of what the shorter one says. The rarer a word is in the
 * titles of the day, the more it says: `meteorite` does, `with` does not.
 *
 * @param chosen - the stories to read, in order.
 * @param stories - all the ones of the day, those among them.
 * @returns it, the first one when they are more; nothing when no other site tells any of them.
 */
export function topStoryOf(chosen: readonly Story[], stories: readonly Story[]): Story | undefined {
  const { WORDS, SHARE } = CONSTANTS.NEWS.SAME_STORY;
  const told = stories.map(story => ({ site: story.site, words: tellingWordsOf(story) }));
  const all = told.flatMap(({ words }) => words);
  const weightOf = (words: readonly string[]): number =>
    words.reduce((sum, word) => sum + Math.log((stories.length + 1) / all.filter(each => each === word).length), 0);
  const [top] = chosen
    .map(story => {
      const mine = tellingWordsOf(story);
      const others = told.filter(({ site, words }) => {
        const shared = mine.filter(word => words.includes(word));
        if (site === story.site || shared.length < WORDS) return false;
        return weightOf(shared) >= SHARE * Math.min(weightOf(mine), weightOf(words));
      });
      return { story, sites: new Set(others.map(({ site }) => site)).size };
    })
    .filter(({ sites }) => sites > 0)
    .sort((one, two) => two.sites - one.sites);
  return top?.story;
}

/**
 * @param story - a story.
 * @returns the words of its title that can say what it is about, each once: no short ones, and no numbers.
 */
function tellingWordsOf({ title }: Story): string[] {
  const words = plainWordsOf(title).filter(
    word => word.length >= CONSTANTS.NEWS.SAME_STORY.WORD_LETTERS && /\p{L}/u.test(word),
  );
  return [...new Set(words)];
}
