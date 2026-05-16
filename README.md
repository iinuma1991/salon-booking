# サロン予約管理アプリ

HotPepper（サロンボード）とLINE予約を一元管理するWebアプリです。

## 機能

- カレンダーで予約を一覧表示（HotPepper / LINE を色分け）
- 空きスロットをクリックして予約追加
- LINEテキスト（空きあり・空きなし）を貼り付けて取込
- LINE予約者への前日リマインド自動送信（毎朝10時）

---

## セットアップ手順

### 1. GitHubにアップロード

1. [github.com](https://github.com) でアカウント作成（または既存アカウント）
2. 「New repository」→ 名前を `salon-booking` にして作成
3. このフォルダの中身を全部アップロード

### 2. Vercelにデプロイ

1. [vercel.com](https://vercel.com) にGitHubでログイン
2. 「Add New Project」→ `salon-booking` リポジトリを選択
3. 「Deploy」ボタンを押す → URLが発行される

### 3. Vercel KVを有効化

1. Vercelダッシュボード → プロジェクト → 「Storage」タブ
2. 「Create Database」→ 「KV」を選択
3. データベースを作成するとKV_*の環境変数が自動で設定される

### 4. LINE Messaging APIの設定

1. [developers.line.biz](https://developers.line.biz) にLINEアカウントでログイン
2. 「Create a new channel」→ 「Messaging API」
3. チャンネルを作成後、以下を取得：
   - **Channel Secret**（基本設定タブ）
   - **Channel Access Token**（Messaging API設定タブ → 一番下）
4. Webhook URL を設定：
   - `https://あなたのVercelURL/api/line-webhook`
   - 「Webhook利用」をオン
   - 「検証」ボタンで動作確認

### 5. 環境変数をVercelに設定

Vercelダッシュボード → プロジェクト → 「Settings」→「Environment Variables」で以下を追加：

| 変数名 | 値 |
|--------|-----|
| `LINE_CHANNEL_ACCESS_TOKEN` | LINE Developersから取得 |
| `LINE_CHANNEL_SECRET` | LINE Developersから取得 |
| `CRON_SECRET` | 自分で決めた文字列（例: `mysecret123`） |

設定後「Redeploy」で反映。

---

## LINEからの予約受付方法

お客様がLINEで以下のフォーマットで送信すると自動で予約が入ります：

```
予約 2024-06-15 10:00 田中 カット
```

---

## 空き状況テキストの取込

アプリの「LINE取込」タブに以下のようなテキストを貼り付けて「解析する」を押します：

```
10:00 : 空きあり
10:30 : 空きあり
11:00 : 空きなし
11:30：空きあり
```
