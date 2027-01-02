import { describe, expect, it } from 'vitest';
import { checkTranslation, expandContractions } from './drills';

describe('checkTranslation', () => {
  const item = { en: ["He doesn't like football.", 'He doesn’t like soccer.'] };
  it('accepts contractions either way, ignores case and punctuation', () => {
    expect(checkTranslation(item, 'he does not like football').verdict).toBe('correct');
    expect(checkTranslation({ en: ['He does not like football.'] }, "He doesn't like football!").verdict).toBe('correct');
    expect(checkTranslation(item, 'HE DOESN’T LIKE SOCCER').verdict).toBe('correct');
  });
  it('separates spelling slips from grammar mistakes and picks the closest answer', () => {
    expect(checkTranslation(item, "He doesn't like footbal").verdict).toBe('spelling');
    const wrong = checkTranslation(item, "He don't likes soccer");
    expect(wrong.verdict).toBe('wrong');
    expect(wrong.closest).toBe('He doesn’t like soccer.');
  });
  it('expands the usual contractions', () => {
    expect(expandContractions("I'm sure it's fine, they'll come and we'd go; I can't, won't")).toBe('I am sure it is fine, they will come and we would go; I can not, will not');
    expect(expandContractions("the city's population")).toBe("the city's population");
  });
});
