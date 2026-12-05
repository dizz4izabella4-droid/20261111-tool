# 制作: dizz
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[2]
with sync_playwright() as p:
 try:
  b=p.chromium.launch()
 except Exception:
  chrome=Path('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
  if not chrome.exists():raise
  b=p.chromium.launch(executable_path=str(chrome))
 for width in (1280,390):
  page=b.new_page(viewport={'width':width,'height':850})
  errs=[]
  page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto((base/'index.html').as_uri())
  if page.locator('#taxWarn button').first.is_visible():page.locator('#taxWarn button').first.click()
  old=page.evaluate("""()=>{const v=JSON.stringify({done:{[KEYS[0]]:3},fee:15000});localStorage.setItem(SK,v);return v}""")
  page.get_by_role('button',name='手引き',exact=True).click()
  assert page.get_by_role('link',name='居住用譲渡損失の特例（算定対象額の練習）').is_visible()
  page.get_by_role('button',name='閉じる',exact=True).click()
  page.get_by_role('link',name='新任者向け',exact=False).click()
  click=lambda label:page.get_by_role('button',name=label,exact=True).click()
  def answer(i):
   page.get_by_role('radio').nth(i).check()
   click('回答を確認する')
  def note(t):assert t in page.locator('#feedback').inner_text()
  click('はじめる')
  answer(0);note('不正解')
  answer(1)
  for i in [0,1,2,3]:
   page.locator('summary').click()
   answer(i)
  assert '確認待ち' in page.locator('#title').inner_text()
  assert not page.locator('[name=expense]').count()
  page.reload();note('再開')
  click('照会する')
  answer(0);note('先に資料を開いて')
  page.locator('summary').click();answer(0)
  page.locator('summary').click();answer(0)
  click('計算を確認する');note('未確定')
  page.locator('[name=expense]').fill('960000')
  page.locator('[name=income]').fill('2100000')
  click('計算を確認する');note('通信費')
  page.locator('[name=expense]').fill('900000')
  click('計算を確認する')
  click('提出書類の確認へ')
  answer(1);note('不正解')
  for i in [0,1,0,2]:answer(i)
  answer(1);note('不正解')
  answer(2);note('不正解')
  answer(0)
  assert not page.get_by_role('radio').count()
  assert '完了しました' not in page.locator('#title').inner_text()
  click('補足資料を開く')
  answer(1);note('不正解')
  answer(0);answer(0)
  assert 'ゲーム内の受付を完了しました（模擬）' in page.locator('#title').inner_text()
  page.on('dialog',lambda d:d.accept())
  click('最初から（新任者向けのみ）')
  assert page.evaluate("localStorage.getItem('newcomer_progress_v1')") is None
  assert page.evaluate("localStorage.getItem('sonneki_office_v1')")==old
  page.get_by_role('link',name='案件ボードへ戻る').click()
  page.wait_for_function("typeof KEYS !== 'undefined'")
  assert page.evaluate("KEYS.length===24 && SAVE.fee===15000")
  assert not errs,errs
  print(width,'passed')
