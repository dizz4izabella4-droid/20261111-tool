"""中3の作文・英検3級対策・高校入試（総合）用の単元。build_after_class.py が読む。
問題の形：
  read   本文を読んで答える   {'t':'read','p':本文のキー,'ja':問い,'choices':[正解,誤り,誤り],'exp':解説}
  listen 聞いて答える（本文は答えたあと・ヒントで出る）  同じ形
  write  自分で書く（お手本とチェック項目で自分で確かめる） {'t':'write','ja':課題,'model':[お手本],'check':[確かめること],'exp':解説}
  そのほか blank / order / reply は g1〜g3.txt と同じ。
本文 passages[キー] = {'title':題, 'kind':'read'|'listen', 'lines':[[話者, 英文], ...], 'ja':訳}
話者：brown（ナレーション・先生）・mio・sora・you。"""

def O(ja, en, exp): return {'t': 'order', 'ja': ja, 'words': en.split(), 'exp': exp}
def B(ja, en, ok, n1, n2, exp): return {'t': 'blank', 'ja': ja, 'en': en, 'choices': [ok, n1, n2], 'exp': exp}
def R(scene, en, ok, n1, n2, exp): return {'t': 'reply', 'ja': scene, 'en': en, 'choices': [ok, n1, n2], 'exp': exp}
def RD(p, ja, ok, n1, n2, exp): return {'t': 'read', 'p': p, 'ja': ja, 'choices': [ok, n1, n2], 'exp': exp}
def LS(p, ja, ok, n1, n2, exp): return {'t': 'listen', 'p': p, 'ja': ja, 'choices': [ok, n1, n2], 'exp': exp}
def W(ja, model, check, exp): return {'t': 'write', 'ja': ja, 'model': model, 'check': check, 'exp': exp}

N = 'brown'
CHECK_BASIC = ['主語と動詞がある文になっている', '文の終わりにピリオド（.）がある']

UNITS = []
def unit(uid, title, questions, passages=None):
    UNITS.append({'id': uid, 'grade': 3, 'title': title, 'questions': questions, 'passages': passages or {}})

# ---------------- 作文 ----------------
unit('comp-school', '作文：学校生活について', [
    W('あなたの好きな学校行事を一つ選び、英語2〜3文で紹介しよう。（何か・いつ・なぜ好きか）',
      ['I like the school festival the best. It is held in October. I like it because I can make a café with my classmates.'],
      ['行事の名前を書いた（I like ～ the best.）', 'いつあるかを書いた（It is held in ～.）', '好きな理由を because で書いた'] + CHECK_BASIC,
      '「何が好きか → いつ → なぜ」の順に書くと、短くても伝わります。'),
    W('あなたの好きな教科と、その理由を英語2文で書こう。',
      ['My favorite subject is science. I like it because experiments are interesting.'],
      ['My favorite subject is ～. で始めた', '理由を because ＋ 主語 ＋ 動詞 で書いた'] + CHECK_BASIC,
      'because のあとは「主語＋動詞」の文にします。'),
    W('あなたの部活動（または放課後にしていること）を英語2〜3文で説明しよう。',
      ['I am on the basketball team. We practice after school four days a week. I want to be a better player.'],
      ['何をしているか書いた', 'どのくらいしているか書いた（～ days a week など）', '気持ちや目標を一文足した'] + CHECK_BASIC,
      '回数は「～ times a week」「every day」などで表せます。'),
    O('私たちの学校には生徒が300人います。', 'There are 300 students in our school.', '「～がいる・ある」は There are ～.'),
    O('私は友だちと昼食を食べるのが好きです。', 'I like eating lunch with my friends.', 'like ＋ ～ing で「～するのが好き」。'),
])
unit('comp-future', '作文：将来について', [
    W('将来なりたい職業と、その理由を英語2〜3文で書こう。',
      ['I want to be a nurse in the future. I want to help sick people. So I will study science hard.'],
      ['I want to be ～. を使った', '理由や、したいことを一文書いた', 'そのために今することを書いた'] + CHECK_BASIC,
      '「なりたい → 理由 → そのためにすること」で3文になります。'),
    W('行ってみたい国と、そこでしたいことを英語2文で書こう。',
      ['I want to visit Italy someday. I want to eat real pizza and see old buildings there.'],
      ['I want to visit ～. を使った', 'そこでしたいことを want to ＋ 動詞 で書いた'] + CHECK_BASIC,
      'someday（いつか）を入れると自然です。'),
    W('高校でがんばりたいことを英語2文で書こう。',
      ['In high school, I want to join the music club. I also want to study English harder.'],
      ['In high school, で始めた', 'がんばりたいことを2つ書いた（also を使うとよい）'] + CHECK_BASIC,
      'also は一般動詞の前に置きます。'),
    O('私は将来、先生になりたいです。', 'I want to be a teacher in the future.', 'in the future は文の最後に置くことが多い。'),
    O('私の夢は世界中を旅することです。', 'My dream is to travel around the world.', 'My dream is to ～. で「私の夢は～することです」。'),
])
unit('comp-opinion', '作文：自分の意見を述べる', [
    W('「中学生はスマートフォンを持つべきだ」に賛成か反対か、理由を一つつけて英語2〜3文で書こう。',
      ['I think junior high school students should have smartphones. They can contact their family easily. For example, they can call their parents when they are late.',
       'I don\'t think junior high school students should have smartphones. They may spend too much time on games.'],
      ['I think ～. / I don\'t think ～. で意見を最初に書いた', '理由を一つ書いた', 'For example, で例を足した（できれば）'] + CHECK_BASIC,
      '入試の英作文は「意見 → 理由 → 例」の順が基本です。'),
    W('「夏と冬、どちらが好きか」を理由をつけて英語2〜3文で書こう。',
      ['I like summer better than winter. I can swim in the sea. Also, summer vacation is long.'],
      ['I like A better than B. を使った', '理由を一つ以上書いた'] + CHECK_BASIC,
      '二つを比べるときは better than を使います。'),
    W('「朝ごはんは毎日食べるべきだ」についてあなたの意見を英語2〜3文で書こう。',
      ['I think we should eat breakfast every day. It gives us energy for the morning. We can study better.'],
      ['意見を I think で書いた', '理由を書いた'] + CHECK_BASIC,
      'should は「～すべきだ」。意見をはっきり言えます。'),
    O('私はそれはよい考えだと思います。', 'I think it is a good idea.', 'I think のあとは「主語＋動詞」。'),
    O('たとえば、私たちは英語で手紙を書けます。', 'For example, we can write letters in English.', 'For example, は例を出すときの合図。'),
])

# ---------------- 英検3級 ----------------
unit('eiken-r1', '英検3級：語い・文法', [
    B('（語い）冷蔵庫に牛乳はありますか。', 'Is there any milk in the ___?', 'refrigerator', 'library', 'garden', 'refrigerator＝冷蔵庫。牛乳がある場所。'),
    B('（語い）私は自分の部屋をそうじしなければならない。', 'I have to ___ my room.', 'clean', 'close', 'catch', 'clean＝そうじする。'),
    B('（語い）彼はとても有名な歌手です。', 'He is a very ___ singer.', 'famous', 'hungry', 'early', 'famous＝有名な。'),
    B('（熟語）私は日本の歴史に興味があります。', 'I am interested ___ Japanese history.', 'in', 'at', 'for', 'be interested in ～ で「～に興味がある」。'),
    B('（熟語）彼らは公園でお互いに話しました。', 'They talked to each ___ in the park.', 'other', 'another', 'one', 'each other＝お互い。'),
    B('（文法）その窓はケンによって割られました。', 'The window was ___ by Ken.', 'broken', 'broke', 'break', '受動態は be動詞＋過去分詞。break - broke - broken。'),
    B('（文法）私は5年間ずっとこの町に住んでいます。', 'I have lived in this town ___ five years.', 'for', 'since', 'during', '期間の長さは for。'),
    B('（文法）これは私が昨日買った本です。', 'This is the book ___ I bought yesterday.', 'which', 'who', 'where', '物を説明する関係代名詞は which。'),
])
unit('eiken-r2', '英検3級：会話文', [
    R('友だちとの会話', 'How was your trip to Kyoto?', 'It was great. I saw many temples.', 'I went there by train.', 'Yes, I did.', '「どうだった？」には感想で答える。'),
    R('店員と客', 'Can I help you?', 'Yes. I\'m looking for a T-shirt.', 'No, you can\'t.', 'I\'m fine, thank you.', '店員の決まり文句。探している物を言う。'),
    R('母と子', 'Have you finished your homework?', 'Not yet. I\'ll do it after dinner.', 'Yes, I do.', 'It\'s on the desk.', 'Have you ～? には「まだ」なら Not yet.'),
    R('電話で', 'Hello. May I speak to Emma?', 'Sorry, she\'s out now.', 'Yes, I\'m speaking English.', 'No, I don\'t speak.', '電話で相手がいないときの答え方。'),
    R('先生と生徒', 'Why were you late this morning?', 'Because I missed the bus.', 'At eight thirty.', 'By bus.', 'Why には Because で理由を答える。'),
    R('友だちとの会話', 'Shall we go to the movies this weekend?', 'Sounds good. How about Saturday?', 'Yes, I went yesterday.', 'No, it isn\'t.', '誘いを受けるときは Sounds good.'),
])
unit('eiken-r3', '英検3級：長文（Eメール・物語）', [
    RD('mail', 'Why did Mike write this e-mail?', 'To ask Kenta to come to a concert.', 'To tell Kenta about his new school.', 'To say sorry to Kenta.', '一つ目の段落に「コンサートに来ないか」とある。'),
    RD('mail', 'When is the concert?', 'Next Sunday afternoon.', 'Next Saturday morning.', 'This Friday evening.', 'Next Sunday at two o\'clock と書いてある。'),
    RD('mail', 'What will Mike bring?', 'Some drinks.', 'Two tickets.', 'His guitar.', 'I\'ll bring something to drink. とある。'),
    RD('story', 'What did Yuki find in the park?', 'A small dog.', 'A wallet.', 'A bicycle.', 'she found a small dog under a bench.'),
    RD('story', 'Why was the dog\'s owner happy?', 'Because Yuki brought the dog back.', 'Because Yuki bought a new dog.', 'Because the dog learned a trick.', '最後の段落で、飼い主が犬を見つけてもらって喜んだ。'),
    RD('story', 'What did Yuki decide to do?', 'To help at an animal shelter.', 'To buy a cat.', 'To move to a new town.', 'She decided to volunteer at an animal shelter.'),
], {
    'mail': {'title': 'Eメール（Mike から Kenta へ）', 'kind': 'read', 'lines': [
        [N, 'Hi Kenta,'],
        [N, 'My brother\'s band will have a concert at the city hall next Sunday at two o\'clock. Would you like to come with me? The tickets are free.'],
        [N, 'Let\'s meet at the station at one thirty. I\'ll bring something to drink.'],
        [N, 'Your friend, Mike']],
        'ja': 'マイクの兄のバンドが次の日曜2時に市役所でコンサートをする。いっしょに行かないか、チケットは無料。1時半に駅で会おう。飲み物はぼくが持っていく。'},
    'story': {'title': '物語：Yuki and the Dog', 'kind': 'read', 'lines': [
        [N, 'One Saturday morning, Yuki was walking in the park. Then she found a small dog under a bench. It looked tired and hungry.'],
        [N, 'Yuki gave it some water. She saw a name on its collar: "Choco." There was also a phone number.'],
        [N, 'Yuki called the number. An old man came to the park ten minutes later. "Choco! Thank you so much," he said. He was very happy because he looked for Choco all night.'],
        [N, 'That day, Yuki decided to volunteer at an animal shelter in her town.']],
        'ja': 'ユキは公園のベンチの下で小さな犬を見つけた。首輪の電話番号に電話すると、一晩中さがしていた飼い主のおじいさんが来て喜んだ。ユキは動物保護施設でボランティアをすることにした。'},
})
unit('eiken-w', '英検3級：ライティング', [
    W('QUESTION: What do you like to do on weekends?（理由を2つ、25〜35語で）',
      ['I like to play soccer with my friends on weekends. I have two reasons. First, it is good for my health. Second, I can talk with my friends a lot.'],
      ['質問に答える一文から始めた（I like to ～.）', '理由を2つ書いた（First, / Second,）', '25〜35語くらい'] + CHECK_BASIC,
      '英検3級の英作文は「答え → 理由2つ」。First, Second, を使うと分かりやすい。'),
    W('QUESTION: Which do you like better, summer or winter?（理由を2つ、25〜35語で）',
      ['I like winter better than summer. First, I like skiing with my family. Second, I can eat hot food like nabe. It is delicious.'],
      ['どちらが好きかを最初に書いた', '理由を2つ書いた', '25〜35語くらい'] + CHECK_BASIC,
      'I like A better than B. で始めて、理由を二つ。'),
    W('外国の友だちから「What is your favorite place in your town?」とメールで聞かれた。2〜3文で答えよう。',
      ['My favorite place is the river near my house. I often walk there with my dog. In spring, the cherry blossoms are beautiful.'],
      ['My favorite place is ～. で答えた', 'そこで何をするか書いた', 'もう一文、くわしい説明を足した'] + CHECK_BASIC,
      '質問の文をそのまま使って答えると書きやすい。'),
    O('理由は2つあります。', 'I have two reasons.', '理由を言う前の決まった言い方。'),
    O('第一に、それは健康によいです。', 'First, it is good for my health.', 'First, Second, で理由を並べる。'),
])
unit('eiken-l1', '英検3級：リスニング（会話の応答）', [
    LS('l1a', '最後の発言への応答として、いちばん合うものは？', 'Sure. Here you are.', 'Yes, I am.', 'It was fun.', '「消しゴムを借りていい？」への応答。'),
    LS('l1b', '最後の発言への応答として、いちばん合うものは？', 'At the library.', 'With my sister.', 'Last Monday.', 'Where で聞かれているので場所。'),
    LS('l1c', '最後の発言への応答として、いちばん合うものは？', 'That\'s too bad.', 'You\'re welcome.', 'Nice to meet you.', '「かぜをひいた」には That\'s too bad.'),
    LS('l1d', '最後の発言への応答として、いちばん合うものは？', 'For two hours.', 'At four.', 'By train.', 'How long で聞かれているので時間の長さ。'),
], {
    'l1a': {'title': '会話1', 'kind': 'listen', 'lines': [['sora', 'Oh no, I forgot my eraser.'], ['mio', 'What\'s wrong, Sora?'], ['sora', 'Can I borrow yours?']], 'ja': 'ソラ：消しゴムを忘れた。ミオ：どうしたの？ ソラ：君のを借りてもいい？'},
    'l1b': {'title': '会話2', 'kind': 'listen', 'lines': [['mio', 'I finished this book yesterday.'], ['sora', 'Is it interesting?'], ['mio', 'Yes. You should read it.'], ['sora', 'Where did you get it?']], 'ja': 'ミオ：きのうこの本を読み終えた。ソラ：おもしろい？ ミオ：うん、読むべきだよ。ソラ：どこで手に入れたの？'},
    'l1c': {'title': '会話3', 'kind': 'listen', 'lines': [['brown', 'Good morning, Mio. You look tired.'], ['mio', 'Good morning, Ms. Brown. I have a cold.']], 'ja': '先生：おはよう、ミオ。疲れているみたいね。ミオ：おはようございます。かぜをひいたんです。'},
    'l1d': {'title': '会話4', 'kind': 'listen', 'lines': [['sora', 'I practiced the drums yesterday.'], ['mio', 'Really? How long did you practice?']], 'ja': 'ソラ：きのうドラムを練習したよ。ミオ：本当？どのくらい練習したの？'},
})
unit('eiken-l2', '英検3級：リスニング（会話の内容）', [
    LS('l2a', 'Question: What will Mio do on Sunday?', 'She will go shopping with her mother.', 'She will play tennis.', 'She will visit Sora.', 'ミオは日曜に母と買い物に行くと言っている。'),
    LS('l2b', 'Question: How did Sora come to school today?', 'By bus.', 'By bike.', 'On foot.', '雨なので自転車でなくバスで来た。'),
    LS('l2c', 'Question: What time does the movie start?', 'At six fifteen.', 'At six.', 'At five fifty.', '6時ではなく6時15分だと言い直している。'),
    LS('l2d', 'Question: Why is Ms. Brown happy?', 'Her sister will visit Japan.', 'She got a new car.', 'Her students won a game.', 'Her sister is coming to Japan next week.'),
], {
    'l2a': {'title': '会話1', 'kind': 'listen', 'lines': [['sora', 'Mio, do you want to play tennis on Sunday?'], ['mio', 'Sorry, I\'m going shopping with my mother on Sunday. How about Saturday?'], ['sora', 'OK. Saturday is fine.']], 'ja': 'ソラ：日曜テニスしない？ ミオ：ごめん、日曜はお母さんと買い物。土曜はどう？ ソラ：いいよ。'},
    'l2b': {'title': '会話2', 'kind': 'listen', 'lines': [['mio', 'Did you come to school by bike today, Sora?'], ['sora', 'No. It was raining, so I took the bus.']], 'ja': 'ミオ：今日は自転車で来たの？ ソラ：ううん。雨だったからバスに乗った。'},
    'l2c': {'title': '会話3', 'kind': 'listen', 'lines': [['sora', 'The movie starts at six, right?'], ['mio', 'No, at six fifteen. Let\'s meet at five fifty.']], 'ja': 'ソラ：映画は6時に始まるんだよね？ ミオ：ちがう、6時15分。5時50分に会おう。'},
    'l2d': {'title': '会話4', 'kind': 'listen', 'lines': [['mio', 'You look happy, Ms. Brown.'], ['brown', 'Yes! My sister is coming to Japan next week. I haven\'t seen her for two years.']], 'ja': 'ミオ：うれしそうですね。先生：ええ！妹が来週日本に来るの。2年会っていないのよ。'},
})
unit('eiken-s', '英検3級：面接', [
    RD('card', '（音読のあと）According to the passage, why do many people like the zoo?', 'Because they can see animals from many countries.', 'Because it is near the station.', 'Because it is free.', '本文の because のあとをそのまま答える。'),
    RD('card', 'What do some families do at the zoo on weekends?', 'They have lunch together.', 'They buy pets.', 'They clean the zoo.', 'Some families have lunch together there on weekends.'),
    R('面接委員に聞かれた', 'What do you usually do after school?', 'I usually practice the guitar.', 'Yes, I usually do.', 'I went to school.', '自分のことを、主語と動詞のある文で答える。'),
    R('面接委員に聞かれた', 'Have you ever been to a zoo?', 'Yes, I have. I went to Ueno Zoo last year.', 'Yes, I do.', 'No, I wasn\'t.', 'Have you ever ～? には have / haven\'t で。'),
    R('面接委員に聞かれた（聞き取れなかった）', 'What kind of animals do you like?', 'Pardon?', 'Thank you.', 'Goodbye.', '聞き取れなければ Pardon? と聞き返してよい。'),
], {
    'card': {'title': '面接カード：The City Zoo', 'kind': 'read', 'lines': [[N, 'The city zoo is a popular place. Many people like it because they can see animals from many countries. Some families have lunch together there on weekends.']],
             'ja': '市立動物園は人気の場所。多くの国の動物が見られるので、多くの人が好き。週末にはそこで昼食をとる家族もいる。'},
})

# ---------------- 高校入試（総合）読解＆リスニング ----------------
SOGO = [
    # (本文キー, 本文の題, [本文], 訳, 読解の問い3つ, 聞き取りのキー, [会話], 訳, 聞き取りの問い2つ)
    ('s1', 'ケンのスピーチ：Volunteer Work', [
        'Last summer, I joined a volunteer activity at the beach near my town. We picked up a lot of plastic bottles and bags.',
        'At first, I thought it was boring. But an old man told me, "Many sea animals eat plastic and die." I was shocked.',
        'Now I always carry my own bag and bottle. Small actions can change the world.'],
     '去年の夏、海岸の清掃ボランティアに参加。最初は退屈だと思ったが、海の動物がプラスチックを食べて死ぬと聞いて驚いた。今はマイバッグと水筒を持ち歩く。小さな行動が世界を変える。',
     [('ケンは去年の夏、何をしましたか。', '海岸でごみを拾った', '海で泳ぎを習った', 'おじいさんの店を手伝った', '第1段落 picked up plastic bottles and bags。'),
      ('ケンが驚いたのはなぜですか。', '海の動物がプラスチックを食べて死ぬと聞いたから', 'ごみが少なかったから', 'おじいさんが有名だったから', 'I was shocked の直前の発言。'),
      ('ケンが今していることは？', 'マイバッグと水筒を持ち歩いている', '毎日海岸を掃除している', 'プラスチックの店で働いている', 'Now I always carry my own bag and bottle.')],
     'k1', [['mio', 'Sora, are you going to the library after school?'], ['sora', 'Yes. I have to return two books. Why?'], ['mio', 'Can you return this one for me, too? I have piano practice today.'], ['sora', 'Sure. No problem.']],
     'ミオ：放課後図書館に行く？ ソラ：うん、本を2冊返す。ミオ：これも返してくれる？今日はピアノの練習なの。ソラ：いいよ。',
     [('ミオがソラに頼んだことは？', '本を返すこと', 'ピアノを教えること', '本を2冊買うこと', 'Can you return this one for me? と頼んでいる。'),
      ('ミオが図書館に行けない理由は？', 'ピアノの練習があるから', 'かぜをひいたから', '図書館が休みだから', 'I have piano practice today.')]),
    ('s2', 'グラフの説明：Favorite Seasons', [
        'We asked 40 students in our class, "Which season do you like the best?"',
        'Summer was the most popular. Fifteen students chose it. Spring was second with twelve students. Ten students chose autumn, and only three students chose winter.',
        'Many students like summer because they can swim and enjoy summer festivals.'],
     'クラス40人に好きな季節を聞いた。夏15人、春12人、秋10人、冬3人。夏はプールや夏祭りが楽しめるので人気。',
     [('いちばん人気の季節は？', '夏', '春', '秋', 'Summer was the most popular.'),
      ('秋を選んだ生徒は何人？', '10人', '12人', '3人', 'Ten students chose autumn.'),
      ('夏が人気の理由として書かれているのは？', '泳いだり夏祭りを楽しめたりするから', '雪で遊べるから', '学校が早く終わるから', '最後の文の because 以下。')],
     'k2', [['brown', 'Attention, please. Tomorrow\'s sports day will start at nine. Please come to school by eight thirty.'], ['brown', 'If it rains, we will have classes as usual. Bring your lunch.']],
     '連絡です。明日の運動会は9時開始。8時半までに登校。雨ならふつうの授業。お弁当を持ってくること。',
     [('明日は何時までに学校に来ますか。', '8時30分', '9時', '8時', 'by eight thirty。9時は開始時刻。'),
      ('雨の場合はどうなりますか。', 'ふつうの授業になる', '運動会は次の日になる', '学校は休みになる', 'we will have classes as usual.')]),
    ('s3', 'Eメール：Emma から', [
        'Hi Aya, thank you for showing me around Kyoto last week. The temples were beautiful, and the tofu lunch was delicious.',
        'I took many pictures. I\'ll send some of them to you.',
        'Next time, please come to London. I want to show you my favorite museum.'],
     '先週は京都を案内してくれてありがとう。お寺がきれいで、とうふの昼食がおいしかった。写真を送るね。次はロンドンに来て。好きな博物館を案内したい。',
     [('エマは先週何をしましたか。', 'アヤに京都を案内してもらった', 'アヤにロンドンを案内した', '博物館で働いた', 'thank you for showing me around Kyoto。'),
      ('エマがアヤに送るものは？', '写真', 'とうふ', '博物館のチケット', 'I\'ll send some of them (pictures)。'),
      ('エマがしたいことは？', 'ロンドンで好きな博物館を見せること', '京都にもう一度行くこと', 'とうふ料理を習うこと', 'I want to show you my favorite museum.')],
     'k3', [['you', 'Excuse me. How can I get to the city museum?'], ['mio', 'Take the green line and get off at the third station. It\'s next to the station.'], ['you', 'Thank you.']],
     'あなた：市立博物館への行き方は？ ミオ：緑の線で3つ目の駅で降りて。駅の隣だよ。',
     [('博物館へはどう行きますか。', '緑の線に乗って3つ目の駅で降りる', '青い線に乗って2つ目で降りる', '駅から歩いて30分', 'Take the green line and get off at the third station.'),
      ('博物館はどこにありますか。', '駅の隣', '公園の中', '学校の前', 'It\'s next to the station.')]),
    ('s4', '物語：The Last Practice', [
        'Taku was the captain of the soccer team. Before the last game, he hurt his leg and could not play.',
        'He was sad, but he did not stop going to practice. He carried water and talked to the younger players.',
        'On the day of the game, the team won. The players said, "We won because Taku helped us." Taku learned that there are many ways to help a team.'],
     'タクはサッカー部の主将。最後の試合の前に足をけがした。落ち込んだが練習には行き続け、水を運び後輩に声をかけた。チームは勝ち、選手たちはタクのおかげだと言った。チームを助ける方法はたくさんあると学んだ。',
     [('タクが試合に出られなかった理由は？', '足をけがしたから', '練習を休んだから', '別の学校に移ったから', 'he hurt his leg and could not play.'),
      ('けがのあと、タクがしたことは？', '水を運んだり後輩に話しかけたりした', '家で休んでいた', '別の部活に入った', '第2段落。'),
      ('タクが学んだことは？', 'チームを助ける方法はたくさんある', '試合に勝つことがいちばん大切だ', 'けがは早く治る', '最後の文。')],
     'k4', [['sora', 'Mio, what are you going to do this weekend?'], ['mio', 'I\'m going to visit my grandmother in Nagano. We\'re going to make soba together.'], ['sora', 'That sounds fun!']],
     'ソラ：週末は何する？ ミオ：長野のおばあちゃんの家に行く。いっしょにそばを作るの。',
     [('ミオは週末どこへ行きますか。', '長野', '名古屋', '奈良', 'visit my grandmother in Nagano。'),
      ('ミオは祖母と何をしますか。', 'そばを作る', '山に登る', '買い物をする', 'We\'re going to make soba together.')]),
    ('s5', 'お知らせ：Summer English Camp', [
        'Summer English Camp for junior high school students!',
        'Date: August 3 to August 5. Place: Green Hill Park. Price: 5,000 yen (lunch included).',
        'You will cook, play games, and talk with teachers from five countries. Please sign up by July 20 at the school office.'],
     '中学生のための夏の英語キャンプ。8月3日〜5日、グリーンヒル公園で。5000円（昼食つき）。料理・ゲーム・5か国の先生との会話。7月20日までに職員室で申しこみ。',
     [('キャンプは何日間ありますか。', '3日間', '5日間', '2日間', '8月3日から5日まで。'),
      ('料金にふくまれているものは？', '昼食', 'バス代', '宿泊代のみ', 'lunch included。'),
      ('申しこみのしめ切りは？', '7月20日', '8月3日', '8月5日', 'sign up by July 20。')],
     'k5', [['mio', 'Excuse me. I\'d like two tickets for the concert.'], ['brown', 'Adult or student?'], ['mio', 'Students, please.'], ['brown', 'That\'s 800 yen each, so 1,600 yen in total.']],
     'ミオ：コンサートのチケットを2枚。係：大人？学生？ ミオ：学生で。係：1枚800円、合計1600円です。',
     [('ミオはチケットを何枚買いますか。', '2枚', '1枚', '3枚', 'two tickets。'),
      ('合計はいくらですか。', '1,600円', '800円', '1,800円', '800円が2枚で1600円。')]),
    ('s6', 'スピーチ：My Grandfather', [
        'My grandfather is eighty years old, but he works in his rice field every day.',
        'He says, "Working is my health." Last fall, I helped him with the rice harvest. It was very hard work.',
        'After that, I started to leave no rice in my bowl. I understand how hard farmers work.'],
     '祖父は80歳だが毎日田んぼで働く。「働くことが健康だ」と言う。去年の秋に稲刈りを手伝って大変だった。それからご飯を残さなくなった。農家の大変さがわかった。',
     [('祖父が毎日していることは？', '田んぼで働く', '散歩する', '料理をする', 'he works in his rice field every day.'),
      ('話し手が去年の秋にしたことは？', '稲刈りを手伝った', '祖父と旅行した', '米を売った', 'I helped him with the rice harvest.'),
      ('話し手が変わったことは？', 'ご飯を残さなくなった', '毎日田んぼに行くようになった', '農家になると決めた', 'I started to leave no rice in my bowl.')],
     'k6', [['brown', 'Good morning, everyone. Today\'s weather: it will be sunny in the morning, but it will start raining around three in the afternoon. Don\'t forget your umbrella.']],
     '天気：午前は晴れ、午後3時ごろから雨。かさを忘れずに。',
     [('雨が降り始めるのは何時ごろ？', '午後3時ごろ', '午前中', '夜9時ごろ', 'around three in the afternoon。'),
      ('話し手のアドバイスは？', 'かさを持っていく', '早く帰る', '上着を着る', 'Don\'t forget your umbrella.')]),
    ('s7', '会話文：Choosing a Gift', [
        'Mio: Sora, I want to buy a birthday present for Ms. Brown. Do you have any ideas?',
        'Sora: How about flowers? She likes plants. She has many in the teachers\' room.',
        'Mio: Good idea! But flowers don\'t last long. A small plant may be better.',
        'Sora: You\'re right. Let\'s go to the flower shop near the station after school.'],
     'ミオは先生へのプレゼントを相談。ソラは花を提案。ミオは長持ちしないので小さな鉢植えがいいと言い、放課後に駅近くの花屋へ行くことに。',
     [('二人はだれへのプレゼントを選んでいますか。', 'ブラウン先生', 'ソラの母', 'ミオの友だち', 'present for Ms. Brown。'),
      ('ミオが鉢植えの方がよいと言った理由は？', '花は長持ちしないから', '鉢植えの方が安いから', '先生が花を嫌いだから', 'flowers don\'t last long。'),
      ('二人は放課後どこへ行きますか。', '駅近くの花屋', '職員室', 'デパート', 'the flower shop near the station。')],
     'k7', [['sora', 'Hello, this is Sora. Is Mio there?'], ['brown', 'Sorry, she\'s taking a bath now. Shall I take a message?'], ['sora', 'Yes, please. Please tell her to bring her guitar tomorrow.']],
     'ソラ：ミオはいますか。家の人：今お風呂なの。伝言は？ ソラ：明日ギターを持ってくるよう伝えてください。',
     [('ミオはなぜ電話に出られませんか。', 'お風呂に入っているから', '出かけているから', '寝ているから', 'she\'s taking a bath now。'),
      ('ソラの伝言は？', '明日ギターを持ってくること', '明日学校を休むこと', '電話をかけ直すこと', 'tell her to bring her guitar tomorrow。')]),
    ('s8', '説明文：Sleep', [
        'Sleep is very important for young people. Doctors say junior high school students need about nine hours of sleep.',
        'However, many students go to bed late because they use smartphones at night.',
        'The light from screens makes it hard to sleep. So, it is a good idea to stop using smartphones one hour before bed.'],
     '睡眠は若者に大切。中学生は約9時間必要。しかし夜スマートフォンを使うため遅く寝る生徒が多い。画面の光で眠りにくくなるので、寝る1時間前に使うのをやめるとよい。',
     [('医者によると中学生に必要な睡眠は？', '約9時間', '約7時間', '約6時間', 'about nine hours of sleep。'),
      ('多くの生徒が遅く寝る理由は？', '夜にスマートフォンを使うから', '宿題が多いから', '部活が遅く終わるから', 'because they use smartphones at night。'),
      ('筆者の提案は？', '寝る1時間前にスマートフォンをやめる', '昼寝をする', '朝早く起きる', '最後の文。')],
     'k8', [['mio', 'Which bus goes to the stadium?'], ['sora', 'Bus number five. But it only comes every thirty minutes. The next one is at two forty.']],
     'ミオ：スタジアム行きのバスは？ ソラ：5番。でも30分に1本。次は2時40分。',
     [('スタジアム行きは何番のバス？', '5番', '15番', '3番', 'Bus number five。'),
      ('次のバスは何時？', '2時40分', '2時30分', '3時', 'The next one is at two forty。')]),
    ('s9', 'スピーチ：Studying Abroad', [
        'Last year, I studied in Australia for three weeks. I stayed with a host family.',
        'At first, I couldn\'t understand their English. But my host mother always spoke slowly and used gestures.',
        'By the end of my stay, I could talk about many things with them. I learned that we don\'t have to be perfect to communicate.'],
     '去年オーストラリアに3週間留学しホームステイ。最初は英語がわからなかったが、ホストマザーがゆっくり話し身ぶりを使ってくれた。最後には色々話せた。完璧でなくても伝え合えると学んだ。',
     [('話し手はオーストラリアにどのくらいいましたか。', '3週間', '3か月', '1年', 'for three weeks。'),
      ('ホストマザーがしてくれたことは？', 'ゆっくり話し身ぶりを使った', '日本語を話した', '英語の授業をした', '第2段落。'),
      ('話し手が学んだことは？', '完璧でなくても伝え合える', '英語は難しすぎる', '留学は長い方がよい', '最後の文。')],
     'k9', [['brown', 'Class, please open your textbooks to page forty-two. We will read the story about the old bridge. Then, please answer the questions in your notebook.']],
     '先生：教科書42ページを開いて。古い橋の物語を読みます。そのあとノートに問題の答えを書いて。',
     [('開くのは何ページ？', '42ページ', '24ページ', '40ページ', 'page forty-two。'),
      ('物語を読んだあとにすることは？', 'ノートに問題の答えを書く', '橋の絵をかく', '音読の練習をする', 'answer the questions in your notebook。')]),
    ('s10', '説明文：Japanese Food Abroad', [
        'Japanese food is popular around the world now. You can find sushi restaurants in many cities in America and Europe.',
        'But some dishes have changed. For example, the "California roll" was made in America. It has avocado in it.',
        'Food changes when it travels to new places. That is one of the interesting things about food culture.'],
     '和食は世界中で人気。欧米の多くの都市にすし店がある。だが変わった料理もある。カリフォルニアロールはアメリカで作られ、アボカドが入っている。食べ物は新しい土地で変わる。それが食文化のおもしろさ。',
     [('カリフォルニアロールはどこで作られましたか。', 'アメリカ', '日本', 'ヨーロッパ', 'was made in America。'),
      ('カリフォルニアロールに入っているものは？', 'アボカド', 'トマト', 'チーズだけ', 'It has avocado in it。'),
      ('筆者が言いたいことは？', '食べ物は新しい土地で変わる', '和食は変えてはいけない', 'すしはアメリカの料理だ', '最後の段落。')],
     'k10', [['sora', 'I\'m going to the bookstore. Do you need anything?'], ['mio', 'Yes. Could you buy a notebook for me? A blue one, please.'], ['sora', 'OK. A blue notebook.']],
     'ソラ：本屋に行くけど何かいる？ ミオ：ノートを買ってきて。青いのを。',
     [('ソラはどこへ行きますか。', '本屋', '文房具屋', '図書館', 'I\'m going to the bookstore。'),
      ('ミオが頼んだものは？', '青いノート', '赤いペン', '辞書', 'A blue one (notebook)。')]),
    ('s11', 'スピーチ：Saying "Thank You"', [
        'Every morning, a man cleans the street in front of our school. I passed him many times, but I never talked to him.',
        'One day, I said, "Thank you for cleaning." He smiled and said, "You made my day."',
        'Since then, we say hello every morning. A few words can make people happy.'],
     '毎朝学校の前の道をそうじする男性がいる。何度も通りすぎたが話したことはなかった。ある日「そうじしてくれてありがとう」と言うと、笑って喜んでくれた。それから毎朝あいさつする。少しの言葉で人は幸せになれる。',
     [('男性は毎朝何をしていますか。', '学校の前の道をそうじしている', '生徒に話しかけている', 'バスを運転している', 'cleans the street in front of our school。'),
      ('話し手が男性に言ったことは？', 'そうじのお礼', '道をたずねた', '名前をたずねた', 'Thank you for cleaning。'),
      ('このスピーチで伝えたいことは？', '少しの言葉で人を幸せにできる', '道はきれいにすべきだ', '早起きは大切だ', '最後の文。')],
     'k11', [['mio', 'Sora, how was the math test?'], ['sora', 'Not bad. I got seventy-five. Last time I got sixty, so I\'m happy.']],
     'ミオ：数学のテストどうだった？ ソラ：まあまあ。75点。前は60点だったからうれしい。',
     [('ソラの今回の点数は？', '75点', '60点', '65点', 'I got seventy-five。'),
      ('ソラがうれしい理由は？', '前回より点が上がったから', '満点だったから', 'テストが中止になったから', '前回は60点。')]),
    ('s12', '説明文：Bicycles in the Netherlands', [
        'In the Netherlands, there are more bicycles than people. Many people ride bikes to work and school.',
        'The country is flat, so riding a bike is easy. There are also many bike roads, which are safe.',
        'Riding bikes is good for health and for the environment. Some cities in Japan are trying to learn from the Netherlands.'],
     'オランダでは人より自転車が多く、通勤・通学に使う。国が平らで乗りやすく、安全な自転車道も多い。健康にも環境にもよい。日本の都市にもオランダから学ぼうとしているところがある。',
     [('オランダで自転車に乗りやすい理由は？', '国が平らだから', '自転車が安いから', '車が禁止だから', 'The country is flat。'),
      ('自転車道について書かれていることは？', '数が多く安全', '少なくて危ない', 'お金がかかる', 'many bike roads, which are safe。'),
      ('日本のいくつかの都市がしていることは？', 'オランダから学ぼうとしている', '自転車を禁止している', '自転車を輸出している', '最後の文。')],
     'k12', [['brown', 'Here is some information about the school trip. We will leave school at seven a.m. on Monday and come back on Wednesday evening. Please bring a jacket because it will be cold in the mountains.']],
     '修学旅行の連絡：月曜の朝7時に出発し水曜の夜に戻る。山は寒いので上着を持ってくること。',
     [('修学旅行は何日間ですか。', '3日間（月〜水）', '2日間', '5日間', '月曜から水曜まで。'),
      ('持ってくるように言われたものは？', '上着', 'かさ', 'お弁当', 'Please bring a jacket。')]),
]
for k, (pk, ptitle, paras, pja, rqs, lk, lines, lja, lqs) in enumerate(SOGO, 1):
    qs = [RD(pk, *q) for q in rqs] + [LS(lk, *q) for q in lqs]
    unit(f'sogo{k}', f'高校入試対策：読解＆リスニング {k}', qs, {
        pk: {'title': ptitle, 'kind': 'read', 'lines': [[N, p] for p in paras], 'ja': pja},
        lk: {'title': 'リスニング', 'kind': 'listen', 'lines': lines, 'ja': lja}})

WRITE_SOGO = [
    ('学校に新しくできるとよいと思う施設を一つ選び、理由とともに英語3文で書こう。',
     ['I think our school should have a big library. We can read many kinds of books there. Also, we can study quietly after school.'],
     ['I think our school should have ～. で始めた', '理由を2つ書いた（Also, を使う）']),
    ('外国から来た生徒に、あなたの町のおすすめの場所を英語3文で紹介しよう。',
     ['You should visit Sakura Park. It has a lot of cherry trees. In April, many people enjoy picnics there.'],
     ['You should visit ～. で始めた', 'どんな場所か書いた', 'いつ・何ができるか書いた']),
    ('「本を読むなら紙の本と電子書籍のどちらがよいか」あなたの考えを理由とともに英語3文で書こう。',
     ['I like paper books better. I can easily write notes in them. Also, my eyes don\'t get tired.'],
     ['どちらがよいかを最初に書いた', '理由を2つ書いた']),
    ('中学校生活でいちばん心に残っていることを英語3文で書こう。',
     ['The best memory of my junior high school life is the chorus contest. We practiced hard every day. We didn\'t win, but I was proud of my class.'],
     ['The best memory of ～ is ～. で始めた', 'したことを過去形で書いた', '気持ちを書いた']),
    ('友だちから「英語を勉強するいちばんよい方法は？」と聞かれた。あなたの考えを英語3文で答えよう。',
     ['I think listening to English songs is a good way. You can learn new words naturally. Also, it is fun.'],
     ['I think ～ is a good way. で答えた', '理由を2つ書いた']),
]
USEFUL = [
    O('それには二つの理由があります。', 'There are two reasons for that.', '理由を言う前の言い方。'),
    O('まず、それはおもしろいです。', 'First, it is interesting.', 'First, で一つ目の理由。'),
    O('また、それは役に立ちます。', 'Also, it is useful.', 'Also, で理由を足す。'),
    O('だから私はそれがいいと思います。', 'So I think it is good.', 'So で結論。'),
    O('私はその考えに賛成です。', 'I agree with the idea.', 'agree with ～ で「～に賛成」。'),
    O('私はその考えに反対です。', 'I disagree with the idea.', 'disagree with ～ で「～に反対」。'),
    O('私の考えでは、早寝が大切です。', 'In my opinion, going to bed early is important.', 'In my opinion, ＝私の考えでは。'),
    O('たとえば、毎日英語の歌を聞けます。', 'For example, you can listen to English songs every day.', 'For example, で具体例。'),
    O('一方で、それには少しお金がかかります。', 'On the other hand, it costs some money.', 'On the other hand, で反対の面。'),
    O('結論として、私はそれをすすめます。', 'In conclusion, I recommend it.', 'In conclusion, でまとめ。'),
]
for k, (task, model, chk) in enumerate(WRITE_SOGO, 1):
    unit(f'sogo-w{k}', f'高校入試対策：英作文 {k}', [
        W(task, model, chk + CHECK_BASIC, '入試の英作文は「意見（答え）→ 理由 → 例やまとめ」。3文でまとまれば十分です。'),
        USEFUL[(k - 1) * 2], USEFUL[(k - 1) * 2 + 1],
        W('上と同じ課題を、別の理由で書き直してみよう。', model, ['最初とちがう理由を書いた'] + CHECK_BASIC, '同じ課題を条件を変えて書き直すと、使える表現が増えます。'),
    ])
