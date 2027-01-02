import extra from '../../../content/zh/extra.json';
import h3 from '../../../content/zh/hsk3.json';
import h4 from '../../../content/zh/hsk4.json';
import h5 from '../../../content/zh/hsk5.json';
import h6 from '../../../content/zh/hsk6.json';
import { makeBook, type ExtraFile, type LevelFile } from './words';

/** The road as the site loads it, for tests. */
export const FILES = [h3, h4, h5, h6] as unknown as LevelFile[];
export const book = makeBook(FILES, extra as unknown as ExtraFile);
/** the words of HSK3 and HSK4 */
export const TAUGHT = book.all.filter((w) => w.id < 'h5');
/** the ids of the first n words of the road */
export const upTo = (n: number) => new Set(book.all.slice(0, n).map((w) => w.id));
