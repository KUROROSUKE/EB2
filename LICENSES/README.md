# 第三者の素材・ライセンス

エレメント・バトル2（EB2）で使う外部ライブラリ、フォント、構造データの出典です。EB2本体のライセンスは [ルートの LICENSE](../LICENSE) を参照してください。

## ライブラリ・フォント

| 素材 | 用途・配布形態 | ライセンス |
| --- | --- | --- |
| [PeerJS 1.5.4](https://github.com/peers/peerjs/tree/v1.5.4)（Michelle Bu、Eric Zhangほか） | 友達対戦の通信。JavaScript本体はCDNから読み込み、このリポジトリに同梱していません。 | [MIT（原文）](PeerJS-1.5.4-MIT.txt) |
| [QR Code Generator for JavaScript 1.4.4](https://github.com/kazuhikoarase/qrcode-generator)（Kazuhiko Arase） | 招待QRの生成。[JavaScript本体](../qrcode-generator-1.4.4.js)を同梱。 | [MIT（原文）](qrcode-generator-LICENSE.txt) |
| [Noto Sans JP](https://github.com/google/fonts/tree/main/ofl/notosansjp) | ゲームの本文。WOFF2版を同梱。 | [SIL OFL 1.1（原文）](NotoSansJP-OFL.txt) |
| [Noto Sans](https://github.com/google/fonts/tree/main/ofl/notosans) | 化学式の数字など。使用文字を抽出したWOFF2版を同梱。 | [SIL OFL 1.1（原文）](NotoSans-OFL.txt) |

## 物質・結晶の構造データ

| 出典 | 利用・ライセンス |
| --- | --- |
| [Crystallography Open Database（COD）](https://www.crystallography.net/cod/) | 実測結晶データ。[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。原典やCOD番号は各モデルに記載。 |
| [Alexandria](https://alexandria.icams.rub.de/)（[Cavignacほか](https://doi.org/10.1088/2515-7639/ae6620)） | 計算結晶データ。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。一部のモデルは表示用に座標の整形・丸めや結合線の追加を行っています。 |
| [Materials Project](https://materialsproject.org/) | 計算結晶データ。採用したモデルにはデータIDと [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) を記載。 |
| [Materials Cloud MC3D（PBE-v1）](https://archive.materialscloud.org/doi/10.24435/materialscloud:23-ge) | 計算結晶データ（採用ID: `mc3d-77321`、`mc3d-47897`）。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。ゲーム内表示用の形式に変換しています。 |

個別の論文・データIDはゲーム内の「モデルの解説・出典」および [図鑑データ](../element-battle-dictionary.js)・[モデルデータ](../element-battle-models.js)を参照してください。対称操作の表を作る際に用いたGemmiなど、既存の詳細なクレジットは [crystal-credits.txt](crystal-credits.txt) に残しています。

## 音

効果音はブラウザー内で合成しており、外部の音源ファイルは使用していません。



ライセンスはまとめてLICENSESフォルダに移動しました。historyを見ると分かります。
