// 마지막 화장 / Last Makeup: the third body, under a white cloth, in stage makeup. Wiped clean, it is Jeong Yunseo. Line keys: story/common.js.
STORY.bodies.stage = {
  endBody: { ko: '셋째 분 · 정윤서', en: 'The third of three · Jeong Yunseo' },
  due: { ko: '신원 확인', en: 'Identification' },

  paper: {
    cert: {
      ko: '사 체 검 안 서\n\n성      명   미상 (여, 20대 추정)\n사망 일시   미상 (약 1주 전 추정)\n직접 사인   미상\n발견 장소   폐극장 분장실',
      en: 'POSTMORTEM EXAMINATION\n\nName             Unknown (F, 20s, est.)\nTime of death    Unknown (approx. 1 week)\nImmediate cause  Unknown\nFound            Dressing room, closed theater',
    },
  },

  intro: [
    { bg: 'room', ko: '오전 7시 20분. 지하라서 아침이 오지 않는다.', en: '7:20 a.m. Down here in the basement, morning never comes.' },
    { inner: 1, ko: '형광등 하나가 떨렸다. 밤새 떨던 그 등이었다.', en: 'One fluorescent tube was flickering. The same one that flickered all night.' },
    { inner: 1, ko: '두 시신을 보냈다. 할머니와 신부. 손끝이 하얗게 불어 있었다.', en: 'Two bodies sent off. The old woman and the bride. My fingertips were white and wrinkled.' },
    { paper: 'cert', s: 'yun', ko: '이름 없음. 스물몇 살. 일주일 전쯤.', en: 'No name. Twenty-something. About a week ago.' },
    { inner: 1, ko: '일주일 전. 한 선배가 안 나오기 시작한 날.', en: 'A week ago. The day Han stopped coming in.' },
    { inner: 1, ko: '극장 분장실에서 발견됐다고 했다. 의자에 앉은 채로. 거울을 보고.', en: 'Found in a theater dressing room, they said. Sitting in the chair. Facing the mirror.' },
    { inner: 1, ko: '시신은 일주일 동안 누가 돌본 것처럼 깨끗했다. 손톱까지 다듬어져 있었다.', en: 'The body was clean, as if someone had cared for it all week. Even the nails were trimmed.' },
    { inner: 1, ko: '일주일이 지났는데 냄새가 나지 않았다. 국화 향과 분 냄새뿐.', en: 'A week, and no smell. Only chrysanthemums and powder.' },
    { s: 'kang', sfx: 'phone', ko: '윤서 씨, 그분은 천 걷기 전에 손부터 모아요. 신원 미상은 그렇게 해요.', en: 'Yunseo, with that one, join your hands before you lift the cloth. That\'s how we do it for the unidentified.' },
    { s: 'kang', ko: '9시 반에 경찰 와요. 얼굴 보고 신원 확인한대요. 한 군데 40분, 알죠?', en: 'Police come at 9:30. They\'ll identify her by the face. Forty minutes a spot, you know.' },
    { s: 'kang', ko: '윤서 씨, 괜찮아요? 목소리가 꼭 한서경 씨 같네. 피곤하면 사람이 그렇게 돼요.', en: 'Yunseo, are you all right? You sound just like Han. That happens when you\'re tired.' },
    { inner: 1, ko: '손을 모았다. 장갑 속에서 반창고가 축축했다.', en: 'I joined my hands. Inside the glove, the bandage was damp.' },
    { inner: 1, ko: '오늘 밤 세 번째로 장갑을 갈아 끼웠다. 반창고는 갈지 않았다. 갈 생각이 나지 않았다.', en: 'Third pair of gloves tonight. I didn\'t change the bandage. It never occurred to me.' },
    { face: 1, cloth: 1, inner: 1, ko: '얼굴에 흰 천이 덮여 있었다. 천 위로 콧날과 입술 모양이 비쳤다.', en: 'A white cloth lay over the face. The bridge of the nose and the lips showed through it.' },
    { inner: 1, ko: '입술 자리만 붉게 배어 나와 있었다. 립스틱이 천에 묻을 만큼 진했다.', en: 'Only the lips bled through, red. Lipstick thick enough to stain the cloth.' },
    { inner: 1, ko: '천 아래 얼굴이 웃고 있는지, 울고 있는지. 천 위로는 알 수 없었다.', en: 'Whether the face under the cloth was smiling or crying, I couldn\'t tell from above.' },
  ],

  hint: {
    lift: { ko: '천을 걷어야 한다.', en: 'I have to lift the cloth.' },
    start: { ko: '어디부터 닦을까.', en: 'Where do I start?' },
    spread: { ko: '반짝이 밑으로 맨살이 비친다. 낯익은 살빛.', en: 'Bare skin shows through the glitter. A familiar shade.' },
    scare1: { ko: '……눈이, 떠졌다. 나를 본다.', en: '...The eyes opened. They\'re looking at me.' },
    scare2: { ko: '감긴 눈꺼풀 위로 반짝이가 한 알 떨어졌다.', en: 'A fleck of glitter fell onto the closed lid.' },
    cover: { ko: '분첩으로 덮은 자리는 경찰이 못 본다.', en: 'What I cover with the puff, the police won\'t see.' },
  },

  lift: [
    { face: 1, inner: 1, ko: '무대 화장이었다. 은빛 반짝이, 검은 눈매, 새빨간 입술.', en: 'Stage makeup. Silver glitter, black-winged eyes, crimson lips.' },
    { inner: 1, ko: '셋 중에 가장 화려했다. 화장이 갈수록 짙어지고 있었다. 누군가 솜씨를 뽐내듯이.', en: 'The most lavish of the three. The makeup had been getting heavier all night. As if someone were showing off.' },
    { inner: 1, ko: '옅은 분, 웨딩 화장, 무대 화장. 할머니, 신부, 배우.', en: 'Light powder, bridal makeup, stage makeup. A grandmother, a bride, an actress.' },
    { inner: 1, ko: '턱선. 귀 모양. 짧은 단발. 어디서 본 얼굴 같았다.', en: 'The jawline. The shape of the ears. The short bob. A face I felt I\'d seen.' },
    { inner: 1, ko: '머리카락 끝이 내 것처럼 안으로 말려 있었다. 같은 미용실이라도 다니는 것처럼.', en: 'The ends of the hair curled inward, like mine. As if we went to the same salon.' },
    { s: 'yun', ko: '…실례할게요.', en: '...Excuse me.' },
  ],

  zones: {
    eye: {
      found: { ko: '아이라인을 지우자 왼쪽 눈 밑에 작은 점 하나. 멍든 눈꺼풀.', en: 'Under the eyeliner, a small mole beneath the left eye. A bruised lid.' },
      tag: { ko: '3년 전, 무대 뒤', en: 'Three years ago, backstage' },
      mem: [
        { bg: 'mem3_eye', s: 'her', inner: 1, ko: '소극장 분장실. 첫 공연 날.', en: 'A dressing room in a little theater. Opening night.' },
        { s: 'her', inner: 1, ko: '배우들은 분장 선생님을 서경 쌤이라고 불렀다. 쌤은 어떤 얼굴이든 다른 얼굴로 만들 수 있었다.', en: 'We called the makeup artist Ms. Seo-kyung. She could turn any face into another face.' },
        { s: 'han', ko: '점은 가리지 마. 그게 네 얼굴이야.', en: 'Don\'t hide the mole. That\'s your face.' },
        { s: 'her', ko: '가려 주세요. 무대에선 안 보이잖아요.', en: 'Hide it, please. No one sees it from the seats.' },
        { s: 'han', ko: '객석에선 안 보여도 나는 보여.', en: 'They don\'t see it. I do.' },
        { s: 'her', inner: 1, ko: '쌤 손가락이 점 위에 오래 머물렀다. 지도를 외우듯이.', en: 'Her finger rested on the mole a long time. Like she was memorizing a map.' },
        { s: 'han', ko: '너는 참 좋은 얼굴이야. 아무 얼굴도 아니라서.', en: 'You have such a good face. Because it\'s nobody\'s face.' },
        { s: 'her', inner: 1, ko: '칭찬인 줄 알았다.', en: 'I thought it was a compliment.' },
        { s: 'her', inner: 1, ko: '쌤은 공연 내내 무대 옆에서 나만 봤다. 대사를 따라 입술을 움직이면서.', en: 'All through the show she watched only me from the wings. Mouthing my lines.' },
        { s: 'her', inner: 1, ko: '그날 나는 대사를 틀렸다. 커튼콜에서 쌤이 제일 크게 박수를 쳤다.', en: 'I fumbled a line that night. At the curtain call, she clapped the loudest.' },
        { s: 'her', inner: 1, ko: '그해 겨울 극단이 문을 닫았고, 쌤은 장례식장에 들어갔다고 했다.', en: 'That winter the company folded. I heard she\'d gone to work at a funeral home.' },
        { s: 'han', ko: '죽은 사람 얼굴이 제일 정직해. 화장을 지우면 다 나오거든.', en: 'The dead have the most honest faces. Wipe off the makeup and it all comes out.' },
      ],
      after: [
        { inner: 1, ko: '점. 왼쪽 눈 밑.', en: 'A mole. Under the left eye.' },
        { inner: 1, ko: '점 위에 덧칠한 흔적이 없다. 진짜 점이다. 이 얼굴의 것.', en: 'No paint over the mole. It\'s real. It belongs to this face.' },
        { inner: 1, sfx: 'heart', ko: '나는 장갑 낀 손가락으로 내 왼쪽 눈 밑을 만졌다. 거기에도 점이 있다.', en: 'I touched beneath my own left eye with a gloved finger. There\'s a mole there too.' },
        { inner: 1, ko: '…그런데 왜, 만질 때마다 분이 묻어날까.', en: '...So why does powder come off every time I touch it?' },
      ],
    },
    cheek: {
      found: { ko: '볼연지를 닦자 광대를 가로지르는 가느다란 흉터. 오래된 흉터다.', en: 'Under the rouge, a thin scar across the cheekbone. An old one.' },
      tag: { ko: '열흘 전, 면접', en: 'Ten days before, the interview' },
      mem: [
        { bg: 'mem3_cheek', s: 'her', inner: 1, ko: '장례식장 면접. 책상 위에 흰 국화 한 송이.', en: 'A job interview at the funeral home. One white chrysanthemum on the desk.' },
        { s: 'kang', ko: '정윤서 씨. 배우를 했었네요. 왜 이 일을?', en: 'Jeong Yunseo. You used to act. Why this work?' },
        { s: 'her', ko: '얼굴을 다루는 일이라서요. 무대에선 제 얼굴이 늘 남의 얼굴이었거든요.', en: 'It\'s working with faces. On stage, my face was always someone else\'s.' },
        { s: 'her', ko: '아는 분이 여기 계셔서요. 한서경 선생님.', en: 'Someone I know works here. Ms. Han Seo-kyung.' },
        { s: 'kang', ko: '아, 한서경 씨 추천이구나. 그 사람 솜씨 좋죠. 무서울 만큼.', en: 'Ah, Han\'s recommendation. She\'s very good. Frighteningly good.' },
        { s: 'kang', ko: '볼에 흉터가 있네요. 우리 일엔 상관없어요. 손님들은 눈을 안 뜨니까.', en: 'You have a scar on your cheek. Doesn\'t matter here. Our guests don\'t open their eyes.' },
        { s: 'her', inner: 1, ko: '여덟 살 때 놀이터에서 넘어져 생긴 흉터. 무대에서도 늘 가렸다.', en: 'From a fall at the playground when I was eight. I always hid it on stage.' },
        { s: 'kang', ko: '한서경 씨는 원래 무대 분장 했다죠. 그래서 그런가, 손님들 얼굴이 꼭 살아 있는 것 같아요.', en: 'Han used to do stage makeup, didn\'t she. Maybe that\'s why our guests look almost alive.' },
        { s: 'kang', ko: '다음 주부터 야간이에요. 일은 한서경 씨가 가르쳐 줄 거예요.', en: 'You start nights next week. Han will train you.' },
        { s: 'her', inner: 1, ko: '복도에서 쌤이 기다리고 있었다. 3년 만이었다. 쌤은 반가워하지 않았다. 나를 재고 있었다.', en: 'She was waiting in the corridor. Three years. She didn\'t look happy to see me. She was measuring me.' },
        { s: 'her', inner: 1, ko: '쌤이 엄지로 내 볼을 쓸었다. 흉터를 따라서.', en: 'She ran her thumb along my cheek. Along the scar.' },
        { s: 'han', ko: '이것까지 똑같이 해야겠네.', en: 'I\'ll have to get this exactly right too.' },
        { s: 'her', ko: '네? 뭘요?', en: 'Sorry? Get what right?' },
        { s: 'han', ko: '화장 말이야. 손님들 얼굴. 흉터 하나까지 똑같이 살려야 유족이 알아보거든.', en: 'The makeup. Our guests\' faces. You have to bring back every scar, or the family won\'t know them.' },
        { s: 'her', inner: 1, ko: '무슨 뜻이냐고 묻지 않았다. 그때 물었어야 했다.', en: 'I didn\'t ask what she meant. I should have.' },
      ],
      after: [
        { inner: 1, ko: '흉터. 볼을 가로질러 한 줄.', en: 'A scar. One line across the cheek.' },
        { inner: 1, ko: '분장으로 그린 흉터는 이렇게 하얗게 아물지 않는다. 이건 스무 해 된 흉터다.', en: 'A painted scar doesn\'t heal white like this. This one is twenty years old.' },
        { inner: 1, ko: '나는 거울을 볼 때마다 이 흉터를 봤다. 내 볼에서.', en: 'Every time I looked in a mirror, I saw this scar. On my own cheek.' },
        { inner: 1, ko: '그런데 나는, 놀이터에서 넘어진 기억이 없다.', en: 'But I don\'t remember falling at any playground.' },
      ],
    },
    lip: {
      found: { ko: '새빨간 립스틱 밑에서 입술이 찢겨 있다. 안쪽에서 깨문 자국.', en: 'Under the crimson lipstick, the lip is torn. Bitten from the inside.' },
      tag: { ko: '여드레 전, 탈의실', en: 'Eight days before, the locker room' },
      mem: [
        { bg: 'mem3_lip', s: 'her', inner: 1, ko: '첫 야간 근무 전날 밤. 지하 탈의실.', en: 'The night before my first night shift. The basement locker room.' },
        { s: 'han', ko: '얼굴 좀 보자. 가만히 있어.', en: 'Let me see your face. Hold still.' },
        { s: 'her', inner: 1, ko: '탈의실엔 우리 둘뿐이었다. 형광등 하나가 떨렸다. 지금처럼.', en: 'It was just the two of us in the locker room. One fluorescent tube flickered. Like now.' },
        { s: 'her', inner: 1, ko: '쌤이 고무장갑 낀 두 손으로 내 얼굴을 감쌌다. 가면을 고르듯이.', en: 'She cupped my face in both rubber-gloved hands. Like choosing a mask.' },
        { s: 'han', ko: '눈썹 산은 이렇게. 입꼬리는 이만큼. 웃을 땐 왼쪽이 먼저 올라가고.', en: 'The brow peaks here. The mouth this wide. When you smile, the left side goes up first.' },
        { s: 'her', ko: '쌤, 뭐 하세요?', en: 'What are you doing?' },
        { s: 'han', ko: '외우는 거야. 나는 얼굴을 한 번 보면 그대로 그릴 수 있거든.', en: 'Memorizing. I only need to see a face once to paint it.' },
        { s: 'han', ko: '내 얼굴은 이제 지겨워. 마흔다섯 해나 썼어.', en: 'I\'m tired of my own face. Forty-five years I\'ve worn it.' },
        { s: 'her', inner: 1, ko: '웃자고 하는 말이었다. 쌤 눈은 웃지 않았다.', en: 'She said it like a joke. Her eyes didn\'t laugh.' },
        { s: 'her', inner: 1, ko: '나는 입술을 깨물었다. 무서울 때 나오는 버릇. 피 맛이 났다.', en: 'I bit my lip. What I do when I\'m scared. I tasted blood.' },
        { s: 'han', ko: '그 버릇도.', en: 'That habit too.' },
        { s: 'her', inner: 1, ko: '쌤 사물함 안에 사진이 붙어 있었다. 극단 시절 내 사진. 눈 밑 점에 빨간 동그라미.', en: 'There was a photo taped inside her locker. Me, from the theater days. A red circle around the mole.' },
        { s: 'han', ko: '내일부터 야간이지? 첫날은 내가 같이 있을게. 걱정 마.', en: 'You start nights tomorrow? I\'ll be with you the first night. Don\'t worry.' },
      ],
      after: [
        { inner: 1, ko: '입술 안쪽에 이빨 자국.', en: 'Tooth marks on the inside of the lip.' },
        { inner: 1, ko: '나는 혀로 내 입술 안쪽을 더듬었다. 매끈했다. 한 번도 깨문 적 없는 것처럼.', en: 'I ran my tongue along the inside of my own lip. Smooth. As if it had never been bitten.' },
        { inner: 1, ko: '무서우면 입술을 깨무는 버릇. 나도 그렇다.', en: 'Biting her lip when she\'s scared. I do that too.' },
        { inner: 1, ko: '나도 그렇다고, 생각했다.', en: 'I thought I did.' },
      ],
    },
    forehead: {
      found: { ko: '이마의 반짝이 밑에 검은 실 바늘땀. 서툴게 꿰맸다.', en: 'Under the glitter on the forehead, black thread stitches. Clumsy ones.' },
      tag: { ko: '일주일 전 밤', en: 'A week before, at night' },
      mem: [
        { bg: 'mem3_forehead', s: 'her', inner: 1, ko: '문 닫은 극장. 쌤이 보여 줄 게 있다고 했다. 우리 첫 무대.', en: 'The closed theater. She said there was something to show me. Our first stage.' },
        { s: 'her', inner: 1, ko: '객석은 먼지투성이였는데, 조명 하나만 켜져 있었다.', en: 'The seats were thick with dust, but one spotlight was on.' },
        { s: 'han', ko: '기억나? 네가 여기서 처음 대사를 틀렸어.', en: 'Remember? This is where you fumbled your first line.' },
        { s: 'her', ko: '쌤, 여기 왜 왔어요. 오늘 첫 근무인데…', en: 'Why are we here? My first shift is tonight...' },
        { s: 'han', ko: '오늘부터 근무는 내가 할게.', en: 'From tonight, I\'ll take your shifts.' },
        { s: 'her', inner: 1, ko: '무슨 뜻이냐고 물으려는데, 무대 끝이 발밑에서 사라졌다.', en: 'I was about to ask what she meant when the edge of the stage vanished under my feet.' },
        { sfx: 'thud', shake: 1, ko: '이마가 객석 첫 줄 의자 등받이에 부딪혔다.', en: 'My forehead hit the back of a front-row seat.' },
        { s: 'her', inner: 1, ko: '반짝이가 눈앞에 흩어졌다. 은빛으로. 무대 위에서처럼.', en: 'Glitter scattered in front of my eyes. Silver. Like on stage.' },
        { s: 'her', inner: 1, ko: '박수 소리가 들린 것 같았다. 빈 객석에서. 한 사람 몫의 박수.', en: 'I thought I heard applause. From the empty seats. One person\'s worth.' },
        { s: 'her', inner: 1, ko: '쌤이 무대에서 내려왔다. 구두 소리가 천천히 가까워졌다.', en: 'She stepped down from the stage. Her heels came closer, slowly.' },
        { s: 'her', inner: 1, ko: '쌤 손에 분장 가방이 들려 있었다. 바늘과 실이 든 칸이 열려 있었다.', en: 'She was carrying her makeup case. The compartment with the needles and thread was open.' },
        { s: 'han', ko: '괜찮아. 꿰매 줄게. 아직 서툴지만.', en: 'It\'s all right. I\'ll stitch it. I\'m still clumsy at it.' },
        { s: 'han', ko: '연습은 이따 할머니 한 분한테 더 할 거야.', en: 'I\'ll get more practice later. On an old lady.' },
      ],
      after: [
        { inner: 1, ko: '바늘땀. 할머니 이마와 같은 실, 같은 서툰 땀.', en: 'Stitches. The same thread as the old lady\'s forehead. The same clumsy hand.' },
        { inner: 1, ko: '연습은 이 사람한테 먼저 했다. 그다음이 할머니. 신부 입술을 꿰맬 땐 손이 익어 있었다.', en: 'She practiced on this one first. Then the old lady. By the bride\'s lips, the hand had learned.' },
        { inner: 1, ko: '선배는 이렇게 꿰매지 않는다고, 나는 말했었다. 그건 내가 아는 선배였다.', en: 'I\'d said Han never stitched like this. That was the Han I knew.' },
      ],
    },
    neck: {
      found: { ko: '목의 파운데이션 밑에 손가락 자국. 작은 손.', en: 'Under the foundation on the throat, finger marks. Small hands.' },
      tag: { ko: '마지막', en: 'The end' },
      mem: [
        { bg: 'mem3_neck', s: 'her', inner: 1, ko: '분장실 의자. 거울 둘레 전구가 반쯤 나가 있었다.', en: 'The dressing-room chair. Half the bulbs around the mirror were dead.' },
        { s: 'her', inner: 1, ko: '이마가 욱신거렸다. 실이 당기는 느낌.', en: 'My forehead throbbed. The pull of thread.' },
        { s: 'her', inner: 1, ko: '쌤 옆에 내 옷이 걸려 있었다. 검은 앞치마. 장례식장 이름표. 정윤서.', en: 'My clothes hung beside her. The black apron. The funeral home name tag. Jeong Yunseo.' },
        { s: 'han', ko: '조금만 참아. 예쁘게 해 줄게.', en: 'Just a little longer. I\'ll make you pretty.' },
        { s: 'her', inner: 1, ko: '쌤이 면도칼로 내 눈썹을 다듬다가 손을 베었다. 왼손 넷째 손가락.', en: 'She was shaping my brows with a razor when she cut her hand. Left hand, fourth finger.' },
        { s: 'han', ko: '아. 괜찮아. 반창고 붙이면 돼.', en: 'Ah. It\'s fine. A bandage will do.' },
        { s: 'her', inner: 1, ko: '쌤이 반창고를 감고, 그 위로 고무장갑을 꼈다.', en: 'She wrapped a bandage around it, then pulled a rubber glove on over it.' },
        { s: 'her', inner: 1, ko: '그 손이 내 목을 감았다. 작고 차가운 손.', en: 'Those hands closed around my throat. Small, cold hands.' },
        { s: 'her', ko: '…쌤.', en: '...Ms. Seo-kyung.' },
        { s: 'han', ko: '쉬. 이제부터 네가 나야. 아니, 내가 너지.', en: 'Shh. From now on, you\'re me. No. I\'m you.' },
        { s: 'han', ko: '강 실장님한테는 내가 잘 말할게. 첫날이라 얼굴이 좀 달라 보일 거라고.', en: 'I\'ll explain to Manager Kang. That on your first night, you might look a little different.' },
        { s: 'her', inner: 1, ko: '거울 속에서 쌤이 낮게 노래를 흥얼거렸다. 첫 공연 커튼콜 노래.', en: 'In the mirror she was humming. The curtain-call song from opening night.' },
        { s: 'her', inner: 1, ko: '마지막으로 본 건 거울이었다. 쌤이 내 얼굴을 보며 자기 얼굴에 분을 두드리고 있었다.', en: 'The last thing I saw was the mirror. She was looking at my face and patting powder onto her own.' },
      ],
      after: [
        { inner: 1, ko: '작은 손가락 자국. 할머니 목에도, 신부 목에도 있던 크기.', en: 'Small finger marks. The same size as on the old lady\'s throat. And the bride\'s.' },
        { inner: 1, sfx: 'heart', ko: '그리고 내 손 크기.', en: 'And the size of my hands.' },
        { inner: 1, ko: '고무장갑 안에서 반창고가 축축했다. 언제 베였는지, 이제 기억이 난다.', en: 'Inside the glove, the bandage was damp. I remember now when I cut it.' },
      ],
    },
  },

  // once the wiping is over: the face is clear enough to know
  reveal: [
    { face: 1, atLeast: 3, inner: 1, ko: '세 군데를 닦고 나니 얼굴이 다 보였다.', en: 'Three places wiped, and the whole face was there.' },
    { face: 1, under: 3, inner: 1, ko: '다 닦지 않아도 알 수 있었다.', en: 'I didn\'t need to wipe it all to know.' },
    { inner: 1, ko: '점, 흉터, 입술 모양. 아침마다 거울에서 보던 얼굴.', en: 'The mole, the scar, the shape of the lips. The face I see in the mirror every morning.' },
    { inner: 1, ko: '이건 내 얼굴이다.', en: 'This is my face.' },
    { inner: 1, ko: '아니. 내가 날마다 거울 앞에서 그리던 얼굴이다.', en: 'No. It\'s the face I\'ve been painting in the mirror every morning.' },
    { s: 'kang', sfx: 'phone', ko: '윤서 씨, 셋째 분 지문 결과 나왔대요.', en: 'Yunseo, the fingerprints on the third one came back.' },
    { s: 'kang', ko: '정윤서. 스물일곱.', en: 'Jeong Yunseo. Twenty-seven.' },
    { cut: 1, shake: 1, inner: 1, ko: '그건, 내 이름이다.', en: 'That\'s my name.' },
    { s: 'kang', ko: '…윤서 씨? 듣고 있어요? 이름이 같네요. 별일이다.', en: '...Yunseo? Are you there? Same name as you. Strange.' },
  ],

  pick(see, prev) {
    if (see('eye') || see('cheek')) return 'face';
    if (see('neck') || see('lip') || prev('any.neck')) return 'hands';
    if (see('forehead') || prev('any')) return 'name';
    return 'lovely';
  },

  timeUp: [
    { s: 'kang', sfx: 'phone', ko: '9시 20분이에요. 경찰 왔어요.', en: 'It\'s 9:20. The police are here.' },
  ],
  cover: [
    { inner: 1, ko: '9시 반에 경찰이 이 얼굴을 본다.', en: 'At 9:30, the police will look at this face.' },
    { inner: 1, ko: '덮은 자리는 못 본다. 덮지 않은 자리는 본다. 그리고 내 얼굴을 볼 것이다.', en: 'What I cover, they won\'t see. What I don\'t, they will. And then they\'ll look at mine.' },
    { inner: 1, ko: '분첩을 들었다. 내 얼굴을 덮는 일이다. 어느 쪽 얼굴이든.', en: 'I picked up the puff. I was covering my own face. Whichever face that was.' },
  ],

  viewing: [
    { bg: 'viewing3', tag: { ko: '오전 9시 30분', en: '9:30 a.m.' }, ko: '오전 9시 반. 형사 한 사람과 강 실장이 철제 침대 곁에 섰다.', en: '9:30 a.m. A detective and Manager Kang stood beside the steel table.' },
    { s: 'cop', ko: '실종 신고가 들어와 있던 분이에요. 극단 동료가 냈어요.', en: 'There was a missing-person report on her. Filed by someone from her old theater company.' },
    { s: 'cop', ko: '같은 날 없어진 사람이 하나 더 있어요. 이 장례식장 직원, 한서경 씨.', en: 'One more person went missing the same day. Someone who works here. Han Seo-kyung.' },
    { s: 'kang', ko: '한서경 씨요? …일주일째 안 나오고 있죠.', en: 'Han? ...She hasn\'t come in for a week.' },
    { s: 'cop', ko: '한서경 씨 집에 가 봤는데, 거울이란 거울은 다 깨져 있었어요. 화장대만 멀쩡하고.', en: 'We went to Han\'s place. Every mirror in it was smashed. Only the vanity was untouched.' },
    { inner: 1, ko: '형사가 나를 보았다. 아주 잠깐. 그리고 수첩을 넘겼다.', en: 'The detective glanced at me. Just for a moment. Then he turned a page.' },
    { face: 1, inner: 1, ko: '형사가 얼굴을 내려다보았다.', en: 'The detective looked down at the face.' },
  ],

  endings: {
    face: {
      name: { ko: '같은 얼굴', en: 'The Same Face' },
      lines: [
        { bg: 'viewing3', s: 'cop', ko: '점이랑 흉터. 실종 신고서에 적힌 그대로네요.', en: 'The mole and the scar. Exactly as the report says.' },
        { s: 'kang', ko: '…윤서 씨.', en: '...Yunseo.' },
        { inner: 1, ko: '강 실장이 시신 얼굴과 내 얼굴을 번갈아 보았다. 같은 자리의 점. 같은 자리의 흉터.', en: 'Kang looked from the body\'s face to mine. A mole in the same place. A scar in the same place.' },
        { s: 'kang', ko: '윤서 씨 얼굴에도, 거기 점이 있네요.', en: 'You have a mole right there too.' },
        { s: 'cop', ko: '직원분, 성함이 어떻게 되세요?', en: 'And your name, miss?' },
        { s: 'yun', ko: '정윤서요.', en: 'Jeong Yunseo.' },
        { inner: 1, ko: '형사가 수첩을 덮었다. 그리고 내 왼손을 보았다.', en: 'The detective closed his notebook. Then he looked at my left hand.' },
        { s: 'cop', ko: '같은 이름, 같은 점, 같은 흉터. 둘 중 한 분은 누구일까요.', en: 'Same name, same mole, same scar. So which one of you is who?' },
        { face: 1, eyes: 1, cut: 1, shake: 1, inner: 1, ko: '철제 침대 위에서, 윤서가 눈을 뜨고 나를 보았다.', en: 'On the steel table, Yunseo opened her eyes and looked at me.' },
      ],
    },
    hands: {
      name: { ko: '작은 손들', en: 'Small Hands' },
      lines: [
        { bg: 'viewing3', see: 'neck', s: 'cop', ko: '목에 손자국. 작은 손이네요.', en: 'Finger marks on the throat. Small hands.' },
        { bg: 'viewing3', prev: 'any.neck', s: 'cop', ko: '새벽에 신고가 들어왔어요. 할머니 목에도, 신부 목에도 작은 손자국이 있었다고.', en: 'We got calls this morning. Small finger marks on an old woman\'s throat. And a bride\'s.' },
        { bg: 'viewing3', see: 'lip', s: 'cop', ko: '입술 안쪽을 깨물었네. 무서웠던 거예요.', en: 'She bit the inside of her lip. She was scared.' },
        { bg: 'viewing3', s: 'cop', ko: '죄송한데, 두 분 손 좀 볼 수 있을까요. 장갑 벗고요.', en: 'Sorry, could I see both your hands? Gloves off.' },
        { inner: 1, ko: '강 실장이 장갑을 벗었다. 크고 마디 굵은 손.', en: 'Kang pulled off his gloves. Big hands, thick knuckles.' },
        { inner: 1, ko: '나는 벗지 않았다. 벗을 수가 없었다. 반창고가 장갑 안에 붙어 있었다.', en: 'I didn\'t. I couldn\'t. The bandage was stuck to the inside of the glove.' },
        { s: 'cop', ko: '왼손 넷째 손가락. 다쳤어요?', en: 'Left hand, fourth finger. Did you hurt it?' },
        { face: 1, eyes: 1, cut: 1, shake: 1, inner: 1, ko: '철제 침대 위의 얼굴이 눈을 떴다. 웃었다. 왼쪽 입꼬리가 먼저 올라갔다.', en: 'The face on the table opened its eyes. It smiled. The left side went up first.' },
      ],
    },
    name: {
      name: { ko: '이름', en: 'The Name' },
      lines: [
        { bg: 'viewing3', s: 'cop', ko: '곱게도 해 놨네. 이래서야 얼굴로는 신원 확인이 안 되겠어요.', en: 'You\'ve made her up nicely. Can\'t identify anyone by a face like this.' },
        { see: 'forehead', s: 'cop', ko: '이마 바늘땀은… 이건 병원 솜씨가 아닌데.', en: 'The stitches on the forehead... no hospital did those.' },
        { prev: 'any', s: 'kang', ko: '새벽에 유족들이 난리였어요. 할머니 댁도, 신부 댁도. 얼굴에 뭐가 있었다고.', en: 'The families made a scene this morning. The old lady\'s, the bride\'s. Said there were things on the faces.' },
        { s: 'cop', ko: '지문으로 했으니 됐어요. 정윤서 씨, 맞습니다.', en: 'The prints are enough. It\'s Jeong Yunseo.' },
        { inner: 1, ko: '형사가 서류에 이름을 적었다. 정윤서. 내 이름이 시신 이름이 되었다.', en: 'The detective wrote the name on the form. Jeong Yunseo. My name became a dead woman\'s name.' },
        { s: 'kang', ko: '윤서 씨, 오늘은 들어가서 쉬어요. 얼굴이 안 좋아.', en: 'Yunseo, go home and rest. You don\'t look well.' },
        { inner: 1, ko: '나는 고개를 끄덕였다. 거울을 볼 자신이 없었다.', en: 'I nodded. I wasn\'t sure I could face a mirror.' },
      ],
    },
    lovely: {
      name: { ko: '고운 얼굴들', en: 'Lovely Faces' },
      lines: [
        { bg: 'viewing3', s: 'cop', ko: '곱네요. 일주일 된 얼굴 같지가 않아.', en: 'She\'s lovely. Doesn\'t look a week gone.' },
        { s: 'kang', ko: '셋 다 곱게 됐어요. 한서경 씨 솜씨 같네.', en: 'All three came out lovely. Looks like Han\'s work.' },
        { inner: 1, ko: '강 실장이 나를 보고 웃었다. 처음 보는 웃음이었다.', en: 'Kang smiled at me. A smile I\'d never seen on him.' },
        { s: 'cop', ko: '한서경 씨 찾으면 연락 주세요. 이분이랑 가까웠다니까.', en: 'If Han turns up, call us. I hear they were close.' },
        { s: 'kang', ko: '윤서 씨, 손이 참 좋아요. 내일 밤에도 나와요.', en: 'You have good hands, Yunseo. Come in tomorrow night too.' },
        { inner: 1, ko: '나는 그러겠다고 했다. 천을 다시 덮었다.', en: 'I said I would. I drew the cloth back over her.' },
        { inner: 1, ko: '천 아래 얼굴도 웃고 있을 것이다. 내가 그렇게 그려 놓았으니까.', en: 'The face under the cloth would be smiling too. I painted it that way.' },
      ],
    },
  },

  // the last scene of the demo
  teaser: [
    { bg: 'mirror_end', tag: null, ko: '오전 10시. 탈의실.', en: '10:00 a.m. The locker room.' },
    { inner: 1, ko: '거울 속 얼굴은 여전히 낯설었다. 첫날 밤처럼.', en: 'The face in the mirror still looked like a stranger\'s. Like on the first night.' },
    { inner: 1, ko: '알코올 솜으로 볼을 닦았다. 하룻밤 동안 남의 얼굴을 닦던 손으로.', en: 'I wiped my cheek with an alcohol swab. With the hand that had wiped other faces all night.' },
    { inner: 1, ko: '살색 분이 지워졌다. 점이 지워졌다. 흉터가 지워졌다.', en: 'The skin-colored powder came off. The mole came off. The scar came off.' },
    { cut: 1, shake: 1, inner: 1, ko: '그 밑에서 나온 얼굴을, 나는 안다. 마흔다섯 해나 쓴 얼굴.', en: 'I know the face that came out from under it. A face I\'ve worn for forty-five years.' },
    { inner: 1, ko: '거울 속에서 누가 낮게 흥얼거렸다. 커튼콜 노래.', en: 'Someone in the mirror was humming. The curtain-call song.' },
  ],
};
