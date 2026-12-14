#!/usr/bin/env python3
"""ミオ・ソラと予定を決める会話（addons/plan-talk.html）の教材を作る。 python3 hokago-eigo/tools/build_plan_talk.py
相手だけが知っている予定を聞き出して、曜日と時刻を決め、最後に確認の一文を作る（情報のすき間を埋める会話）。
台詞はここで全部書き出す（画面はこのJSONの文だけを使うので、声の一覧と必ず一致する）。"""
import json, pathlib, random
ROOT = pathlib.Path(__file__).resolve().parents[1]
JA_DAY = {'Monday': '月曜', 'Tuesday': '火曜', 'Wednesday': '水曜', 'Thursday': '木曜', 'Friday': '金曜', 'Saturday': '土曜', 'Sunday': '日曜'}
WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
AFTER = [('three', '3時'), ('four', '4時'), ('five', '5時')]
DAYTIME = [('ten', '10時'), ('one', '1時'), ('four', '4時')]
# (id, 相手, 題名, 何をする(英), 何をする(日), 待ち合わせ(英), 待ち合わせ(日), 曜日, 時刻, 案内)
SCN = [
    ('guitar', 'mio', 'ミオとギターの練習日を決める', 'practice the guitar', 'ギターの練習', 'in the music room', '音楽室', WEEK, AFTER, 'ミオと放課後にギターを練習したい。あなたの予定はカレンダーのとおり。ミオの予定は、聞かないとわからない。'),
    ('library', 'mio', '図書室での勉強会の日を決める', 'study together', 'いっしょに勉強', 'in the library', '図書室', WEEK, AFTER, '前の週と同じやり方で、今度は図書室での勉強会。相手の予定も、あなたの予定も変わっています。'),
    ('soccer', 'sora', 'ソラとサッカーの練習日を決める', 'practice soccer', 'サッカーの練習', 'at the park', '公園', WEEK, AFTER, 'ソラが公園でサッカーの練習をしようと言っている。いつなら二人とも行けるかな。'),
    ('present', 'mio', '先生へのプレゼントを買いに行く日を決める', 'go shopping', '買い物', 'at the station', '駅', WEEK, AFTER, 'ブラウン先生の誕生日プレゼントを、ミオと買いに行きたい。'),
    ('movie', 'sora', 'ソラと映画に行く日を決める', 'see a movie', '映画', 'in front of the theater', '映画館の前', ['Friday', 'Saturday', 'Sunday'], DAYTIME, '週末にソラと映画を見たい。金・土・日のどれかで。'),
]
YOU_BUSY = [('塾', 'I have cram school'), ('部活', 'I have club practice'), ('歯医者', 'I have to go to the dentist'), ('家族で出かける', "I'm going out with my family")]
P_BUSY = [('ピアノのレッスン', 'I have a piano lesson'), ('お母さんの手伝い', 'I have to help my mother'), ('水泳教室', 'I have a swimming lesson'), ('おばあちゃんの家', "I'm going to my grandma's house")]
cap = lambda s: s[0].upper() + s[1:]

def variant(sc, rnd):
    sid, who, title, act_en, act_ja, place_en, place_ja, days, times, intro = sc
    common = rnd.choice(days)
    rest = [d for d in days if d != common]
    rnd.shuffle(rest)
    # あなたは空いているが相手が忙しい日・その逆の日を必ず作る
    you_busy, p_busy = set(), set()
    for k, d in enumerate(rest):
        if k % 3 == 0: p_busy.add(d)
        elif k % 3 == 1: you_busy.add(d)
        else: you_busy.add(d); p_busy.add(d)
    yr, pr = rnd.sample(YOU_BUSY, len(YOU_BUSY)), rnd.sample(P_BUSY, len(P_BUSY))
    you_i, p_i = rnd.randrange(len(times) - 1), rnd.randrange(len(times))
    you_from, p_from = times[you_i], times[max(you_i, p_i)]   # 相手は同じか、もっと遅い
    agreed = p_from
    out = {'days': [], 'youFrom': you_from[0], 'youFromJa': you_from[1], 'timeOpts': [], 'agreed': agreed[0]}
    for k, d in enumerate(days):
        y = yr[k % len(yr)] if d in you_busy else None
        p = pr[k % len(pr)] if d in p_busy else None
        out['days'].append({
            'day': d, 'ja': JA_DAY[d], 'you': y and {'ja': y[0], 'en': f'Sorry, {y[1]} on {d}.'}, 'common': d == common,
            'ask': f'Are you free on {d}?',
            'reply': {'en': f'Sorry, {p[1]} on {d}.', 'ja': f'ごめん、{JA_DAY[d]}日は{p[0]}があるの。', 'free': False} if p else {'en': f"Yes, I'm free on {d}!", 'ja': f'うん、{JA_DAY[d]}日は空いてるよ！', 'free': True},
            'great': f"Great! Let's {act_en} on {d}.",
            'sorry': f'Sorry, {y[1]} on {d}.' if y else f"Sorry, I'm busy on {d}.",
        })
    for t, tja in times:
        out['timeOpts'].append({'en': f"I'm free after {t}.", 't': t, 'ja': f'{tja}からなら空いてる。'})
    if p_from != you_from:
        out['timeReply'] = {'en': f"Sorry, I'm busy until {p_from[0]}. How about {p_from[0]}?", 'ja': f'ごめん、{p_from[1]}までは用事があるの。{p_from[1]}はどう？'}
        out['agreeOk'] = f'OK. {cap(p_from[0])} is fine.'
        out['agreeNg'] = f'No. {cap(you_from[0])}, please.'
    else:
        out['timeReply'] = {'en': f"OK! Let's meet at {p_from[0]}.", 'ja': f'いいよ！{p_from[1]}に会おう。'}
    out['final'] = f'See you on {common} at {agreed[0]} {place_en}.'
    out['finalJa'] = f'{JA_DAY[common]}日の{agreed[1]}に、{place_ja}で会おうね。'
    return out

def uniq(sc, rnd):
    vs = []
    while len(vs) < 3:
        v = variant(sc, rnd)
        if all(json.dumps(v) != json.dumps(w) for w in vs): vs.append(v)
    return vs

def main():
    rnd = random.Random(20261215)
    scenes = []
    for sc in SCN:
        sid, who, title, act_en, act_ja, place_en, place_ja, days, times, intro = sc
        scenes.append({'id': sid, 'partner': who, 'title': title, 'intro': intro, 'act': act_ja, 'place': place_ja,
            'open': {'en': f"Let's {act_en} together! When are you free?", 'ja': f'いっしょに{act_ja}しよう！いつ空いてる？'},
            'timeQ': {'en': 'What time is good for you?', 'ja': '何時がいい？'},
            'meet': {'en': f"OK! Let's meet {place_en}.", 'ja': f'わかった！{place_ja}で会おう。'},
            'okNo': {'en': 'OK. No problem.', 'ja': 'そっか、だいじょうぶ。'},
            'thanks': {'en': 'See you then!', 'ja': 'じゃあ、そのときにね！'},
            'variants': uniq(sc, rnd)})
    data = {'v': 1, 'repeat': 'Could you say that again?', 'scenes': scenes}
    (ROOT / 'content/plan-talk.json').write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    # 検査：どの組み合わせでも、二人とも空いている日がちょうど1日
    for s in scenes:
        for v in s['variants']:
            both = [d for d in v['days'] if not d['you'] and d['reply']['free']]
            assert len(both) == 1 and both[0]['common'], (s['id'], v)
            assert any(not d['you'] and not d['reply']['free'] for d in v['days']) and any(d['you'] and d['reply']['free'] for d in v['days']) or len(v['days']) < 4, s['id']
    print('予定決め：', len(scenes), '場面 ×', len(scenes[0]['variants']), '通り')

if __name__ == '__main__':
    main()
