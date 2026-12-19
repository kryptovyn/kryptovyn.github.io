// 마지막 화장 / Last Makeup: names and lines shared by the three bodies. Each body's lines are in its own file
// (grandmother.js, bride.js, stage.js; night two: clown.js), registered as STORY.bodies.<id> (the id in game.js BODIES).
// A line: { s: speaker, ko, en, inner: inner voice, bg, face, eyes, cloth, paper, tag, sfx, shake, cut,
//           if: zone opened, ifnot: zone not opened, see: zone the viewers can see,
//           prev / noprev: what the viewers of an earlier body saw ('grandma.neck', 'any.neck', 'any'),
//           end / noend: the ending an earlier body got ('stage.face', 'stage.lovely'),
//           atLeast / under: how many places were opened on this body }
window.STORY = {
  names: {
    yun: { ko: '윤서', en: 'Yunseo' },
    kang: { ko: '강 실장', en: 'Manager Kang' },
    sun: { ko: '오순자', en: 'Oh Sun-ja' },
    hoon: { ko: '정훈', en: 'Jeong-hoon' },
    kyung: { ko: '미경', en: 'Mi-kyung' },
    eun: { ko: '하은', en: 'Ha-eun' },
    man: { ko: '???', en: '???' },
    dahee: { ko: '서다희', en: 'Seo Da-hee' },
    jae: { ko: '재혁', en: 'Jae-hyuk' },
    baek: { ko: '백정숙', en: 'Baek Jeong-suk' },
    mom: { ko: '다희 엄마', en: 'Da-hee\'s mother' },
    photo: { ko: '사진 실장', en: 'Photographer' },
    her: { ko: '그 여자', en: 'The woman' },
    han: { ko: '서경 쌤', en: 'Ms. Seo-kyung' },
    cop: { ko: '형사', en: 'Detective' },
    min: { ko: '도민재', en: 'Do Min-jae' },
    minmom: { ko: '민재 엄마', en: 'Min-jae\'s mother' },
    hanmom: { ko: '서경 엄마', en: 'Seo-kyung\'s mother' },
  },
  // Yunseo's thoughts while wiping (stay on screen, no tap needed)
  hint: {
    where: { ko: '다 닦을 시간은 없다. 어디를 닦을까.', en: 'There isn\'t time to wipe it all. Where next?' },
    notime: { ko: '시간이 없다.', en: 'No time left.' },
    cover: { ko: '분첩으로 덮은 자리는 유족이 못 본다.', en: 'What I cover with the puff, the family won\'t see.' },
  },
  bodies: {},
};
