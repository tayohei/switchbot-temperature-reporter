# SwitchBot温湿度計 Discord連携システム

<div align="center">

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![Platform](https://img.shields.io/badge/platform-Google%20Apps%20Script-green)
![License](https://img.shields.io/badge/license-MIT-green)

SwitchBotの温湿度計データを自動収集し、Discordに美しいグラフで報告するGoogle Apps Scriptシステム

[クイックスタート](#-クイックスタート) • [機能](#-機能) • [セットアップ](#-セットアップ) • [カスタマイズ](#-カスタマイズ) • [トラブルシューティング](#-トラブルシューティング)

</div>

---

## 📖 概要

このスクリプトは、SwitchBot APIを使用して複数の温湿度計からデータを自動収集し、Googleスプレッドシートに記録、毎朝美しいグラフをDiscordチャンネルに投稿します。

### 🎯 主な機能

- ⏰ **自動データ収集**: 10分ごとに最大4台の温湿度計からデータを取得
- 📊 **グラフ生成**: 温度・湿度それぞれの24時間推移グラフを自動生成
- 🤖 **Discord通知**: 毎朝6時に前日6時から当日6時までのレポートを投稿
- 💾 **データ保存**: Googleスプレッドシートに全データを永続保存
- 🚨 **エラー通知**: 問題発生時はDiscordに自動通知
- 🔒 **セキュリティ**: API認証情報をスクリプトプロパティで安全管理

### 📸 出力例

**Discordへの投稿イメージ:**

```
📊 2026年02月02日 の温湿度レポート
各部屋の24時間推移をお知らせします。

[🌡️ 温度推移グラフ]
[💧 湿度推移グラフ]
```

**スプレッドシートのデータ:**

| Timestamp | リビング(℃) | リビング(%) | 寝室(℃) | 寝室(%) | 子供部屋(℃) | 子供部屋(%) | 書斎(℃) | 書斎(%) |
|-----------|----------|----------|--------|--------|-----------|-----------|--------|--------|
| 2026-02-02 09:00 | 22.5 | 45 | 21.8 | 48 | 23.1 | 42 | 22.0 | 46 |
| 2026-02-02 09:10 | 22.6 | 45 | 21.9 | 48 | 23.2 | 42 | 22.1 | 46 |

---

## 🚀 クイックスタート

### 必要なもの

- Googleアカウント
- SwitchBot温湿度計（最大4台）
- SwitchBot APIの認証情報（トークン・シークレット）
- Discord Webhook URL

### 5分でセットアップ

1. **Googleスプレッドシート作成**
   ```
   Google Sheets → 新規作成 → 拡張機能 → Apps Script
   ```

2. **コードを貼り付け**
   - `switchbot_final.gs` の内容を全てコピー＆ペースト

3. **スクリプトプロパティ設定**
   ```
   プロジェクトの設定 → スクリプトプロパティ → プロパティを追加
   ```
   
   | プロパティ | 値 |
   |----------|-----|
   | `SWITCHBOT_TOKEN` | あなたのSwitchBotトークン |
   | `SWITCHBOT_SECRET` | あなたのSwitchBotシークレット |
   | `DISCORD_WEBHOOK_URL` | あなたのDiscord Webhook URL |

4. **デバイスID取得**
   ```javascript
   関数選択: getDeviceList → 実行
   ```

5. **デバイス設定**
   ```javascript
   CONFIG.DEVICES に取得したデバイスIDを設定
   ```

6. **接続テスト**
   ```javascript
   関数選択: testConnection → 実行
   ```

7. **自動化開始**
   ```javascript
   関数選択: setupTriggers → 実行
   ```

完了！🎉 翌朝からレポートが届き始めます。

詳細は [QUICK_START.md](./QUICK_START.md) をご覧ください。

---

## 💡 機能

### データ収集

- **頻度**: 10分ごと（カスタマイズ可能）
- **対象**: 最大4台の温湿度計
- **保存先**: Googleスプレッドシート
- **データ検証**: 異常値の自動除外（温度: -40〜60℃、湿度: 0〜100%）
- **エラー処理**: API障害時も安全に動作

### グラフ生成

- **温度グラフ**: 4台の温度推移を1つのグラフに表示
- **湿度グラフ**: 4台の湿度推移を1つのグラフに表示
- **期間**: 前日6:00 〜 当日6:00（24時間）
- **スタイル**: スムーズな曲線、見やすい配色
- **サイズ**: 1000×500px（カスタマイズ可能）

### Discord通知

- **タイミング**: 毎朝6時（カスタマイズ可能）
- **内容**: 日付付きメッセージ + 温度グラフ + 湿度グラフ
- **エラー通知**: 問題発生時は自動で通知

### 管理機能

- **接続テスト**: SwitchBot API + Discord Webhookの一括テスト
- **トリガー管理**: ワンクリックで自動化の設定・削除・確認
- **データ管理**: 古いデータの一括削除機能
- **デバッグ**: 詳細なログ出力

---

## 📦 セットアップ

### 1. 事前準備

#### SwitchBot API認証情報の取得

1. **SwitchBotアプリ**を開く
2. **プロフィール**タブ → 右上の⚙️（設定）
3. **開発者向けオプション**
4. **トークン**と**シークレット**をメモ

📝 **注意**: トークンとシークレットは他人に見せないでください。

#### Discord Webhook URLの取得

1. **Discord**で通知を送りたいチャンネルを開く
2. チャンネル設定（⚙️）→「**連携サービス**」
3. 「**ウェブフック**」→「**新しいウェブフック**」
4. 名前を設定（例: SwitchBot通知）
5. 「**ウェブフックURLをコピー**」

### 2. Google Apps Script設定

#### プロジェクト作成

1. [Google スプレッドシート](https://sheets.google.com)で新規スプレッドシートを作成
2. メニュー「**拡張機能**」→「**Apps Script**」
3. エディタが開いたら、デフォルトのコードを**全削除**
4. `switchbot_final.gs` の内容を**コピー＆ペースト**
5. 💾 **保存**

#### スクリプトプロパティ設定

1. GASエディタで「**プロジェクトの設定**」（⚙️アイコン）をクリック
2. 「**スクリプトプロパティ**」セクションまでスクロール
3. 「**プロパティを追加**」をクリックして以下を追加:

| プロパティ | 値 | 説明 |
|----------|-----|------|
| `SWITCHBOT_TOKEN` | あなたのトークン | SwitchBot APIトークン |
| `SWITCHBOT_SECRET` | あなたのシークレット | SwitchBot APIシークレット |
| `DISCORD_WEBHOOK_URL` | あなたのWebhook URL | Discord Webhook URL |

4. 「**スクリプトプロパティを保存**」

### 3. デバイスID取得

1. GASエディタに戻る
2. 関数選択ドロップダウンで `getDeviceList` を選択
3. 「▶️ **実行**」ボタンをクリック
4. 初回は**権限の承認**が必要です:
   - 「**権限を確認**」
   - Googleアカウントを選択
   - 「**詳細**」→「**（プロジェクト名）に移動**」
   - 「**許可**」
5. 「**表示**」→「**ログ**」でデバイス情報を確認
6. 温湿度計のデバイスIDをメモ

出力例:
```
=== デバイスリスト取得 ===

【温湿度計デバイス】
名前: リビング温湿度計
ID: ABCD1234EFGH
タイプ: Meter
---
名前: 寝室温湿度計
ID: IJKL5678MNOP
タイプ: MeterPlus
---
```

### 4. デバイス設定

スクリプトの `CONFIG.DEVICES` 部分を編集:

```javascript
DEVICES: [
  { id: 'ABCD1234EFGH', name: 'リビング' },
  { id: 'IJKL5678MNOP', name: '寝室' },
  { id: 'QRST9012UVWX', name: '子供部屋' },
  { id: 'YZAB3456CDEF', name: '書斎' }
],
```

- `id`: ステップ3で取得したデバイスID
- `name`: グラフの凡例に表示される名前（自由に変更可能）

💾 **保存**を忘れずに！

### 5. 接続テスト

すべての設定が正しいか確認します:

1. 関数選択で `testConnection` を選択
2. 「▶️ **実行**」
3. 「**表示**」→「**ログ**」で結果を確認
4. Discordチャンネルにテストメッセージが届くことを確認

✅ すべて成功すれば準備完了！

### 6. 自動化を有効化

1. 関数選択で `setupTriggers` を選択
2. 「▶️ **実行**」
3. 完了！

これで以下が自動設定されました:
- ⏰ **10分ごと**にデータ記録（`recordData`）
- 🌅 **毎朝6時**にレポート送信（`sendDailyReport`）

---

## 🎨 カスタマイズ

### データ収集頻度の変更

`setupTriggers()` 関数内を編集:

```javascript
// 現在: 10分ごと
ScriptApp.newTrigger('recordData')
  .timeBased()
  .everyMinutes(10)  // ← ここを変更
  .create();

// 例: 5分ごと
.everyMinutes(5)

// 例: 15分ごと
.everyMinutes(15)

// 例: 30分ごと
.everyMinutes(30)

// 例: 1時間ごと
.everyHours(1)
```

### レポート送信時刻の変更

```javascript
// 現在: 毎日6時
ScriptApp.newTrigger('sendDailyReport')
  .timeBased()
  .atHour(6)  // ← ここを変更
  .everyDays(1)
  .create();

// 例: 毎日8時
.atHour(8)

// 例: 毎日21時（夜9時）
.atHour(21)
```

### グラフのサイズ・色の変更

`CONFIG.GRAPH` を編集:

```javascript
GRAPH: {
  WIDTH: 1000,    // グラフの幅（ピクセル）
  HEIGHT: 500,    // グラフの高さ（ピクセル）
  
  // 温度グラフの色（4色）
  TEMP_COLORS: ['#FF6B6B', '#FF8E72', '#FFB088', '#FF5252'],
  
  // 湿度グラフの色（4色）
  HUM_COLORS: ['#4FC3F7', '#29B6F6', '#039BE5', '#0277BD']
}
```

**おすすめカラーパレット:**

```javascript
// パステル調
TEMP_COLORS: ['#FFB3BA', '#FFDFBA', '#FFFFBA', '#BAFFC9'],
HUM_COLORS: ['#BAE1FF', '#C9BAFF', '#FFBAF3', '#FFCBC1']

// ビビッド
TEMP_COLORS: ['#FF1744', '#FF5722', '#FF6F00', '#F57C00'],
HUM_COLORS: ['#00B0FF', '#2979FF', '#3D5AFE', '#651FFF']

// モノクロ
TEMP_COLORS: ['#212121', '#424242', '#616161', '#757575'],
HUM_COLORS: ['#9E9E9E', '#BDBDBD', '#E0E0E0', '#EEEEEE']
```

### 集計期間の変更

`sendDailyReport()` 関数内を編集:

```javascript
// 現在: 前日6:00 〜 当日6:00（24時間）
const endTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 6, 0, 0);
const startTime = new Date(endTime.getTime() - 24 * 60 * 60 * 1000);

// 例: 過去12時間
const endTime = new Date();
const startTime = new Date(endTime.getTime() - 12 * 60 * 60 * 1000);

// 例: 今日の0時から現在まで
const endTime = new Date();
const startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);

// 例: 過去7日間
const endTime = new Date();
const startTime = new Date(endTime.getTime() - 7 * 24 * 60 * 60 * 1000);
```

### データ検証範囲の変更

`CONFIG.VALIDATION` を編集:

```javascript
VALIDATION: {
  TEMP_MIN: -40,  // 最低温度（℃）
  TEMP_MAX: 60,   // 最高温度（℃）
  HUM_MIN: 0,     // 最低湿度（%）
  HUM_MAX: 100    // 最高湿度（%）
}
```

---

## 🔧 管理・メンテナンス

### トリガー管理

#### トリガーの確認

```javascript
listTriggers()
```

現在設定されているトリガーの一覧を表示します。

#### トリガーの削除

```javascript
deleteTriggers()
```

すべてのトリガーを削除します。再設定する前に実行すると安全です。

#### トリガーの再設定

```javascript
deleteTriggers()  // 既存のトリガーを削除
setupTriggers()   // 新しくトリガーを設定
```

### データ管理

#### 古いデータの削除

30日以上前のデータを削除:

```javascript
deleteOldData(30)
```

90日以上前のデータを削除:

```javascript
deleteOldData(90)
```

カスタム日数:

```javascript
deleteOldData(7)   // 7日以上前
deleteOldData(365) // 1年以上前
```

💡 **推奨**: 月に1回程度、古いデータを削除することをおすすめします。

### テスト関数

#### 総合接続テスト

```javascript
testConnection()
```

以下を一括テスト:
- ✅ スクリプトプロパティの設定確認
- ✅ SwitchBot API接続テスト（全デバイス）
- ✅ Discord Webhook送信テスト

#### データ記録テスト

```javascript
testRecordData()
```

手動でデータを1回記録します。スプレッドシートに新しい行が追加されます。

#### レポート送信テスト

```javascript
testSendReport()
```

手動でレポートを送信します。Discordにグラフが投稿されます。

#### デバイスリスト取得

```javascript
getDeviceList()
```

SwitchBotアカウントに登録されているすべてのデバイスを表示します。

---

## 🐛 トラブルシューティング

### データが記録されない

**症状**: スプレッドシートに新しいデータが追加されない

**原因と解決方法**:

1. **API認証エラー**
   ```javascript
   testConnection() // 実行して確認
   ```
   - トークン・シークレットが正しいか確認
   - スクリプトプロパティを再確認

2. **デバイスIDが間違っている**
   ```javascript
   getDeviceList() // 実行してデバイスIDを再取得
   ```
   - CONFIG.DEVICESのIDを修正

3. **トリガーが設定されていない**
   ```javascript
   listTriggers() // トリガーの確認
   setupTriggers() // トリガーの再設定
   ```

4. **APIレート制限**
   - SwitchBot APIは1日10,000リクエストまで
   - 通常使用では問題ないが、短時間に大量のテストをしないこと

### Discordに投稿されない

**症状**: グラフがDiscordチャンネルに投稿されない

**原因と解決方法**:

1. **Webhook URLが間違っている**
   ```javascript
   testConnection() // 実行して確認
   ```
   - スクリプトプロパティのDISCORD_WEBHOOK_URLを確認
   - Discordで新しいWebhookを作成して再設定

2. **データが不足している**
   - 最低でも数時間分のデータが必要
   - `testRecordData()` を数回手動実行してデータを蓄積

3. **集計期間にデータがない**
   - 実行ログで「対象期間のデータがありません」を確認
   - データ収集を開始してから24時間以上待つ

### グラフが表示されない

**症状**: Discordに投稿されるが、グラフが表示されない

**原因と解決方法**:

1. **すべてのデータがnull**
   - SwitchBot APIからのデータ取得に失敗している
   - `testConnection()` でAPI接続を確認

2. **グラフ生成エラー**
   - 実行ログでエラーメッセージを確認
   - データに異常値が含まれている可能性

### トリガーが動作しない

**症状**: 自動実行されない

**原因と解決方法**:

1. **トリガーが設定されていない**
   ```javascript
   listTriggers() // 確認
   ```
   - トリガーが表示されない場合は `setupTriggers()` を実行

2. **権限の問題**
   - トリガーを削除して再設定
   ```javascript
   deleteTriggers()
   setupTriggers()
   ```

3. **実行時間の制限**
   - GAS無料版は1日90分まで
   - 「表示」→「実行数」で使用状況を確認

### エラーメッセージの確認方法

1. GASエディタで「**表示**」→「**ログ**」
2. 左メニューの「**実行数**」で過去の実行履歴を確認
3. エラーがある場合は、ステータス列に「❌」が表示される

---

## 📊 システム制限

### SwitchBot API

| 項目 | 制限 |
|------|------|
| レート制限 | 10,000リクエスト/日 |
| 本システムの使用量 | 約576リクエスト/日 |
| 余裕 | 十分あり ✅ |

**計算**: 4台 × 144回/日（10分おき） = 576リクエスト/日

### Google Apps Script（無料版）

| 項目 | 制限 | 本システム |
|------|------|-----------|
| 実行時間 | 90分/日 | 通常数分程度 ✅ |
| スクリプトランタイム | 6分/実行 | 通常30秒以内 ✅ |
| トリガー | 20個 | 2個使用 ✅ |

### Discord

| 項目 | 制限 |
|------|------|
| Webhookファイルサイズ | 8MB/ファイル |
| 本システムのグラフサイズ | 約50KB（余裕あり ✅）|

---

## 🔒 セキュリティ

### スクリプトプロパティの利点

✅ **コードに認証情報を書かない**
- トークン・シークレット・Webhook URLがコードに含まれない
- GitHubなどに公開しても安全

✅ **スプレッドシート共有時も安全**
- スプレッドシートを他人と共有しても認証情報は見られない
- スクリプトプロパティは編集権限を持つ人のみアクセス可能

✅ **変更が容易**
- コードを編集せずに認証情報を変更可能
- トークン更新時も簡単

### 推奨事項

1. **トークン・シークレットは他人に見せない**
   - これらがあればあなたのSwitchBotデバイスを操作できます

2. **Webhook URLは他人に見せない**
   - これがあれば誰でもあなたのDiscordチャンネルに投稿できます

3. **定期的な確認**
   - 不審なアクティビティがないか確認

4. **スプレッドシートの共有範囲**
   - 必要最小限の人にのみ共有

---

## 📚 技術仕様

### 使用API

- **SwitchBot API v1.1**: 温湿度計のステータス取得
- **Discord Webhook API**: メッセージとファイルの投稿
- **Google Sheets API**: データの保存と読み込み
- **Google Charts API**: グラフの生成

### データ形式

#### スプレッドシート

```
列1: Timestamp (Date)
列2: デバイス1 温度 (Number)
列3: デバイス1 湿度 (Number)
列4: デバイス2 温度 (Number)
列5: デバイス2 湿度 (Number)
...
```

#### SwitchBot APIレスポンス

```json
{
  "statusCode": 100,
  "body": {
    "deviceId": "ABCD1234EFGH",
    "deviceType": "Meter",
    "temperature": 22.5,
    "humidity": 45
  }
}
```

#### Discord Webhook

- **Content-Type**: `multipart/form-data`
- **ファイル形式**: PNG
- **最大ファイル数**: 10個/メッセージ（本システムでは2個使用）

---

## 🤝 コントリビューション

このスクリプトは自由に使用・改変できます。

改善案や不具合報告は歓迎します！

---

## 📄 ライセンス

MIT License

このスクリプトは自由に使用・複製・改変・配布できます。

---

## 💬 よくある質問（FAQ）

### Q1: 温湿度計が4台より少ない場合はどうすればいいですか？

A: `CONFIG.DEVICES` から不要な行を削除するだけでOKです。1台でも動作します。

```javascript
DEVICES: [
  { id: 'DEVICE_ID_1', name: 'リビング' },
  { id: 'DEVICE_ID_2', name: '寝室' }
  // 3台目、4台目を削除
],
```

### Q2: 温湿度計を追加したい場合は？

A: `CONFIG.DEVICES` に新しい行を追加してください。最大4台まで対応しています。

```javascript
DEVICES: [
  { id: 'DEVICE_ID_1', name: 'リビング' },
  { id: 'DEVICE_ID_2', name: '寝室' },
  { id: 'DEVICE_ID_3', name: '子供部屋' },
  { id: 'DEVICE_ID_4', name: '書斎' },
  // 5台目以降は追加のカスタマイズが必要
],
```

5台以上の場合は、グラフ生成部分のカスタマイズが必要です。

### Q3: データ収集を止めたい場合は？

A: トリガーを削除してください。

```javascript
deleteTriggers()
```

再開する場合は `setupTriggers()` を実行します。

### Q4: 過去のデータをエクスポートしたい

A: スプレッドシートから直接エクスポートできます。

1. スプレッドシートを開く
2. 「ファイル」→「ダウンロード」→「CSV」または「Excel」

### Q5: グラフの日本語が文字化けする

A: Google Charts APIは日本語に対応していますが、稀に問題が発生することがあります。
スクリプトは日本語に最適化されているため、通常は問題ありません。

### Q6: 複数のDiscordチャンネルに投稿したい

A: スクリプトプロパティに複数のWebhook URLを設定し、`sendToDiscord()` 関数を呼び出す箇所を複製してください。

### Q7: 温度・湿度以外のデータも取得できますか？

A: SwitchBot APIが対応していれば可能です。例えば、MeterPlusではバッテリー残量も取得できます。
スクリプトをカスタマイズする必要があります。

### Q8: Google Workspace（有料版）は必要ですか？

A: いいえ、無料のGoogleアカウントで十分です。

---

## 🆘 サポート

問題が解決しない場合：

1. ✅ [クイックスタート](./QUICK_START.md) を再確認
2. ✅ `testConnection()` ですべてのテストを実行
3. ✅ 実行ログでエラーメッセージを確認（「表示」→「ログ」）
4. ✅ このREADMEの[トラブルシューティング](#-トラブルシューティング)セクションを確認

---

## 🎉 完了！

セットアップお疲れさまでした！

これで：
- 🕐 10分ごとに自動でデータ収集
- 🌅 毎朝6時に自動でグラフ投稿

が動き始めます。快適な温湿度管理をお楽しみください！

---

<div align="center">

**Made with ❤️ for SwitchBot users**

⭐ このプロジェクトが役に立ったら、スターをお願いします！

</div>
