# MonoTask

> 1日3タスクだけ。制約が集中を生むタスク管理PWA。

## 🚀 デプロイ手順

### 1. GitHubリポジトリを作成

```bash
cd monotask
git init
git add .
git commit -m "🎉 MonoTask v1.0"
```

GitHub で新しいリポジトリ `monotask` を作成し、プッシュ:

```bash
git remote add origin https://github.com/YOUR_USERNAME/monotask.git
git branch -M main
git push -u origin main
```

### 2. Vercelにデプロイ

1. [vercel.com](https://vercel.com) にアクセスしてGitHubでログイン
2. 「Add New Project」をクリック
3. `monotask` リポジトリをインポート
4. 設定はそのまま（Viteを自動検出）で「Deploy」をクリック
5. 数十秒でデプロイ完了 🎉

デプロイURL: `https://monotask-xxx.vercel.app`

### 3. カスタムドメイン（任意）

Vercelダッシュボード → Settings → Domains でカスタムドメインを設定可能。

例: `monotask.app`（年間約1,500円〜）

## 📱 PWAとしてインストール

デプロイ後、スマホでサイトにアクセスすると:

- **iOS**: Safari → 共有ボタン → 「ホーム画面に追加」
- **Android**: Chrome → メニュー → 「ホーム画面に追加」

ネイティブアプリのように全画面で使えます。

## 🛠 ローカル開発

```bash
npm install
npm run dev    # http://localhost:5173
npm run build  # dist/ に出力
```

## 機能

- ✅ 1日最大3タスク制限
- 🔥 連続達成ストリーク
- 📊 28日間ヒートマップ
- 🏆 自己ベスト記録
- 💾 localStorage による永続化
- 📱 PWA対応（オフライン動作）
- 🎨 ミニマルデザイン
