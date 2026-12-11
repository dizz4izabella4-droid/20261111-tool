#!/usr/bin/env python3
"""聞き流しモード用の語彙表 content/vocab-listen.json を作る。

材料：addons/vocab-quest.html の WORDS（中学45語）＋ content/vocab-extra.json（高校・ネイティブ）。
各語に「ジャンル」を付ける。ジャンルは、日本語の意味（ja）に含まれる言葉と、
下の英単語リスト（GENRE_WORDS）で決める。どちらにも当たらない語は、品詞で
「動作・できごと」「性質・ようす」「ことがら・考え」に振り分ける。
・機械的な分類なので、細かい食い違いは GENRE_WORDS に足して直す（足したら再実行）。
・語を足したら、このスクリプトを再実行する。
使い方： python3 hokago-eigo/tools/build_vocab_listen.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ジャンル（表示順）。id, 表示名
GENRES = [
    ('nature', '自然・動植物・天気'),
    ('science', '科学・技術・宇宙'),
    ('body', '体・健康・医療'),
    ('people', '人・気持ち・性格'),
    ('life', '家庭・食べ物・くらし'),
    ('school', '学校・学び・ことば'),
    ('work', '仕事・お金・経済'),
    ('society', '社会・政治・法律・戦争'),
    ('culture', '文化・芸術・歴史・宗教'),
    ('place', '場所・乗り物・旅'),
    ('think', '考える・伝える（動詞）'),
    ('action', '動く・変える・行う（動詞）'),
    ('quality', '性質・ようす（形容詞・副詞）'),
    ('idea', 'ことがら・考え（名詞）'),
]

# 意味（日本語）に含まれる言葉で決める。上から順に当たったものを採用。
JA_RULES = [
    ('body', r'体|身体|脳|心臓|肺|胃|腎|血|骨格|筋肉|皮膚|病|医者|医療|薬|治す|治療|けが|傷あと|症状|健康|看護|手術する|細胞|遺伝|栄養|のど|あご|ひざ|胸|腰|手首|つま先|親指|舌|あばら|妊娠|ウイルス|ワクチン|流行病|感染|伝染|疲労|めまい|食欲|飢え|息|汗|耳|目の見えない|歯|虫歯'),
    ('nature', r'動物|鳥|魚|虫|昆虫|ヘビ|クモ|ウサギ|ネコ|犬|牛|馬|羊|サケ|アザラシ|クジラ|哺乳|植物|花|森|草|雑草|茎|葉|畑|作物|穀物|小麦|米|天気|雨|雪|強い風|嵐|雷|稲妻|洪水|干ばつ|地震|火山|気候|気温|湿|海|川|湖|池|山|谷|島|岸|浜|岩|砂|氷河|洞窟|砂漠|大陸|惑星|月|太陽|星|空|雲|霧|波|潮|水平線|自然|生態|環境|絶滅|化石|巣|群れ|獣|岩礁|牧草|牧場|野生|熱帯|極地|日の出|日没|夜明け|季節'),
    ('science', r'科学|技術|原子|分子|粒子|酸素|水素|元素|化学の|物理|重力|磁石|放射|レーザー|レーダー|衛星|宇宙|ロケット|実験|理論|仮説|電気|電子|エネルギー|燃料|機械|エンジン|モーター|コンピュータ|デジタル|データ|ネットワーク|インターネット|ロボット|人工|発明|装置|望遠鏡|レンズ|摩擦|密度|直径|金属|鋼|プラスチック|データベース|ウェブ'),
    ('school', r'学校|学び|学業|学問|授業|教育|教える|生徒|先生|試験|宿題|辞書|語彙|文法|単語|文章|文学|小説|物語|作文|言語|方言|発音|なまり|翻訳|数学|算数|科目|成績|卒業|入学|大学|図書|ノート|教科|講義|研究|論文|知識|教授|校長|幼稚園|記憶|暗記|暗唱'),
    ('work', r'仕事|職業|職員|会社|企業|事業|商業|商品|店|売る|買う|価格|値段|費用|料金|運賃|給料|賃金|収入|お金|財産|経済|金融|銀行|預|借|貸|ローン|税|予算|請求|領収|契約|雇|従業員|労働|工場|製造|産業|取引|貿易|輸出|輸入|市場|顧客|客|代理店|投資|保険|年金|不況|インフレ|通貨|資本|経営|事務|秘書|書類|在庫'),
    ('society', r'政府|政治|政策|国家|議会|議員|大臣|首相|大統領|選挙|投票|民主|法律|法|憲法|裁判|判決|有罪|無罪|犯罪|罪|警察|逮捕|刑務所|戦争|戦|兵|軍|武器|爆弾|平和|同盟|条約|革命|権利|平等|市民|住民|人口|移民|民族|当局|委員|公共|福祉|抗議|暴力|殺人|泥棒|女王|皇帝|帝国|統治|主権|連邦'),
    ('culture', r'文化|芸術|美術|絵|彫刻|音楽|楽器|旋律|歌|劇|映画|劇場|ダンス|踊り|祭|伝統|歴史|古代|宗教|神聖|神社|教会|祈|信仰|天国|魂|神話|伝説|寓話|博物館|美術館|遺産|儀式|風習|衣装|詩人|作家|著者'),
    ('life', r'家|部屋|台所|食べ|飲み物|料理|ご飯|パン|肉|野菜|果物|菓子|デザート|砂糖|塩|味|皿|カップ|かご|鍋|服|靴|帽子|ドレス|シャツ|制服|布地|絹|綿|羊毛|革|家具|いす|ベッド|傘|かばん|財布|時計|電話|ごみ|朝食|昼食|夕食|食事|家族|母|父|兄|姉|弟|妹|おじ|おば|おい|めい|夫|妻|結婚|赤ん坊|住宅|家賃|庭|カーテン|ランプ|はしご|縄|ひも|糸|針|くぎ|金づち|道具|鏡'),
    ('place', r'場所|駅|空港|港|道|通り|橋|交差点|広場|公園|建物|塔|城|宮殿|門|入口|出口|階段|電車|列車|バス|船|飛行機|自転車|地下鉄|運転|旅|観光|ホテル|地図|国境|郊外|住所|地域|地方|郡|辺境|行楽|小屋|トンネル|ホーム|乗客|荷物|乗り物|車輪'),
    ('people', r'男性|女性|少年|少女|友|仲間|恋|愛|気持ち|感情|喜び|楽しい|悲し|怒り|恐|不安|驚|恥|誇り|嫉妬|うらや|性格|優しい|親切|勇気|やる気|意欲|熱意|満足|失望|孤独|寂しい|退屈|心配|緊張|尊敬|信頼|憎|同情|慈悲|感謝|態度|礼儀|頑固|賢い|愚か|正直|勤勉|短気|気前|ためらう|あいさつ|口論|冗談|ユーモア'),
]

# 英単語で直接指定（日本語の意味では決めにくい語・当たり損ねを直す）
GENRE_WORDS = {
    'nature': 'bird fish insect snake spider rabbit cat dog cow horse sheep salmon seal whale tiger lion bat ant bee fox deer bear flower tree forest grass weed seed root stem leaf crop grain wheat rice weather rain snow wind storm thunder lightning flood drought earthquake volcano climate sea ocean river lake pond mountain valley island shore beach rock sand soil glacier cave desert continent planet moon sun star sky cloud fog wave tide horizon ecology fossil nest herd flock reef meadow pasture jungle wild tropical polar sunrise sunset dawn season spring summer autumn winter snowy rainy windy cloudy sunny breeze mist frost dew harvest cultivate irrigate habitat species extinct creature mammal breed hatch mild damp humid moist',
    'science': 'atom molecule particle oxygen hydrogen element chemical physics gravity magnet radiation laser radar satellite spacecraft experiment theory hypothesis electric electricity energy fuel machine engine motor technology digital data database network internet robot artificial telescope lens friction density diameter liquid metal iron steel plastic rubber gene cell biology laboratory solar nuclear vacuum virus vaccine pump',
    'body': 'brain heart lung kidney stomach blood bone muscle skin cancer disease illness symptom injury wound cure heal surgeon nurse clinic prescription pregnant fatigue dizzy appetite hunger thirst breath sweat nerve throat chest waist wrist knee thumb toe tongue jaw rib palm limb sore deaf blind therapy digest nutrition protein diet',
    'people': 'friend enemy rival partner companion stranger guest host neighbor hero tyrant widow bride prince queen king emperor lord servant slave pilgrim monk priest veteran twin ally victim witness',
    'work': 'job career profession salary wage income fee fare tax budget debt loan mortgage bill receipt credit cost price profit revenue payment pension insurance bank commercial industry enterprise factory company firm employee employer client customer tenant retail market trade stock fund finance fiscal economy economic inflation recession bargain deposit currency secretary agency commission contract inventory freight cargo',
    'society': 'government politics political policy nation national country state federal congress senate parliament council minister premier president election vote democracy law legal legislation constitution court judge jury verdict guilty innocent crime criminal police arrest prison jail murder thief war battle army navy soldier weapon bomb rifle sword peace treaty alliance revolution rebel regime empire kingdom republic citizen resident population immigrant ethnic authority committee welfare protest violence violent riot mob',
    'culture': 'culture cultural art artist painting portrait sculpture gallery museum music melody orchestra instrument drama theater film movie dance festival tradition ceremony custom history historic ancient era legend myth fable tale religion religious holy sacred temple shrine church heaven soul spirit prayer pray worship literature poet poem verse costume ornament jewel pearl',
    'life': 'home house room kitchen meal breakfast lunch supper dinner dessert bread meat vegetable fruit sauce flour sugar toast cotton silk wool leather fabric cloth furniture curtain lamp ladder rope string thread needle nail hammer tool tank pipe tube jar bottle envelope parcel package towel soap umbrella bag clothes dress uniform shoe hat glove sleeve pocket belt household grocery recipe oven garbage',
    'place': 'airport station platform harbor port bridge junction avenue lane highway road path trail route track tunnel square corner entrance exit stair tower castle palace fort cabin lodge resort hotel passenger vehicle truck van wagon bus train subway ship vessel boat plane aircraft bicycle taxi border frontier coast region district county suburb urban rural abroad overseas journey voyage tour trip travel',
    'school': 'school college university student pupil professor principal lecture lesson subject exam examination homework dictionary vocabulary grammar sentence verb noun passage chapter essay novel literature accent dialect pronounce translate scholar scholarship academic kindergarten knowledge memorize recite diary pamphlet editor edition',
}
_WORD2GENRE = {}
for g, ws in GENRE_WORDS.items():
    for w in ws.split():
        _WORD2GENRE[w] = g

# 高校語などの抽象名詞が「ことがら・考え」へ落ちる前に、先に当てたい語
FORCE = {
    'rabbit':'nature','pirate':'society','territory':'society','heap':'idea','channel':'life','type':'idea','eccentric':'people','verbal':'school','foundation':'idea','mild':'quality','wild':'nature','fluid':'science','solid':'science','damage':'action','operate':'action','overall':'quality','vulnerable':'quality','treat':'action','under the weather':'body','get over':'action','exercise':'body','train':'action','fate':'idea','zone':'place','journal':'school','overcome':'action','spectator':'culture','firm':'work','charge':'work','state':'society','opponent':'people','method':'idea','decorum':'people','access':'idea','prodigy':'people','habit':'life','compose':'culture','mental':'quality','address':'action','perform':'culture','celebrate':'action','instrument':'culture','substitute':'idea','figure':'idea','couple':'people','fulfill':'action','swallow':'action','tough':'quality','settle':'action','guideline':'idea','sophisticated':'quality','hobby':'life','speculate':'action','guess':'action','measure':'action','element':'science','discover':'action','serendipity':'idea','predict':'action','formula':'science','detect':'action','virus':'body','vaccine':'body','sentence':'school','addition':'school','scenario':'idea','department':'work','tutor':'school','benefit':'idea','sail':'place','cultivate':'action','nation':'society','rebel':'action','violent':'quality','peace':'society',
    'ambition': 'people', 'anger': 'people', 'anxiety': 'people', 'courage': 'people', 'envy': 'people',
    'jealous': 'people', 'passion': 'people', 'pride': 'people', 'sympathy': 'people', 'grief': 'people',
    'sorrow': 'people', 'delight': 'people', 'joy': 'people', 'shame': 'people', 'terror': 'people',
    'horror': 'people', 'enthusiasm': 'people', 'confidence': 'people', 'conscience': 'people',
    'patient': 'body', 'medical': 'body', 'medicine': 'body', 'health': 'body', 'infect': 'body',
    'infant': 'people', 'adolescent': 'people', 'adult': 'people', 'elderly': 'people', 'junior': 'school',
    'senior': 'school', 'master': 'school', 'quote': 'school', 'publish': 'school', 'edit': 'school',
    'document': 'work', 'currency': 'work', 'purchase': 'work', 'supply': 'work', 'staff': 'work',
    'recruit': 'work', 'employ': 'work', 'quit': 'work', 'retire': 'work', 'resign': 'work',
    'tax': 'work', 'invest': 'work', 'earn': 'work', 'afford': 'work', 'budget': 'work',
    'agriculture': 'nature', 'harvest': 'nature', 'landscape': 'nature', 'mineral': 'nature',
    'migrate': 'nature', 'orbit': 'science', 'simulate': 'science', 'formula': 'science',
    'device': 'science', 'install': 'science', 'monitor': 'science', 'experiment': 'science',
    'launch': 'science', 'detect': 'science', 'extract': 'science',
}


def load_quest_words():
    src = open(os.path.join(ROOT, 'addons', 'vocab-quest.html'), encoding='utf-8').read()
    out = []
    for m in re.finditer(r'\{\s*id:\s*"(w\d+)",\s*char:\s*"(\w+)",\s*w:\s*"([^"]+)",\s*pos:\s*"([^"]*)",\s*ja:\s*"([^"]*)",\s*ex:\s*"((?:[^"\\]|\\.)*)",\s*exJa:\s*"((?:[^"\\]|\\.)*)"', src):
        i, ch, w, pos, ja, ex, exja = m.groups()
        out.append({'id': i, 'lv': 'chu', 'char': ch, 'w': w, 'pos': pos, 'ja': ja, 'ex': ex, 'exJa': exja})
    return out


def genre_of(it):
    w = it['w'].lower()
    if w in FORCE:
        return FORCE[w]
    if w in _WORD2GENRE:
        return _WORD2GENRE[w]
    ja = it['ja']
    for g, pat in JA_RULES:
        if re.search(pat, ja):
            return g
    pos = it['pos']
    if pos.startswith('動詞'):
        if re.search(r'考|思|知|理解|認|判断|決|説明|議論|主張|示|伝|話|言|尋|答|予想|予測|推測|疑|信|想像|期待|願|望|覚|忘|気づ|比べ|評価|分析|検討|解釈|証明|確認|約束|命令|頼|勧|提案|批判|同意|反対|賛成|選', it['ja']):
            return 'think'
        return 'action'
    if pos.startswith('形容詞') or pos.startswith('副詞') or pos.startswith('前置詞') or pos.startswith('接続詞'):
        return 'quality'
    return 'idea'


def main():
    items = load_quest_words()
    if len(items) < 40:
        print('中学の語を読み取れませんでした', len(items)); sys.exit(1)
    extra = json.load(open(os.path.join(ROOT, 'content', 'vocab-extra.json'), encoding='utf-8'))
    for lv in extra['levels']:
        for w in lv['words']:
            items.append({'id': w['id'], 'lv': lv['id'], 'char': w['char'], 'w': w['w'], 'pos': w['pos'],
                          'ja': w['ja'], 'ex': w['ex'], 'exJa': w['exJa']})
    for it in items:
        it['g'] = genre_of(it)
    out = {'genres': [{'id': i, 'name': n} for i, n in GENRES], 'words': items}
    p = os.path.join(ROOT, 'content', 'vocab-listen.json')
    with open(p, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    cnt = {}
    for it in items:
        cnt[(it['g'])] = cnt.get(it['g'], 0) + 1
    print(len(items), '語 →', p)
    for i, n in GENRES:
        print(f'  {n}: {cnt.get(i, 0)}')


if __name__ == '__main__':
    main()
