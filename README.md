# エレメント・バトル2（EB2）

> 元素を読んで、次の一手を。

元素カードを集めて物質を作り、相手と得点を競うブラウザゲームです。たとえば、水素のカード2枚と酸素のカード1枚で水（H₂O）。遊びながら、どの元素が何枚あれば物質を作れるかを覚えられます。

**[▶ ブラウザで遊ぶ](https://kurorosuke.github.io/EB2/)**

## はじめて遊ぶ人へ

ホーム画面の **「あと１枚で、水をつくれ！」** から、水を作る約30秒のおためしを始められます。化学式をまだ覚えていなくても遊べます。

1. **集める。** 手札のいらない元素カードを1枚捨て、画面に出る候補から1枚取ります。
2. **作る。** 作りたい物質の元素がそろったら「精製」。通常対戦では、自分の6手目から精製できます。迷ったら「ヒント」で必要なカードを確認できます。
3. **答え合わせ。** 作った物質の和名・化学式・使った元素が結果に表示されます。通常対戦は3ラウンドの合計点で勝敗を決めます。

## 遊び方を選ぶ

| モード | 内容 |
| --- | --- |
| ひとりで対戦 | CPUの強さ（初級・標準・上級）と出題範囲（中学理科の基本・高校まで・フルバージョン）を別々に選べます。初めは「初級」＋「中学理科の基本」がおすすめです。 |
| 友達と対戦 | 片方が部屋を作り、対戦IDか招待QRを共有します。もう片方は同じ公開版を開いて参加します。 |
| 物質図鑑 | 物質名・化学式・必要な元素を確認できます。一部の物質は3Dモデルと構造データの出典も見られます。 |

「設定」でCPUの行動学習や、音・画面の演出を切り替えられます。出題範囲はゲーム用の区分で、公式の学習範囲を網羅するものではありません。

## 手元で動かす

[リポジトリをZIPでダウンロード](https://github.com/KUROROSUKE/EB2/archive/refs/heads/main.zip)し、展開したフォルダの **`index.html`** を開きます。ひとり対戦やおためしはこの方法で試せます。友達対戦は上の公開版（HTTPS）を使ってください。ファイルは個別に移動せず、まとめて置いてください。

開発時にローカルで配信する場合は、Python 3が使える環境で下を実行し、[localhost:8000](http://localhost:8000/) を開きます。

```sh
python -m http.server 8000
```

| 主なファイル | 役割 |
| --- | --- |
| [`index.html`](index.html) | GitHub Pagesの入口。画面と対戦進行を担当します。 |
| [`element-battle-cpu.js`](element-battle-cpu.js) / [`element-battle-learning.js`](element-battle-learning.js) | CPUの手の選び方と、プレイヤーの行動の学習。 |
| [`element-battle-match.js`](element-battle-match.js) | 対戦進行に使う共通処理。 |
| [`element-battle-dictionary.js`](element-battle-dictionary.js) / [`element-battle-models.js`](element-battle-models.js) | 図鑑と3D表示で使うデータ。 |
| [`extended_v2.json`](extended_v2.json) | 役データの手動読み込みに使えるファイル。 |

詳しくは [デッキ配分と比較実験](DECK-balance-ja.md)、[コース選択の開発メモ](README-course-ja.md)、[画面・対戦機能の変更記録](README-redline-ja.md) を参照してください。

## 使用素材・出典

- 友達対戦の通信：[PeerJS 1.5.4](https://github.com/peers/peerjs/tree/v1.5.4)（[MIT License](https://github.com/peers/peerjs/blob/v1.5.4/LICENSE)、CDNから読み込み）。
- 招待QR：[QR Code Generator for JavaScript 1.4.4](https://github.com/kazuhikoarase/qrcode-generator)（[MIT License](qrcode-generator-LICENSE.txt)）。
- フォント：[Noto Sans JP](NotoSansJP-OFL.txt)・[Noto Sans](NotoSans-OFL.txt)（SIL Open Font License 1.1）。
- 結晶構造データ：Crystallography Open Database（CC0）、Alexandria・Materials Project・[Materials Cloud MC3D](https://archive.materialscloud.org/doi/10.24435/materialscloud:23-ge)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。各構造の出典はゲーム内に表示し、座標はゲーム内表示用に変換しています。関連するクレジットは [`crystal-credits.txt`](crystal-credits.txt) にあります。
- 効果音：ブラウザー内で合成。外部音源は使用していません。

EB2本体のライセンスは [`LICENSE`](LICENSE) を参照してください。第三者の素材やデータにはそれぞれの条件が適用されます。
