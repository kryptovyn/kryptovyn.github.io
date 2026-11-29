// Mochi Baseball: every word on screen (ko / en). The code only uses the keys.
export const LANGS = { ko: '한국어', en: 'English' }
export const TEXT = {
  ko: {
    lg1: '동네 리그', lg2: '시티 리그', lg3: '스타 리그', me: '모찌즈',
    tm_sprouts: '새싹즈', tm_rockets: '로켓츠', tm_twisters: '트위스터즈', tm_bulls: '불스', tm_foxes: '폭시즈', tm_owls: '아울즈', tm_raindrops: '레인드롭스', tm_turbines: '터빈즈', tm_magicians: '매지션즈', tm_titans: '타이탄즈', tm_ninjas: '닌자즈', tm_kings: '킹즈',
    tRookie: '초보 팀', tSlow: '느린 공', tFast: '강속구', tCurve: '커브 달인', tPower: '거포 타선', tContact: '정교한 타선', tNight: '야간 경기', tLateRing: '링이 늦게 뜸', tRain: '비 오는 날', tSlider: '슬라이더', tSpeed: '빠른 발', tChange: '체인지업', tMix: '여덟 가지 구종', tKnuckle: '너클볼', tSplit: '포크볼', tBoss: '챔피언',
    play: '경기 시작', locked: '앞 팀을 이기면 열림', best: '최고 기록',
    fb: '직구', cv: '커브', sl: '슬라이더', ch: '체인지업', si: '싱커', ct: '커터', fk: '포크', kn: '너클',
    hintBat: '링이 공에 닿을 때 탭!', hintTake: '네모 밖 공은 그냥 보내기', hintPitch: '끌어서 조준 → 손 떼기', hintGauge: '바늘이 금색에 올 때 탭!', miss: '빗나감!', hot: '강한 곳', cold: '약한 곳',
    strike: '스트라이크!', ball: '볼', foul: '파울', out: '아웃!', k: '삼진!', walk: '볼넷', single: '안타!', double: '2루타!', triple: '3루타!', hr: '홈런!!', slam: '만루 홈런!!', dp: '병살!', safe: '세이프!', sac: '희생 플라이',
    flyout: '뜬공 아웃', groundout: '땅볼 아웃', lineout: '직선타 아웃', perfect: '퍼펙트!', good: '굿!', early: '빠름', late: '늦음', runs: '+{n}점', nice: '나이스 볼!',
    defTitle: '{n}회 초', defSub: '수비 · 투구', offTitle: '{n}회 말', offSub: '공격 · 타격', extra: '연장전 · 2루 주자', vs: 'VS', playBall: '플레이 볼!',
    win: '승리!', lose: '패배', draw: '무승부', starWin: '승리', star3: '3점 차 이상', starShut: '완봉 또는 콜드', gSlam: '만루 홈런', gKside: '세 타자 모두 삼진', gWalkoff: '끝내기 승리',
    next: '다음 팀', retry: '다시 하기', map: '지도', oneMore: '한 이닝 더', mercy: '콜드 게임', walkoff: '끝내기!', kside: '세 타자 삼진!', newBest: '새 기록!',
    settings: '설정', music: '배경음', sfx: '효과음', lang: '언어', shake: '화면 흔들림', vib: '진동', full: '전체 화면', on: '켬', off: '끔', close: '닫기', paused: '일시 정지', resume: '계속하기', quit: '그만두기',
    noAd: '광고 불러오기 실패', skip: '탭해서 넘기기', kmh: 'km/h', batter: '{n}번 타자', inTop: '{n}회 초', inBot: '{n}회 말',
  },
  en: {
    lg1: 'Sandlot League', lg2: 'City League', lg3: 'Star League', me: 'Mochis',
    tm_sprouts: 'Sprouts', tm_rockets: 'Rockets', tm_twisters: 'Twisters', tm_bulls: 'Bulls', tm_foxes: 'Foxes', tm_owls: 'Owls', tm_raindrops: 'Raindrops', tm_turbines: 'Turbines', tm_magicians: 'Magicians', tm_titans: 'Titans', tm_ninjas: 'Ninjas', tm_kings: 'Kings',
    tRookie: 'Rookies', tSlow: 'Slow pitches', tFast: 'Fastballs', tCurve: 'Curveballs', tPower: 'Power bats', tContact: 'Contact bats', tNight: 'Night game', tLateRing: 'Late ring', tRain: 'Rainy day', tSlider: 'Sliders', tSpeed: 'Fast runners', tChange: 'Changeups', tMix: 'Eight pitches', tKnuckle: 'Knuckleballs', tSplit: 'Splitters', tBoss: 'Champions',
    play: 'PLAY BALL', locked: 'Beat the team before', best: 'Best',
    fb: 'Fastball', cv: 'Curve', sl: 'Slider', ch: 'Change', si: 'Sinker', ct: 'Cutter', fk: 'Splitter', kn: 'Knuckle',
    hintBat: 'Tap when the ring hits the ball!', hintTake: "Don't swing outside the box", hintPitch: 'Drag to aim, then let go', hintGauge: 'Tap when the needle is on gold!', miss: 'MISS!', hot: 'HOT', cold: 'COLD',
    strike: 'STRIKE!', ball: 'BALL', foul: 'FOUL', out: 'OUT!', k: 'STRIKEOUT!', walk: 'WALK', single: 'SINGLE!', double: 'DOUBLE!', triple: 'TRIPLE!', hr: 'HOME RUN!!', slam: 'GRAND SLAM!!', dp: 'DOUBLE PLAY!', safe: 'SAFE!', sac: 'SAC FLY',
    flyout: 'FLY OUT', groundout: 'GROUND OUT', lineout: 'LINE OUT', perfect: 'PERFECT!', good: 'GOOD!', early: 'EARLY', late: 'LATE', runs: '+{n} RUN', nice: 'NICE PITCH!',
    defTitle: 'TOP {n}', defSub: 'Defence · Pitching', offTitle: 'BOTTOM {n}', offSub: 'Offence · Batting', extra: 'Extra inning · runner on 2nd', vs: 'VS', playBall: 'PLAY BALL!',
    win: 'YOU WIN!', lose: 'YOU LOSE', draw: 'DRAW', starWin: 'Win', star3: 'Win by 3+', starShut: 'Shutout or mercy', gSlam: 'Grand slam', gKside: 'Strike out the side', gWalkoff: 'Walk-off win',
    next: 'Next team', retry: 'Play again', map: 'Map', oneMore: 'One more inning', mercy: 'MERCY RULE', walkoff: 'WALK-OFF!', kside: 'STRUCK OUT THE SIDE!', newBest: 'New best!',
    settings: 'Settings', music: 'Music', sfx: 'Sound', lang: 'Language', shake: 'Screen shake', vib: 'Vibration', full: 'Fullscreen', on: 'On', off: 'Off', close: 'Close', paused: 'Paused', resume: 'Resume', quit: 'Quit game',
    noAd: 'No ad right now', skip: 'Tap to skip', kmh: 'km/h', batter: 'Batter {n}', inTop: 'Top {n}', inBot: 'Bot {n}',
  },
}
