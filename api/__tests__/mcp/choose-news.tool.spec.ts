import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChooseNewsTool } from '@mcp';
import { newsService } from '@services';
import { BOOK, FILM } from '../mocks/news.mock.ts';

// The service is replaced here, at the tool's edge.
describe('Given the choose_news tool', () => {
  const tool = new ChooseNewsTool();

  beforeEach(() => {
    const { text, publishedAt: _film, ...film } = FILM;
    const { text: _text, publishedAt: _book, ...book } = BOOK;
    vi.spyOn(newsService, 'choose').mockResolvedValue([
      { ...film, summary: text, why: 'ti piace il cinema' },
      { ...book, summary: null, why: null },
    ]);
  });

  it('Then the stories are chosen in the order they come, and the assistant reads what the app says of them', async () => {
    expect.assertions(2);
    const stories = [
      { id: FILM.id, why: 'ti piace il cinema' },
      { id: BOOK.id, summary: 'Un inedito.' },
    ];

    // As it goes on the wire, where a field with nothing in it is left out.
    expect(JSON.parse(JSON.stringify(await tool.run(tool.inputSchema.parse({ stories }))))).toStrictEqual({
      stories: [
        { title: FILM.title, site: 'cinema.example', summary: FILM.text, why: 'ti piace il cinema' },
        { title: BOOK.title, site: 'libri.example' },
      ],
    });
    expect(newsService.choose).toHaveBeenCalledExactlyOnceWith([
      { id: FILM.id, summary: null, why: 'ti piace il cinema' },
      { id: BOOK.id, summary: 'Un inedito.', why: null },
    ]);
  });

  it.each([[{}], [{ stories: [{ summary: 'Senza storia' }] }], [{ stories: [{ id: 'a', title: 'Un altro titolo' }] }]])(
    'Then %j is not a choice',
    choice => {
      expect.assertions(1);

      expect(tool.inputSchema.safeParse(choice).success).toBe(false);
    },
  );

  it('Then its definition says that it takes the place of the choice there was', () => {
    expect.assertions(1);

    expect(tool.annotations).toEqual({
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: true,
      openWorldHint: false,
    });
  });
});
