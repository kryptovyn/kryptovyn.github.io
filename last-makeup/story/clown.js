// 마지막 화장 / Last Makeup: night two, the first body. Do Min-jae (29), Yunseo's friend from the theater company, found in the front row
// of the closed theater in clown makeup. The brushwork is mine (Han, wearing Yunseo's face); the hands on his throat are not. Plan: EXPANSION_04.md.
// Line keys: story/common.js (end / noend = the ending an earlier body got, 'stage.face').
STORY.bodies.clown = {
  endBody: { ko: '둘째 밤 첫째 분 · 도민재', en: 'Night two, the first · Do Min-jae' },
  due: { ko: '입관', en: 'Encoffining' },

  paper: {
    cert: {
      ko: '사 체 검 안 서\n\n성      명   도민재 (남, 29세)\n사망 일시   미상 (어젯밤 추정)\n직접 사인   미상\n발견 장소   폐극장 객석 첫 줄',
      en: 'POSTMORTEM EXAMINATION\n\nName             Do Min-jae (M, 29)\nTime of death    Unknown (last night, est.)\nImmediate cause  Unknown\nFound            Front row, closed theater',
    },
  },

  intro: [
    { bg: 'black', ko: '둘째 밤. 자정 5분 전.', en: 'Night two. Five to midnight.' },
    { bg: 'yunseo', inner: 1, ko: '탈의실 거울 앞. 알코올 솜으로 어제 얼굴을 지웠다. 마흔다섯 해 쓴 얼굴이 나왔다.', en: 'The locker-room mirror. I wiped off yesterday\'s face with an alcohol swab. The face I\'ve worn for forty-five years came out.' },
    { inner: 1, ko: '파운데이션 한 겹. 턱선을 깎고, 눈썹 산을 내렸다.', en: 'One layer of foundation. I shaved the jawline down and lowered the brow peaks.' },
    { inner: 1, ko: '가장 가는 붓으로 왼쪽 눈 밑에 점을 찍었다. 지도처럼 외운 자리.', en: 'With the finest brush I dotted a mole under the left eye. A spot I memorized like a map.' },
    { inner: 1, ko: '볼에는 흉터 한 줄. 스무 해 전에 아문 것처럼 하얗게.', en: 'On the cheek, one scar. White, as if it had healed twenty years ago.' },
    { inner: 1, ko: '거울 속에 윤서가 있었다. 첫날 밤의 그 낯선 얼굴은, 이 얼굴이었다.', en: 'Yunseo was in the mirror. The stranger\'s face from that first night was this one.' },
    { inner: 1, ko: '이름표를 달았다. 정윤서. 장갑을 꼈다. 손에 꼭 맞았다.', en: 'I pinned on the name tag. Jeong Yunseo. I pulled on the gloves. A perfect fit.' },
    { s: 'kang', sfx: 'phone', ko: '윤서 씨, 나왔어요? 오늘은 한 분이에요.', en: 'Yunseo, you in? Just one tonight.' },
    { end: 'stage.lovely', s: 'kang', ko: '지난번 세 분, 다들 곱다고 했어요. 윤서 씨 손이 좋아서.', en: 'The three last time, everyone said they were lovely. You have good hands.' },
    { noend: 'stage.lovely', s: 'kang', ko: '지난번엔 경찰이 좀 시끄러웠죠. 다 정리됐어요. 기록대로.', en: 'The police made some noise last time. It\'s all sorted. By the record.' },
    { s: 'kang', ko: '극장에서 오신 분이에요. 객석에 앉은 채로. 3시 반에 입관, 어머님이랑 형사님 와요.', en: 'This one came from a theater. Found sitting in the seats. Encoffining at 3:30. His mother and a detective are coming.' },
    { s: 'kang', ko: '한 군데 40분, 알죠? 꼼꼼히.', en: 'Forty minutes a spot, you know. Be thorough.' },
    { bg: 'corridor', inner: 1, ko: '복도 끝 형광등은 오늘도 떨렸다. 이제는 그 떨림에 맞춰 걷는다.', en: 'The light at the end of the corridor was flickering again. I walk in time with it now.' },
    { bg: 'room', paper: 'cert', s: 'yun', ko: '도민재. 스물아홉. 사인 미상.', en: 'Do Min-jae. Twenty-nine. Cause unknown.' },
    { inner: 1, ko: '문 닫은 극장, 객석 첫 줄. 윤서가 이마를 부딪힌 그 줄.', en: 'A closed theater, the front row. The row where Yunseo hit her forehead.' },
    { inner: 1, ko: '아는 이름이었다. 같은 극단 배우. 윤서가 오빠라고 부르던 사람.', en: 'I knew the name. An actor from the same company. The one Yunseo used to call her big brother.' },
    { face: 1, inner: 1, ko: '피에로였다. 온 얼굴에 흰 분, 동그란 빨간 볼, 귀까지 그린 웃는 입.', en: 'A clown. White paint over the whole face, round red cheeks, a smiling mouth drawn out to the ears.' },
    { inner: 1, ko: '왼쪽 눈 밑에 검게 그린 눈물 한 줄.', en: 'Under the left eye, one painted black tear.' },
    { inner: 1, ko: '붓결을 보았다. 획 끝을 살짝 들어 올리는 버릇. 내 버릇이다.', en: 'I studied the brushwork. The little flick at the end of every stroke. My habit.' },
    { inner: 1, sfx: 'heart', ko: '나는 이 얼굴을 그린 기억이 없다.', en: 'I have no memory of painting this face.' },
  ],

  hint: {
    start: { ko: '어디부터 닦을까. 흰 분이 두껍다.', en: 'Where do I start? The white is thick.' },
    spread: { ko: '흰 분 밑으로 맨살이 번져 나온다. 젊은 살빛.', en: 'Bare skin seeps through the white. Young skin.' },
    scare1: { ko: '……눈이, 떠졌다. 웃는 입 위에서 나를 본다.', en: '...The eyes opened. Above the smiling mouth, they\'re looking at me.' },
    scare2: { ko: '감긴 눈꺼풀 위로 흰 분이 한 점 떨어졌다.', en: 'A fleck of white fell onto the closed lid.' },
    cover: { ko: '분첩으로 덮은 자리는 어머니도, 형사도 못 본다.', en: 'What I cover with the puff, neither his mother nor the detective will see.' },
  },

  zones: {
    eye: {
      found: { ko: '그린 눈물을 닦자 그 밑에 진짜 눈물 자국. 짓무른 눈가.', en: 'Under the painted tear, real tear tracks. Raw, swollen lids.' },
      tag: { ko: '엿새 전, 경찰서', en: 'Six days before, the police station' },
      mem: [
        { bg: 'mem4_eye', s: 'min', inner: 1, ko: '밤 경찰서 복도. 자판기 불빛. 윤서 사진을 쥔 손이 떨렸다.', en: 'A police station corridor at night. The glow of a vending machine. My hand shook around Yunseo\'s photo.' },
        { s: 'min', inner: 1, ko: '나흘째 전화를 안 받았다. 문자도 읽지 않았다.', en: 'Four days and she hadn\'t picked up. She hadn\'t even read my texts.' },
        { s: 'cop', ko: '성인이고, 연락 끊는 거야 흔해요. 특징 있어요?', en: 'She\'s an adult. People go quiet all the time. Any distinguishing features?' },
        { s: 'min', ko: '왼쪽 눈 밑에 점이요. 볼에 흉터. 여덟 살 때 놀이터에서 넘어져서.', en: 'A mole under her left eye. A scar on her cheek. She fell at a playground when she was eight.' },
        { s: 'cop', ko: '점, 흉터. 됐어요.', en: 'Mole, scar. Got it.' },
        { s: 'min', ko: '그리고 웃을 때 오른쪽 입꼬리가 먼저 올라가요. 꼭 오른쪽부터.', en: 'And when she smiles, the right side goes up first. Always the right.' },
        { s: 'cop', ko: '…그건 사진으로는 모르죠.', en: '...You can\'t see that in a photo.' },
        { s: 'min', inner: 1, ko: '무대에선 왼쪽부터 웃었다. 서경 쌤이 그렇게 고쳐 놨다. 객석에서 보면 그게 예쁘다고.', en: 'On stage she smiled left side first. Ms. Seo-kyung trained her to. She said it looked prettier from the seats.' },
        { s: 'min', inner: 1, ko: '막이 내리면 오른쪽부터 웃었다. 그게 진짜 윤서였다.', en: 'Once the curtain came down, she smiled right side first. That was the real Yunseo.' },
        { s: 'cop', ko: '찾으면 연락 줄게요. 너무 걱정 마요.', en: 'We\'ll call if we find her. Try not to worry.' },
        { s: 'min', inner: 1, ko: '형사는 점과 흉터만 적었다. 웃는 쪽은 적지 않았다.', en: 'He wrote down the mole and the scar. Not the side she smiles on.' },
        { s: 'min', inner: 1, ko: '경찰서 화장실 거울 속에서 내 눈이 벌겠다.', en: 'In the station restroom mirror, my eyes were red.' },
        { s: 'min', inner: 1, ko: '그 뒤로 날마다 울었다. 같이 울어 주는 사람은 없었다.', en: 'I cried every day after that. No one cried with me.' },
      ],
      after: [
        { inner: 1, ko: '진짜 눈물 자국. 그린 눈물 바로 밑에.', en: 'Real tear tracks. Right under the painted one.' },
        { inner: 1, ko: '나는 우는 사람 위에 우는 얼굴을 그렸다.', en: 'I painted a crying face over a man who was crying.' },
        { inner: 1, ko: '오른쪽부터 웃는다. 나는 몰랐다. 무대 옆에서만 봤으니까.', en: 'Right side first. I never knew. I only ever watched her from the wings.' },
        { inner: 1, sfx: 'heart', ko: '어제 거울 앞에서, 나는 왼쪽부터 웃었다.', en: 'Yesterday, in the mirror, I smiled left side first.' },
      ],
    },
    cheek: {
      found: { ko: '빨간 볼연지를 닦자 옅은 입술 자국. 그 옆에 손톱에 긁힌 줄 하나.', en: 'Under the red rouge, a faint lip mark. Beside it, one fingernail scratch.' },
      tag: { ko: '닷새 전 새벽, 뒷문', en: 'Five days before, dawn, the back door' },
      mem: [
        { bg: 'mem4_cheek', s: 'min', inner: 1, ko: '새벽 5시. 장례식장 뒷문. 가로등 하나.', en: '5 a.m. The funeral home\'s back door. One street lamp.' },
        { s: 'min', inner: 1, ko: '극단 단톡방에 누가 올렸다. 윤서 봤다고. 병원 장례식장에서 앞치마 입고 일하더라고.', en: 'Someone posted in the company group chat. They\'d seen Yunseo. Working at a hospital funeral home, in an apron.' },
        { s: 'min', inner: 1, ko: '택시에서 내려 뛰었다. 살아 있었다. 살아만 있으면 됐다.', en: 'I jumped out of the cab and ran. She was alive. That was all that mattered.' },
        { s: 'min', ko: '윤서야!', en: 'Yunseo!' },
        { s: 'min', inner: 1, ko: '뒷문이 열리고 윤서가 나왔다. 검은 앞치마. 점. 흉터. 다 그대로였다.', en: 'The back door opened and Yunseo came out. Black apron. The mole. The scar. All of it.' },
        { s: 'yun', ko: '어머, 민재 씨.', en: 'Oh my. Mr. Do.' },
        { s: 'min', inner: 1, ko: '민재 씨. 윤서는 나를 그렇게 부른 적이 없다. 늘 오빠였다.', en: '"Mr. Do." Yunseo had never called me that. Not once.' },
        { s: 'yun', ko: '오랜만이에요. 걱정 많이 했죠?', en: 'It\'s been a while. You must have been worried.' },
        { s: 'min', inner: 1, ko: '그 애가 까치발을 하고 내 볼에 입을 맞췄다. 국화 냄새. 그 밑에 고무 냄새.', en: 'She rose on tiptoe and kissed my cheek. Chrysanthemums. And under that, rubber.' },
        { s: 'min', ko: '너… 왜 존댓말을 해?', en: 'Why are you... talking to me like a stranger?' },
        { s: 'yun', ko: '일하는 데라서요. 들어가 봐야 해요.', en: 'It\'s my workplace. I have to go back in.' },
        { s: 'min', inner: 1, ko: '손목을 잡았다. 그 애가 손을 빼다가 손톱 끝이 내 볼을 긁었다. 장갑 끝이 찢어져 있었다.', en: 'I grabbed her wrist. She pulled free and a fingernail caught my cheek. The tip of her glove was torn.' },
        { s: 'yun', ko: '다음에 봐요. 극장에서.', en: 'See you next time. At the theater.' },
        { s: 'min', inner: 1, ko: '윤서는 나한테 존댓말을 한 적이 없었다.', en: 'Yunseo had never spoken to me that politely in her life.' },
      ],
      after: [
        { inner: 1, ko: '입술 자국. 그리고 손톱자국.', en: 'A lip mark. And a nail scratch.' },
        { inner: 1, ko: '내 입술. 내 손톱.', en: 'My lips. My nail.' },
        { inner: 1, ko: '장갑 끝을 보았다. 오른손 검지가 꿰매져 있었다. 서툰 땀.', en: 'I looked at my glove tips. The right index finger had been sewn shut. Clumsy stitches.' },
      ],
    },
    lip: {
      found: { ko: '크게 그린 입을 닦자 갈라진 입술. 틈마다 은빛 반짝이.', en: 'Under the huge painted mouth, cracked lips. Silver glitter in every crack.' },
      tag: { ko: '어젯밤, 빈 극장', en: 'Last night, the empty theater' },
      mem: [
        { bg: 'mem4_lip', s: 'min', inner: 1, ko: '문 닫은 극장. 뒷문이 열려 있었다. 누가 열어 둔 것처럼.', en: 'The closed theater. The back door was open. As if someone had left it that way.' },
        { s: 'min', inner: 1, ko: '핀 조명 하나만 켰다. 우리 첫 공연 때 윤서가 섰던 자리.', en: 'I turned on a single pin spot. Where Yunseo stood on our opening night.' },
        { s: 'min', inner: 1, ko: '윤서의 첫 대사. 연습 때 백 번은 들었다.', en: 'Yunseo\'s first line. I\'d heard it a hundred times in rehearsal.' },
        { s: 'min', ko: '막이 내리면, 나는 누구 얼굴로 집에 가요?', en: 'When the curtain falls, whose face do I wear home?' },
        { s: 'min', inner: 1, ko: '첫 공연 날 윤서는 "누구 얼굴로"에서 멈췄다. 객석이 조용해졌다. 무대 옆에서 서경 쌤만 입술을 움직이고 있었다.', en: 'On opening night Yunseo stopped at "whose face." The house went quiet. Only Ms. Seo-kyung, in the wings, kept mouthing the line.' },
        { s: 'min', ko: '막이 내리면, 나는…', en: 'When the curtain falls, I...' },
        { s: 'min', inner: 1, ko: '윤서가 대사를 틀렸던 자리 바로 앞에서, 나도 대사를 틀렸다. 목이 메어서.', en: 'Right before the spot where Yunseo fumbled, I fumbled too. My throat closed up.' },
        { s: 'min', inner: 1, ko: '사흘을 물도 안 마셨다. 입술이 갈라져 피 맛이 났다.', en: 'I hadn\'t had water in three days. My lips split. I tasted blood.' },
        { s: 'min', inner: 1, ko: '형사가 전화했었다. 윤서를 찾았다고. 장례식장 지하에서, 신원 미상으로.', en: 'The detective had called. They\'d found Yunseo. In the funeral home basement, as an unidentified body.' },
        { s: 'min', inner: 1, ko: '그럼 닷새 전 새벽, 내 볼에 입 맞춘 사람은 누구였을까.', en: 'Then who kissed my cheek that dawn, five days ago?' },
        { s: 'min', inner: 1, ko: '무대에서 내려와 첫 줄을 보았다. 의자 등받이에 검게 굳은 자국.', en: 'I stepped down and looked at the front row. A dark, dried stain on one seat back.' },
        { s: 'min', inner: 1, ko: '어둠 속에서 박수 소리가 났다. 한 사람 몫의 박수.', en: 'Applause came out of the dark. One person\'s worth.' },
        { s: 'min', inner: 1, ko: '박수와 함께 은빛 반짝이가 무대로 날아왔다. 갈라진 입술에 몇 알이 붙었다.', en: 'With the applause, silver glitter flew onto the stage. A few flecks stuck to my split lips.' },
        { s: 'min', inner: 1, ko: '커튼콜마다 누가 그렇게 반짝이를 뿌렸다. 서경 쌤이었다.', en: 'At every curtain call, someone threw glitter like that. Ms. Seo-kyung.' },
      ],
      after: [
        { inner: 1, ko: '갈라진 입술에 무대 반짝이.', en: 'Stage glitter in split lips.' },
        { inner: 1, ko: '내 분장 가방 맨 아래 칸에 같은 반짝이가 있다. 오늘 보니 뚜껑이 열려 있었다.', en: 'The bottom tray of my makeup case holds the same glitter. Tonight its lid was open.' },
        { inner: 1, ko: '박수를 친 건 나였다. 그 대사는 나도 끝까지 외운다.', en: 'I was the one clapping. I know that line all the way to the end.' },
      ],
    },
    forehead: {
      found: { ko: '흰 분을 닦자 이마를 가로지르는 긴 멍. 문틀 모서리 자국.', en: 'Under the white, a long bruise across the forehead. The edge of a door frame.' },
      tag: { ko: '어제 저녁, 사무실', en: 'Yesterday evening, the office' },
      mem: [
        { bg: 'mem4_forehead', s: 'min', inner: 1, ko: '장례식장 사무실. 책상 위에 두꺼운 출근부. 흰 국화 한 송이.', en: 'The funeral home office. A thick attendance ledger on the desk. One white chrysanthemum.' },
        { s: 'min', ko: '그 사람 윤서 아니에요.', en: 'That woman isn\'t Yunseo.' },
        { s: 'kang', ko: '정윤서 씨요? 오늘도 출근했어요.', en: 'Jeong Yunseo? She came in today, same as always.' },
        { s: 'min', ko: '윤서는 죽었어요. 형사가 그랬어요. 여기 지하에서 찾았다고.', en: 'Yunseo is dead. The detective told me. They found her in your basement.' },
        { s: 'kang', ko: '같은 이름이 둘이면, 서류는 하나를 고르죠.', en: 'When there are two of the same name, the paperwork picks one.' },
        { s: 'kang', ko: '보세요. 정윤서. 출근, 출근, 출근. 하루도 안 빠졌어요.', en: 'Look. Jeong Yunseo. In, in, in. Not one day missed.' },
        { s: 'kang', ko: '이 일은 기록이 다예요.', en: 'In this work, the record is everything.' },
        { s: 'min', inner: 1, ko: '강 실장이 웃었다. 출근부 위에 얹은 손이 컸다. 장갑을 낀 채였다.', en: 'Kang smiled. The hand resting on the ledger was huge. Still gloved.' },
        { s: 'min', ko: '한서경 씨죠. 그 사람, 서경 쌤이죠?', en: 'It\'s Han Seo-kyung, isn\'t it? That woman is Ms. Seo-kyung.' },
        { s: 'kang', ko: '한서경 씨는 일주일째 안 나와요. 그것도 기록에 있어요.', en: 'Han hasn\'t come in for a week. That\'s in the record too.' },
        { sfx: 'thud', shake: 1, ko: '큰 손이 내 가슴을 밀었다. 이마가 문틀 모서리에 부딪혔다.', en: 'A big hand shoved my chest. My forehead struck the edge of the door frame.' },
        { s: 'kang', ko: '아이고. 조심해야지.', en: 'Oh dear. Careful now.' },
        { s: 'kang', ko: '공연 보러 와요. 오늘 밤, 그 극장. 윤서 씨도 온대요.', en: 'Come see a show. Tonight, at that theater. Yunseo will be there.' },
        { s: 'min', inner: 1, ko: '기록이 다라고 했다. 그래서 기록에는 윤서가 살아 있었다.', en: 'The record is everything, he said. So in the record, Yunseo was alive.' },
      ],
      after: [
        { inner: 1, ko: '문틀 자국. 가로로 길게.', en: 'A door-frame mark. Long and straight.' },
        { inner: 1, ko: '출근부. 나는 날마다 정윤서 칸에 도장을 찍었다.', en: 'The ledger. Every day I stamped the line for Jeong Yunseo.' },
        { inner: 1, ko: '강 실장은 그 도장을 한 번도 묻지 않았다.', en: 'Kang never once asked about that stamp.' },
      ],
    },
    neck: {
      found: { ko: '주름 깃을 걷자 목에 손자국. 크다. 엄지 자국이 넓다.', en: 'Under the ruffled collar, finger marks. Big ones. A broad thumbprint.' },
      tag: { ko: '마지막, 객석 첫 줄', en: 'The end, the front row' },
      mem: [
        { bg: 'mem4_neck', s: 'min', inner: 1, ko: '객석 첫 줄. 윤서가 이마를 찧은 그 의자 옆자리에 앉았다.', en: 'The front row. I sat beside the seat where Yunseo hit her forehead.' },
        { s: 'min', inner: 1, ko: '핀 조명 하나. 빈 무대. 박수를 친 사람이 통로를 걸어 내려왔다.', en: 'One pin spot. An empty stage. The one who\'d clapped came down the aisle.' },
        { s: 'min', inner: 1, ko: '윤서 얼굴이었다. 손에 분장 붓 통을 들고.', en: 'Yunseo\'s face. Carrying a case of makeup brushes.' },
        { s: 'min', inner: 1, ko: '그 사람이 옆자리에 앉았다. 국화 냄새. 고무 냄새.', en: 'She sat down beside me. Chrysanthemums. Rubber.' },
        { s: 'min', ko: '서경 씨죠.', en: 'You\'re Seo-kyung.' },
        { s: 'min', inner: 1, ko: '대답 대신 그 사람이 내 손을 잡았다. 작은 손. 장갑 낀 손이 떨고 있었다.', en: 'Instead of answering, she took my hand. A small hand. Gloved, and trembling.' },
        { s: 'min', ko: '윤서는 어디 있어요.', en: 'Where is Yunseo?' },
        { s: 'han', ko: '여기 있잖아요.', en: 'Right here.' },
        { s: 'min', inner: 1, ko: '그 사람이 웃었다. 왼쪽 입꼬리가 먼저.', en: 'She smiled. The left side first.' },
        { s: 'min', inner: 1, ko: '뒤에서 크고 따뜻한 손이 내 목을 감쌌다. 장갑 낀 손. 엄지가 넓었다.', en: 'From behind, big warm hands closed around my throat. Gloved. Broad thumbs.' },
        { s: 'kang', ko: '얼굴은 서경 씨가 해 줘요. 웃는 얼굴로.', en: 'You do the face, Seo-kyung. A smiling one.' },
        { s: 'min', inner: 1, ko: '그 사람은 내 손을 놓지 않았다. 막지도 않았다.', en: 'She didn\'t let go of my hand. She didn\'t stop him either.' },
        { s: 'min', inner: 1, ko: '마지막으로 본 건 붓이었다. 흰 분을 듬뿍 묻힌 붓이 내 얼굴로 내려왔다.', en: 'The last thing I saw was a brush. Heavy with white paint, coming down to my face.' },
        { s: 'min', inner: 1, ko: '막이 내렸다. 나는 누구 얼굴로 집에 가나.', en: 'The curtain fell. Whose face would I wear home?' },
      ],
      after: [
        { inner: 1, ko: '큰 손자국. 넓은 엄지.', en: 'Big finger marks. A broad thumb.' },
        { inner: 1, ko: '작은 손이 아니었다. 나는 그 밤을 기억하지 못했다.', en: 'Not small hands. I don\'t remember that night.' },
        { inner: 1, sfx: 'heart', ko: '그린 눈물 한 줄만 기억했다. 붓끝을 살짝 들어 올리던 것만.', en: 'I only remember the painted tear. The little flick at the end of the stroke.' },
      ],
    },
  },

  // once the wiping is over
  reveal: [
    { face: 1, atLeast: 3, inner: 1, ko: '세 군데를 닦았다. 웃는 입 밑에서 젊은 남자가 울고 있었다.', en: 'Three places wiped. Under the smiling mouth, a young man was crying.' },
    { face: 1, under: 3, inner: 1, ko: '다 닦지 않아도 알 수 있었다. 이 사람은 웃으며 죽지 않았다.', en: 'I didn\'t need to wipe it all to know. He didn\'t die smiling.' },
    { s: 'kang', sfx: 'phone', ko: '윤서 씨, 넷째 분은 어때요? 곱게 됐죠?', en: 'Yunseo, how\'s number four? Lovely, isn\'t he?' },
    { inner: 1, ko: '넷째. 강 실장은 그 밤부터 세고 있었다.', en: 'Number four. Kang has been counting since that night.' },
    { inner: 1, ko: '이 분장은 내 손이다.', en: 'This makeup is my hand\'s work.' },
    { if: 'neck', cut: 1, shake: 1, inner: 1, ko: '그리고 그 목의 손은, 내 손이 아니다.', en: 'And the hands on his throat are not mine.' },
    { s: 'yun', ko: '…네. 곱게 됐어요.', en: '...Yes. He\'s lovely.' },
  ],

  pick(see, prev, ended) {
    if (see('neck')) return 'bighands';
    if (see('lip') || see('forehead') || prev('stage.forehead')) return 'firstline';
    if (see('eye') || see('cheek') || ended('stage.face')) return 'rightside';
    return 'tear';
  },

  timeUp: [
    { s: 'kang', sfx: 'phone', ko: '3시 20분이에요. 어머님 오셨어요.', en: 'It\'s 3:20. His mother\'s here.' },
  ],
  cover: [
    { inner: 1, ko: '3시 반에 어머니와 형사가 이 얼굴을 본다. 강 실장도.', en: 'At 3:30 his mother and the detective will look at this face. And Kang.' },
    { inner: 1, ko: '덮으면 강 실장을 지켜 주는 것이다. 덮지 않으면 나도 같이 드러난다.', en: 'If I cover it, I\'m protecting Kang. If I don\'t, I\'m exposed with him.' },
    { inner: 1, ko: '분첩을 들었다. 피에로의 흰 분. 내가 고른 색.', en: 'I picked up the puff. Clown white. A shade I chose.' },
  ],

  viewing: [
    { bg: 'viewing4', tag: { ko: '새벽 3시 30분', en: '3:30 a.m.' }, ko: '새벽 3시 반. 민재 어머니와 형사, 강 실장이 철제 침대 곁에 섰다.', en: '3:30 a.m. Min-jae\'s mother, the detective and Manager Kang stood beside the steel table.' },
    { s: 'minmom', ko: '우리 민재가… 광대 분장을 하고 있네요.', en: 'My Min-jae... is wearing clown makeup.' },
    { s: 'kang', ko: '극장에서 오셨다길래요. 무대에 선 얼굴로 보내 드리려고.', en: 'We heard he came from the theater. We wanted to send him off with a stage face.' },
    { s: 'cop', ko: '실종 신고를 낸 사람이 이렇게 오네요.', en: 'The man who filed the missing-person report. And this is how he comes in.' },
    { s: 'cop', ko: '정윤서 씨 일로 저한테 매일 전화했어요. 그 사람 윤서 아니라고.', en: 'He called me every day about Jeong Yunseo. Kept saying that woman wasn\'t her.' },
    { inner: 1, ko: '형사가 내 이름표를 보았다. 정윤서. 그리고 내 얼굴을 보았다.', en: 'The detective looked at my name tag. Jeong Yunseo. Then at my face.' },
    { s: 'kang', ko: '윤서 씨, 장갑 새로 껴요. 어머님 손 잡아 드려야지.', en: 'Yunseo, fresh gloves. You\'ll be holding his mother\'s hand.' },
    { face: 1, inner: 1, ko: '세 사람이 얼굴을 내려다보았다.', en: 'The three of them looked down at the face.' },
  ],

  endings: {
    bighands: {
      name: { ko: '큰 손', en: 'Big Hands' },
      lines: [
        { bg: 'viewing4', s: 'cop', ko: '목에 손자국. …크네요.', en: 'Finger marks on the throat. ...Big ones.' },
        { inner: 1, ko: '형사가 제 손을 자국 위에 대 보았다. 자국이 더 컸다.', en: 'The detective held his own hand over the marks. The marks were bigger.' },
        { prev: 'any.neck', s: 'cop', ko: '작은 손 셋, 큰 손 하나.', en: 'Three sets of small hands. One set of big ones.' },
        { s: 'cop', ko: '이 방에 이만한 손은 한 분뿐이네요. 장갑 좀 벗어 주시겠어요?', en: 'Only one person in this room has hands that size. Would you take off your gloves?' },
        { s: 'kang', ko: '손이 터서요. 겨울엔 늘 이래요.', en: 'My hands are chapped. They\'re always like this in winter.' },
        { inner: 1, ko: '강 실장은 장갑을 벗지 않았다. 웃는 얼굴 그대로.', en: 'Kang kept his gloves on. Still smiling.' },
        { s: 'minmom', ko: '실장님… 우리 민재가 어제 여기 왔었다고 했잖아요. 실장님 만나러.', en: 'Manager... Min-jae told me he came here yesterday. To see you.' },
        { face: 1, eyes: 1, cut: 1, shake: 1, inner: 1, ko: '철제 침대 위에서 민재가 눈을 떴다. 나 말고, 강 실장을 보았다.', en: 'On the steel table, Min-jae opened his eyes. Not at me. At Kang.' },
      ],
    },
    firstline: {
      name: { ko: '첫 대사', en: 'The First Line' },
      lines: [
        { bg: 'viewing4', see: 'lip', s: 'minmom', ko: '입술에 이거… 반짝이네. 윤서 무대 반짝이.', en: 'There\'s something on his lips... glitter. Yunseo\'s stage glitter.' },
        { bg: 'viewing4', see: 'forehead', s: 'cop', ko: '이마에 멍. 문틀 같은 데 부딪힌 거예요. 극장 의자가 아니라.', en: 'A bruise on the forehead. From something like a door frame. Not a theater seat.' },
        { bg: 'viewing4', prev: 'stage.forehead', s: 'cop', ko: '정윤서 씨 이마에도 의자 자국이 있었죠. 같은 극장, 같은 첫 줄.', en: 'Jeong Yunseo had a seat mark on her forehead too. Same theater, same front row.' },
        { bg: 'viewing4', s: 'cop', ko: '그 극장, 다시 가 보죠.', en: 'Let\'s go back to that theater.' },
        { s: 'minmom', ko: '우리 민재가 집에서 윤서 첫 대사를 맨날 했어요. 막이 내리면… 나는 누구…', en: 'Min-jae used to say Yunseo\'s first line at home all the time. When the curtain falls... whose...' },
        { inner: 1, ko: '어머니가 거기서 멈췄다. 윤서가 멈췄던 자리.', en: 'She stopped right there. Where Yunseo stopped.' },
        { inner: 1, ko: '나는 소리 없이 입술을 움직였다. 얼굴로 집에 가요. 끝까지.', en: 'I moved my lips without a sound. ...face do I wear home. All the way to the end.' },
        { inner: 1, ko: '무대 옆에서 백 번은 따라 한 대사였다. 형사가 내 입술을 보고 있었다.', en: 'I\'d mouthed it from the wings a hundred times. The detective was watching my lips.' },
        { face: 1, eyes: 1, cut: 1, shake: 1, inner: 1, ko: '철제 침대 위에서 민재가 눈을 떴다. 대사를 끝낸 사람을 보았다.', en: 'On the steel table, Min-jae opened his eyes. He looked at the one who finished the line.' },
      ],
    },
    rightside: {
      name: { ko: '오른쪽부터', en: 'Right Side First' },
      lines: [
        { bg: 'viewing4', see: 'eye', s: 'cop', ko: '그린 눈물 밑에 진짜 눈물 자국이네. …실종 신고서엔 웃는 쪽이 없었죠.', en: 'Real tear tracks under the painted one. ...The report never said which side she smiles on.' },
        { bg: 'viewing4', see: 'cheek', s: 'minmom', ko: '그 새벽에 우리 민재가 웃으면서 들어왔어요. 윤서 봤다고. 볼에 입술 자국을 묻히고.', en: 'That dawn Min-jae came home smiling. Said he\'d seen Yunseo. A lip mark on his cheek.' },
        { bg: 'viewing4', end: 'stage.face', s: 'cop', ko: '같은 얼굴을 또 보네요. 이번엔 한 분만 누워 있지만.', en: 'The same face again. Only one of you is lying down this time.' },
        { bg: 'viewing4', s: 'minmom', ko: '윤서야.', en: 'Yunseo.' },
        { inner: 1, ko: '어머니가 나를 윤서로 알고 두 손으로 내 얼굴을 감쌌다.', en: 'Taking me for Yunseo, his mother cupped my face in both hands.' },
        { s: 'minmom', ko: '민재가 너 찾았어. 끝까지 너 찾았어.', en: 'Min-jae found you. He kept looking until the end.' },
        { inner: 1, ko: '나는 웃었다. 위로하려고. 왼쪽부터.', en: 'I smiled. To comfort her. Left side first.' },
        { inner: 1, ko: '어머니 손이 내 볼 위에서 멈췄다.', en: 'Her hands stopped on my cheeks.' },
        { face: 1, cut: 1, shake: 1, s: 'minmom', ko: '…너, 웃는 게 달라졌다.', en: '...You smile differently now.' },
      ],
    },
    tear: {
      name: { ko: '그린 눈물', en: 'The Painted Tear' },
      lines: [
        { bg: 'viewing4', s: 'minmom', ko: '광대가 웃는데 우네. 우리 민재 같다.', en: 'A clown smiling and crying. That\'s my Min-jae.' },
        { s: 'minmom', ko: '어릴 때부터 그랬어요. 남 웃기고 혼자 울고.', en: 'He was always like that. Making people laugh, crying on his own.' },
        { s: 'cop', ko: '외상 없고, 심정지. 서류는 그렇게 닫을게요.', en: 'No trauma. Cardiac arrest. I\'ll close the file on that.' },
        { inner: 1, ko: '형사가 서류를 덮었다. 실종 신고서도 같이 덮였다.', en: 'The detective closed the file. The missing-person report closed with it.' },
        { s: 'kang', ko: '손이 좋아요, 윤서 씨.', en: 'You have good hands, Yunseo.' },
        { if: 'neck', inner: 1, ko: '큰 손은 분 아래로 들어갔다. 이번엔 내가 덮어 주었다.', en: 'The big hands went under the powder. This time I was the one who covered them.' },
        { inner: 1, ko: '어머니가 아들 얼굴을 오래 쓰다듬었다. 내가 그린 얼굴을.', en: 'His mother stroked her son\'s face for a long time. The face I painted.' },
        { face: 1, inner: 1, ko: '내가 남긴 것 중 진짜는 그린 눈물 한 줄뿐이었다.', en: 'Of everything I left on him, the only true thing was one painted tear.' },
      ],
    },
  },

  // after every ending: the locker room at dawn (leads to the next update)
  teaser: [
    { bg: 'night2_end', tag: null, ko: '새벽 5시. 탈의실.', en: '5:00 a.m. The locker room.' },
    { inner: 1, ko: '민재의 가방이 유품으로 내려와 있었다. 그 안에서 휴대폰 화면이 켜졌다.', en: 'Min-jae\'s backpack had come down with his effects. Inside it, a phone screen lit up.' },
    { inner: 1, ko: '저장된 음성 메시지 하나. 죽기 전날의 윤서.', en: 'One saved voice message. Yunseo, the day before she died.' },
    { s: 'yun', sfx: 'static', ko: '오빠, 서경 쌤이 자꾸 내 얼굴을 그려. …나 좀 무서워.', en: 'Min-jae, Ms. Seo-kyung keeps painting my face. ...I\'m kind of scared.' },
    { inner: 1, ko: '윤서 목소리를 윤서 얼굴로 들었다. 사물함 거울 속에서 윤서가 같이 듣고 있었다.', en: 'I heard Yunseo\'s voice wearing Yunseo\'s face. In the locker mirror, Yunseo was listening too.' },
    { s: 'kang', sfx: 'phone', ko: '윤서 씨, 내일은 세 분이에요.', en: 'Yunseo. Three tomorrow night.' },
  ],
};
