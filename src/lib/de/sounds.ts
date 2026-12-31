/** The sounds of German for a Vietnamese speaker, in four short lessons. */
export interface Sound {
  id: string;
  /** the letters as written */
  text: string;
  /** how to say it, in Vietnamese */
  how: string;
  /** words to hear it in */
  words: { de: string; vi: string }[];
}
export interface SoundLesson {
  n: number;
  title: string;
  intro: string;
  items: Sound[];
}

const s = (id: string, text: string, how: string, ...words: [string, string][]): Sound => ({ id, text, how, words: words.map(([de, vi]) => ({ de, vi })) });

export const SOUND_LESSONS: SoundLesson[] = [
  {
    n: 1,
    title: 'Nguyên âm và ä ö ü',
    intro: 'Tiếng Đức viết sao đọc vậy, nên học xong 4 bài này bạn đọc được gần hết. Nguyên âm có bản dài và ngắn: đứng trước một phụ âm hoặc chữ h thì dài, trước hai phụ âm thì ngắn.',
    items: [
      s('a', 'a', 'như "a"', ['Tag', 'ngày'], ['Mann', 'đàn ông']),
      s('e', 'e', 'dài như "ê", ngắn như "e"', ['Tee', 'trà'], ['Bett', 'giường']),
      s('i', 'i', 'như "i"', ['Kino', 'rạp phim'], ['Kind', 'đứa trẻ']),
      s('o', 'o', 'dài như "ô", ngắn như "o"', ['Brot', 'bánh mì'], ['Sonne', 'mặt trời']),
      s('u', 'u', 'như "u"', ['gut', 'tốt'], ['Hund', 'con chó']),
      s('ae', 'ä', 'như "e" trong "xe"', ['Käse', 'phô mai'], ['Äpfel', 'những quả táo']),
      s('oe', 'ö', 'chu môi như nói "ô" nhưng đọc "ê"', ['schön', 'đẹp'], ['hören', 'nghe']),
      s('ue', 'ü', 'gần như "uy": chu môi như nói "u" nhưng đọc "i"', ['Tür', 'cửa'], ['fünf', 'năm']),
    ],
  },
  {
    n: 2,
    title: 'Nguyên âm ghép và đuôi từ',
    intro: 'Hay nhầm nhất là ei và ie: ei đọc "ai", ie đọc "i" dài. Mẹo: đọc theo tên tiếng Anh của chữ đứng sau.',
    items: [
      s('ei', 'ei', 'như "ai"', ['eins', 'một'], ['mein', 'của tôi']),
      s('ie', 'ie', 'như "i" kéo dài', ['vier', 'bốn'], ['lieben', 'yêu']),
      s('au', 'au', 'như "ao"', ['Haus', 'ngôi nhà'], ['blau', 'xanh dương']),
      s('eu', 'eu', 'như "oi"', ['neu', 'mới'], ['Deutsch', 'tiếng Đức']),
      s('aeu', 'äu', 'cũng như "oi"', ['Häuser', 'những ngôi nhà'], ['Bäume', 'những cái cây']),
      s('er', '-er cuối từ', 'gần như "ơ" pha "a", không rung lưỡi', ['Mutter', 'mẹ'], ['Lehrer', 'thầy giáo']),
      s('e-end', '-e cuối từ', 'như "ơ" ngắn, vẫn phải đọc', ['Katze', 'con mèo'], ['danke', 'cảm ơn']),
      s('h', 'nguyên âm + h', 'h câm, chỉ làm nguyên âm dài ra', ['Uhr', 'đồng hồ'], ['zehn', 'mười']),
    ],
  },
  {
    n: 3,
    title: 'Phụ âm đọc khác',
    intro: 'Những chữ này nhìn quen nhưng đọc khác tiếng Việt và tiếng Anh.',
    items: [
      s('w', 'w', 'như "v"', ['Wasser', 'nước'], ['wo', 'ở đâu']),
      s('v', 'v', 'như "ph" (f)', ['Vater', 'bố'], ['viel', 'nhiều']),
      s('z', 'z', 'như "ts" bật hơi: "t" rồi "x" thật nhanh', ['Zug', 'tàu hỏa'], ['zwei', 'hai']),
      s('j', 'j', 'như "d" miền Nam (y)', ['ja', 'vâng'], ['jung', 'trẻ']),
      s('s', 's + nguyên âm', 'như "z", rung cổ họng', ['Saft', 'nước ép'], ['sieben', 'bảy']),
      s('ss', 'ß, ss', 'như "x"', ['heiß', 'nóng'], ['essen', 'ăn']),
      s('r', 'r', 'rung nhẹ trong cổ họng, giống đang súc miệng', ['rot', 'đỏ'], ['Reis', 'cơm']),
      s('l', 'l cuối từ', 'như "l" rõ ràng, không nuốt thành "n" hay "u"', ['kalt', 'lạnh'], ['Apfel', 'quả táo']),
    ],
  },
  {
    n: 4,
    title: 'Cụm phụ âm',
    intro: 'Cuối từ, b d g đọc thành p t k. Người Việt hay bỏ phụ âm cuối, còn tiếng Đức phải bật ra đủ.',
    items: [
      s('ch1', 'ch sau i, e, ä, ö, ü', 'lưỡi như nói "h" trong "hi", hơi xì nhẹ', ['ich', 'tôi'], ['Milch', 'sữa']),
      s('ch2', 'ch sau a, o, u', 'như "kh"', ['acht', 'tám'], ['Buch', 'quyển sách']),
      s('sch', 'sch', 'như "s" uốn lưỡi, chu môi', ['Schule', 'trường học'], ['Fisch', 'con cá']),
      s('sp', 'sp- đầu từ', 'đọc "sch" + p', ['spielen', 'chơi'], ['Sport', 'thể thao']),
      s('st', 'st- đầu từ', 'đọc "sch" + t', ['Stuhl', 'cái ghế'], ['Stadt', 'thành phố']),
      s('qu', 'qu', 'như "kv"', ['Quark', 'phô mai tươi'], ['bequem', 'thoải mái']),
      s('end', '-b, -d, -g cuối từ', 'thành p, t, k', ['Hund', 'con chó'], ['Tag', 'ngày']),
      s('ig', '-ig cuối từ', 'như "ich"', ['zwanzig', 'hai mươi'], ['billig', 'rẻ']),
    ],
  },
];

/** Letter names, for spelling a name aloud. */
export const LETTERS: [string, string][] = [
  ['A', 'a'], ['B', 'bê'], ['C', 'xê (ts)'], ['D', 'đê'], ['E', 'ê'], ['F', 'ép'], ['G', 'ghê'], ['H', 'ha'], ['I', 'i'], ['J', 'giốt (yốt)'],
  ['K', 'ka'], ['L', 'eo (el)'], ['M', 'em'], ['N', 'en'], ['O', 'ô'], ['P', 'pê'], ['Q', 'ku'], ['R', 'e-rờ'], ['S', 'ét'], ['T', 'tê'],
  ['U', 'u'], ['V', 'phao (fau)'], ['W', 'vê'], ['X', 'íks'], ['Y', 'úp-xi-lon'], ['Z', 'xét (tsét)'], ['Ä', 'e'], ['Ö', 'ê chu môi'], ['Ü', 'uy'], ['ß', 'ét-xét'],
];
