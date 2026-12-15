# 問題の見本帳（sample_book）
使い方（Node.js 18以上、実行は `sansu/tools/sample_book/` で）：
node sample_book.mjs <js>... [--each 3] [--seed 1] [--only <技能名>]... [--out <出力.md>]
本物で使う例：
node sample_book.mjs ../../learning-data.js ../../gen.js ../../after-class-gen.js --only ac:moji
確かめ方（何も表示されなければ合格）：
node sample_book.mjs sample/gen.js sample/after-class-gen.js --each 2 | diff - sample_book.md
node sample_book.mjs sample/gen.js sample/after-class-gen.js --each 2 --only pick2 --only ac:moji | diff - sample_book_only.md
注意：入力JSは自分で管理する信頼済みのローカル出題コード専用です。Node.jsのvmは未知のコードの隔離・防御には使えません。
