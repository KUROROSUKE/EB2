# エレメント・バトル２：コース選択つき改修版

ZIPを展開し、`index.html` を開くと試遊できます。サーバーに載せる場合は、展開したフォルダをそのまま使用してください。

- ひとりで対戦 → 遊び方 → コース選択。初級・標準・上級におすすめの一言を添え、CPUの強さと出題範囲を別々に選べます。初回は「中学理科の基本」が選択済みです。
- ひとり対戦では、選んだ範囲を精製・ヒント・CPUの候補に同じように適用します。中学・高校の区分は試遊用に選んだ物質であり、学習指導要領の網羅や公式分類ではありません。境界を見直すときは、両HTMLの `middleFormulas` と `highFormulas` を同じ内容で更新します。
- 友達と対戦 → 遊び方 → 従来のルーム。友達対戦にはソロの範囲を引き継ぎません。固定の水チュートリアルと、対戦外の図鑑も従来の内容です。
- ベースは [KUROROSUKE/EB2 の main](https://github.com/KUROROSUKE/EB2/tree/7c9938993d38579a4a495cb4e500ff548b7c210b)。反映対象は `index.html`、`element-battle.html`、`eb2-start.css`、`eb2-title.webp` と、下記の書体関連５ファイルです。既存データ・効果音・クレジットは変更していません。
- 参考：[文部科学省・中学校学習指導要領解説 理科編](https://www.mext.go.jp/content/20230522-mxt_kyoikujinzai02-000033060_04.pdf)

## 共通書体（Mac／Windows）

Noto Sans JP を同梱し、通常の文章は500、見出しや主要ボタンは700に揃えました。化学式の下付き数字は Noto Sans から補完。端末へのフォントのインストールや外部フォントへの接続は不要です。文字の輪郭はOSやブラウザーの描画方式によって若干変わることがあります。

- 書体：`eb2-font.css`、`eb2-noto-sans-jp.woff2`、`eb2-formula-symbols.woff2`。
- ライセンス：`NotoSansJP-OFL.txt`、`NotoSans-OFL.txt`（SIL Open Font License 1.1）。
- 出典：[Noto Sans JP](https://github.com/google/fonts/tree/main/ofl/notosansjp)・[Noto Sans](https://github.com/google/fonts/tree/main/ofl/notosans)。前者はWOFF2化、後者は化学式などに必要な文字を抽出してWOFF2化。ロゴ画像は従来通りです。

## 札交換の画面誘導

1. 交換できるときは、自分の「捨て札」に枠が出ます。手札を１枚ドラッグし、「離して捨てる」と表示されたら離します。
2. 通常対戦では、公開札３枚と山札から引いた１枚を下の線と矢印でまとめて示します。好きな１枚をクリック・タップするか、自分の手札欄へドラッグしてください。捨てた場所の点線の枠に新しい札が入ります。

捨て札の枠が出ると、内側が５秒かけて一度だけ淡く光ります。ゲームの演出をオフにするか、端末で動きを減らす設定にすると、枠だけが表示されます。

おためしでは、紫の枠で示した水素の札だけを取れます。


## License

The source code is licensed under the MIT License.

The bundled font files are licensed separately under
the SIL Open Font License 1.1.

See NotoSansJP-OFL.txt and NotoSans-OFL.txt.
