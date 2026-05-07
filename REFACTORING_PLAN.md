# Refactoring Plan

## Goal

`minecraft-client-mcp` の runtime 層を、`tmux` 専用実装から
`tmux` / `docker` などの実行基盤を差し替え可能な構造へ整理する。

今回のリファクタリングでは、いきなり docker 対応まで作り切るのではなく、
まずは以下を満たすことを目標にする。

- 上位の MCP 層が runtime の具体実装を直接知らない
- HeadlessMC 固有ロジックと transport 固有ロジックが分離されている
- 将来 `docker` 実装を追加するときに、既存の `tmux` ロジックを大きく壊さずに済む
- 文字列解析やログ判定のような pure function が個別に追いやすい

## Design Direction

設計の考え方は `runtime の抽象化` というより、
`transport の抽象化` を中心に進める。

- HeadlessMC の振る舞い
  - launch
  - connect
  - command 実行
  - render 取得
  - screenshot 取得
  これらは transport に依存しない共通ロジックとして扱う

- transport ごとの差分
  - セッションを開始する
  - コマンドを送る
  - 出力を取得する
  - セッション存在確認をする
  - セッションを終了する
  これらは `tmux` / `docker` ごとの差分として閉じ込める

## Target Structure

最終的には、少なくとも以下に近い構造へ寄せる。

```text
src/
  index.ts
  mcp/
    batch.ts
    results.ts
  runtime/
    factory.ts
    types.ts
    transport/
      types.ts
      tmux.ts
      docker.ts
    hmc/
      parsers.ts
      launch.ts
      screenshots.ts
      commands.ts
      session.ts
```

補足:

- `docker.ts` は先に interface を満たす実装追加のための置き場として確保する
- `hmc/` は HeadlessMC 固有のロジック置き場
- `transport/` は実行基盤依存のロジック置き場

## Steps Completed

### Step 1: transport 抽象の導入

完了:

- `src/runtime/transport/types.ts` を追加
- `src/runtime/transport/tmux.ts` を追加

意図:

- tmux 固有の I/O 境界を interface にまとめる
- 上位層が tmux コマンド詳細を知らなくて済むようにする

関連コミット:

- `8b5998f` Add runtime transport abstraction

### Step 2: adapter の transport 依存化

完了:

- `src/runtime/tmux-headlessmc.ts` の tmux 直呼び出しを `RuntimeTransport` 経由へ変更

意図:

- 既存の public API を維持したまま、内部依存だけを差し替え可能にする

関連コミット:

- `0ea95c3` Refactor runtime to use transport abstraction

### Step 3: runtime factory の導入

完了:

- `src/runtime/factory.ts` を追加
- `src/index.ts` が具体クラスを直接 new しない構造へ変更
- `HMC_RUNTIME` の入口を追加

意図:

- entrypoint 側から具体実装の知識を外す
- 将来 `docker` 実装を差し込む位置を先に固定する

関連コミット:

- `029e4c2` Add runtime factory entrypoint

### Step 4: parser helper の分離

完了:

- `src/runtime/hmc/parsers.ts` を追加
- `tmux-headlessmc.ts` から pure function を移動

意図:

- 文字列解析と制御フローを分ける
- 今後の unit test 対象を明確にする

関連コミット:

- `7223fd6` Extract headlessmc parser helpers

## Next Steps

### Step 5: launch ロジックの分離

対象:

- `waitForLaunchResult`
- `loadLaunchDiagnostics`
- login required 判定
- Fabric 判定
- launch failure 判定

分離先候補:

- `src/runtime/hmc/launch.ts`

狙い:

- 起動まわりの長い分岐を本体クラスから外す
- launch の仕様を単独で読めるようにする

### Step 6: screenshot / render ロジックの分離

対象:

- `captureScreenshot`
- `waitForScreenshotFile`
- `ensureHudHidden`
- `syncHudHiddenState`
- `captureRenderOutput`
- `waitForGuiClosed`

分離先候補:

- `src/runtime/hmc/screenshots.ts`

狙い:

- screenshot 系の状態管理を独立させる
- 将来 transport が変わっても screenshot 手順の共通化を保つ

### Step 7: command 実行ロジックの分離

対象:

- `executeMinecraftCommand`
- `executeHeadlessmcCommand`
- `runCapturedConsoleCommand`
- marker 管理

分離先候補:

- `src/runtime/hmc/commands.ts`

狙い:

- command 送信と出力切り出しの責務を明確にする
- batch 実行との関係を見通しやすくする

### Step 8: session 制御ロジックの整理

対象:

- `hasSession`
- `requireActiveSession`
- `waitForSessionExit`
- `terminateSession`
- `withRuntimeLock`

分離先候補:

- `src/runtime/hmc/session.ts`

狙い:

- adapter の本体を orchestration 中心に寄せる
- session lifecycle の責務を独立させる

### Step 9: docker transport の最小スケルトン追加

対象:

- `src/runtime/transport/docker.ts`
- `src/runtime/factory.ts`

狙い:

- interface を満たす最小実装の枠だけ追加する
- 実装未完でも設計上の詰まりを早めに発見する

補足:

- この段階では `not implemented` を返すだけでもよい
- 先に型と責務の形を確定することを優先する

## Guardrails

作業中は以下を守る。

- 1 ステップごとにコミットする
- 各ステップで `npm run lint` を通す
- 外向きの MCP tool 名やレスポンス仕様は不用意に変えない
- 既存挙動を壊さない範囲で責務分離を優先する
- コメントは日本語で厚めに入れる

## Notes

- `HeadlessMC` というディレクトリ名は `.gitignore` と衝突しやすいため、
  コード側の新規モジュール名は `hmc` で統一する
- `docker` 対応は transport 追加だけで終わらず、
  screenshots ディレクトリの扱いも別途設計が必要になる可能性が高い
